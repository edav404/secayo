package history

import (
	"pqrs/monitor/internal/probe"
	"testing"
	"time"
)

func TestConservativeOutages(t *testing.T) {
	s, err := Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	base := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	inputs := []struct {
		offset          int
		network, status string
	}{{0, "home", "ok"}, {30, "home", "down"}, {60, "home", "ok"}, {90, "home", "down"}, {120, "home", "down"}, {150, "home", "down"}, {300, "home", "down"}, {330, "other", "down"}, {360, "", "down"}, {390, "home", "review"}}
	for _, v := range inputs {
		if err = s.Record(probe.Sample{At: base.Add(time.Duration(v.offset) * time.Second), Network: v.network, Status: v.status}); err != nil {
			t.Fatal(err)
		}
	}
	got, err := s.Intervals(base.Add(420 * time.Second))
	if err != nil {
		t.Fatal(err)
	}
	statusAt := func(offset int) string {
		at := base.Add(time.Duration(offset) * time.Second)
		for _, v := range got {
			if !at.Before(v.Start) && at.Before(v.End) {
				return v.Status
			}
		}
		return "missing"
	}
	for offset, want := range map[int]string{0: "ok", 30: "micro", 90: "down", 120: "down", 150: "down", 180: "unknown", 300: "micro", 330: "foreign", 360: "unknown", 390: "review"} {
		if actual := statusAt(offset); actual != want {
			t.Errorf("at %d got %s want %s", offset, actual, want)
		}
	}
	for i := 1; i < len(got); i++ {
		if !got[i-1].End.Equal(got[i].Start) {
			t.Fatal("interval gap/overlap")
		}
	}
}
func TestRingAndBaseline(t *testing.T) {
	s, err := Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	base := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	for _, v := range []probe.Sample{{At: base, Network: "home", Status: "ok"}, {At: base.Add(time.Duration(retention) * time.Second), Network: "other", Status: "ok"}} {
		if err = s.Record(v); err != nil {
			t.Fatal(err)
		}
	}
	var count int
	if err = s.db.QueryRow(`SELECT count(*) FROM samples`).Scan(&count); err != nil || count != 1 {
		t.Fatalf("ring count %d: %v", count, err)
	}
	var status string
	if err = s.db.QueryRow(`SELECT status FROM samples`).Scan(&status); err != nil || status != "foreign" {
		t.Fatalf("foreign classification %s %v", status, err)
	}
}
func TestRestartBreaksFailureRun(t *testing.T) {
	s, err := Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	base := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	for i, status := range []string{"ok", "down", "down"} {
		if err = s.Record(probe.Sample{At: base.Add(time.Duration(i) * 30 * time.Second), Network: "home", Status: status}); err != nil {
			t.Fatal(err)
		}
	}
	s.pending = nil
	s.last = 0
	s.lastNetwork = ""
	if err = s.Record(probe.Sample{At: base.Add(90 * time.Second), Network: "home", Status: "down"}); err != nil {
		t.Fatal(err)
	}
	var count int
	if err = s.db.QueryRow(`SELECT count(*) FROM samples WHERE status='down'`).Scan(&count); err != nil || count != 0 {
		t.Fatalf("restart confirmed outage: %d %v", count, err)
	}
}
func TestExpiryAfterPause(t *testing.T) {
	s, err := Open(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	base := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	if err = s.Record(probe.Sample{At: base, Network: "home", Status: "ok"}); err != nil {
		t.Fatal(err)
	}
	if err = s.Expire(base.AddDate(0, 0, 91)); err != nil {
		t.Fatal(err)
	}
	var count int
	if err = s.db.QueryRow("SELECT count(*) FROM samples WHERE at>0").Scan(&count); err != nil || count != 0 {
		t.Fatal("stale sample")
	}
}
