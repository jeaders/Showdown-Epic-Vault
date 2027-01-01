#!/usr/bin/env python3
"""SHOWDOWN — server locale (solo libreria standard).

Serve il sito e fa da ponte CORS verso il feed pubblico Steam:
  GET /api/steam?appid=271590  ->  appdetails Steam (trailer + screenshot)
  GET /api/steam-scan          ->  giochi Steam installati dai manifesti locali
Uso:  python3 server.py [porta]     (default 8765)
Poi apri http://127.0.0.1:8765/
Nessun dato dell'utente lascia il PC: le uniche richieste esterne sono
quelle pubbliche al feed Steam fatte da questo server locale.
"""
import sys, os, glob, json, re, urllib.request, urllib.parse, platform, shutil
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

def _extract_eglv2_library(obj, out, appmap=None):
    """Estrae i titoli posseduti da library-cache.json del Launcher Epic v2
    (cache/prod/account/*/library-cache.json sotto com.epicgames.eglv2).
    Legge SOLO title/owned/recordType degli items: token di stato e sigilli
    di proprieta' presenti nel file vengono ignorati e mai restituiti."""
    items = obj.get("items") if isinstance(obj, dict) else None
    if not isinstance(items, list):
        _extract_titles(obj, out)
        return
    skip_suffixes = ("expansion pack", "resource archiver", "dedicated server", " editor", " soundtrack")
    for it in items:
        if not isinstance(it, dict) or it.get("owned") is False:
            continue
        t = it.get("title")
        if not isinstance(t, str):
            continue
        t = t.strip()
        if len(t) < 2 or t.lower().endswith(skip_suffixes):
            continue
        out.append(t)
        if appmap is not None:
            aid = it.get("appId")
            an = aid.get("appName") if isinstance(aid, dict) else None
            if isinstance(an, str) and an.strip():
                appmap[t] = an.strip()

def scan_local_library():
    """Legge i nomi dei giochi dai manifesti Epic/Legendary/Heroic già sul disco locale.
    Restituisce solo i DisplayName: nessun token, cookie o dato dell'account viene letto.
    Ritorna (nomi, cartelle esistenti scandite, tutte le cartelle controllate).
    Nota: i manifesti .item esistono solo per i giochi INSTALLATI su questo PC;
    il login al Launcher da solo non ne crea nessuno."""
    home = os.path.expanduser("~")
    dirs = []
    extra = os.environ.get("SHOWDOWN_SCAN_DIRS", "")
    if extra:
        dirs += [d for d in extra.split(os.pathsep) if d]
    localappdata = os.environ.get("LOCALAPPDATA", os.path.join(home, "AppData", "Local"))
    appdata = os.environ.get("APPDATA", os.path.join(home, "AppData", "Roaming"))
    programdata = os.environ.get("ProgramData", r"C:\ProgramData")
    dirs += [
        # Epic Games Launcher su Windows: percorso classico e varianti per-utente
        os.path.join(programdata, "Epic", "EpicGamesLauncher", "Data", "Manifests"),
        os.path.join(localappdata, "EpicGamesLauncher", "Data", "Manifests"),
        os.path.join(localappdata, "Epic Games", "Launcher", "Data", "Manifests"),
        os.path.join(appdata, "EpicGamesLauncher", "Data", "Manifests"),
        # Legendary / Heroic su Linux
        os.path.join(home, ".config", "legendary", "manifests"),
        os.path.join(home, ".config", "legendary"),
        os.path.join(home, ".config", "heroic"),
        os.path.join(home, ".var", "app", "com.heroicgameslauncher.hgl", "config", "legendary", "manifests"),
        os.path.join(home, ".var", "app", "com.heroicgameslauncher.hgl", "config", "heroic"),
        # Legendary / Heroic su Windows
        os.path.join(appdata, "legendary", "manifests"),
        os.path.join(appdata, "legendary"),
        os.path.join(localappdata, "legendary", "manifests"),
        os.path.join(localappdata, "legendary"),
        os.path.join(appdata, "heroic"),
        os.path.join(appdata, "heroic", "legendaryConfig", "legendary", "manifests"),
        os.path.join(localappdata, "heroic"),
        # Cache della libreria posseduta del nuovo Epic Games Launcher v2 (richiede login nel Launcher)
        os.path.join(localappdata, "com.epicgames.eglv2", "cache"),
        os.path.join(home, ".local", "share", "com.epicgames.eglv2", "cache"),
        os.path.join(home, "Library", "Application Support", "com.epicgames.eglv2", "cache"),
    ]
    # deduplica le cartelle candidate preservando l'ordine
    checked = list(dict.fromkeys(dirs))
    seen_dirs, scanned, names, appmap, installed = set(), [], [], {}, []
    for d in checked:
        if d in seen_dirs or not os.path.isdir(d):
            continue
        seen_dirs.add(d); scanned.append(d)
        files = sorted(glob.glob(os.path.join(d, "*.item")))
        files += sorted(glob.glob(os.path.join(d, "**", "*.item"), recursive=True))
        files = list(dict.fromkeys(files))
        inst = os.path.join(d, "installed.json")
        if os.path.isfile(inst):
            files.append(inst)
        for fp in files:
            try:
                with open(fp, encoding="utf-8", errors="ignore") as f:
                    data = json.load(f)
                before = len(names)
                _extract_titles(data, names)
                if (fp.endswith(".item") or fp.endswith("installed.json")) and len(names) > before:
                    installed.extend(names[before:])
                if fp.endswith(".item") and isinstance(data, dict):
                    an = data.get("AppName")
                    if isinstance(an, str) and an.strip() and len(names) > before:
                        appmap[names[before]] = an.strip()
            except Exception:
                continue
        for fp in sorted(glob.glob(os.path.join(d, "**", "library-cache.json"), recursive=True)):
            try:
                with open(fp, encoding="utf-8", errors="ignore") as f:
                    _extract_eglv2_library(json.load(f), names, appmap)
            except Exception:
                continue
    # deduplica preservando l'ordine
    uniq = list(dict.fromkeys(n.strip() for n in names if n and n.strip()))
    return uniq, scanned, checked, appmap, list(dict.fromkeys(n.strip() for n in installed if n and n.strip()))

def parse_vdf(text):
    """Parser minimo per VDF di Steam (appmanifest/libraryfolders).
    Gestisce chiavi/valori tra virgolette e blocchi annidati."""
    tokens=re.findall(r'"((?:[^"\\]|\\.)*)"|\{|\}',text or "")
    def parse(i):
        obj={}
        while i<len(tokens):
            t=tokens[i]
            if t=="}":return obj,i+1
            if t=="{":return obj,i
            key=t; i+=1
            if i>=len(tokens):return obj,i
            if tokens[i]=="{":
                val,i=parse(i+1)
            else:
                val=tokens[i]; i+=1
            obj[key]=val
        return obj,i
    obj,_=parse(0)
    return obj

def _vdf_collect_paths(obj,out):
    if isinstance(obj,dict):
        for k,v in obj.items():
            if k=="path" and isinstance(v,str) and ("/" in v or "\\" in v):
                out.append(v)
            _vdf_collect_paths(v,out)
    elif isinstance(obj,list):
        for v in obj: _vdf_collect_paths(v,out)

def _steam_app_name(appid):
    cache=scan_steam_library.__dict__.setdefault("_name_cache",{})
    if appid in cache:return cache[appid]
    name=None
    try:
        url=f"https://store.steampowered.com/api/appdetails?appids={appid}&cc=IT&l=italian"
        req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 SHOWDOWN/1.0"})
        with urllib.request.urlopen(req,timeout=10) as resp:
            payload=json.loads(resp.read().decode("utf-8","ignore"))
        entry=payload.get(str(appid)) or payload.get(appid) or {}
        if isinstance(entry,dict) and entry.get("success"):
            data=entry.get("data") or {}
            name=data.get("name") if isinstance(data,dict) else None
    except Exception:
        name=None
    cache[appid]=name
    return name

def steam_roots():
    home=os.path.expanduser("~")
    localappdata=os.environ.get("LOCALAPPDATA",os.path.join(home,"AppData","Local"))
    appdata=os.environ.get("APPDATA",os.path.join(home,"AppData","Roaming"))
    programdata=os.environ.get("ProgramData",r"C:\ProgramData")
    roots=[
        os.path.join(programdata,"Steam"),
        os.path.join(localappdata,"Steam"),
        os.path.join(appdata,"Steam"),
        os.path.join(home,".steam","steam"),
        os.path.join(home,".local","share","Steam"),
        os.path.join(home,".var","app","com.valvesoftware.Steam",".local","share","Steam"),
        os.path.join(home,"Library","Application Support","Steam"),
    ]
    extra=os.environ.get("SHOWDOWN_STEAM_DIRS","")
    if extra: roots += [d for d in extra.split(os.pathsep) if d]
    return list(dict.fromkeys(roots))

def scan_steam_library():
    """Legge i manifesti appmanifest_*.acf installati e le cartelle in
    libraryfolders.vdf. Restituisce solo giochi con StateFlags bit 4 (Fully
    Installed), escludendo bit 1 (uninstalled) e bit 2048 (uninstalling)."""
    manifest_paths=set()
    for root in steam_roots():
        if not os.path.isdir(root):continue
        lf=os.path.join(root,"libraryfolders.vdf")
        if os.path.isfile(lf):
            try:
                with open(lf,encoding="utf-8",errors="ignore") as f:data=parse_vdf(f.read())
            except Exception:
                data=None
            if data is not None:
                paths=[]; _vdf_collect_paths(data,paths)
                for p in paths:
                    if os.path.isdir(p):
                        manifest_paths.update(glob.glob(os.path.join(p,"steamapps","appmanifest_*.acf")))
        manifest_paths.update(glob.glob(os.path.join(root,"steamapps","appmanifest_*.acf")))
    apps=[]; seen=set()
    for fp in sorted(manifest_paths):
        try:
            with open(fp,encoding="utf-8",errors="ignore") as f:data=parse_vdf(f.read())
            if not isinstance(data,dict):continue
            state=data.get("AppState") if isinstance(data.get("AppState"),dict) else data
            appid=str(state.get("appid") or state.get("appID") or state.get("AppID") or "")
            if not appid.isdigit():continue
            if appid in seen:continue
            seen.add(appid)
            stateflags=int(str(state.get("StateFlags") or state.get("stateflags") or "0"))
            installed=bool(stateflags&4) and not bool(stateflags&(1|2048))
            if not installed:continue
            name=state.get("name") if isinstance(state.get("name"),str) else None
            if not name:name=_steam_app_name(appid)
            apps.append({"appid":appid,"name":name,"stateflags":stateflags,"installed":True,"file":os.path.basename(fp)})
        except Exception:
            continue
    apps.sort(key=lambda a:(a.get("name") or "").lower())
    dirs=[]; checked=[]
    for root in steam_roots():
        if os.path.isdir(root) and root not in checked:checked.append(root)
    return apps,checked,dirs

def _pc_specs():
    """Hardware reale letto dal sistema operativo (solo server locale, solo localhost).
    Restituisce modello CPU/GPU, RAM totale, core e disco: nessun dato di account."""
    out = {"cpuName": None, "cores": os.cpu_count() or 4, "ramGB": None,
           "gpuName": None, "freeGB": None, "totalGB": None, "os": platform.platform()}
    if sys.platform.startswith("win"):
        try:
            import winreg
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,
                                r"HARDWARE\DESCRIPTION\System\CentralProcessor\0") as k:
                out["cpuName"] = winreg.QueryValueEx(k, "ProcessorNameString")[0].strip()
        except Exception:
            pass
        try:
            import winreg
            path = r"SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}"
            with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, path) as k:
                for sub in ("0000", "0001", "0002"):
                    try:
                        with winreg.OpenKey(k, sub) as sk:
                            v = winreg.QueryValueEx(sk, "DriverDesc")[0].strip()
                            if v:
                                out["gpuName"] = v
                                break
                    except Exception:
                        continue
        except Exception:
            pass
        try:
            import ctypes
            class MEMORYSTATUSEX(ctypes.Structure):
                _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
                            ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                            ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
                            ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
                            ("ullAvailExtendedVirtual", ctypes.c_ulonglong)]
            st = MEMORYSTATUSEX()
            st.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
            if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(st)):
                out["ramGB"] = round(st.ullTotalPhys / (1024 ** 3))
        except Exception:
            pass
    if not out["cpuName"]:
        out["cpuName"] = platform.processor() or None
    if out["ramGB"] is None:
        try:
            out["ramGB"] = round(os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / (1024 ** 3))
        except Exception:
            pass
    try:
        du = shutil.disk_usage(os.environ.get("SystemDrive", "C:") + os.sep)
        out["freeGB"] = round(du.free / (1024 ** 3))
        out["totalGB"] = round(du.total / (1024 ** 3))
    except Exception:
        pass
    return out

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/local-scan":
            names, dirs, checked, appmap, installed = scan_local_library()
            body = json.dumps({"names": names, "dirs": dirs, "checked": checked, "appIds": appmap, "installed": installed}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if parsed.path == "/api/steam-scan":
            apps,checked,dirs=scan_steam_library()
            body=json.dumps({"apps":apps,"names":[a.get("name") or "" for a in apps],"installed":[a["appid"] for a in apps],"dirs":dirs,"checked":checked},ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type","application/json; charset=utf-8")
            self.send_header("Cache-Control","no-store")
            self.send_header("Content-Length",str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if parsed.path == "/api/pc-specs":
            body = json.dumps(_pc_specs(), ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if parsed.path == "/api/pcgw-req":
            qs = urllib.parse.parse_qs(parsed.query)
            title = (qs.get("title") or [""])[0].strip()[:120]
            if len(title) < 2:
                self.send_error(400, "title mancante"); return
            page = urllib.parse.quote(title.replace(" ", "_"))
            url = ("https://www.pcgamingwiki.com/w/api.php?action=query&format=json"
                   "&prop=revisions&titles=" + page + "&rvprop=content&rvslots=main&formatversion=2")
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 SHOWDOWN/1.0"})
                with urllib.request.urlopen(req, timeout=20) as resp:
                    payload = json.loads(resp.read().decode("utf-8", "ignore"))
            except Exception as e:
                self.send_error(502, f"PCGamingWiki non raggiungibile: {e}"); return
            text = ""
            for pg in ((payload.get("query") or {}).get("pages") or []):
                if pg.get("missing"):
                    continue
                revs = pg.get("revisions") or []
                if revs:
                    text = (((revs[0].get("slots") or {}).get("main") or {}).get("content")) or ""
                break
            def _block_params(blk, prefix):
                out = {}
                for key in ("CPU", "CPU2", "GPU", "GPU2", "GPU3", "RAM", "VRAM", "HD", "OS"):
                    m = re.search(r"\|\s*" + prefix + key + r"\s*=\s*([^\n|}]*)", blk)
                    v = m.group(1).strip() if m else ""
                    out[key.lower()] = re.sub(r"\{\{[^}]*\}\}", "", v).strip()
                return out
            blocks = re.findall(r"\{\{System requirements(.*?)(?=\n\}\})", text, re.S)
            chosen = None
            for blk in blocks:
                if re.search(r"\|\s*OSfamily\s*=\s*Windows", blk, re.I):
                    chosen = blk; break
            if chosen is None and blocks:
                chosen = blocks[0]
            if chosen is None:
                body = json.dumps({"found": False}).encode("utf-8")
            else:
                def _join(*vals):
                    vs = [v for v in vals if v]
                    return " / ".join(vs) if vs else None
                mn, rc = _block_params(chosen, "min"), _block_params(chosen, "rec")
                data = {"found": True,
                        "min": {"cpu": _join(mn["cpu"], mn["cpu2"]), "gpu": _join(mn["gpu"], mn["gpu2"], mn["gpu3"]),
                                "ram": mn["ram"] or None, "vram": mn["vram"] or None, "hd": mn["hd"] or None, "os": mn["os"] or None},
                        "rec": {"cpu": _join(rc["cpu"], rc["cpu2"]), "gpu": _join(rc["gpu"], rc["gpu2"], rc["gpu3"]),
                                "ram": rc["ram"] or None, "vram": rc["vram"] or None, "hd": rc["hd"] or None, "os": rc["os"] or None}}
                body = json.dumps(data, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "public, max-age=3600")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if parsed.path == "/api/epic-req":
            qs = urllib.parse.parse_qs(parsed.query)
            slug = (qs.get("slug") or [""])[0].strip().lower()
            if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug or "") or len(slug) > 120:
                self.send_error(400, "slug non valido"); return
            url = f"https://store-content-ipv4.ak.epicgames.com/api/en-US/content/products/{slug}"
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 SHOWDOWN/1.0"})
                with urllib.request.urlopen(req, timeout=15) as resp:
                    body = resp.read()
            except Exception as e:
                self.send_error(502, f"scheda Epic non raggiungibile: {e}"); return
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "public, max-age=3600")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if parsed.path == "/api/steam-search":
            qs = urllib.parse.parse_qs(parsed.query)
            term = (qs.get("term") or [""])[0].strip()[:100]
            if len(term) < 1:
                self.send_error(400, "term mancante"); return
            url = ("https://store.steampowered.com/api/storesearch/?term="
                   + urllib.parse.quote(term) + "&l=en-US&cc=US")
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 SHOWDOWN/1.0"})
                with urllib.request.urlopen(req, timeout=15) as resp:
                    body = resp.read()
            except Exception as e:
                self.send_error(502, f"ricerca Steam non raggiungibile: {e}"); return
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "public, max-age=3600")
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
