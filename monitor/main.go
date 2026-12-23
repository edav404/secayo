package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"

	"pqrs/monitor/internal/history"
	"pqrs/monitor/internal/probe"
)

type app struct {
	db               *history.Store
	dist, preference string
	targets          []string
	mu               sync.Mutex
	enabled, failed  bool
	changes          chan struct{}
	pairing          *http.Server
}

func targetsFrom(raw string) ([]string, error) {
	if raw == "" {
		raw = "https://www.google.com/generate_204,https://www.cloudflare.com/cdn-cgi/trace,https://www.microsoft.com/"
	}
	hosts := map[string]bool{}
	var targets []string
	for _, item := range strings.Split(raw, ",") {
		u, err := url.Parse(strings.TrimSpace(item))
		if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
			return nil, errors.New("destino HTTPS inválido")
		}
		host := strings.ToLower(u.Hostname())
		if !hosts[host] {
			targets = append(targets, u.String())
			hosts[host] = true
		}
	}
	if len(targets) < 2 || len(targets) > 5 {
		return nil, errors.New("configura entre dos y cinco servidores distintos")
	}
	return targets, nil
}

func (a *app) setEnabled(enabled bool) error {
	a.mu.Lock()
	defer a.mu.Unlock()
	if err := os.WriteFile(a.preference, []byte(fmt.Sprint(enabled)), 0600); err != nil {
		return err
	}
	a.enabled = enabled
	select {
	case a.changes <- struct{}{}:
	default:
	}
	return nil
}

func (a *app) measure(ctx context.Context) {
	checker := probe.New(a.targets)
	var lastSlot int64
	var nextExpiry time.Time
	for {
		a.mu.Lock()
		active := a.enabled
		a.mu.Unlock()
		if time.Now().After(nextExpiry) {
			if err := a.db.Expire(time.Now()); err != nil {
				log.Print("No se pudo aplicar la retención del historial.")
			}
			nextExpiry = time.Now().Add(time.Hour)
		}
		if active && time.Now().Unix()/30 != lastSlot {
			sample := checker.Check(ctx)
			lastSlot = sample.At.Unix() / 30
			a.mu.Lock()
			if a.enabled && ctx.Err() == nil {
				a.failed = a.db.Record(sample) != nil
			}
			a.mu.Unlock()
		}
		// Re-align to UTC slots after sleep, rather than replaying missed checks.
		timer := time.NewTimer(time.Until(time.Now().Truncate(30 * time.Second).Add(31 * time.Second)))
		select {
		case <-ctx.Done():
			timer.Stop()
			return
		case <-a.changes:
			timer.Stop()
		case <-timer.C:
		}
	}
}

func server(addr string, h http.Handler) *http.Server {
	return &http.Server{Addr: addr, Handler: h, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 30 * time.Second, IdleTimeout: 30 * time.Second, MaxHeaderBytes: 8192}
}

func run() error {
	bin, err := os.Executable()
	if err != nil {
		return err
	}
	dist := filepath.Join(filepath.Dir(bin), "dist")
	if _, err = os.Stat(filepath.Join(dist, "index.html")); err != nil {
		return errors.New("falta dist/index.html junto al ejecutable")
	}
	data := os.Getenv("PQRS_DATA_DIR")
	if data == "" {
		base, err := os.UserCacheDir()
		if err != nil {
			return err
		}
		data = filepath.Join(base, "PQRS-Monitor")
	}
	if err = os.MkdirAll(data, 0700); err != nil {
		return err
	}
	targets, err := targetsFrom(os.Getenv("PQRS_TARGETS"))
	if err != nil {
		return err
	}
	listener, err := net.Listen("tcp4", "127.0.0.1:8787")
	if err != nil {
		return errors.New("puerto 8787 ocupado. Comprueba si el monitor ya está abierto")
	}
	defer listener.Close()
	db, err := history.Open(filepath.Join(data, "history.db"))
	if err != nil {
		return errors.New("no se pudo abrir el historial local")
	}
	defer db.Close()
	pref := filepath.Join(data, "enabled")
	saved, _ := os.ReadFile(pref)
	app := &app{db: db, preference: pref, enabled: string(saved) == "true", dist: dist, targets: targets, changes: make(chan struct{}, 1)}
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt)
	defer cancel()
	go app.measure(ctx)
	httpd := server(listener.Addr().String(), app.admin())
	go func() { <-ctx.Done(); httpd.Close() }()
	fmt.Println("SeCayó · Abre http://localhost:8787 en este equipo. Ctrl+C para salir.")
	if runtime.GOOS == "windows" && os.Getenv("PQRS_NO_BROWSER") != "1" {
		_ = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", "http://localhost:8787/").Start()
	}
	if err = httpd.Serve(listener); err != nil && err != http.ErrServerClosed {
		return err
	}
	return nil
}
func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}
