<p align="center"><img src="assets/images/logo.png" alt="SHOWDOWN logo" width="180"></p>

<h1 align="center">SHOWDOWN — Epic Vault · PC Check</h1>
<p align="center">Il launcher che conta i tuoi giochi Epic, ti dice quali girano sul tuo PC e ti mostra trailer, screenshot e requisiti minimi/consigliati prima di installare.</p>

<p align="center">
  <img alt="Licenza MIT" src="https://img.shields.io/badge/license-MIT-blue.svg">
  <img alt="Sito statico" src="https://img.shields.io/badge/build-nessuna%20build%20richiesta-brightgreen.svg">
  <img alt="Deploy Netlify" src="https://img.shields.io/badge/deploy-Netlify-00C7B7.svg">
</p>

> Progetto fan-made, **non affiliato a Epic Games**. Requisiti minimi/consigliati dalle schede pubbliche dei publisher; trailer e screenshot dai feed pubblici Steam del rispettivo publisher.

## Funzionalità

- **Conteggio libreria Epic** in tempo reale: totali, ottimali, giocabili, con compromessi, non compatibili, GB occupati.
- **Rilevamento automatico del PC** nel browser (GPU via WebGL, core CPU, RAM, schermo, OS) + selettori per precisare modello CPU/GPU/RAM/disco: i browser nascondono il modello esatto di CPU e la RAM oltre 8 GB.
- **Compatibilità per gioco**: confronto voce per voce minimi vs consigliati vs il tuo PC, verdetto (Ottimale / Giocabile / Con compromessi / Non compatibile) e stima FPS.
- **Scheda completa prima di installare**: descrizione gameplay, trailer ufficiale inline, galleria screenshot ingrandibili.
- **Catalogo di 38 titoli Epic** con requisiti reali, filtri per genere e ordinamento per facilità di esecuzione.
- **Importazione libreria Epic**: login ufficiale Epic (nessuna password nel sito) + manifesti `.item` del Launcher, file `.json/.txt/.csv/.html`, elenchi incollati, export Legendary/Heroic. **In locale**, `server.py` espone `/api/local-scan`: il pulsante “Scansiona automaticamente il mio PC” legge da solo i manifesti Epic/Legendary/Heroic sul disco (solo nomi dei giochi, nessun token/cookie). Epic non offre API pubbliche per la libreria personale a siti terzi: i manifesti locali sono la via reale e sicura.
- Dati salvati **solo nel browser** (localStorage): libreria, preferiti, spec PC, account collegato.

## Avvio locale (con trailer inline)

```bash
python3 server.py          # oppure: python3 server.py 8765
# apri http://127.0.0.1:8765/
```

`server.py` usa solo la libreria standard Python: serve il sito e fa da ponte verso il feed pubblico Steam (`/api/steam`), così in locale si vedono inline più trailer HLS dal feed. Quando il feed non è raggiungibile (sito statico online), la scheda mostra automaticamente l’**embed YouTube ufficiale** del gioco — ID verificati uno a uno per tutti i 38 titoli del catalogo, più link diretto a YouTube/Epic per i giochi personalizzati.

## Mettere online — Netlify (consigliato, ~5 minuti)

È un sito statico (HTML/CSS/JS, nessuna build): Netlify è il percorso più semplice.

1. **Crea la repo GitHub** (pubblica): su github.com → *New repository* → nome `showdown-epic-vault`, spunta *Public*, *Add a README* **no** (lo abbiamo già), poi crea.
2. ** caricala dal terminale** nella cartella del progetto:
   ```bash
   git init && git add . && git commit -m "SHOWDOWN v1"
   git branch -M main
   git remote add origin https://github.com/TUO-USERNAME/showdown-epic-vault.git
   git push -u origin main
   ```
   (in alternativa: trascina la cartella su github.com → *Add file → Upload files*.)
3. **Netlify**: app.netlify.com → *Add new site → Import an existing project* → *GitHub* → scegli `showdown-epic-vault` → *Deploy site* (build command vuoto e publish `.` sono già in `netlify.toml`).
4. In ~1 minuto hai l’URL pubblico `https://nome-sito.netlify.app` (rinominabile gratis in *Site settings → Change site name*).

**Senza GitHub (drag & drop):** su app.netlify.com → *Sites → Want to deploy a new site without connecting to GitHub?* → trascina la cartella del progetto. Fatto, stesso URL pubblico.

### Alternativa: Vercel
È altrettanto semplice: vercel.com → *Add New → Project* → importa la repo GitHub → framework preset *Other* → *Deploy*. Per questo progetto statico non offre vantaggi rispetto a Netlify, quindi resta la seconda scelta.

> Nota online: su Netlify/Vercel non c’è `server.py`, quindi il feed Steam multi-trailer non è disponibile — ma i trailer ufficiali si vedono comunque inline tramite embed YouTube (uno per ciascuno dei 38 titoli del catalogo, ID verificato), oltre a screenshot, copertine e link a YouTube/Epic. In locale con `server.py` vedi anche gli altri trailer HLS dal feed Steam. Libreria e verdetti PC funzionano identici ovunque. La **scansione automatica del PC** invece è solo locale (una pagina pubblica non può leggere il tuo disco): online si usa il picker/selettore della cartella Manifests — stesso contenuto, un passaggio in più.

## Struttura

```
index.html            # interfaccia (sidebar, viste, modali)
assets/css/style.css  # tema cyberpunk, animazioni, responsive
assets/js/data.js     # catalogo 38 giochi + requisiti + database GPU
assets/js/app.js      # rilevamento PC, compatibilità, import Epic, media
assets/images/        # logo.png (emblem) e logo.svg (vettoriale/favicon)
server.py             # server locale + ponte feed Steam
netlify.toml          # configurazione deploy Netlify
```

## Licenza

MIT — vedi [LICENSE](LICENSE). Copertine, trailer e screenshot appartengono ai rispettivi publisher; i dati di compatibilità sono stime tecniche basate sulle schede pubbliche.
