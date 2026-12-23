package probe

import (
	"context"
	"encoding/binary"
	"encoding/json"
	"net"
	"os"
	"os/exec"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"syscall"
	"time"
)

type route struct {
	Gateway   string
	Interface string
	MAC       string
}

func detectNetwork(ctx context.Context) network {
	r := defaultRoute(ctx)
	if net.ParseIP(r.Gateway) == nil {
		return network{}
	}
	live := routerReachable(ctx, r.Gateway)
	if runtime.GOOS == "linux" {
		data, _ := os.ReadFile("/proc/net/arp")
		for _, line := range strings.Split(string(data), "\n") {
			f := strings.Fields(line)
			if len(f) >= 6 && f[0] == r.Gateway && f[5] == r.Interface && f[2] == "0x2" {
				r.MAC = f[3]
			}
		}
	}
	iface, err := net.InterfaceByName(r.Interface)
	if err != nil || iface.Flags&net.FlagUp == 0 {
		return network{router: live}
	}
	addresses, err := iface.Addrs()
	if err != nil {
		return network{router: live}
	}
	for _, a := range addresses {
		ip, subnet, err := net.ParseCIDR(a.String())
		if err == nil && ip.To4() != nil && subnet.Contains(net.ParseIP(r.Gateway)) {
			return network{identity: fingerprint(r.MAC, subnet.String()), router: live}
		}
	}
	return network{router: live}
}

func defaultRoute(ctx context.Context) route {
	if runtime.GOOS == "windows" {
		script := `$r = Get-NetRoute -AddressFamily IPv4 -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Where-Object { $_.NextHop -ne '0.0.0.0' } | Sort-Object @{Expression={$_.RouteMetric + $_.InterfaceMetric}} | Select-Object -First 1; if ($r) { $n = Get-NetNeighbor -InterfaceIndex $r.InterfaceIndex -IPAddress $r.NextHop -ErrorAction SilentlyContinue | Select-Object -First 1; [pscustomobject]@{Gateway=$r.NextHop;Interface=$r.InterfaceAlias;MAC=$n.LinkLayerAddress} | ConvertTo-Json -Compress }`
		out, err := exec.CommandContext(ctx, "powershell.exe", "-NoProfile", "-NonInteractive", "-Command", script).Output()
		var r route
		if err == nil {
			_ = json.Unmarshal(out, &r)
		}
		return r
	}
	if runtime.GOOS != "linux" {
		return route{}
	}
	data, err := os.ReadFile("/proc/net/route")
	if err != nil {
		return route{}
	}
	best := int64(1 << 62)
	result := route{}
	for _, line := range strings.Split(string(data), "\n") {
		f := strings.Fields(line)
		if len(f) < 8 || f[1] != "00000000" {
			continue
		}
		flags, e := strconv.ParseUint(f[3], 16, 32)
		if e != nil || flags&3 != 3 {
			continue
		}
		metric, e := strconv.ParseInt(f[6], 10, 64)
		if e != nil || metric >= best {
			continue
		}
		gateway, e := strconv.ParseUint(f[2], 16, 32)
		if e != nil || gateway == 0 {
			continue
		}
		b := make([]byte, 4)
		binary.LittleEndian.PutUint32(b, uint32(gateway))
		result = route{Gateway: net.IP(b).String(), Interface: f[0]}
		best = metric
	}
	return result
}

func routerReachable(ctx context.Context, gateway string) bool {
	ctx, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()
	results := make(chan bool, 4)
	var wg sync.WaitGroup
	wg.Add(1)
	go func() {
		defer wg.Done()
		args := []string{"-n", "-c", "1", "-W", "1", gateway}
		if runtime.GOOS == "windows" {
			args = []string{"-n", "1", "-w", "1000", gateway}
		}
		results <- exec.CommandContext(ctx, "ping", args...).Run() == nil
	}()
	for _, port := range []string{"80", "443", "53"} {
		wg.Add(1)
		go func(port string) {
			defer wg.Done()
			d := net.Dialer{Timeout: time.Second}
			conn, err := d.DialContext(ctx, "tcp", net.JoinHostPort(gateway, port))
			if conn != nil {
				conn.Close()
			}
			reachable := err == nil
			if op, ok := err.(*net.OpError); ok {
				if se, ok := op.Err.(*os.SyscallError); ok {
					reachable = se.Err == syscall.ECONNREFUSED
				}
			}
			results <- reachable
		}(port)
	}
	wg.Wait()
	close(results)
	for live := range results {
		if live {
			return true
		}
	}
	return false
}
