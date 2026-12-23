package history

import (
	"testing"
	"time"
)

func TestEvents(t *testing.T) {
	start := time.Date(2026, 12, 1, 4, 59, 0, 0, time.UTC)
	rows := []Interval{{start, start.Add(2 * time.Minute), "down"}, {start.Add(2 * time.Minute), start.Add(3 * time.Minute), "ok"}}
	events := Events(rows)
	if len(events) != 3 || events[1].Kind != "monthly_summary" || events[1].Duration != time.Minute || events[2].Kind != "recovery" || events[2].Duration != 2*time.Minute {
		t.Fatal("incorrect events")
	}
	rows[1].Status = "foreign"
	if len(Events(rows)) != 2 {
		t.Fatal("foreign network counted as recovery")
	}
}
