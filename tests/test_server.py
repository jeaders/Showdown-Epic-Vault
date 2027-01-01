"""Test offline per i parser di server.py: VDF annidati, scansione Steam
locale (manifesti/localconfig/librarycache/appinfo) e feed gratuiti.
Esecuzione:  python3 -m unittest discover -s tests -v
Nessuna rete: la risoluzione nomi online e' sostituita da un finto batch vuoto
e i nomi nel fixture arrivano da appinfo.vdf sintetico / manifesti."""
import os
import struct
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import server

SID64 = "76561197960278073"  # account 12345
ACCOUNT32 = "12345"


def _appinfo_bytes(entries):
    """KV binario minimo: per ogni app, int 'appid' poi common{name,type}
    e un blocco config con una 'type' estranea (non deve sovrascrivere)."""
    out = b""
    for appid, name, typ in entries:
        out += b"\x02appid\x00" + struct.pack("<I", appid)
        out += b"\x01common\x00\x01name\x00" + name.encode() + b"\x00"
        out += b"\x01type\x00" + typ.encode() + b"\x00"
        out += b"\x01config\x00\x01type\x00shouldnot\x00\x00\x00\x00"
    return out


class SteamFixture(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp(prefix="showdown-steam-")
        self.addCleanup(self._cleanup)
        self._write("config/loginusers.vdf", f'''
"users"
{{
\t"{SID64}"
\t{{
\t\t"AccountName"\t"testuser"
\t\t"PersonaName"\t"Test"
\t\t"MostRecent"\t"1"
\t\t"Timestamp"\t"1700000000"
\t}}
}}
''')
        self._write("userdata/12345/config/localconfig.vdf", '''
"UserLocalConfigStore"
{
\t"Software"
\t{
\t\t"Valve"
\t\t{
\t\t\t"Steam"
\t\t\t{
\t\t\t\t"apps"
\t\t\t\t{
\t\t\t\t\t"730" { "LastPlayed" "1700000000" }
\t\t\t\t\t"400" { "LastPlayed" "0" }
\t\t\t\t\t"220" { "LastPlayed" "0" }
\t\t\t\t}
\t\t\t}
\t\t}
\t}
}
''')
        self._write("steamapps/appmanifest_730.acf", '''
"AppState"
{
\t"appid"\t\t\t\t\t"730"
\t"name"\t\t\t\t\t"Counter-Strike 2"
\t"StateFlags"\t\t\t\t"4"
\t"SizeOnDisk"\t\t\t\t"25000000000"
}
''')
        self._write("steamapps/appmanifest_570.acf", '''
"AppState"
{
\t"appid"\t\t\t\t\t"570"
\t"name"\t\t\t\t\t"Dota 2"
\t"StateFlags"\t\t\t\t"1"
}
''')
        self._write("appcache/librarycache/400/header.jpg", "x")
        self._write("appcache/librarycache/1245620/header.jpg", "x")
        self._write("appcache/stats/UserGameStats_12345_730.bin", "")
        with open(os.path.join(self.root, "appcache", "appinfo.vdf"), "wb") as f:
            f.write(_appinfo_bytes([(400, "Portal", "game"),
                                    (220, "Half-Life 2", "game"),
                                    (1245620, "ELDEN RING", "game")]))
        self._old_env = os.environ.get("SHOWDOWN_STEAM_DIRS")
        os.environ["SHOWDOWN_STEAM_DIRS"] = self.root
        self._old_roots = server.steam_roots
        server.steam_roots = lambda: [self.root]
        self._old_batch = server._steam_names_batch
        server._steam_names_batch = lambda ids: {}
        self.addCleanup(self._restore)

    def _write(self, rel, text):
        path = os.path.join(self.root, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)

    def _restore(self):
        server._steam_names_batch = self._old_batch
        server.steam_roots = self._old_roots
        if self._old_env is None:
            os.environ.pop("SHOWDOWN_STEAM_DIRS", None)
        else:
            os.environ["SHOWDOWN_STEAM_DIRS"] = self._old_env

    def _cleanup(self):
        import shutil
        shutil.rmtree(self.root, ignore_errors=True)


class TestVdf(SteamFixture):
    def test_parse_vdf_annidato(self):
        with open(os.path.join(self.root, "config/loginusers.vdf")) as f:
            data = server.parse_vdf(f.read())
        self.assertEqual(data["users"][SID64]["MostRecent"], "1")
        with open(os.path.join(self.root, "steamapps/appmanifest_730.acf")) as f:
            state = server.parse_vdf(f.read())["AppState"]
        self.assertEqual(state["name"], "Counter-Strike 2")
        self.assertEqual(state["StateFlags"], "4")

    def test_login_account_e_localconfig(self):
        self.assertEqual(server._steam_login_account([self.root]), (SID64, ACCOUNT32))
        apps = server._localconfig_appids(
            os.path.join(self.root, "userdata/12345/config/localconfig.vdf"))
        self.assertEqual(apps, {"730", "400", "220"})


class TestSteamScan(SteamFixture):
    def test_scan_trova_anche_non_installati(self):
        apps, checked, dirs, meta = server.scan_steam_library()
        by_id = {a["appid"]: a for a in apps}
        # installato vero (manifesto Fully Installed) con dimensione reale
        self.assertTrue(by_id["730"]["installed"])
        self.assertEqual(by_id["730"]["sizeGB"], 25.0)
        # posseduti non installati via localconfig / librarycache, nomi da appinfo
        self.assertFalse(by_id["400"]["installed"])
        self.assertEqual(by_id["400"]["name"], "Portal")
        self.assertEqual(by_id["400"]["type"], "game")
        self.assertIn("localconfig", by_id["400"]["sources"])
        self.assertIn("librarycache", by_id["400"]["sources"])
        self.assertEqual(by_id["220"]["name"], "Half-Life 2")
        self.assertEqual(by_id["220"]["sources"], ["localconfig"])
        self.assertEqual(by_id["1245620"]["name"], "ELDEN RING")
        self.assertEqual(by_id["1245620"]["sources"], ["librarycache"])
        # manifesto presente ma non installato (StateFlags 1)
        self.assertFalse(by_id["570"]["installed"])
        self.assertEqual(by_id["570"]["name"], "Dota 2")
        self.assertIn("730", [a["appid"] for a in apps if a["installed"]])
        self.assertGreaterEqual(meta["owned"], 5)
        self.assertGreaterEqual(meta["installedGB"], 25.0)
        self.assertEqual(meta["types"].get("game"), 3)
        self.assertNotIn("account", meta)  # dato inutile/non usato: non esposto

    def test_scan_lite_salta_risoluzione_nomi(self):
        apps, checked, dirs, meta = server.scan_steam_library(resolve_names=False)
        by_id = {a["appid"]: a for a in apps}
        self.assertIsNone(by_id["400"]["name"])       # niente appinfo/online in lite
        self.assertEqual(by_id["730"]["sizeGB"], 25.0)  # ma le dimensioni dai manifesti ci sono

    def test_scan_filtra_tool_config_e_librarycache_sconosciuti(self):
        # Aggiungi una voce Tool, una Config e una librarycache senza tipo "game"
        self._write("appcache/librarycache/999001/header.jpg", "x")
        self._write("appcache/librarycache/999002/header.jpg", "x")
        self._write("appcache/librarycache/999003/header.jpg", "x")
        with open(os.path.join(self.root, "appcache", "appinfo.vdf"), "wb") as f:
            f.write(_appinfo_bytes([
                (400, "Portal", "game"),
                (220, "Half-Life 2", "game"),
                (1245620, "ELDEN RING", "game"),
                (999001, "Proton 11.0", "Tool"),
                (999002, "Steam Cloud Logs", "Config"),
            ]))
        apps, _, _, _ = server.scan_steam_library(resolve_names=True)
        ids = {a["appid"] for a in apps}
        self.assertIn("1245620", ids)      # game verificato
        self.assertNotIn("999001", ids)    # Tool escluso
        self.assertNotIn("999002", ids)    # Config escluso
        self.assertNotIn("999003", ids)    # librarycache sconosciuto escluso


class TestFreeFeed(unittest.TestCase):
    def test_parse_epic_free_payload(self):
        now = datetime.now(timezone.utc)
        start = (now - timedelta(days=1)).isoformat().replace("+00:00", "Z")
        end = (now + timedelta(days=5)).isoformat().replace("+00:00", "Z")
        payload = {"data": {"Catalog": {"searchStore": {"elements": [{
            "title": "PAYDAY 3", "productSlug": "payday-3", "isCodeRedemptionOnly": True,
            "keyImages": [{"type": "OfferImageWide", "url": "https://img.example/p3.jpg"}],
            "promotions": {"promotionalOffers": [{"promotionalOffers": [{
                "discountSetting": {"discountPercentage": 0},
                "startDate": start, "endDate": end}]}],
                           "upcomingPromotionalOffers": []},
        }]}}}}
        out = server.parse_epic_free_payload(payload)
        self.assertEqual(len(out), 1)
        self.assertEqual(out[0]["title"], "PAYDAY 3")
        self.assertEqual(out[0]["status"], "free-now")
        self.assertTrue(out[0]["codeRedemption"])

    def test_parse_steam_free_page(self):
        doc = '''
        <div id="tab_trendingfree_content">
          <a href="https://store.steampowered.com/app/4766400/" data-ds-appid="4766400">
            <div class="tab_item_name"><div class="tab_item_title">Fairyland Online</div></div>
            <div class="discount_final_price free">Free</div>
            <div>Released: 29 Dec, 2026</div>
          </a>
          <a href="https://store.steampowered.com/app/5580010/" data-ds-appid="5580010">
            <div class="tab_item_name"><div class="tab_item_title">Flarefall Demo</div></div>
            <div class="discount_final_price free">Free</div>
            <div>Released: 31 Dec, 2026</div>
          </a>
        </div><div id="tab_newreleases_content"></div>'''
        rows = server.parse_steam_free_page(doc)
        self.assertEqual([r["title"] for r in rows], ["Fairyland Online", "Flarefall Demo"])
        self.assertFalse(rows[0]["demo"])
        self.assertTrue(rows[1]["demo"])
        self.assertEqual(rows[0]["released"], "29 Dec, 2026")

    def test_release_ts_ordinamento(self):
        self.assertGreater(server._steam_release_ts("29 Dec, 2026"),
                           server._steam_release_ts("1 Dec, 2026"))
        self.assertIsNone(server._steam_release_ts("Coming soon"))
        self.assertIsNone(server._steam_release_ts(None))


if __name__ == "__main__":
    unittest.main()
