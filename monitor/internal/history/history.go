// Package history keeps bounded local measurements. Gaps are never outages.
package history

import (
	"database/sql"
	"errors"
	_ "modernc.org/sqlite"
	"pqrs/monitor/internal/probe"
	"sync"
	"time"
)

const step = int64(30)
const retention = int64(90 * 24 * 60 * 60)
const slots = retention / step

type Interval struct {
	Start  time.Time `json:"start"`
	End    time.Time `json:"end"`
	Status string    `json:"status"`
}
type Store struct {
	mu          sync.Mutex
	db          *sql.DB
	last        int64
	pending     []int64
	lastNetwork string
}

func Open(path string) (*Store, error) {
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	for _, q := range []string{`PRAGMA busy_timeout=5000`, `CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL)`, `CREATE TABLE IF NOT EXISTS samples (slot INTEGER PRIMARY KEY, at INTEGER NOT NULL, status TEXT NOT NULL)`, `CREATE INDEX IF NOT EXISTS sample_time ON samples(at)`} {
		if _, err = db.Exec(q); err != nil {
			db.Close()
			return nil, err
		}
	}
	return &Store{db: db}, nil
}
func (s *Store) Close() error { s.mu.Lock(); defer s.mu.Unlock(); return s.db.Close() }

// Expire also blanks slots left behind by gaps in measurement.
func (s *Store) Expire(now time.Time) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	_, err := s.db.Exec("UPDATE samples SET at=0,status='unknown' WHERE at>0 AND at<=?", now.Unix()-retention-step)
	return err
}

func (s *Store) Record(sample probe.Sample) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if sample.At.IsZero() {
		return errors.New("sample requires a timestamp")
	}
	at := sample.At.Unix() / step * step
	if at <= 0 || (s.last != 0 && at <= s.last) {
		return errors.New("sample timestamp must increase")
	}
	status := sample.Status
	switch status {
	case "ok", "partial", "down", "review", "unknown":
	default:
		return errors.New("invalid sample status")
	}
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var home string
	err = tx.QueryRow(`SELECT value FROM metadata WHERE key='home'`).Scan(&home)
	if err != nil && err != sql.ErrNoRows {
		return err
	}
	if home == "" && sample.Network != "" && (status == "ok" || status == "partial") {
		home = sample.Network
		if _, err = tx.Exec(`INSERT INTO metadata(key,value) VALUES('home',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value`, home); err != nil {
			return err
		}
	}
	if sample.Network != "" && home != "" && sample.Network != home {
		status = "foreign"
	} else if sample.Network == "" && (status == "ok" || status == "partial" || status == "down") {
		status = "unknown"
	} else if status == "down" && home == "" {
		status = "unknown"
	}
	pending := append([]int64(nil), s.pending...)
	if at-s.last != step || sample.Network != s.lastNetwork {
		pending = nil
	}
	if status == "down" {
		pending = append(pending, at)
		if len(pending) < 3 {
			status = "micro"
		} else {
			for _, t := range pending {
				if _, err = tx.Exec(`UPDATE samples SET status='down' WHERE slot=? AND at=?`, (t/step)%slots, t); err != nil {
					return err
				}
			}
			pending = pending[len(pending)-2:]
		}
	} else {
		pending = nil
	}
	if _, err = tx.Exec(`INSERT INTO samples(slot,at,status) VALUES(?,?,?) ON CONFLICT(slot) DO UPDATE SET at=excluded.at,status=excluded.status`, (at/step)%slots, at, status); err != nil {
		return err
	}
	if err = tx.Commit(); err != nil {
		return err
	}
	s.last = at
	s.lastNetwork = sample.Network
	s.pending = pending
	return nil
}

func (s *Store) Intervals(now time.Time) ([]Interval, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	end := now.UTC()
	start := end.Add(-time.Duration(retention) * time.Second)
	rows, err := s.db.Query(`SELECT at,status FROM samples WHERE at>=? AND at<? ORDER BY at`, start.Unix()-step, end.Unix()+1)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Interval{}
	cursor := start
	add := func(a, b time.Time, status string) {
		if !b.After(a) {
			return
		}
		if len(out) > 0 && out[len(out)-1].Status == status && out[len(out)-1].End.Equal(a) {
			out[len(out)-1].End = b
		} else {
			out = append(out, Interval{Start: a, End: b, Status: status})
		}
	}
	for rows.Next() {
		var at int64
		var status string
		if err = rows.Scan(&at, &status); err != nil {
			return nil, err
		}
		a := time.Unix(at, 0).UTC()
		b := a.Add(time.Duration(step) * time.Second)
		if a.Before(start) {
			a = start
		}
		if b.After(end) {
			b = end
		}
		if a.After(cursor) {
			add(cursor, a, "unknown")
		}
		if a.Before(cursor) {
			a = cursor
		}
		add(a, b, status)
		if b.After(cursor) {
			cursor = b
		}
	}
	if err = rows.Err(); err != nil {
		return nil, err
	}
	add(cursor, end, "unknown")
	return out, nil
}
