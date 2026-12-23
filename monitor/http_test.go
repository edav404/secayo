package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"pqrs/monitor/internal/history"
)

func TestOneTimeMonthAccess(t *testing.T) {
	now := time.Now()
	a := app{}
	host := "192.168.1.2:8788"
	request := func(h http.Handler, origin, path, key string) int {
		r := httptest.NewRequest("POST", "http://"+host+path, nil)
		r.RemoteAddr = "192.168.1.3:6000"
		r.Header.Set("Origin", origin)
		r.Header.Set("X-PQRS", "local")
		r.Header.Set("X-Pair", key)
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, r)
		return rec.Code
	}
	guest := a.guest(host, "test-only", now.Add(time.Minute), "2026-01", nil)
	for _, tc := range []struct {
		origin, path, key string
		want              int
	}{
		{"http://other.test", "/api/summary", "test-only", 403},
		{"http://" + host, "/api/start", "test-only", 404},
		{"http://" + host, "/api/summary", "invalid", 403},
		{"http://" + host, "/api/summary", "test-only", 200},
		{"http://" + host, "/api/summary", "test-only", 403},
	} {
		if got := request(guest, tc.origin, tc.path, tc.key); got != tc.want {
			t.Errorf("got %d want %d", got, tc.want)
		}
	}
	expired := a.guest(host, "test-only", now.Add(-time.Second), "2026-01", nil)
	if request(expired, "http://"+host, "/api/summary", "test-only") != 403 {
		t.Fatal("expired access accepted")
	}
}

func TestSnapshotLimitedToMonth(t *testing.T) {
	start := time.Date(2026, 12, 1, 0, 0, 0, 0, time.FixedZone("Colombia", -18000))
	rows := []history.Interval{{Start: start.Add(-time.Hour), End: start.Add(time.Hour), Status: "down"}, {Start: start.AddDate(0, 1, 0), End: start.AddDate(0, 1, 1), Status: "ok"}}
	out := snapshot(rows, start)
	if len(out) != 1 || !out[0].Start.Equal(start) || !out[0].End.Equal(start.Add(time.Hour)) {
		t.Fatal("month clipping error")
	}
}

func TestTargets(t *testing.T) {
	for _, s := range []string{"http://a.test,https://b.test", "https://a.test,https://a.test/x", "https://example.test?q=personal,https://b.test"} {
		if _, err := targetsFrom(s); err == nil {
			t.Fatal("bad targets accepted")
		}
	}
}

func TestAdminRejectsForeignHost(t *testing.T) {
	a := app{}
	r := httptest.NewRequest("GET", "http://unexpected.test/api/status", nil)
	r.Header.Set("X-PQRS", "local")
	rec := httptest.NewRecorder()
	a.admin().ServeHTTP(rec, r)
	if rec.Code != 403 {
		t.Fatal(rec.Code)
	}
}
