package probe

import (
	"context"
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"
)

type fakeTransport func(*http.Request) (*http.Response, error)

func (f fakeTransport) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }
func TestClassification(t *testing.T) {
	for _, tt := range []struct {
		name           string
		success        int
		router         bool
		identity, want string
	}{{"online", 2, true, "home", "ok"}, {"partial", 1, true, "home", "partial"}, {"down", 0, true, "home", "down"}, {"router", 0, false, "home", "review"}, {"unidentified", 0, true, "", "unknown"}} {
		t.Run(tt.name, func(t *testing.T) {
			c := New([]string{"https://a.test", "https://b.test"})
			c.detect = func(context.Context) network { return network{tt.identity, tt.router} }
			c.client.Transport = fakeTransport(func(r *http.Request) (*http.Response, error) {
				if tt.success == 2 || (tt.success == 1 && r.URL.Host == "a.test") {
					return &http.Response{StatusCode: 204, Body: io.NopCloser(strings.NewReader(""))}, nil
				}
				return nil, errors.New("unreachable")
			})
			if got := c.Check(context.Background()); got.Status != tt.want {
				t.Fatalf("got %s want %s", got.Status, tt.want)
			}
		})
	}
}
func TestInvalidTargets(t *testing.T) {
	c := New([]string{"http://a.test", "https://a.test", "https://a.test/again"})
	c.detect = func(context.Context) network { return network{identity: "home", router: true} }
	if got := c.Check(context.Background()); got.Status != "unknown" {
		t.Fatal(got.Status)
	}
}
func TestFingerprint(t *testing.T) {
	a := fingerprint("02-AA-BB-CC-DD-EE", "192.168.1.0/24")
	b := fingerprint("02:aa:bb:cc:dd:ee", "192.168.1.0/24")
	if a == "" || a != b || strings.Contains(a, ":") {
		t.Fatal("unstable or exposed identity")
	}
	if fingerprint("00:00:00:00:00:00", "net") != "" {
		t.Fatal("invalid MAC accepted")
	}
}
