package main

import (
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"net"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"

	"pqrs/monitor/internal/history"
)

func reply(w http.ResponseWriter, data any) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(data)
}

func (a *app) handler(allowed func(*http.Request) bool, api *http.ServeMux) http.Handler {
	assets := http.FileServer(http.Dir(a.dist))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'; object-src 'none'")
		if !allowed(r) {
			w.WriteHeader(403)
			return
		}
		if strings.HasPrefix(r.URL.Path, "/api/") {
			if r.Header.Get("X-PQRS") != "local" || (r.Method != "GET" && r.Header.Get("Origin") != "http://"+r.Host) {
				w.WriteHeader(403)
				return
			}
			api.ServeHTTP(w, r)
			return
		}
		if r.Method != "GET" && r.Method != "HEAD" {
			w.WriteHeader(405)
			return
		}
		if r.URL.Path != "/" && (strings.HasSuffix(r.URL.Path, "/") || strings.Contains(r.URL.Path, "..")) {
			w.WriteHeader(404)
			return
		}
		assets.ServeHTTP(w, r)
	})
}

func localAddresses() []string {
	list := []string{}
	addrs, _ := net.InterfaceAddrs()
	for _, addr := range addrs {
		ip, _, err := net.ParseCIDR(addr.String())
		if err == nil && ip.To4() != nil && ip.IsPrivate() {
			list = append(list, ip.String())
		}
	}
	return list
}

func (a *app) admin() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/status", func(w http.ResponseWriter, r *http.Request) {
		intervals, err := a.db.Intervals(time.Now())
		if err != nil {
			w.WriteHeader(500)
			return
		}
		a.mu.Lock()
		active, failed := a.enabled, a.failed
		a.mu.Unlock()
		reply(w, map[string]any{"enabled": active, "failed": failed, "targets": a.targets, "addresses": localAddresses(), "intervals": intervals})
	})
	mux.HandleFunc("POST /api/{action}", func(w http.ResponseWriter, r *http.Request) {
		switch action := r.PathValue("action"); action {
		case "start", "pause":
			if a.setEnabled(action == "start") != nil {
				w.WriteHeader(500)
				return
			}
			reply(w, true)
		case "pair":
			a.pair(w, r)
		default:
			w.WriteHeader(404)
		}
	})
	return a.handler(func(r *http.Request) bool { return r.Host == "localhost:8787" || r.Host == "127.0.0.1:8787" }, mux)
}

// Share a fixed, bounded snapshot. No endpoint on this socket can control the monitor.
func snapshot(rows []history.Interval, month time.Time) []history.Interval {
	out := []history.Interval{}
	end := month.AddDate(0, 1, 0)
	for _, row := range rows {
		if !row.Start.Before(end) || !row.End.After(month) {
			continue
		}
		if row.Start.Before(month) {
			row.Start = month
		}
		if row.End.After(end) {
			row.End = end
		}
		out = append(out, row)
	}
	return out
}

func (a *app) guest(addr, key string, expiry time.Time, month string, rows []history.Interval) http.Handler {
	var mu sync.Mutex
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/summary", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		if key == "" || time.Now().After(expiry) || r.Header.Get("X-Pair") != key {
			w.WriteHeader(403)
			return
		}
		key = ""
		reply(w, map[string]any{"intervals": rows, "month": month})
	})
	return a.handler(func(r *http.Request) bool {
		peer, _, err := net.SplitHostPort(r.RemoteAddr)
		return err == nil && net.ParseIP(peer).IsPrivate() && r.Host == addr
	}, mux)
}

func (a *app) pair(w http.ResponseWriter, r *http.Request) {
	ip := r.URL.Query().Get("address")
	month := r.URL.Query().Get("month")
	from, err := time.ParseInLocation("2006-01", month, time.FixedZone("Bogota", -5*3600))
	if err != nil || !slices.Contains(localAddresses(), ip) {
		w.WriteHeader(400)
		return
	}
	all, err := a.db.Intervals(time.Now())
	if err != nil {
		w.WriteHeader(500)
		return
	}
	key := make([]byte, 32)
	if _, err = rand.Read(key); err != nil {
		w.WriteHeader(500)
		return
	}
	secret := base64.RawURLEncoding.EncodeToString(key)
	addr := net.JoinHostPort(ip, "8788")
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.pairing != nil {
		a.pairing.Close()
	}
	listener, err := net.Listen("tcp4", addr)
	if err != nil {
		w.WriteHeader(503)
		return
	}
	expiry := time.Now().Add(2 * time.Minute)
	shared := server(addr, a.guest(addr, secret, expiry, month, snapshot(all, from)))
	a.pairing = shared
	go shared.Serve(listener)
	// Keep the static app available for lazy imports after the credential expires.
	time.AfterFunc(30*time.Minute, func() { shared.Close() })
	reply(w, map[string]string{"url": "http://" + addr + "/#pair=" + secret})
}
