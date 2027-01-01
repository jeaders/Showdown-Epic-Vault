#!/usr/bin/env python3
"""SHOWDOWN — server locale (solo libreria standard).

Serve il sito e fa da ponte CORS verso i feed pubblici Steam/Epic:
  GET /api/steam?appid=271590        -> appdetails Steam (trailer + screenshot)
  GET /api/steam-scan                -> giochi Steam posseduti letti dalle cache locali del client
                                      loggato (manifesti installati + localconfig/librarycache:
                                      anche i non installati, come la cache del Launcher Epic v2)
  GET /api/free-games                -> gratis Epic (promo/vault) + Steam (trending free) per Free-to-play
  POST /api/steam-owned              -> libreria completa Steam via Web API ufficiale
Uso:  python3 server.py [porta]     (default 8765)
Poi apri http://127.0.0.1:8765/
Nessun dato dell'utente lascia il PC: le uniche richieste esterne sono
pubbliche (feed Steam/Epic) oppure la Web API Steam inviata dall'utente per
leggere la sua libreria, senza salvare la chiave su disco."""
import sys, os, glob, json, html, re, time, struct, gzip, threading, urllib.request, urllib.parse, urllib.error, platform, shutil
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

# Cache dei nomi Steam (popolata in parallelo da piu' richieste): protetta da lock
# perche' il server e' multi-thread (ThreadingHTTPServer).
_batch_name_cache = {}
_batch_name_lock = threading.Lock()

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
    tokens=[]
    for m in re.finditer(r'"((?:[^"\\]|\\.)*)"|\{|\}', text or ""):
        tokens.append(m.group(1).replace('\\"', '"') if m.group(0).startswith('"') else m.group(0))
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

def steam_roots():
    home=os.path.expanduser("~")
    localappdata=os.environ.get("LOCALAPPDATA",os.path.join(home,"AppData","Local"))
    appdata=os.environ.get("APPDATA",os.path.join(home,"AppData","Roaming"))
    programdata=os.environ.get("ProgramData",r"C:\ProgramData")
    roots=[
        r"C:\Program Files (x86)\Steam",
        r"C:\Program Files\Steam",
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

STEAM_SKIP_APPIDS = {
    "228980",   # Steamworks Common Redistributables
    "7",        # Steam Client
    "760",      # Steam Screenshots
    "764",      # Steam Cloud - User Logs
    "770",      # Steam Cloud - Internal
    "1007",     # Steamworks SDK Redistributable
    "413080",   # Steam Controller Configs - Desktop
    "443510",   # Guide Button Chord
}
STEAM_NON_GAME_TYPES = {
    "tool", "config", "dlc", "demo", "beta", "application",
    "music", "video", "series", "episode", "comic", "hardware", "mod",
}
STEAMID64_BASE = 76561197960265728

def _steam_login_account(roots):
    """(steamid64, accountid32) dell'account marcato MostRecent in
    config/loginusers.vdf, come scritto dal client Steam dopo il login.
    Nessuna password/token viene letto: solo l'id pubblico dell'account."""
    for root in roots:
        fp = os.path.join(root, "config", "loginusers.vdf")
        if not os.path.isfile(fp):
            continue
        try:
            with open(fp, encoding="utf-8", errors="ignore") as f:
                data = parse_vdf(f.read())
        except Exception:
            continue
        users = data.get("users") if isinstance(data, dict) else None
        if not isinstance(users, dict):
            continue
        best = None
        for sid, info in users.items():
            if not (isinstance(sid, str) and sid.isdigit() and isinstance(info, dict)):
                continue
            rank = (1 if str(info.get("MostRecent") or "") == "1" else 0,
                    int(str(info.get("Timestamp") or "0")) if str(info.get("Timestamp") or "0").isdigit() else 0)
            if best is None or rank > best[0]:
                best = (rank, sid)
        if best:
            sid = best[1]
            return sid, str(int(sid) - STEAMID64_BASE)
    return None, None

def _localconfig_appids(path):
    """AppID elencati in userdata/<id>/config/localconfig.vdf (sezione apps):
    il client loggato ci tiene lo stato locale di TUTTA la sua libreria,
    giochi installati o no. E' l'equivalente Steam della cache
    library-cache.json del Launcher Epic v2."""
    out = set()
    try:
        with open(path, encoding="utf-8", errors="ignore") as f:
            data = parse_vdf(f.read())
    except Exception:
        return out
    def walk(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k == "apps" and isinstance(v, dict) and v and all(str(kk).isdigit() for kk in v):
                    out.update(str(kk) for kk in v)
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(data)
    return out

def _steam_names_batch(appids):
    """Nomi via appdetails pubblico (una richiesta per AppID, in parallelo:
    l'endpoint con piu' AppID insieme risponde 400), memorizzati in cache per
    la vita del server. Restituisce solo i nomi trovati."""
    with _batch_name_lock:
        missing = [a for a in appids if a not in _batch_name_cache]
    def fetch_one(aid):
        try:
            url = ("https://store.steampowered.com/api/appdetails?appids=" + aid
                   + "&filters=basic&cc=US&l=english")
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 SHOWDOWN/1.0"})
            with urllib.request.urlopen(req, timeout=15) as resp:
                raw = resp.read()
            if raw[:2] == b"\x1f\x8b":  # Steam risponde gzip anche senza Accept-Encoding
                raw = gzip.decompress(raw)
            payload = json.loads(raw.decode("utf-8", "ignore"))
            entry = payload.get(aid) or {}
            if isinstance(entry, dict) and entry.get("success"):
                name = (entry.get("data") or {}).get("name")
                if isinstance(name, str) and name.strip():
                    return aid, name.strip()
        except Exception:
            return aid, None
        return aid, None
    if missing:
        try:
            from concurrent.futures import ThreadPoolExecutor
            with ThreadPoolExecutor(max_workers=8) as ex:
                found = [(aid, name) for aid, name in ex.map(fetch_one, missing) if name]
        except Exception:
            found = [(aid, name) for aid, name in (fetch_one(a) for a in missing) if name]
        with _batch_name_lock:
            _batch_name_cache.update(found)
    with _batch_name_lock:
        return {a: _batch_name_cache[a] for a in appids if a in _batch_name_cache}


def _kv_strtable_parse(data, pos, strs):
    """Parser KV binario per gli shard moderni appcache/appinfo/appinfo_*.vdf
    (magic *DV\\x07 con tabella stringhe per le chiavi)."""
    out = {}
    n = len(data)
    while pos < n:
        t = data[pos]
        pos += 1
        if t == 8:
            return out, pos
        if pos + 4 > n:
            break
        ki = struct.unpack_from("<I", data, pos)[0]
        pos += 4
        key = strs[ki] if ki < len(strs) else None
        if t == 0:
            val, pos = _kv_strtable_parse(data, pos, strs)
        elif t == 1:
            end = data.find(b"\x00", pos)
            if end < 0:
                break
            val = data[pos:end].decode("utf-8", "ignore")
            pos = end + 1
        elif t == 2:
            if pos + 4 > n:
                break
            val = struct.unpack_from("<i", data, pos)[0]
            pos += 4
        elif t == 3:
            if pos + 4 > n:
                break
            val = struct.unpack_from("<f", data, pos)[0]
            pos += 4
        elif t == 7:
            if pos + 8 > n:
                break
            val = struct.unpack_from("<Q", data, pos)[0]
            pos += 8
        elif t == 10:
            if pos + 8 > n:
                break
            val = struct.unpack_from("<q", data, pos)[0]
            pos += 8
        else:
            break
        if key is not None:
            out[key] = val
    return out, pos


def _appinfo_shard_names_types(appinfo_dir, wanted=None):
    """Legge nomi e tipi dagli shard moderni appcache/appinfo/appinfo_*.vdf."""
    out = {}
    if not os.path.isdir(appinfo_dir):
        return out
    for fp in sorted(glob.glob(os.path.join(appinfo_dir, "appinfo_*.vdf"))):
        try:
            data = open(fp, "rb").read()
            if len(data) < 44 or data[:4] != b"*DV\x07":
                continue
            _magic, _univ, _bucket, _ver, ec, entries_bytes, str_cnt, str_bytes, _kv_bytes = struct.unpack_from("<9I", data, 0)
            str_start = 44 + entries_bytes
            kv_base = str_start + str_bytes
            if kv_base > len(data) or ec <= 0 or ec > 10000:
                continue
            pos = str_start
            strs = []
            for _ in range(str_cnt):
                end = data.find(b"\x00", pos)
                if end < 0:
                    break
                strs.append(data[pos:end].decode("utf-8", "ignore"))
                pos = end + 1
            cur = kv_base
            for _ in range(ec):
                kv_pos = cur + 20  # hash SHA-1 di 20 byte prima del blocco KV
                if kv_pos >= len(data) or data[kv_pos] != 0:
                    break
                kv, end_pos = _kv_strtable_parse(data, kv_pos, strs)
                ai = kv.get("appinfo") if isinstance(kv, dict) else None
                if isinstance(ai, dict) and ai.get("appid") is not None:
                    aid = str(ai["appid"])
                    if wanted is None or aid in wanted:
                        c = ai.get("common") or {}
                        name = c.get("name")
                        typ = c.get("type")
                        if name or typ:
                            out[aid] = {
                                "name": str(name).strip() if name else None,
                                "type": str(typ).strip() if typ else None,
                            }
                cur = end_pos
        except Exception:
            continue
    return out


def _appinfo_names_types(path, wanted):
    """Nomi e tipi (game/demo/tool/dlc...) degli AppID richiesti, letti in
    sequenza dal KV binario di appcache/appinfo.vdf del client locale:
    nella voce di ogni app il blocco common contiene name (e subito dopo
    di solito type), preceduto dall'int32 'appid'. Restituisce
    {appid: {"name":..., "type":...}} solo per gli AppID in wanted."""
    out = {}
    if not wanted:
        return out
    try:
        if os.path.getsize(path) > 400_000_000:
            return out
        with open(path, "rb") as f:
            data = f.read()
    except Exception:
        return out
    token_re = re.compile(
        rb"\x02appid\x00(....)"
        rb"|\x01common\x00\x01name\x00([^\x00]+)\x00(?:\x01type\x00([^\x00]+)\x00)?"
        rb"|\x01type\x00([^\x00]+)\x00", re.S)
    current = None
    last_name_appid = None
    last_name_end = -1
    for m in token_re.finditer(data):
        if m.group(1) is not None:
            current = str(struct.unpack("<I", m.group(1))[0])
            last_name_appid = None
        elif m.group(2) is not None:
            if current in wanted and current not in out:
                name = m.group(2).decode("utf-8", "ignore").strip()
                if name:
                    typ = m.group(3).decode("utf-8", "ignore").strip() if m.group(3) else None
                    out[current] = {"name": name, "type": typ or None}
                    last_name_appid = current
                    last_name_end = m.end()
        elif m.group(4) is not None:
            # type subito dopo il name dell'app corrente (stesso blocco common)
            if last_name_appid and last_name_appid == current and m.start() - last_name_end < 512:
                entry = out.get(current)
                if entry and not entry.get("type"):
                    entry["type"] = m.group(4).decode("utf-8", "ignore").strip() or None
    return out

def scan_steam_library(resolve_names=True):
    """Legge la libreria Steam posseduta dalle cache locali del client loggato,
    SENZA chiave API e senza password — come la scansione Epic v2:
      * manifesti appmanifest_*.acf (StateFlags bit 4 = installato);
      * userdata/<account>/config/localconfig.vdf sezione apps (tutta la
        libreria dell'account loggato, anche mai installata su questo PC);
      * appcache/librarycache/<appid>/ (locandine precaricate per i posseduti);
      * appcache/stats/UserGameStats_<account>_<appid>.bin.
    I nomi mancanti vengono completati in blocco dallo store pubblico.
    Restituisce (apps, cartelle esistenti, [], meta): ogni app ha
    appid/name/installed/sources."""
    roots = steam_roots()
    _, account32 = _steam_login_account(roots)
    by_id = {}
    def note(appid, source, name=None, installed=False, stateflags=0, file=None, size_gb=None):
        appid = str(appid or "")
        if not appid.isdigit() or appid in STEAM_SKIP_APPIDS:
            return
        a = by_id.get(appid)
        if a is None:
            a = {"appid": appid, "name": None, "stateflags": 0, "installed": False,
                 "sources": [], "file": None, "sizeGB": None, "type": None}
            by_id[appid] = a
        if source not in a["sources"]:
            a["sources"].append(source)
        if name and not a["name"]:
            a["name"] = name
        if installed:
            a["installed"] = True
            a["stateflags"] = stateflags
        if file and not a["file"]:
            a["file"] = file
        if size_gb and not a.get("sizeGB"):
            a["sizeGB"] = size_gb
    # 1) manifesti: installati (e quelli solo scaricati/rimossi di recente)
    manifest_paths = set()
    for root in roots:
        if not os.path.isdir(root):
            continue
        lf_cands = (
            os.path.join(root, "steamapps", "libraryfolders.vdf"),
            os.path.join(root, "libraryfolders.vdf"),
        )
        for lf in lf_cands:
            if not os.path.isfile(lf):
                continue
            try:
                with open(lf, encoding="utf-8", errors="ignore") as f:
                    data = parse_vdf(f.read())
            except Exception:
                data = None
            if data is not None:
                paths = []
                _vdf_collect_paths(data, paths)
                for p in paths:
                    if os.path.isdir(p):
                        manifest_paths.update(glob.glob(os.path.join(p, "steamapps", "appmanifest_*.acf")))
        manifest_paths.update(glob.glob(os.path.join(root, "steamapps", "appmanifest_*.acf")))
    for fp in sorted(manifest_paths):
        try:
            with open(fp, encoding="utf-8", errors="ignore") as f:
                data = parse_vdf(f.read())
            if not isinstance(data, dict):
                continue
            state = data.get("AppState") if isinstance(data.get("AppState"), dict) else data
            appid = str(state.get("appid") or state.get("appID") or state.get("AppID") or "")
            if not appid.isdigit():
                continue
            stateflags = int(str(state.get("StateFlags") or state.get("stateflags") or "0"))
            installed = bool(stateflags & 4) and not bool(stateflags & (1 | 2048))
            name = state.get("name") if isinstance(state.get("name"), str) else None
            raw_size = str(state.get("SizeOnDisk") or state.get("sizeOnDisk") or "")
            size_gb = round(int(raw_size) / 1e9, 1) if raw_size.isdigit() and int(raw_size) > 0 else None
            note(appid, "manifest", name=name, installed=installed,
                 stateflags=stateflags, file=os.path.basename(fp), size_gb=size_gb)
        except Exception:
            continue
    # 2) localconfig dell'account loggato (+ fallback: tutti gli userdata)
    for root in roots:
        if not os.path.isdir(root):
            continue
        ud = os.path.join(root, "userdata")
        if not os.path.isdir(ud):
            continue
        accounts = [account32] if account32 else sorted(
            (d for d in os.listdir(ud) if d.isdigit() and os.path.isdir(os.path.join(ud, d))),
            reverse=True)
        for acc in accounts:
            if not acc:
                continue
            for appid in _localconfig_appids(os.path.join(ud, acc, "config", "localconfig.vdf")):
                note(appid, "localconfig")
    # 3) librarycache: una cartella per appid posseduto di cui il client ha scaricato le locandine
    for root in roots:
        for cand in (os.path.join(root, "appcache", "librarycache"),
                     os.path.join(root, "Steam", "appcache", "librarycache")):
            if not os.path.isdir(cand):
                continue
            try:
                entries = os.listdir(cand)
            except Exception:
                continue
            for d in entries:
                if not d.isdigit():
                    continue
                sub = os.path.join(cand, d)
                try:
                    if os.path.isdir(sub) and any(os.path.isfile(os.path.join(sub, f)) for f in os.listdir(sub)[:5]):
                        note(d, "librarycache")
                except Exception:
                    continue
    # 4) statistiche utente: UserGameStats_<account>_<appid>.bin
    for root in roots:
        for fp in glob.glob(os.path.join(root, "appcache", "stats", "UserGameStats_*.bin")):
            parts = os.path.basename(fp)[:-4].split("_")
            if parts and parts[-1].isdigit():
                if account32 and len(parts) >= 3 and parts[-2] != account32:
                    continue
                note(parts[-1], "stats")
    # nomi per gli AppID senza titolo dai manifesti (saltati nella scansione
    # leggera automatica all'avvio: li risolve la scansione manuale completa)
    if resolve_names:
        wanted = set(by_id.keys())
        for root in roots:
            # Formato legacy: singolo appcache/appinfo.vdf
            for cand in (os.path.join(root, "appcache", "appinfo.vdf"),
                         os.path.join(root, "Steam", "appcache", "appinfo.vdf")):
                if os.path.isfile(cand):
                    for aid, info in _appinfo_names_types(cand, wanted).items():
                        if aid in by_id:
                            if info.get("name") and not by_id[aid].get("name"):
                                by_id[aid]["name"] = info["name"]
                            if info.get("type") and not by_id[aid].get("type"):
                                by_id[aid]["type"] = info["type"]
            # Formato moderno Steam: shard appcache/appinfo/appinfo_*.vdf
            for shard_dir in (os.path.join(root, "appcache", "appinfo"),
                              os.path.join(root, "Steam", "appcache", "appinfo")):
                if os.path.isdir(shard_dir):
                    for aid, info in _appinfo_shard_names_types(shard_dir, wanted).items():
                        if aid in by_id:
                            if info.get("name") and not by_id[aid].get("name"):
                                by_id[aid]["name"] = info["name"]
                            if info.get("type") and not by_id[aid].get("type"):
                                by_id[aid]["type"] = info["type"]
        # Scarta voci che appinfo identifica come non-giochi (Tool/Config/DLC/Demo/Beta...)
        # a meno che non siano installate tramite manifesto .acf.
        # Scarta anche le voci solo-librarycache senza tipo "game" verificato:
        # Steam scarica locandine anche per tool, config, runtime e pagine sfogliate.
        filtered_out = []
        for aid, v in list(by_id.items()):
            typ = (v.get("type") or "").strip().lower()
            only_lc = (v.get("sources") == ["librarycache"])
            if not v.get("installed") and typ in STEAM_NON_GAME_TYPES:
                filtered_out.append(aid)
                continue
            if only_lc and typ != "game":
                filtered_out.append(aid)
                continue
        for aid in filtered_out:
            by_id.pop(aid, None)
    unnamed = [a for a, v in by_id.items() if not v["name"]] if resolve_names else []
    if unnamed:
        for aid, nm in _steam_names_batch(unnamed).items():
            by_id[aid]["name"] = nm
    for v in by_id.values():
        v["probable"] = (v.get("sources") == ["librarycache"])
    apps = sorted(by_id.values(), key=lambda a: (a.get("name") or "~").lower())
    meta = {"owned": len(apps),
            "installed": sum(1 for a in apps if a["installed"]),
            "installedGB": round(sum(a.get("sizeGB") or 0 for a in apps if a["installed"]), 1),
            "unnamed": sum(1 for a in apps if not a["name"]),
            "types": {},
            "sources": {}}
    for a in apps:
        for s in a["sources"]:
            meta["sources"][s] = meta["sources"].get(s, 0) + 1
        if a.get("type"):
            meta["types"][a["type"]] = meta["types"].get(a["type"], 0) + 1
    checked = []
    for root in roots:
        if os.path.isdir(root) and root not in checked:
            checked.append(root)
    return apps, checked, [], meta

STEAM_FREETOP_URL = "https://store.steampowered.com/freetop/?l=english&cc=US"
STEAM_FREE_SPECIALS_URL = ("https://store.steampowered.com/search/results/?query&maxprice=free"
                           "&specials=1&category1=998&infinite=1&count=25&cc=US&l=english")
STEAM_F2P_TOP_URL = ("https://store.steampowered.com/search/results/?query&maxprice=free"
                     "&category1=998&filter=topsellers&infinite=1&count=50&cc=US&l=english")
EPIC_PROMOTIONS_URL = ("https://store-site-backend-static.ak.epicgames.com/"
                       "freeGamesPromotions?locale=en-US&country=US&allowCountries=US")
EPIC_GRAPHQL_URL = "https://store.epicgames.com/graphql"
FREE_TTL = 20 * 60
_free_cache = {"at": 0, "data": None}

def _fetch_public(url, timeout=20):
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept": "text/html,application/json;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,it;q=0.8",
    })
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    return raw.decode("utf-8", "replace")

def parse_steam_free_page(doc):
    """Tab 'Trending Free' di Steam: appid, titolo, data di uscita, prezzo Free.
    Le demo sono marcate (demo=True): il frontend le nasconde di default."""
    start = doc.find('id="tab_trendingfree_content"')
    if start < 0:
        return []
    nxt = doc.find('id="tab_', start + 30)
    seg = doc[start:nxt if nxt > start else start + 1200000]
    rows, seen = [], set()
    for m in re.finditer(r'data-ds-appid="(\d+)"', seg):
        appid = m.group(1)
        if appid in seen:
            continue
        a = seg.rfind("<a ", 0, m.start())
        b = seg.find("</a>", m.start())
        blk = seg[a:b] if a >= 0 else seg[m.start():m.start() + 30000]
        if not re.search(r'class="discount_final_price free"', blk, re.I):
            continue
        tm = re.search(r'class="tab_item_title">(.*?)</div>', blk, re.S)
        if not tm:
            continue
        title = html.unescape(re.sub(r"<[^>]+>", "", tm.group(1))).strip()
        if len(title) < 2:
            continue
        im = re.search(r'data-delayed-image="([^"]+)"', blk)
        image = html.unescape(im.group(1)) if im else ""
        rl = re.search(r"Released:\s*([^<]+)", blk)
        released = html.unescape(rl.group(1)).strip() if rl else ""
        seen.add(appid)
        rows.append({
            "store": "Steam",
            "title": title,
            "appid": int(appid),
            "url": "https://store.steampowered.com/app/" + appid + "/",
            "image": image or None,
            "released": released or None,
            "demo": bool(re.search(r"\bDemo\b", title, re.I)),
        })
        if len(rows) >= 40:
            break
    return rows

def _flatten_epic_offers(groups):
    out = []
    for g in groups or []:
        if not isinstance(g, dict):
            continue
        for sub in g.get("promotionalOffers") or []:
            if isinstance(sub, dict):
                out.append(sub)
    return out

def _iso_ts(value):
    try:
        from datetime import datetime
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).timestamp()
    except Exception:
        return None

def parse_epic_free_payload(payload):
    try:
        elements = ((payload.get("data") or {}).get("Catalog") or {}).get("searchStore", {}).get("elements") or []
    except Exception:
        return []
    now = time.time()
    out = []
    for e in elements:
        if not isinstance(e, dict):
            continue
        promos = e.get("promotions") or {}
        offers = _flatten_epic_offers(promos.get("promotionalOffers")) + \
                 _flatten_epic_offers(promos.get("upcomingPromotionalOffers"))
        free_offers = [o for o in offers
                       if ((o.get("discountSetting") or {}).get("discountPercentage") == 0)]
        if not free_offers:
            continue
        o = free_offers[0]
        start = _iso_ts(o.get("startDate"))
        end = _iso_ts(o.get("endDate"))
        status = "free-now" if (start is not None and end is not None and start <= now <= end) else "upcoming"
        slug = e.get("productSlug")
        if not slug:
            mappings = ((e.get("catalogNs") or {}).get("mappings") or [])
            if mappings and isinstance(mappings[0], dict):
                slug = mappings[0].get("pageSlug")
        images = e.get("keyImages") or []
        image = None
        for want in ("OfferImageWide", "DieselStoreFrontWide", "OfferImageTall"):
            image = next((i.get("url") for i in images
                          if isinstance(i, dict) and i.get("type") == want), None)
            if image:
                break
        out.append({
            "store": "Epic",
            "title": e.get("title") or "Gioco Epic",
            "appid": None,
            "slug": slug or None,
            "url": ("https://store.epicgames.com/p/" + slug) if slug else None,
            "image": image,
            "freeFrom": o.get("startDate"),
            "freeUntil": o.get("endDate"),
            "status": status,
            "codeRedemption": bool(e.get("isCodeRedemptionOnly")),
            "note": "Vault / codice" if e.get("isCodeRedemptionOnly") else "Gratis in promo",
        })
    out.sort(key=lambda x: (0 if x.get("status") == "free-now" else 1, str(x.get("freeUntil") or "")))
    return out[:24]

def _steam_release_ts(value):
    """Data di uscita Steam ('29 Dec, 2026') -> timestamp; None se non leggibile."""
    if not value:
        return None
    from datetime import datetime
    for fmt in ("%d %b, %Y", "%b %d, %Y", "%d %b %Y", "%b %Y"):
        try:
            return datetime.strptime(str(value).strip(), fmt).timestamp()
        except Exception:
            continue
    return None

def parse_steam_search_free(results_html, note="Free-to-play Steam", status="f2p", limit=50):
    """Estrae giochi gratuiti veri (category1=998, niente demo) dal JSON HTML
    di store.steampowered.com/search/results/?infinite=1."""
    rows, seen = [], set()
    for m in re.finditer(r'data-ds-appid="(\d+)"', results_html or ""):
        appid = m.group(1)
        if appid in seen:
            continue
        a = results_html.rfind("<a ", 0, m.start())
        b = results_html.find("</a>", m.start())
        blk = results_html[a:b] if a >= 0 else results_html[m.start():m.start() + 4000]
        tm = re.search(r'<span class="title">(.*?)</span>', blk, re.S)
        if not tm:
            continue
        title = html.unescape(re.sub(r"<[^>]+>", "", tm.group(1))).strip()
        if len(title) < 2:
            continue
        im = re.search(r'<img[^>]+src="([^"]+)"', blk)
        image = html.unescape(im.group(1)) if im else ""
        if image:
            image = image.replace("/capsule_sm_120.jpg", "/capsule_616x353.jpg")
        rl = re.search(r'search_released[^>]*>\s*([^<]+?)\s*<', blk)
        released = html.unescape(rl.group(1)).strip() if rl else ""
        seen.add(appid)
        rows.append({
            "store": "Steam",
            "title": title,
            "appid": int(appid),
            "url": "https://store.steampowered.com/app/" + appid + "/",
            "image": image or None,
            "released": released or None,
            "demo": bool(re.search(r"\bDemo\b", title, re.I)),
            "status": status,
            "note": note,
        })
        if len(rows) >= limit:
            break
    return rows


def parse_epic_f2p_payload(payload, limit=40):
    """Estrae giochi base Free-to-Play (tag 1299, discountPrice == 0) dal
    GraphQL pubblico dell'Epic Games Store."""
    try:
        els = (((payload.get("data") or {}).get("Catalog") or {}).get("searchStore") or {}).get("elements") or []
    except Exception:
        return []
    out, seen = [], set()
    for e in els:
        if not isinstance(e, dict):
            continue
        price = ((e.get("price") or {}).get("totalPrice") or {})
        if price.get("discountPrice") != 0:
            continue
        title = str(e.get("title") or "").strip()
        if len(title) < 2:
            continue
        slug = e.get("productSlug")
        if not slug:
            mappings = ((e.get("catalogNs") or {}).get("mappings") or [])
            if mappings and isinstance(mappings[0], dict):
                slug = mappings[0].get("pageSlug")
        if not slug:
            slug = e.get("urlSlug")
        key = str(slug or title).strip().lower()
        if key in seen:
            continue
        seen.add(key)
        images = e.get("keyImages") or []
        image = None
        for want in ("OfferImageWide", "DieselStoreFrontWide", "OfferImageTall", "Thumbnail"):
            image = next((i.get("url") for i in images
                          if isinstance(i, dict) and i.get("type") == want), None)
            if image:
                break
        eff = str(e.get("effectiveDate") or "")
        released = eff[:10] if len(eff) >= 10 else None
        out.append({
            "store": "Epic",
            "title": title,
            "appid": None,
            "slug": slug or None,
            "url": ("https://store.epicgames.com/p/" + slug) if slug else "https://store.epicgames.com/free-games",
            "image": image,
            "released": released,
            "demo": bool(re.search(r"\bDemo\b", title, re.I)),
            "status": "f2p",
            "codeRedemption": False,
            "note": "Free-to-play Epic",
        })
        if len(out) >= limit:
            break
    return out


def fetch_epic_f2p_games(timeout=10, limit=40):
    q = {
        "query": """query searchStoreQuery($count: Int) {
          Catalog {
            searchStore(category: "games/edition/base", tag: "1299", count: $count, sortBy: "effectiveDate", sortDir: "DESC", locale: "en-US", country: "US") {
              elements {
                title productSlug urlSlug effectiveDate
                keyImages { type url }
                catalogNs { mappings(pageType: "productHome") { pageSlug } }
                price(country: "US") { totalPrice { originalPrice discountPrice } }
              }
            }
          }
        }""",
        "variables": {"count": 80},
    }
    req = urllib.request.Request(
        EPIC_GRAPHQL_URL,
        data=json.dumps(q).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    return parse_epic_f2p_payload(json.loads(raw.decode("utf-8", "replace")), limit=limit)


def get_free_games(force=False):
    """Feed gratuiti Steam + Epic per la striscia 'Gratis ora' nella sezione
    Free-to-play, con cache locale di 20 minuti. Fonti indipendenti:
      * Steam giveaways 100% off (maxprice=free&specials=1, category1=998)
      * Steam top Free-to-Play (category1=998&filter=topsellers, niente demo)
      * Steam Trending Free (freetop, include demo marcate demo=True)
      * Epic freeGamesPromotions (gratis ora e in arrivo)."""
    now = time.time()
    if not force and _free_cache["data"] and now - _free_cache["at"] < FREE_TTL:
        return _free_cache["data"]
    steam, steam_seen, steam_errs = [], set(), []
    def _add_steam(items):
        for it in items:
            aid = str(it.get("appid") or "")
            if not aid or aid in steam_seen:
                continue
            steam_seen.add(aid)
            steam.append(it)
    try:
        j = json.loads(_fetch_public(STEAM_FREE_SPECIALS_URL))
        _add_steam(parse_steam_search_free(j.get("results_html") or "",
                                           note="Gratis a tempo (100% off)", status="free-now", limit=25))
    except Exception as e:
        steam_errs.append("specials: " + str(e))
    try:
        j = json.loads(_fetch_public(STEAM_F2P_TOP_URL))
        _add_steam(parse_steam_search_free(j.get("results_html") or "",
                                           note="Free-to-play popolare", status="f2p", limit=50))
    except Exception as e:
        steam_errs.append("top: " + str(e))
    try:
        tf = parse_steam_free_page(_fetch_public(STEAM_FREETOP_URL))
        tf.sort(key=lambda g: _steam_release_ts(g.get("released")) or 0, reverse=True)
        _add_steam(tf)
    except Exception as e:
        steam_errs.append("trending: " + str(e))
    steam_err = "; ".join(steam_errs) if steam_errs and not steam else None
    epic, epic_seen, epic_errs = [], set(), []
    def _add_epic(items):
        for it in items:
            key = str(it.get("slug") or it.get("title") or "").strip().lower()
            if not key or key in epic_seen:
                continue
            epic_seen.add(key)
            epic.append(it)
    try:
        _add_epic(parse_epic_free_payload(json.loads(_fetch_public(EPIC_PROMOTIONS_URL))))
    except Exception as e:
        epic_errs.append("promos: " + str(e))
    try:
        _add_epic(fetch_epic_f2p_games(limit=40))
    except Exception as e:
        epic_errs.append("f2p: " + str(e))
    epic_err = "; ".join(epic_errs) if epic_errs and not epic else None
    data = {
        "ok": bool(steam or epic),
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "steam": {"ok": bool(steam), "count": len(steam), "error": steam_err, "games": steam},
        "epic": {"ok": bool(epic), "count": len(epic), "error": epic_err, "games": epic},
        "games": steam + epic,
        "errors": [x for x in (steam_err and "Steam: " + steam_err, epic_err and "Epic: " + epic_err) if x],
    }
    _free_cache.update(at=now, data=data)
    return data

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
            lite = (urllib.parse.parse_qs(parsed.query).get("lite") or [""])[0] == "1"
            apps,checked,dirs,meta=scan_steam_library(resolve_names=not lite)
            body=json.dumps({"apps":apps,"names":[a.get("name") or "" for a in apps if a.get("name")],"installed":[a["appid"] for a in apps if a.get("installed")],"appIds":{a["name"]:a["appid"] for a in apps if a.get("name")},"dirs":dirs,"checked":checked,"meta":meta},ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type","application/json; charset=utf-8")
            self.send_header("Cache-Control","no-store")
            self.send_header("Content-Length",str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if parsed.path == "/api/free-games":
            qs = urllib.parse.parse_qs(parsed.query)
            data = get_free_games(force=(qs.get("refresh") or [""])[0] == "1")
            body = json.dumps(data, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "public, max-age=300")
            self.send_header("Content-Length", str(len(body)))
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
        if parsed.path == "/api/steam-cover":
            qs = urllib.parse.parse_qs(parsed.query)
            appid = (qs.get("appid") or [""])[0].strip()
            if not appid.isdigit():
                self.send_error(400, "appid non valido"); return
            for root in steam_roots():
                for base in (os.path.join(root, "appcache", "librarycache", appid),
                             os.path.join(root, "Steam", "appcache", "librarycache", appid)):
                    if not os.path.isdir(base):
                        continue
                    for fname in ("library_600x900.jpg", "library_capsule.jpg", "header.jpg"):
                        fp = os.path.join(base, fname)
                        if os.path.isfile(fp) and os.path.getsize(fp) > 500:
                            try:
                                with open(fp, "rb") as f:
                                    body = f.read()
                                self.send_response(200)
                                self.send_header("Content-Type", "image/jpeg")
                                self.send_header("Cache-Control", "public, max-age=86400")
                                self.send_header("Content-Length", str(len(body)))
                                self.end_headers()
                                self.wfile.write(body)
                                return
                            except Exception:
                                break
            self.send_response(404)
            self.send_header("Cache-Control", "public, max-age=3600")
            self.send_header("Content-Length", "0")
            self.end_headers()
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
                with urllib.request.urlopen(req, timeout=8) as resp:
                    payload = json.loads(resp.read().decode("utf-8", "ignore"))
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    self._json_error(429, "PCGamingWiki rate limit (429)")
                    return
                self.send_error(502, f"PCGamingWiki non raggiungibile: {e}"); return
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
                with urllib.request.urlopen(req, timeout=10) as resp:
                    body = resp.read()
                if body[:2] == b"\x1f\x8b":
                    body = gzip.decompress(body)
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    self.send_response(404)
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                    self.send_header("Cache-Control", "public, max-age=3600")
                    body = b'{"ok":false,"notFound":true}'
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return
                self.send_error(502, f"scheda Epic non raggiungibile: {e}"); return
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
                   + urllib.parse.quote(term) + "&l=english&cc=US")
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 SHOWDOWN/1.0"})
                with urllib.request.urlopen(req, timeout=8) as resp:
                    body = resp.read()
                if body[:2] == b"\x1f\x8b":
                    body = gzip.decompress(body)
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    self._json_error(429, "Steam rate limit (429)")
                    return
                self.send_error(502, f"ricerca Steam non raggiungibile: {e}"); return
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
            def _fetch_appdetails(cc, lang):
                u = f"https://store.steampowered.com/api/appdetails?appids={appid}&cc={cc}&l={lang}"
                rq = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 SHOWDOWN/1.0"})
                with urllib.request.urlopen(rq, timeout=8) as rp:
                    raw = rp.read()
                if raw[:2] == b"\x1f\x8b":
                    raw = gzip.decompress(raw)
                return raw
            try:
                body = _fetch_appdetails("IT", "italian")
                try:
                    j = json.loads(body.decode("utf-8", "ignore"))
                    entry = j.get(appid) or {}
                    data = entry.get("data") if entry.get("success") else None
                    pr = (data or {}).get("pc_requirements") or {}
                    has_min = isinstance(pr, dict) and bool(pr.get("minimum"))
                    if not data or not has_min:
                        body_us = _fetch_appdetails("US", "english")
                        j_us = json.loads(body_us.decode("utf-8", "ignore"))
                        entry_us = j_us.get(appid) or {}
                        if entry_us.get("success") and entry_us.get("data"):
                            body = body_us
                except Exception:
                    pass
            except urllib.error.HTTPError as e:
                if e.code == 429:
                    self._json_error(429, "Steam rate limit (429)")
                    return
                self.send_error(502, f"feed Steam non raggiungibile: {e}"); return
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

    def _json_error(self, status, message):
        body = json.dumps({"ok": False, "error": message}, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path != "/api/steam-owned":
            self._json_error(404, "Non trovato")
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > 8192:
            self._json_error(400, "Body JSON obbligatorio (max 8 KB)")
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
        except Exception:
            self._json_error(400, "JSON non valido")
            return
        steamid = str(payload.get("steamid") or "").strip()
        key = str(payload.get("api_key") or payload.get("key") or "").strip()
        if not (steamid.isdigit() and len(steamid) == 17) or not key:
            self._json_error(400, "Servono SteamID64 (17 numeri) e Steam Web API Key")
            return
        url = ("https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key="
               + urllib.parse.quote(key, safe="") + "&steamid=" + steamid
               + "&include_appinfo=true&include_played_free_games=true&format=json")
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 SHOWDOWN/1.0"})
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = json.loads(resp.read().decode("utf-8", "ignore"))
        except Exception:
            self._json_error(502, "Steam API non raggiungibile o chiave non valida")
            return
        games = []
        for g in ((data.get("response") or {}).get("games") or []):
            if not isinstance(g, dict):
                continue
            try:
                appid = int(g.get("appid"))
            except Exception:
                continue
            name = str(g.get("name") or "").strip()
            if not name:
                continue
            games.append({"appid": appid, "name": name[:120],
                          "playtime_forever": int(g.get("playtime_forever") or 0)})
        body = json.dumps({"ok": True, "count": len(games), "games": games,
                           "hint": ("" if games else "Nessun gioco restituito: controlla la chiave, lo SteamID64 "
                                   "e che il profilo/ i dettagli dei giochi siano pubblici.")},
                          ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, fmt, *args):
        sys.stderr.write("[showdown] %s\n" % (fmt % args))

if __name__ == "__main__":
    if len(sys.argv) > 1:
        try:
            port = int(sys.argv[1])
        except ValueError:
            sys.stderr.write(f"Porta non valida: {sys.argv[1]!r} (usa un numero, es. 8765)\n")
            raise SystemExit(2)
    else:
        port = 8765
    try:
        server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    except OSError as e:
        sys.stderr.write(f"Impossibile aprire la porta {port}: {e}\n"
                         f"Forse e' gia' in uso? Prova con un'altra: python3 server.py {port + 1}\n")
        raise SystemExit(1)
    print(f"SHOWDOWN in ascolto su http://127.0.0.1:{port}/app.html  (Ctrl+C per fermare)")
    # Auto-aggiornamento in background dei giochi gratis Steam + Epic a ogni avvio
    def _warmup_free():
        try:
            d = get_free_games(force=True)
            sys.stderr.write(f"[showdown] feed gratis aggiornato: {d['epic']['count']} Epic, {d['steam']['count']} Steam\n")
        except Exception as e:
            sys.stderr.write(f"[showdown] feed gratis non disponibile all'avvio: {e}\n")
    threading.Thread(target=_warmup_free, daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer fermato.")
