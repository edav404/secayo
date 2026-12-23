// Package probe measures connectivity without transmitting local observations.
package probe

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

type Sample struct {
	At      time.Time
	Network string
	Status  string
}
type network struct {
	identity string
	router   bool
}
type Checker struct {
	targets []string
	client  *http.Client
	detect  func(context.Context) network
}

func New(targets []string) *Checker {
	valid := []string{}
	seen := map[string]bool{}
	for _, target := range targets {
		u, err := url.Parse(target)
		if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil {
			continue
		}
		host := strings.ToLower(u.Hostname())
		if seen[host] {
			continue
		}
		seen[host] = true
		valid = append(valid, u.String())
	}
	return &Checker{targets: valid, detect: detectNetwork, client: &http.Client{Timeout: 5 * time.Second, Transport: &http.Transport{Proxy: nil, DisableKeepAlives: true}, CheckRedirect: func(_ *http.Request, _ []*http.Request) error { return http.ErrUseLastResponse }}}
}

func (c *Checker) Check(ctx context.Context) Sample {
	s := Sample{At: time.Now().UTC(), Status: "unknown"}
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	n := c.detect(ctx)
	s.Network = n.identity
	if ctx.Err() != nil || len(c.targets) < 2 {
		return s
	}
	results := make(chan bool, len(c.targets))
	var wg sync.WaitGroup
	for _, target := range c.targets {
		wg.Add(1)
		go func(target string) {
			defer wg.Done()
			req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
			if err != nil {
				results <- false
				return
			}
			req.Header.Set("User-Agent", "PQRS-Local-Monitor/1")
			resp, err := c.client.Do(req)
			if err != nil {
				results <- false
				return
			}
			resp.Body.Close()
			results <- resp.StatusCode >= 100 && resp.StatusCode < 600
		}(target)
	}
	wg.Wait()
	close(results)
	if ctx.Err() != nil {
		return s
	}
	good := 0
	for success := range results {
		if success {
			good++
		}
	}
	switch {
	case good == len(c.targets):
		s.Status = "ok"
	case good > 0:
		s.Status = "partial"
	case !n.router:
		s.Status = "review"
	case n.identity != "":
		s.Status = "down"
	}
	return s
}

func fingerprint(mac, prefix string) string {
	mac = strings.ToLower(strings.ReplaceAll(mac, "-", ":"))
	parsed, err := net.ParseMAC(mac)
	if err != nil || prefix == "" {
		return ""
	}
	zero := true
	for _, b := range parsed {
		if b != 0 {
			zero = false
		}
	}
	if zero || parsed[0]&1 != 0 {
		return ""
	}
	sum := sha256.Sum256([]byte(parsed.String() + "|" + prefix))
	return hex.EncodeToString(sum[:])
}
