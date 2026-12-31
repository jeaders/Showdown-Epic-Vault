#!/usr/bin/env python3
"""SHOWDOWN — server locale (solo libreria standard).

Serve il sito e fa da ponte CORS verso il feed pubblico Steam:
  GET /api/steam?appid=271590  ->  appdetails Steam (trailer + screenshot)
Uso:  python3 server.py [porta]     (default 8765)
Poi apri http://127.0.0.1:8765/
Nessun dato dell'utente lascia il PC: le uniche richieste esterne sono
quelle pubbliche al feed Steam fatte da questo server locale.
"""
import sys, os, glob, json, urllib.request, urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

def _extract_titles(obj, out, depth=0):
    if depth > 6:
        return
    if isinstance(obj, dict):
        for k in ("DisplayName", "displayName", "app_title", "appTitle", "game_title", "title", "name"):
            v = obj.get(k)
            if isinstance(v, str) and len(v.strip()) >= 2:
                out.append(v.strip()); return
        for v in obj.values():
            if isinstance(v, (dict, list)):
                _extract_titles(v, out, depth + 1)
    elif isinstance(obj, list):
        for v in obj:
            _extract_titles(v, out, depth + 1)

def scan_local_library():
    """Legge i nomi dei giochi dai manifesti Epic/Legendary/Heroic già sul disco locale.
    Restituisce solo i DisplayName: nessun token, cookie o dato dell'account viene letto."""
    home = os.path.expanduser("~")
    dirs = []
    extra = os.environ.get("SHOWDOWN_SCAN_DIRS", "")
    if extra:
        dirs += [d for d in extra.split(os.pathsep) if d]
    dirs += [
        os.path.join(home, ".config", "legendary", "manifests"),
        os.path.join(home, ".config", "legendary"),
        os.path.join(home, ".config", "heroic"),
        os.path.join(home, ".var", "app", "com.heroicgameslauncher.hgl", "config", "legendary", "manifests"),
        os.path.join(home, ".var", "app", "com.heroicgameslauncher.hgl", "config", "heroic"),
        r"C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests",
    ]
    seen_dirs, scanned, names = set(), [], []
    for d in dirs:
        if d in seen_dirs or not os.path.isdir(d):
            continue
        seen_dirs.add(d); scanned.append(d)
        files = sorted(glob.glob(os.path.join(d, "*.item")))
        inst = os.path.join(d, "installed.json")
        if os.path.isfile(inst):
            files.append(inst)
        for fp in files:
            try:
                with open(fp, encoding="utf-8", errors="ignore") as f:
                    _extract_titles(json.load(f), names)
            except Exception:
                continue
    # deduplica preservando l'ordine
    uniq = list(dict.fromkeys(n.strip() for n in names if n and n.strip()))
    return uniq, scanned

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/local-scan":
            names, dirs = scan_local_library()
            body = json.dumps({"names": names, "dirs": dirs}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if parsed.path == "/api/steam":
            qs = urllib.parse.parse_qs(parsed.query)
            appid = (qs.get("appid") or [""])[0]
            if not appid.isdigit():
                self.send_error(400, "appid non valido"); return
            url = f"https://store.steampowered.com/api/appdetails?appids={appid}&cc=IT&l=italian"
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 SHOWDOWN/1.0"})
                with urllib.request.urlopen(req, timeout=15) as resp:
                    body = resp.read()
            except Exception as e:
                self.send_error(502, f"feed Steam non raggiungibile: {e}"); return
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "public, max-age=3600")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        return super().do_GET()

    def log_message(self, fmt, *args):
        sys.stderr.write("[showdown] %s\n" % (fmt % args))

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"SHOWDOWN in ascolto su http://127.0.0.1:{port}/  (Ctrl+C per fermare)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer fermato.")
