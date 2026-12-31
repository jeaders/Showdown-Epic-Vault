#!/usr/bin/env python3
"""SHOWDOWN — server locale (solo libreria standard).

Serve il sito e fa da ponte CORS verso il feed pubblico Steam:
  GET /api/steam?appid=271590  ->  appdetails Steam (trailer + screenshot)
Uso:  python3 server.py [porta]     (default 8765)
Poi apri http://127.0.0.1:8765/
Nessun dato dell'utente lascia il PC: le uniche richieste esterne sono
quelle pubbliche al feed Steam fatte da questo server locale.
"""
import sys, json, urllib.request, urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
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
