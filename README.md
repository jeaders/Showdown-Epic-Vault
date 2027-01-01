<p align="center">
  <img src="assets/images/banner.png" alt="SHOWDOWN — Epic/Steam Vault · PC Check" width="100%">
</p>

<h1 align="center">SHOWDOWN</h1>
<p align="center"><strong>Epic Vault · Steam Vault · PC Check</strong> — la tua libreria Epic/Steam, verificata sul tuo PC.</p>

<p align="center">
  <a href="LICENSE"><img alt="Licenza MIT" src="https://img.shields.io/badge/License-MIT-blue.svg"></a>
  <img alt="Nessuna build richiesta" src="https://img.shields.io/badge/Build-nessuna%20richiesta-brightgreen.svg">
  <img alt="100% statico HTML CSS JS" src="https://img.shields.io/badge/Stack-HTML%20%C2%B7%20CSS%20%C2%B7%20JS-f06529.svg">
</p>

<p align="center">
  Conta i tuoi giochi Epic/Steam, scopri <strong>quali girano sul tuo computer</strong> e guarda
  <strong>trailer ufficiali, screenshot e requisiti minimi/consigliati</strong> prima di installare — tutto in un launcher gaming nel browser. Include una sezione <strong>Free-to-play</strong>.
</p>

> **Progetto fan-made, non affiliato a Epic Games.** Epic Games, Epic Games Store e i nomi dei giochi sono marchi dei rispettivi proprietari. Requisiti minimi/consigliati dalle schede pubbliche dei publisher; trailer e screenshot dai feed pubblici Steam/YouTube dei rispettivi publisher.

---

## Screenshot

| Home — la tua collezione e i verdetti PC | Libreria — compatibilità a colpo d’occhio |
|---|---|
| <img src="assets/screenshots/home.png" alt="SHOWDOWN — Home"> | <img src="assets/screenshots/library.png" alt="SHOWDOWN — La mia libreria"> |

| Scheda gioco — trailer ufficiale e screenshot | Il mio PC — rilevamento automatico delle spec |
|---|---|
| <img src="assets/screenshots/detail.png" alt="SHOWDOWN — Trailer e screenshot"> | <img src="assets/screenshots/pc.png" alt="SHOWDOWN — Il mio PC"> |

---

## Funzionalità

### Libreria Epic/Steam, contata e verificata
- **Conteggio in tempo reale**: giochi totali, ottimali sul tuo PC, giocabili, con compromessi, non compatibili e GB complessivi.
- **Catalogo di 49 titoli** (Epic + Steam) con filtri per genere, ricerca (anche con `Ctrl+K` o `/`), preferiti, ordinamento (anche “più facili da far girare”), filtro **Steam/Epic** e filtro **Free-to-play**.
- **Indicatore spazio su ogni card**: “✓ Ci entra nei X GB liberi” / “✕ Supera i X GB liberi” in base allo spazio dichiarato nella scheda PC.
- **Installati / non installati**: badge “✓ Già installato” / “○ Non installato” sulle card in libreria e filtri dedicati; la scheda mostra anche la provenienza del gioco dalla scansione (manifesto/cache/locale), salvata in libreria e nel backup.
- **Libreria vuota al primo avvio**: si riempie solo importando i tuoi giochi Epic/Steam o aggiungendoli dal catalogo (nessun gioco dimostrativo preinstallato).
- **Sincronizzazione sicura**: “Scansiona Epic + Steam” (e gli aggiornamenti dai singoli lanciatori) mostra prima un’anteprima di giochi aggiunti/rimossi e applica solo dopo conferma; ogni applicazione salva una copia ripristinabile (pannello in Importa) e l’ultimo report di scansione resta salvato nel browser. All’avvio, con `server.py` attivo, Steam viene riletto in modalità leggera per aggiornare i badge installati.
- **Promemoria update**: filtro “Da ricontrollare” (giochi mai controllati o con controllo più vecchio di 30 giorni) e pulsante “Segna ricontrollato oggi” nella scheda di ogni gioco, con data dell’ultimo controllo sempre visibile.
- **Export della libreria**: download **CSV** (compatibile Excel, con BOM UTF-8) e **PDF** tramite stampa della vista corrente — titolo, anno, genere, GB, verdetto, FPS stimati e ultimo controllo.
- L’ultima sezione visitata viene ricordata al riavvio, come in un launcher vero.

### Free-to-play
- Sezione dedicata **Free-to-play** (nav laterale e card in Home) con i giochi gratuiti o free-to-play del catalogo.
- Contatori: titoli totali, quelli nella tua libreria, quelli ottimali/giocabili sul tuo PC e spazio stimato.
- I giochi F2P restano compatibili con i filtri Epic/Steam e con l’arricchimento da Steam.
- In cima alla sezione, striscia **“Gratis ora”** dal vivo (`GET /api/free-games` via `server.py`, cache 20 min): promo/vault Epic con scadenza, conto alla rovescia e promemoria “segna riscattato” salvato nel browser, gratuiti Steam **ordinati per data di uscita**; le demo sono nascoste salvo spunta “Includi le demo”. Ogni scheda si può aggiungere alla libreria (i giochi Steam aggiunti vengono arricchiti subito con copertina e requisiti). I titoli già presenti in questa striscia non vengono ripetuti nella griglia del catalogo sottostante. Senza server (es. apertura del file o sito Pages) la striscia mostra in fallback i free-to-play del catalogo.

### Compatibilità PC automatica
- **Rilevamento nel browser**: GPU (WebGL) classificata su un database da 60+ modelli con punteggio di potenza, core CPU, RAM, schermo, sistema operativo e spazio stimato.
- **Precisione manuale assistita**: i browser nascondono il modello esatto di CPU e la RAM oltre 8 GB — selettori guidati per GPU, CPU, RAM (slider) e disco; i verdetti si ricalcolano all’istante.
- **Verdetto per gioco** in quattro livelli — `Ottimale`, `Giocabile`, `Con compromessi`, `Non compatibile` — con confronto voce per voce (CPU, GPU, RAM, VRAM, OS, spazio) tra minimi, consigliati e **il tuo PC**, più stima FPS.
- **Più configurazioni a confronto**: salva le spec con un nome (“PC casa”, “Portatile”…); la sezione PC mostra per ogni configurazione quanti giochi della libreria sono ottimali, giocabili o bloccati, e le applichi con un clic. Sono inclusi due esempi pronti per provare il confronto.
- **Sezione “Il mio PC”** con gauge animate, riepilogo compatibilità e classifiche dei giochi più pesanti/leggeri della tua libreria.

### Prima di installare: trailer e screenshot
- **Trailer ufficiale inline nella scheda**: dal feed Steam in locale (HLS, anche più trailer), oppure **embed YouTube ufficiale** come riserva quando il feed non risponde.
- **38 trailer YouTube** del catalogo Epic sono **ID verificati uno a uno** (titolo corrispondente al trailer ufficiale del publisher: Rockstar, PlayStation, CD Projekt, Bandai Namco, EA…). I 11 nuovi titoli Steam non hanno un ID YouTube manuale: usano il feed Steam locale o la pagina del negozio.
- **Galleria screenshot** ufficiali ingrandibili (lightbox), descrizione del gameplay con pannelli caratteristica, anno/genere/dimensioni, pulsanti **Epic/Steam** e pulsante per aggiungere/rimuovere dalla libreria.

### Importa la tua libreria Epic/Steam
| Metodo | Come |
|---|---|
| **Scansione locale Epic (automatica)** | Con il sito in locale via `server.py`: pulsante “Scansiona automaticamente il mio PC” — il server legge i manifesti `.item`/`installed.json` di Epic/Legendary/Heroic e la cache `library-cache.json` del Launcher v2 loggato (che include anche i giochi posseduti non installati) |
| **Scansione locale Steam (tutta la libreria del client loggato)** | Con il sito in locale via `server.py`: pulsante “Scansiona libreria Steam” — come la cache Epic v2, il server legge le cache locali del client Steam già loggato: manifesti `appmanifest_*.acf` (bit 4 = installato), sezione `apps` di `userdata/<account>/config/localconfig.vdf`, locandine `appcache/librarycache/` e statistiche. Trova i giochi posseduti anche se non installati, senza password né API Key |
| **Cartella Manifests Epic** | Trascina i file `.item` da `C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests` (Windows) o seleziona la cartella col picker (supporta anche la scansione di cartelle trascinate) |
| **File Steam** | Seleziona un o più `appmanifest_*.acf` dal picker: il browser legge appid/StateFlags e il nome dal feed Steam |
| **Libreria Steam completa — script browser** | `Importa` → passo 4: copia lo script, incollalo nella Console su `store.steampowered.com/account/licenses/` (loggato) e scarica `steam-libreria.txt` con righe `AppID|Titolo`, `bundle:ID|Titolo` e `package:ID|Titolo`; trascina/importa il file. Preserva gli ID per l’arricchimento. |
| **Libreria Steam completa — API ufficiale** | `Importa` → passo 4: inserisci SteamID64 (17 numeri) e una Steam Web API Key (profilo/dettagli pubblici); il server chiama `IPlayerService/GetOwnedGames` e importa tutta la libreria posseduta, anche non installata. La chiave non viene salvata. |
| **File `steam-libreria.txt`/JSON** | Righe `AppID|Titolo`, `bundle:ID|Titolo`, `package:ID|Titolo` (o `sub:ID|Titolo`) o JSON con `appid`/`name`/`bundleId`/`bundle`/`packageId`/`package`: il parser riconosce i formati e conserva l’ID; pacchetti e bundle diventano voci personalizzate o il gioco del pacchetto |
| **File** | `.json` (export Legendary/Heroic, `installed.json`), `.txt`/`.csv`, pagina HTML salvata, manifesti singoli |
| **Elenco incollato** | Un nome per riga, oppure separati da virgole/punto e virgola, direttamente nella textarea |

### Collegamento a Epic/Steam: perché non c’è un login (e come SHOWDOWN trova i tuoi giochi)

Questa è la parte che crea più confusione, quindi è scritta senza giri di parole. **SHOWDOWN non ha un login Epic, di proposito:**

1. **Epic non espone la libreria personale a terze parti.** Non esiste un’API pubblica che un sito come questo possa chiamare per dire “dammi i giochi dell’account di questo utente”. Steam non offre un login/OAuth per i siti terzi, ma la **Web API ufficiale** `IPlayerService/GetOwnedGames` può restituire la libreria completa se l’utente fornisce SteamID64 e una Steam Web API Key e il profilo/dettagli dei giochi sono pubblici. In alternativa lo script della pagina licenze legge la sessione del browser. Per i giochi installati si usano comunque i manifesti locali; per Steam anche le cache del client loggato (punto 3).
2. **Un OAuth “vero” non è fattibile per questo progetto.** Richiederebbe un’app sviluppatore registrata e approvata da Epic, più un backend che custodisca il *client secret* (un sito statico non può nasconderlo nel codice pubblicato) — e anche così l’accesso sarebbe limitato ai prodotti registrati in quell’app/sandbox, non alla libreria personale di un utente. Per questo motivo il vecchio pulsante di login è stato **rimosso**: salvava solo un nome visualizzato e non trovava nessun gioco, generando confusione.
3. **I giochi arrivano da file o da una richiesta dell’utente, non da un login implicito.** Scansione locale (`server.py`), manifesti `.item` del Launcher Epic, file esportati da Legendary/Heroic, elenco incollato, script della pagina licenze Steam o Web API Steam: in tutti i casi sono **i tuoi dati** a essere letti nel browser o dal server locale. Nessuna password Epic/Steam viene chiesta o conservata. Per Steam la scansione locale legge le cache del client già loggato (`localconfig.vdf`, `librarycache`, manifesti): trova tutta la libreria posseduta, anche non installata, senza API Key; script `steam-libreria.txt` e Web API ufficiale restano come alternative se il client non è mai stato aperto su quel PC.
4. **Cosa trova la scansione:** per Epic, i manifesti dei giochi installati più la cache `library-cache.json` del Launcher v2 loggato (che include anche i non installati); per Steam, le cache locali del client loggato (`localconfig.vdf`/`librarycache`/manifesti), che includono i posseduti non installati. Servono il Launcher/Steam aperti con login almeno una volta su quel PC, perché le cache le scrive il client. Per l’intera libreria cloud Epic anche senza cache usa l’esportazione di Legendary (`legendary list-games`) o Heroic e importa il JSON; per Steam senza client locale usa lo script della pagina licenze o la Web API ufficiale.

In sintesi: **niente login e niente password; apri “Importa”, usa la scansione locale Steam/Epic, la cartella Manifests, lo script Steam o la Web API Steam per la libreria completa, e la tua collezione si riempie con i giochi trovati.**

### Privacy e dati
- **Tutto resta nel tuo browser** (localStorage): libreria, preferiti, spec PC, ultima sezione, provenienze delle scansioni e promemoria “segna riscattato”. Nessun account SHOWDOWN, nessun tracciamento.
- SHOWDOWN **non ha un login Epic e non chiede credenziali o token**: Epic non espone la libreria personale a terze parti (vedi la sezione sopra); i giochi sono letti dai tuoi file locali, direttamente nel browser. Per la libreria Steam completa puoi usare lo script della pagina licenze (nessun dato esce dal browser) oppure la Web API Steam con SteamID64 + API Key: la chiave è usata solo per la singola richiesta, non viene salvata e non viene scritta nei log.
- `server.py` è in ascolto solo su `127.0.0.1` (localhost) e fa da ponte verso i feed pubblici e, se fornite, verso la Web API Steam: nessun dato personale lascia il PC, e la chiave Steam non è conservata.

---

## Sito pubblicato (GitHub Pages)

- **Presentazione (home/portfolio):** https://jeaders.github.io/Showdown-Epic-Vault/
- **Launcher pubblicato:** https://jeaders.github.io/Showdown-Epic-Vault/app.html (versione statica: catalogo, compatibilità PC, import da file e fallback gratuiti del catalogo; scansioni locali del disco, feed dal vivo e Web API richiedono `server.py` in locale)

Il sito si aggiorna a ogni push su `main` (sorgente Pages: branch `main`, cartella root).

## Avvio locale

**Consigliato (con trailer Steam e scansione automatica del PC):**
```bash
python server.py            # porta 8765 di default (python3 su macOS/Linux)
python server.py 8080       # porta personalizzata
# poi apri http://127.0.0.1:8765/app.html (la radice / è la pagina di presentazione)
```
Richiede solo Python 3 (libreria standard, nessuna installazione). `/api/steam-owned` accetta una POST con SteamID64 e API Key per importare la libreria completa Steam come alternativa alla scansione locale delle cache del client.

**Alternativa rapida:** apri `app.html` nel browser. Funziona tutto (libreria, requisiti, embed YouTube, import da file); mancano il ponte feed Steam multi-trailer, la scansione automatica del disco e l’import via Web API Steam, che richiedono `server.py`.

Requisiti: un browser moderno (Chrome/Edge/Firefox/Safari). Per trailer e copertine serve connessione internet.

---

## Struttura del progetto

```
index.html                  # pagina di presentazione (home di GitHub Pages / portfolio)
app.html                    # interfaccia launcher: sidebar, viste, modali, import
assets/css/style.css        # tema cyberpunk, animazioni, responsive
assets/js/data.js           # catalogo 49 giochi Epic/Steam + requisiti + database GPU + trailer YouTube
assets/js/app.js            # rilevamento PC, compatibilità, import Epic/Steam, libreria Steam completa, media
assets/images/logo.svg      # logo vettoriale (favicon)
assets/images/logo.png      # logo 512px (sidebar, Open Graph)
assets/images/banner.png    # banner repo/social 1280×640
assets/screenshots/         # screenshot del sito usati in questo README
server.py                   # server locale: scansione manifesti/cache Epic e Steam, feed gratis, Web API Steam (solo localhost)
LICENSE                     # licenza MIT
```

## Tecnologia

HTML5 · CSS3 (glassmorphism, aurora animate, particelle canvas, responsive) · JavaScript vanilla (nessun framework, nessuna build) · Python 3 standard library (`server.py`) · Font Orbitron/Inter · Player HLS (hls.js via CDN, con fallback nativo Safari) · Feed pubblici Steam & oEmbed YouTube per la verifica dei trailer.


## Copyright e licenza

Realizzato da **Alex Mirici — Web Developer**.

Rilasciato sotto **licenza MIT** — vedi [LICENSE](LICENSE): puoi usare, copiare, modificare e distribuire il codice, anche commercialmente, mantenendo l’avviso di copyright. Copertine, trailer e screenshot appartengono ai rispettivi publisher e sono mostrati a scopo illustrativo tramite i loro feed pubblici; i verdetti di compatibilità sono stime tecniche basate sulle schede pubbliche dei requisiti.

© 2026 Alex Mirici — Web Developer. Tutti i diritti sul codice concessi secondo la licenza MIT.
