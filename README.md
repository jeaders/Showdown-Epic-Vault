<p align="center">
  <img src="assets/images/banner.png" alt="SHOWDOWN — Epic Vault · PC Check" width="100%">
</p>

<h1 align="center">SHOWDOWN</h1>
<p align="center"><strong>Epic Vault · PC Check</strong> — la tua libreria Epic, verificata sul tuo PC.</p>

<p align="center">
  <a href="LICENSE"><img alt="Licenza MIT" src="https://img.shields.io/badge/License-MIT-blue.svg"></a>
  <img alt="Deploy consigliato Netlify & GitHub Pages" src="https://img.shields.io/badge/Deploy-Netlify%20%C2%B7%20GitHub%20Pages-00C7B7.svg">
  <img alt="Nessuna build richiesta" src="https://img.shields.io/badge/Build-nessuna%20richiesta-brightgreen.svg">
  <img alt="100% statico HTML CSS JS" src="https://img.shields.io/badge/Stack-HTML%20%C2%B7%20CSS%20%C2%B7%20JS-f06529.svg">
</p>

<p align="center">
  Conta i tuoi giochi Epic, scopri <strong>quali girano sul tuo computer</strong> e guarda
  <strong>trailer ufficiali, screenshot e requisiti minimi/consigliati</strong> prima di installare — tutto in un launcher gaming nel browser.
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

### Libreria Epic, contata e verificata
- **Conteggio in tempo reale**: giochi totali, ottimali sul tuo PC, giocabili, con compromessi, non compatibili e GB complessivi.
- **Catalogo di 38 titoli Epic** con filtri per genere, ricerca, preferiti e ordinamento (anche “più facili da far girare”).
- **Libreria demo** caricata al primo avvio per vedere subito come funziona; si svuota con un clic per importare la tua vera collezione.

### Compatibilità PC automatica
- **Rilevamento nel browser**: GPU (WebGL) classificata su un database da 60+ modelli con punteggio di potenza, core CPU, RAM, schermo, sistema operativo e spazio stimato.
- **Precisione manuale assistita**: i browser nascondono il modello esatto di CPU e la RAM oltre 8 GB — selettori guidati per GPU, CPU, RAM (slider) e disco; i verdetti si ricalcolano all’istante.
- **Verdetto per gioco** in quattro livelli — `Ottimale`, `Giocabile`, `Con compromessi`, `Non compatibile` — con confronto voce per voce (CPU, GPU, RAM, VRAM, OS, spazio) tra minimi, consigliati e **il tuo PC**, più stima FPS.
- **Sezione “Il mio PC”** con gauge animate, riepilogo compatibilità e classifiche dei giochi più pesanti/leggeri della tua libreria.

### Prima di installare: trailer e screenshot
- **Trailer ufficiale inline nella scheda**: dal feed Steam in locale (HLS, anche più trailer), oppure **embed YouTube ufficiale** quando il sito è online.
- Tutti e 38 i trailer YouTube del catalogo sono **ID verificati uno a uno** (titolo corrispondente al trailer ufficiale del publisher: Rockstar, PlayStation, CD Projekt, Bandai Namco, EA…).
- **Galleria screenshot** ufficiali ingrandibili (lightbox), descrizione del gameplay con pannelli caratteristica, anno/genere/dimensioni e pulsante alla pagina Epic.

### Importa la tua libreria Epic
| Metodo | Come |
|---|---|
| **Scansione locale (consigliata)** | Con il sito in locale via `server.py`: pulsante “Scansiona automaticamente il mio PC” — il server legge i manifesti Epic/Legendary/Heroic sul disco (solo nomi dei giochi, nessun token o cookie) |
| **Cartella Manifests** | Trascina i file `.item` da `C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests` (Windows) o seleziona la cartella col picker (supporta anche la scansione di cartelle trascinate) |
| **File** | `.json` (export Legendary/Heroic, `installed.json`), `.txt`/`.csv`, pagina HTML salvata, manifesti singoli |
| **Elenco incollato** | Un nome per riga, oppure separati da virgole/punto e virgola, direttamente nella textarea |
| **Login Epic** | Pulsante che apre il **login ufficiale** Epic (mai password in questo sito) e personalizza l’esperienza col tuo nome visualizzato |

Epic non offre API pubbliche per leggere la libreria personale a siti terzi: i manifesti locali sono il metodo reale e sicuro — lo stesso usato da Legendary/Heroic. I giochi fuori catalogo vengono aggiunti come “personalizzati” e ne puoi impostare la fascia di potenza per ottenere il verdetto PC.

### Privacy e dati
- **Tutto resta nel tuo browser** (localStorage): libreria, preferiti, spec PC, nome Epic. Nessun account SHOWDOWN, nessun tracciamento.
- Il sito **non chiede né conserva password Epic**; il login avviene solo sulle pagine ufficiali Epic.
- `server.py` è in ascolto solo su `127.0.0.1` (localhost) e fa da ponte verso i feed pubblici: nessun dato personale lascia il PC.

---

## Avvio locale

**Consigliato (con trailer Steam e scansione automatica del PC):**
```bash
python3 server.py            # porta 8765 di default
python3 server.py 8080       # porta personalizzata
# poi apri http://127.0.0.1:8765/
```
Richiede solo Python 3 (libreria standard, nessuna installazione).

**Alternativa rapida:** apri `index.html` nel browser. Funziona tutto (libreria, requisiti, embed YouTube, import da file); mancano solo il ponte feed Steam multi-trailer e la scansione automatica del disco, che richiedono `server.py`.

Requisiti: un browser moderno (Chrome/Edge/Firefox/Safari). Per trailer e copertine serve connessione internet.

---

## Renderlo live (oltre al locale)

SHOWDOWN è un **sito statico** (HTML/CSS/JS, nessuna build): pubblicarlo richiede pochi minuti, gratis.

### Opzione A — GitHub Pages (il più veloce: sei già su GitHub)
1. Apri la repo → **Settings → Pages**
2. *Source:* **Deploy from a branch** → branch `main`, cartella `/ (root)` → **Save**
3. Attendi 1–2 minuti: il sito è live a `https://TUO-USERNAME.github.io/Showdown---Epic-Vault/`
4. A ogni `git push` successivo, GitHub Pages aggiorna il sito da solo.

### Opzione B — Netlify (consigliato: incluso `netlify.toml` già pronto)
1. [app.netlify.com](https://app.netlify.com) → *Add new site → Import an existing project* → **GitHub** → scegli questa repo
2. Lascia build command vuoto e publish `.` (già impostati in `netlify.toml`) → **Deploy site**
3. URL pubblico `https://NOME.netlify.app` (rinominabile gratis in *Site settings → Change site name*; dominio personalizzato collegabile in seguito)
4. **Senza GitHub:** *Sites → “deploy without connecting to GitHub?”* → trascina la cartella del progetto. Fatto.

### Opzione C — Vercel
[vercel.com](https://vercel.com) → *Add New → Project* → importa la repo → framework preset **Other** → *Deploy*. Equivalente a Netlify per questo progetto.

> **Nota:** su hosting statico non gira `server.py`, quindi non ci sono il ponte Steam multi-trailer né la **scansione automatica del PC** (una pagina pubblica non può leggere il tuo disco). Restano comunque: embed YouTube ufficiali inline per tutti i 38 giochi, screenshot, import da file/picker ed elenco, e tutti i verdetti di compatibilità. In locale con `server.py` hai anche HLS multi-trailer e scansione con un clic.

**Aggiornamenti del sito live:** modifica i file → `git commit` → `git push` → Pages/Netlify ripubblicano da soli in ~1 minuto.

---

## Struttura del progetto

```
index.html                  # interfaccia: sidebar, viste, modali, import
assets/css/style.css        # tema cyberpunk, animazioni, responsive
assets/js/data.js           # catalogo 38 giochi + requisiti + database GPU + trailer YouTube
assets/js/app.js            # rilevamento PC, compatibilità, import Epic, media
assets/images/logo.svg      # logo vettoriale (favicon)
assets/images/logo.png      # logo 512px (sidebar, Open Graph)
assets/images/banner.png    # banner repo/social 1280×640
assets/screenshots/         # screenshot del sito usati in questo README
server.py                   # server locale: feed Steam + scansione manifesti (solo localhost)
netlify.toml                # configurazione deploy Netlify (nessuna build)
LICENSE                     # licenza MIT
```

## Tecnologia

HTML5 · CSS3 (glassmorphism, aurora animate, particelle canvas, responsive) · JavaScript vanilla (nessun framework, nessuna build) · Python 3 standard library (`server.py`) · Font Orbitron/Inter · Player HLS (hls.js via CDN, con fallback nativo Safari) · Feed pubblici Steam & oEmbed YouTube per la verifica dei trailer.

## Roadmap possibile

- Scansione locale già inclusa; in futuro: promemoria update giochi, confronto con più configurazioni salvate (“PC di casa / portatile”), esportazione della libreria in PDF/CSV.

---

## Copyright e licenza

Realizzato da **Alex Mirici — Web Developer**.

Rilasciato sotto **licenza MIT** — vedi [LICENSE](LICENSE): puoi usare, copiare, modificare e distribuire il codice, anche commercialmente, mantenendo l’avviso di copyright. Copertine, trailer e screenshot appartengono ai rispettivi publisher e sono mostrati a scopo illustrativo tramite i loro feed pubblici; i verdetti di compatibilità sono stime tecniche basate sulle schede pubbliche dei requisiti.

© 2026 Alex Mirici — Web Developer. Tutti i diritti sul codice concessi secondo la licenza MIT.
