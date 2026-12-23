package history

import "time"

// Events is a local integration boundary. Each event omits identifiers and claim data.
type Event struct {
	Kind     string
	At       time.Time
	Duration time.Duration
}

func Events(rows []Interval) []Event {
	var events []Event
	zone := time.FixedZone("Colombia", -5*3600)
	var sum time.Duration
	for i, row := range rows {
		if row.Status == "down" {
			events = append(events, Event{Kind: "outage", At: row.Start})
		}
		// A gap or a network change cannot establish the moment of recovery.
		if i > 0 && rows[i-1].Status == "down" && rows[i-1].End.Equal(row.Start) && (row.Status == "ok" || row.Status == "partial") {
			events = append(events, Event{Kind: "recovery", At: row.Start, Duration: row.Start.Sub(rows[i-1].Start)})
		}
		for start := row.Start.In(zone); start.Before(row.End); {
			next := time.Date(start.Year(), start.Month()+1, 1, 0, 0, 0, 0, zone)
			stop := row.End
			if stop.After(next) {
				stop = next
			}
			if row.Status == "down" {
				sum += stop.Sub(start)
			}
			if stop.Equal(next) {
				events = append(events, Event{Kind: "monthly_summary", At: next, Duration: sum})
				sum = 0
			}
			start = stop.In(zone)
		}
	}
	return events
}
