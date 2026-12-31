<p align="center">
  <img src="assets/images/banner.png" alt="SHOWDOWN — Epic Vault · PC Check" width="100%">
</p>

<h1 align="center">SHOWDOWN</h1>
<p align="center"><strong>Epic Vault · PC Check</strong> — la tua libreria Epic, verificata sul tuo PC.</p>

<p align="center">
  <a href="LICENSE"><img alt="Licenza MIT" src="https://img.shields.io/badge/License-MIT-blue.svg"></a>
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
- **Catalogo di 38 titoli Epic** con filtri per genere, ricerca (anche con `Ctrl+K` o `/`), preferiti e ordinamento (anche “più facili da far girare”).
- **Indicatore spazio su ogni card**: “✓ Ci entra nei X GB liberi” / “✕ Supera i X GB liberi” in base allo spazio dichiarato nella scheda PC.
- **Libreria demo** caricata al primo avvio per vedere subito come funziona; si svuota con un clic per importare la tua vera collezione.
- L’ultima sezione visitata viene ricordata al riavvio, come in un launcher vero.

### Compatibilità PC automatica
- **Rilevamento nel browser**: GPU (WebGL) classificata su un database da 60+ modelli con punteggio di potenza, core CPU, RAM, schermo, sistema operativo e spazio stimato.
- **Precisione manuale assistita**: i browser nascondono il modello esatto di CPU e la RAM oltre 8 GB — selettori guidati per GPU, CPU, RAM (slider) e disco; i verdetti si ricalcolano all’istante.
- **Verdetto per gioco** in quattro livelli — `Ottimale`, `Giocabile`, `Con compromessi`, `Non compatibile` — con confronto voce per voce (CPU, GPU, RAM, VRAM, OS, spazio) tra minimi, consigliati e **il tuo PC**, più stima FPS.
- **Sezione “Il mio PC”** con gauge animate, riepilogo compatibilità e classifiche dei giochi più pesanti/leggeri della tua libreria.

### Prima di installare: trailer e screenshot
- **Trailer ufficiale inline nella scheda**: dal feed Steam in locale (HLS, anche più trailer), oppure **embed YouTube ufficiale** come riserva quando il feed non risponde.
- Tutti e 38 i trailer YouTube del catalogo sono **ID verificati uno a uno** (titolo corrispondente al trailer ufficiale del publisher: Rockstar, PlayStation, CD Projekt, Bandai Namco, EA…).
- **Galleria screenshot** ufficiali ingrandibili (lightbox), descrizione del gameplay con pannelli caratteristica, anno/genere/dimensioni, pulsante “Pagina Epic” e pulsante per aggiungere/rimuovere dalla libreria.

### Importa la tua libreria Epic
| Metodo | Come |
|---|---|
| **Scansione locale (consigliata)** | Con il sito in locale via `server.py`: pulsante “Scansiona automaticamente il mio PC” — il server legge i manifesti Epic/Legendary/Heroic sul disco (solo nomi dei giochi, nessun token o cookie) |
| **Cartella Manifests** | Trascina i file `.item` da `C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests` (Windows) o seleziona la cartella col picker (supporta anche la scansione di cartelle trascinate) |
| **File** | `.json` (export Legendary/Heroic, `installed.json`), `.txt`/`.csv`, pagina HTML salvata, manifesti singoli |
| **Elenco incollato** | Un nome per riga, oppure separati da virgole/punto e virgola, direttamente nella textarea |
| **Login Epic** | Pulsante che apre il **login ufficiale** Epic (mai password in questo sito) e personalizza l’esperienza col tuo nome visualizzato — vedi la sezione seguente per cosa fa davvero |

### Come funziona davvero il collegamento a Epic — leggila prima di iniziare

Questa è la parte che crea più confusione, quindi è scritta senza giri di parole:

1. **Il login avviene solo su Epic.** Il pulsante “Accedi con Epic” apre la pagina ufficiale `epicgames.com/id/login` in una nuova scheda. Lì fai login **lato Epic**: SHOWDOWN non vede la tua password (non devi mai inserirla qui) e **Epic non invia a questo sito né un token né la lista dei tuoi giochi**.
2. **“Ho effettuato l’accesso” salva solo il tuo nome.** Quando confermi, SHOWDOWN memorizza nel browser il nome visualizzato Epic che hai scritto, per mostrarti avatar e saluto personalizzati. **Questo passaggio da solo non trova nessun gioco**: è normale che la libreria resti quella dimostrativa finché non importi davvero i tuoi titoli.
3. **I giochi veri arrivano dai file sul tuo PC, non dai server Epic.** Scansione locale (`server.py`), manifesti `.item` del Launcher, file esportati o elenco incollato: in tutti i casi sono **i tuoi file locali** a essere letti nel browser. Nessun dato dell’account lascia il computer.
4. **Perché non in automatico dai server Epic?** Epic non espone la libreria personale a siti/applicazioni terze: un OAuth “vero” richiederebbe un’app sviluppatore approvata da Epic e un backend con segreti lato server, con accesso comunque limitato ai prodotti di quell’app — non a un fan-site. Il metodo dei manifesti è lo stesso usato da strumenti consolidati come Legendary e Heroic, ed è quello reale e sicuro per un uso personale.

In sintesi: **login Epic = identità/personalizzazione; scansione o import = i tuoi giochi.** Se dopo il login la libreria non cambia, è il comportamento corretto: vai in **Importa da Epic** e usa la scansione locale o la cartella Manifests.

### Privacy e dati
- **Tutto resta nel tuo browser** (localStorage): libreria, preferiti, spec PC, nome Epic, ultima sezione. Nessun account SHOWDOWN, nessun tracciamento.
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
LICENSE                     # licenza MIT
```

## Tecnologia

HTML5 · CSS3 (glassmorphism, aurora animate, particelle canvas, responsive) · JavaScript vanilla (nessun framework, nessuna build) · Python 3 standard library (`server.py`) · Font Orbitron/Inter · Player HLS (hls.js via CDN, con fallback nativo Safari) · Feed pubblici Steam & oEmbed YouTube per la verifica dei trailer.

## Roadmap possibile

- Sito di presentazione separato, una volta chiuso il launcher locale.
- Promemoria update giochi, confronto con più configurazioni salvate (“PC di casa / portatile”), esportazione della libreria in PDF/CSV.

---

## Copyright e licenza

Realizzato da **Alex Mirici — Web Developer**.

Rilasciato sotto **licenza MIT** — vedi [LICENSE](LICENSE): puoi usare, copiare, modificare e distribuire il codice, anche commercialmente, mantenendo l’avviso di copyright. Copertine, trailer e screenshot appartengono ai rispettivi publisher e sono mostrati a scopo illustrativo tramite i loro feed pubblici; i verdetti di compatibilità sono stime tecniche basate sulle schede pubbliche dei requisiti.

© 2026 Alex Mirici — Web Developer. Tutti i diritti sul codice concessi secondo la licenza MIT.
