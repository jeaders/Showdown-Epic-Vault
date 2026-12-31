/* SHOWDOWN — logica: rilevamento PC, confronto requisiti, import Epic, media Steam */
(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var norm=function(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/['’`]/g," ").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()};
var CATALOG=window.SHOWDOWN_CATALOG||[];
var GPU_DB=window.SHOWDOWN_GPU_DB||[];
var CPU_PRESETS=window.SHOWDOWN_CPU_PRESETS||[];
var YT_MAP=window.SHOWDOWN_YT||{};
CATALOG.forEach(function(g){ if(YT_MAP[g.id]) g.yt=YT_MAP[g.id]; });
var LS={lib:"showdown_lib_v1",custom:"showdown_custom_v1",fav:"showdown_fav_v1",pc:"showdown_pc_auto_v1",ov:"showdown_pc_ov_v1",demo:"showdown_demo_seen_v1",view:"showdown_view_v1",profiles:"showdown_pc_profiles_v1",checked:"showdown_checked_v1"};
function lsGet(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function lsDel(k){try{localStorage.removeItem(k)}catch(e){}}

var DEMO_IDS=["fortnite","gta5","witcher3","rocketleague","cyberpunk","eldenring","control","godofwar","fc24","stray","civ6","alanwake2"];
var PRESETS={
 leggero:{label:"Leggero",min:{cpu:"Intel Core i3 / Ryzen 3",gpu:"GTX 1050 Ti / RX 560",ram:8,vram:4,cs:32,gs:28},rec:{cpu:"Intel Core i5 / Ryzen 5",gpu:"GTX 1660 / RX 5600",ram:16,vram:6,cs:52,gs:48}},
 medio:{label:"Medio",min:{cpu:"Intel Core i5-8400 / Ryzen 5 2600",gpu:"GTX 1060 6GB / RX 580",ram:8,vram:6,cs:50,gs:44},rec:{cpu:"Intel Core i7-9700K / Ryzen 5 5600X",gpu:"RTX 3060 Ti / RX 6700 XT",ram:16,vram:8,cs:68,gs:68}},
 impegnante:{label:"Impegnante",min:{cpu:"Intel Core i7-10700K / Ryzen 5 5600X",gpu:"RTX 3060 Ti / RX 6700 XT",ram:16,vram:8,cs:68,gs:68},rec:{cpu:"Intel Core i9-13900K / Ryzen 9 7950X",gpu:"RTX 4070 / RX 7800 XT",ram:32,vram:12,cs:86,gs:82}},
 ultra:{label:"Ultra",min:{cpu:"Intel Core i9 / Ryzen 9",gpu:"RTX 4070 Ti / RX 7900 XT",ram:32,vram:12,cs:84,gs:86},rec:{cpu:"Intel Core i9-14900K / Ryzen 9 7950X3D",gpu:"RTX 4090 / RX 7900 XTX",ram:32,vram:16,cs:95,gs:98}}
};

/* ---------------- STATE ---------------- */
var library=lsGet(LS.lib,null); /* null = prima visita */
var firstVisit=(library===null);
if(firstVisit) library=DEMO_IDS.slice();
var customGames=lsGet(LS.custom,{});
var favorites=lsGet(LS.fav,[]);
var profiles=lsGet(LS.profiles,[]);
var checkedMap=lsGet(LS.checked,{});
var autoPC=lsGet(LS.pc,{cores:8,ram:16,os:"Windows",res:"—",gpuName:"Rilevamento…",gpuScore:40,rawGpu:"",storageGB:null,conn:""});
var overrides=lsGet(LS.ov,{});
var libFilter="all", catGenre="Tutti", searchQ="";
var mediaCache={};
var heroTimer=null, heroIdx=0, heroGames=[];

function saveLib(){lsSet(LS.lib,library)}
function saveCustom(){lsSet(LS.custom,customGames)}
function inLibrary(id){return library.indexOf(id)>=0}
function getGame(id){
  for(var i=0;i<CATALOG.length;i++) if(CATALOG[i].id===id) return CATALOG[i];
  return customGames[id]||null;
}
function allLibraryGames(){return library.map(getGame).filter(Boolean)}
function getPC(){
  var pc={cores:autoPC.cores||8,os:autoPC.os||"—",res:autoPC.res||"—",conn:autoPC.conn||""};
  pc.gpuName=overrides.gpuName||autoPC.gpuName||"Sconosciuta";
  pc.gpuScore=(overrides.gpuScore!=null?overrides.gpuScore:(autoPC.gpuScore!=null?autoPC.gpuScore:40));
  pc.gpuSource=overrides.gpuName?"manual":"auto";
  pc.rawGpu=autoPC.rawGpu||"";
  pc.cpuScore=(overrides.cpuScore!=null?overrides.cpuScore:cpuScoreFromCores(pc.cores));
  pc.cpuLabel=overrides.cpuLabel||(pc.cores+" core logici · modello da precisare");
  pc.cpuSource=overrides.cpuLabel?"manual":"auto";
  pc.ram=(overrides.ram!=null?overrides.ram:(autoPC.ram||16));
  pc.ramSource=(overrides.ram!=null?"manual":"auto");
  pc.storageGB=(overrides.storageGB!=null?overrides.storageGB:(autoPC.storageGB!=null?autoPC.storageGB:null));
  pc.storageSource=(overrides.storageGB!=null?"manual":"auto");
  pc.vram=vramFromScore(pc.gpuScore);
  return pc;
}
function cpuScoreFromCores(c){ if(c>=16)return 84; if(c>=12)return 76; if(c>=8)return 64; if(c>=6)return 50; if(c>=4)return 36; return 22; }
function vramFromScore(s){ if(s>=90)return 16; if(s>=80)return 12; if(s>=62)return 8; if(s>=48)return 6; if(s>=36)return 4; if(s>=22)return 2; return 1; }
function gpuTierLabel(s){ if(s>=85)return "Fascia Ultra — 4K e ray tracing"; if(s>=70)return "Fascia Alta — 1440p fluido"; if(s>=50)return "Fascia Media — 1080p solido"; if(s>=32)return "Fascia Entry — 1080p con compromessi"; return "Grafica integrata / entry — giochi leggeri"; }

/* ---------------- VALUTAZIONE COMPATIBILITÀ ---------------- */
function evaluate(game,pcOverride){
  var pc=pcOverride||getPC();
  if(game.unknownSpecs){
    return {status:"unknown",label:"SPEC DA VERIFICARE",short:"Da verificare",checks:[],fpsText:"Imposta la fascia del gioco per sapere se gira sul tuo PC",pc:pc,game:game};
  }
  function lvl(mine,minV,recV){ return mine>=recV?"ok":(mine>=minV?"mid":"bad"); }
  var cCpu=lvl(pc.cpuScore,game.min.cs,game.rec.cs);
  var cGpu=lvl(pc.gpuScore,game.min.gs,game.rec.gs);
  var cRam=lvl(pc.ram,game.min.ram,game.rec.ram);
  var cVram=lvl(pc.vram,game.min.vram,game.rec.vram);
  var checks=[
    {key:"cpu",label:"Processore",mine:pc.cpuLabel,mineShort:pc.cpuScore+"/100",min:game.min.cpu,rec:game.rec.cpu,level:cCpu},
    {key:"gpu",label:"Scheda video",mine:pc.gpuName,mineShort:pc.gpuScore+"/100",min:game.min.gpu,rec:game.rec.gpu,level:cGpu},
    {key:"ram",label:"RAM",mine:pc.ram+" GB",mineShort:pc.ram+" GB",min:game.min.ram+" GB",rec:game.rec.ram+" GB",level:cRam},
    {key:"vram",label:"VRAM (memoria GPU)",mine:"≈ "+pc.vram+" GB (stima fascia)",mineShort:"≈ "+pc.vram+" GB",min:game.min.vram+" GB",rec:game.rec.vram+" GB",level:cVram}
  ];
  var allMin=(cCpu!=="bad"&&cGpu!=="bad"&&cRam!=="bad"&&cVram!=="bad");
  var allRec=(cCpu==="ok"&&cGpu==="ok"&&cRam==="ok"&&cVram==="ok");
  var st;
  if(allRec) st="optimal";
  else if(allMin) st="playable";
  else{
    var gpuNear=pc.gpuScore>=game.min.gs-12, cpuNear=pc.cpuScore>=game.min.cs-14, ramNear=pc.ram>=game.min.ram-4;
    var vramNear=pc.vram>=game.min.vram-2;
    if(ramNear&&cpuNear&&gpuNear&&vramNear&&!(cRam==="bad"&&cGpu==="bad")&&!(pc.gpuScore<game.min.gs-12)) st="compromise";
    else if(cGpu!=="bad"&&cRam!=="bad"&&cpuNear) st="compromise";
    else if(cGpu==="mid"&&cCpu!=="bad"&&cRam==="bad"&&ramNear) st="compromise";
    else st="blocked";
  }
  var ratio=game.rec.gs?pc.gpuScore/game.rec.gs:1;
  var w=parseInt((pc.res||"1920").split("x")[0],10)||1920;
  var resF=w>=2560?0.72:(w>=1600?0.9:1.12);
  var fps=Math.round(Math.max(8,Math.min(240,ratio*78*resF)));
  var fpsText;
  if(st==="optimal") fpsText="Attesi ≈ "+Math.max(60,fps)+" fps all’impostazione consigliata";
  else if(st==="playable") fpsText="Attesi ≈ "+Math.max(30,fps)+" fps (1080p, dettagli medi/alti)";
  else if(st==="compromise") fpsText="≈ "+Math.max(18,Math.round(fps*0.6))+"–"+Math.max(24,Math.round(fps*0.8))+" fps a qualità bassa";
  else fpsText="Sotto i requisiti minimi: cali e stutter probabili";
  var labels={optimal:"OTTIMALE SUL TUO PC",playable:"GIOCABILE",compromise:"CON COMPROMESSI",blocked:"NON COMPATIBILE"};
  var shorts={optimal:"Ottimale",playable:"Giocabile",compromise:"Compromessi",blocked:"Non compatibile"};
  return {status:st,label:labels[st],short:shorts[st],checks:checks,fpsText:fpsText,pc:pc,game:game};
}
/* Promemoria controlli + configurazioni salvate */
function checkedAt(id){var v=checkedMap[id];if(!v)return null;var t=Date.parse(v);return isNaN(t)?null:t}
function isStale(g){var t=checkedAt(g.id);return !t||(Date.now()-t>30*864e5)}
function fmtDate(ts){try{return new Date(ts).toLocaleDateString("it-IT",{day:"numeric",month:"short",year:"numeric"})}catch(e){return ""}}
function profileToPC(p){
  var cur=getPC();
  return {cores:cur.cores,os:cur.os,res:cur.res,conn:cur.conn,gpuName:p.gpuName,gpuScore:p.gpuScore,gpuSource:"manual",rawGpu:"",cpuScore:p.cpuScore,cpuLabel:p.cpuLabel,cpuSource:"manual",ram:p.ram,ramSource:"manual",storageGB:(p.storageGB!=null?p.storageGB:cur.storageGB),storageSource:"manual",vram:vramFromScore(p.gpuScore)};
}
function countsForPC(pc){var c={optimal:0,playable:0,compromise:0,blocked:0,unknown:0};allLibraryGames().forEach(function(g){c[evaluate(g,pc).status]++});return c}
function verdictBannerText(ev){
  var g=ev.game;
  if(ev.status==="optimal") return {t:"«"+g.title+"» gira alla perfezione qui",b:"Supera requisiti consigliati su CPU, GPU, RAM e VRAM. Puoi installarlo e puntare a qualità alta senza pensieri. "+ev.fpsText+"."};
  if(ev.status==="playable") return {t:"«"+g.title+"» è giocabile sul tuo PC",b:"Rispetta tutti i requisiti minimi. Alcuni componenti sono sotto la configurazione consigliata: abbassa qualche dettaglio per restare fluido. "+ev.fpsText+"."};
  if(ev.status==="compromise") return {t:"«"+g.title+"» parte, ma con compromessi",b:"Sei vicino ai minimi: con risoluzione/detail ridotti e impostazioni basse dovrebbe essere giocabile rallentando poco. "+ev.fpsText+". Valuta un upgrade di RAM/GPU se vuoi di più."};
  if(ev.status==="blocked") return {t:"«"+g.title+"» è sopra le capacità di questo PC",b:"Almeno un componente è sotto i requisiti minimi (vedi la tabella). Installarlo ora significherebbe crash o fps ingestibili: meglio rimandarlo a un upgrade."};
  return {t:"Requisiti di «"+g.title+"» da verificare",b:"Questo gioco è stato aggiunto come personalizzato e non è nel catalogo con schede pubbliche. Scegli sotto la fascia di potenza per ottenere un verdetto."};
}

/* ---------------- MEDIA / IMMAGINI ---------------- */
function coverUrl(g){ return g.steam?("https://cdn.cloudflare.steamstatic.com/steam/apps/"+g.steam+"/library_600x900.jpg"):null; }
function heroUrl(g){ return g.steam?("https://cdn.cloudflare.steamstatic.com/steam/apps/"+g.steam+"/library_hero.jpg"):null; }
function fallbackArt(g,big){
  var initials=g.title.split(/\s+/).filter(Boolean).slice(0,2).map(function(w){return w.charAt(0).toUpperCase()}).join("");
  var c=g.grad||["#312e81","#7c3aed"];
  if(big){
    return '<div class="fallback-art" style="background:linear-gradient(155deg,'+c[0]+','+c[1]+')"><span class="fa-mono">'+esc(initials)+'</span></div>';
  }
  return '<div class="fallback-art" style="background:linear-gradient(155deg,'+c[0]+','+c[1]+')">'+
    '<span class="fa-mono">'+esc(initials)+'</span>'+
    '<span class="fa-title">'+esc(g.title)+'</span><span class="fa-sub">EPIC GAMES STORE</span></div>';
}
function verdictPill(ev){ return '<span class="verdict v-'+ev.status+'">'+(ev.status==="optimal"?"● ":ev.status==="playable"?"▶ ":ev.status==="compromise"?"! ":"✕ ")+esc(ev.label)+'</span>'; }

/* ---------------- CARD ---------------- */
function cardHTML(g,ev,inLib,delay){
  var fav=favorites.indexOf(g.id)>=0;
  var cu=coverUrl(g);
  var tags=(g.genres||[]).slice(0,2).map(function(t){return '<span class="gtag">'+esc(t)+'</span>'}).join("");
  var btn=inLib?'<button class="mini-btn inlib" data-remove="'+g.id+'" title="Rimuovi dalla libreria">✓ In libreria</button>'
               :'<button class="mini-btn" data-add="'+g.id+'">＋ Aggiungi</button>';
  return '<article class="card" data-open-game="'+g.id+'" style="animation-delay:'+Math.min((delay||0)*45,540)+'ms">'+
    '<div class="card-cover">'+fallbackArt(g)+
      (cu?'<img loading="lazy" alt="Copertina di '+esc(g.title)+'" src="'+cu+'" onerror="this.remove()">':"")+
      '<span class="shine"></span>'+verdictPill(ev)+
      '<button class="fav-btn'+(fav?" on":"")+'" data-fav="'+g.id+'" aria-label="Preferito">'+(fav?"★":"☆")+'</button>'+
    '</div><div class="card-body">'+
      '<div class="card-title" title="'+esc(g.title)+'">'+esc(g.title)+'</div>'+
      '<div class="card-sub">'+(g.year||"")+(g.custom?" · personalizzato":"")+' · <span class="fps-est">'+esc(ev.short)+'</span></div>'+
      '<div class="card-tags">'+tags+'</div>'+
      ((g.size&&ev.pc.storageGB!=null)?('<div class="card-fit '+(ev.pc.storageGB>=g.size?"fit-ok":"fit-no")+'">'+(ev.pc.storageGB>=g.size?("✓ Ci entra nei "+ev.pc.storageGB+" GB liberi"):("✕ Supera i "+ev.pc.storageGB+" GB liberi"))+'</div>'):"")+
      '<div class="card-foot"><span class="card-size"><b>'+(g.size||"?")+'</b> GB</span>'+btn+'</div>'+
    '</div></article>';
}
function emptyHTML(t,b){return '<div class="empty" style="grid-column:1/-1"><div class="empty-art">◇</div><h3>'+esc(t)+'</h3><p>'+esc(b||"")+'</p></div>'}

/* ---------------- RENDER: HOME ---------------- */
function animateCount(el,to,suffix){
  if(!el)return; suffix=suffix||""; var start=performance.now(),dur=900;
  function tick(t){var p=Math.min(1,(t-start)/dur);var v=Math.round(to*(1-Math.pow(1-p,3)));el.textContent=v+suffix;if(p<1)requestAnimationFrame(tick)}
  requestAnimationFrame(tick);
}
function renderStats(){
  var games=allLibraryGames(), opt=0,play=0,block=0,size=0;
  games.forEach(function(g){var e=evaluate(g); size+=g.size||0;
    if(e.status==="optimal")opt++; else if(e.status==="playable"||e.status==="compromise")play++; else if(e.status==="blocked")block++;});
  animateCount($("#statTotal"),games.length);
  animateCount($("#statOptimal"),opt);
  animateCount($("#statPlayable"),opt+play);
  animateCount($("#statBlocked"),block);
  $("#statSize").textContent=size>=1000?((size/1000).toFixed(1).replace(".",",")+" TB"):Math.round(size)+" GB";
  $("#navLibCount").textContent=games.length;
  $("#libTitleCount").textContent=games.length+(games.length===1?" gioco":" giochi");
  var demoOn=firstVisit&&!lsGet(LS.demo,false)&&library.length&&DEMO_IDS.every(function(id){return library.indexOf(id)>=0});
  var b=$("#demoBanner"); if(b) b.style.display=demoOn?"flex":"none";
}
function pickHero(){
  var lib=allLibraryGames().map(function(g){return {g:g,ev:evaluate(g)}}).filter(function(x){return x.ev.status==="optimal"||x.ev.status==="playable"});
  lib.sort(function(a,b){return (b.g.pop||0)-(a.g.pop||0)});
  var picks=lib.slice(0,3).map(function(x){return x.g});
  if(picks.length<3){ CATALOG.slice().sort(function(a,b){return b.pop-a.pop}).forEach(function(g){ if(picks.length<3&&picks.indexOf(g)<0)picks.push(g); }); }
  return picks;
}
function renderHero(){
  heroGames=pickHero(); heroIdx=0;
  var wrap=$("#heroSlides"),cont=$("#heroContent"),dots=$("#heroDots");
  if(!heroGames.length){wrap.innerHTML="";cont.innerHTML="";dots.innerHTML="";return}
  wrap.innerHTML=heroGames.map(function(g,i){
    var hu=heroUrl(g);
    return '<div class="hero-slide'+(i===0?" on":"")+'">'+(hu?'<img alt="" src="'+hu+'" onerror="this.remove()">'+fallbackArt(g,true):fallbackArt(g,true))+'</div>';
  }).join("");
  dots.innerHTML=heroGames.map(function(g,i){return '<button data-hero="'+i+'" class="'+(i===0?"on":"")+'" aria-label="Slide '+(i+1)+'"></button>'}).join("");
  renderHeroSlide();
  if(heroTimer)clearInterval(heroTimer);
  heroTimer=setInterval(function(){heroIdx=(heroIdx+1)%heroGames.length;renderHeroSlide()},6500);
}
function renderHeroSlide(){
  var g=heroGames[heroIdx]; if(!g)return;
  var ev=evaluate(g);
  $$(".hero-slide").forEach(function(s,i){s.classList.toggle("on",i===heroIdx)});
  $$("#heroDots button").forEach(function(d,i){d.classList.toggle("on",i===heroIdx)});
  var c=$("#heroContent");
  c.innerHTML='<span class="hero-eyebrow"><span class="dot"></span>'+(heroIdx===0?"IN EVIDENZA SULLA TUA LIBRERIA":"SCELTO PER IL TUO PC")+'</span>'+
    '<h2>'+esc(g.title)+'</h2><p class="hero-desc">'+esc((g.desc||"").slice(0,190))+'…</p>'+
    '<div class="hero-meta"><span>'+(g.year||"")+'</span><span>'+(g.genres||[]).join(" · ")+'</span><span>⭱ '+(g.size||"?")+' GB</span><span>'+esc(ev.short)+' sul tuo PC</span></div>'+
    '<div class="hero-actions"><button class="btn primary" data-open-game="'+g.id+'" data-tab="video">▶ &nbsp;Guarda trailer e screenshot</button>'+
    '<button class="btn ghost" data-open-game="'+g.id+'">Scheda completa e requisiti</button></div>';
}
function matchesSearch(g){
  if(!searchQ)return true;
  var hay=norm(g.title+" "+(g.genres||[]).join(" ")+" "+(g.aliases||[]).join(" "));
  return norm(searchQ).split(" ").every(function(t){return hay.indexOf(t)>=0});
}
function renderHome(){
  var playable=allLibraryGames().map(function(g){return{g:g,ev:evaluate(g)}})
    .filter(function(x){return (x.ev.status==="optimal"||x.ev.status==="playable")&&matchesSearch(x.g)})
    .sort(function(a,b){return (b.g.pop||0)-(a.g.pop||0)}).slice(0,8);
  $("#homePlayable").innerHTML=playable.length?playable.map(function(x,i){return cardHTML(x.g,x.ev,true,i)}).join(""):emptyHTML("Nessun gioco “pronto” trovato","Importa la tua libreria Epic oppure adatta le spec nella sezione Il mio PC.");
  var cat=CATALOG.filter(matchesSearch).sort(function(a,b){return b.pop-a.pop}).slice(0,4);
  $("#homeCatalog").innerHTML=cat.map(function(g,i){return cardHTML(g,evaluate(g),inLibrary(g.id),i)}).join("")||emptyHTML("Nessun risultato","Prova un’altra ricerca.");
}

/* ---------------- RENDER: LIBRERIA & CATALOGO ---------------- */
function libPass(ev,g){
  if(libFilter==="all")return true;
  if(libFilter==="fav")return favorites.indexOf(g.id)>=0;
  if(libFilter==="stale")return isStale(g);
  if(libFilter==="playable")return ev.status==="playable";
  return ev.status===libFilter;
}
function getFilteredLibrary(){
  var sort=$("#libSort").value;
  var items=allLibraryGames().map(function(g,idx){return{g:g,ev:evaluate(g),idx:idx}}).filter(function(x){return matchesSearch(x.g)&&libPass(x.ev,x.g)});
  if(sort==="name")items.sort(function(a,b){return a.g.title.localeCompare(b.g.title)});
  else if(sort==="size")items.sort(function(a,b){return (b.g.size||0)-(a.g.size||0)});
  else if(sort==="ease")items.sort(function(a,b){return a.g.rec.gs-b.g.rec.gs});
  else items.sort(function(a,b){return a.idx-b.idx});
  return items;
}
function renderLibrary(){
  var items=getFilteredLibrary();
  $("#libraryGrid").innerHTML=items.length?items.map(function(x,i){return cardHTML(x.g,x.ev,true,i)}).join(""):emptyHTML("Nessun gioco con questo filtro","Importa la tua libreria o cambia filtro per vedere tutto.");
  $("#libResultLine").textContent=items.length+" giochi visualizzati · libreria totale: "+library.length+" giochi";
}
/* Export libreria: CSV (download) e PDF (stampa) */
function csvCell(v){return '"'+String(v==null?"":v).replace(/"/g,'""')+'"'}
function exportCSV(){
  var rows=getFilteredLibrary();
  var lines=[["Titolo","Anno","Genere","Dimensioni (GB)","Verdetto","FPS stimati","Ultimo controllo compatibilita"].map(csvCell).join(";")];
  rows.forEach(function(x){var g=x.g,t=checkedAt(g.id);lines.push([g.title,g.year||"",(g.genres||[]).join(" + "),g.size||"",x.ev.short,x.ev.fpsText,t?fmtDate(t):"Mai controllato"].map(csvCell).join(";"))});
  var blob=new Blob(["\ufeff"+lines.join("\r\n")],{type:"text/csv;charset=utf-8"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="showdown-libreria.csv";document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href)},2500);
  toast("Esportati "+rows.length+" giochi in <b>showdown-libreria.csv</b> (vista corrente della libreria).","ok");
}
function exportPDF(){
  var rows=getFilteredLibrary();
  var pa=$("#printArea");if(!pa)return;
  pa.innerHTML='<h1>SHOWDOWN — La tua libreria Epic</h1><p>Esportata il '+fmtDate(Date.now())+' · '+rows.length+' giochi · Verdetti calcolati sulle spec correnti del PC</p>'+
    '<table class="print-table"><thead><tr><th>Gioco</th><th>Anno</th><th>Genere</th><th>GB</th><th>Verdetto</th><th>FPS stimati</th><th>Ultimo controllo</th></tr></thead><tbody>'+
    rows.map(function(x){var g=x.g,t=checkedAt(g.id);return '<tr><td>'+esc(g.title)+'</td><td>'+esc(g.year||"—")+'</td><td>'+esc((g.genres||[]).join(", "))+'</td><td>'+(g.size||"?")+'</td><td>'+esc(x.ev.short)+'</td><td>'+esc(x.ev.fpsText)+'</td><td>'+(t?fmtDate(t):"Mai")+'</td></tr>'}).join("")+
    '</tbody></table><p class="print-foot">© 2026 Alex Mirici — Web Developer · SHOWDOWN è un progetto fan-made, non affiliato a Epic Games. Verdetti basati sulle schede pubbliche dei requisiti.</p>';
  window.print();
}
function renderCatalog(){
  var genres=["Tutti"]; CATALOG.forEach(function(g){(g.genres||[]).forEach(function(t){if(genres.indexOf(t)<0)genres.push(t)})});
  var cf=$("#catFilters");
  cf.innerHTML=genres.map(function(t){return '<button class="chip'+(t===catGenre?" active":"")+'" data-genre="'+esc(t)+'">'+esc(t)+'</button>'}).join("");
  var sort=$("#catSort").value;
  var items=CATALOG.filter(function(g){return matchesSearch(g)&&(catGenre==="Tutti"||(g.genres||[]).indexOf(catGenre)>=0)})
    .map(function(g){return{g:g,ev:evaluate(g)}});
  if(sort==="name")items.sort(function(a,b){return a.g.title.localeCompare(b.g.title)});
  else if(sort==="ease")items.sort(function(a,b){return a.g.rec.gs-b.g.rec.gs});
  else if(sort==="size")items.sort(function(a,b){return (b.g.size||0)-(a.g.size||0)});
  else items.sort(function(a,b){return b.g.pop-a.g.pop});
  $("#catalogGrid").innerHTML=items.length?items.map(function(x,i){return cardHTML(x.g,x.ev,inLibrary(x.g.id),i)}).join(""):emptyHTML("Nessun titolo trovato","Prova con un altro nome o genere.");
  $("#catResultLine").textContent=items.length+" titoli nel catalogo · "+CATALOG.filter(function(g){return inLibrary(g.id)}).length+" già nella tua libreria";
}

/* ---------------- RENDER: PC ---------------- */
function srcBadge(src){return '<span class="sp-src'+(src==="manual"?" man":"")+'">'+(src==="manual"?"MANUALE":"RILEVATO")+'</span>'}
function renderPC(){
  var pc=getPC();
  var cards=[
    {ic:"▣",label:"SCHEDA VIDEO · GPU",val:pc.gpuName,sub:gpuTierLabel(pc.gpuScore)+(pc.rawGpu&&pc.gpuSource==="auto"?" — "+pc.rawGpu:""),src:pc.gpuSource,gauge:pc.gpuScore},
    {ic:"⬢",label:"PROCESSORE · CPU",val:pc.cpuLabel,sub:pc.cpuSource==="auto"?"Il browser rivela solo i core: scegli il modello nei selettori per la precisione.":"Model­lo impostato da te.",src:pc.cpuSource,gauge:pc.cpuScore},
    {ic:"▦",label:"MEMORIA RAM",val:pc.ram+" GB",sub:pc.ramSource==="auto"?"Valore dichiarato dal browser (può essere limitato a 8 GB).":"Valore impostato da te.",src:pc.ramSource,gauge:Math.min(100,pc.ram/32*100)},
    {ic:"⭱",label:"SPAZIO DISCO",val:pc.storageGB!=null?(pc.storageGB+" GB liberi"):"Da indicare",sub:pc.storageGB!=null?"Confrontato con la dimensione di ogni gioco.":"Dicci lo spazio libero per i verdetti “ci sta?”.",src:pc.storageSource,gauge:pc.storageGB!=null?Math.min(100,pc.storageGB/8):0},
    {ic:"▭",label:"SCHERMO",val:pc.res,sub:pc.conn?"Connessione: "+pc.conn:"Risoluzione del display corrente.",src:"auto",gauge:70},
    {ic:"⌁",label:"SISTEMA OPERATIVO",val:pc.os,sub:"Browser: "+(navigator.userAgentData&&navigator.userAgentData.platform?navigator.userAgentData.platform:navigator.platform),src:"auto",gauge:100}
  ];
  $("#pcGrid").innerHTML=cards.map(function(c,i){
    return '<article class="spec-card" style="animation-delay:'+(i*60)+'ms">'+srcBadge(c.src)+'<div class="sp-ic">'+c.ic+'</div><p class="sp-label">'+c.label+'</p><p class="sp-value">'+esc(c.val)+'</p><p class="sp-sub">'+esc(c.sub)+'</p>'+(c.gauge!=null?'<div class="gauge"><i style="width:'+Math.round(c.gauge)+'%"></i></div>':"")+'</article>';
  }).join("");
  /* sintesi */
  var games=allLibraryGames();
  var counts={optimal:0,playable:0,compromise:0,blocked:0,unknown:0};
  games.forEach(function(g){counts[evaluate(g).status]++});
  $("#compatSummary").innerHTML=
    compatRow("Ottimali sul tuo PC","background:linear-gradient(92deg,#34d399,#a3e635)",counts.optimal)+
    compatRow("Giocabili ai minimi","linear-gradient(92deg,#22d3ee,#34d399)",counts.playable)+
    compatRow("Con compromessi (qualità bassa)","linear-gradient(92deg,#fbbf24,#fb923c)",counts.compromise)+
    compatRow("Non compatibili","linear-gradient(92deg,#fb7185,#e11d48)",counts.blocked)+
    (counts.unknown?compatRow("Da verificare (personalizzati)","#9aa3b8",counts.unknown):"");
  var byEase=games.slice().sort(function(a,b){return a.rec.gs-b.rec.gs});
  var byHeavy=games.slice().sort(function(a,b){return b.rec.gs-a.rec.gs});
  $("#pcLightest").innerHTML=rankHTML(byEase.slice(0,5));
  $("#pcHeaviest").innerHTML=rankHTML(byHeavy.slice(0,5));
  renderProfiles(pc);
  /* sidebar + badge */
  $("#sideRes").textContent=pc.res; $("#sideCpu").textContent=pc.cores+" core";
  $("#sideRam").textContent=pc.ram+" GB"; $("#sideGpu").textContent=pc.gpuName; $("#sideGpu").title=pc.rawGpu||pc.gpuName;
  $("#sideGpuBar").style.width=pc.gpuScore+"%";
  $("#sideTier").textContent=gpuTierLabel(pc.gpuScore)+" · potenza "+pc.gpuScore+"/100";
  $("#topPcBadge").textContent="⬢ "+pc.gpuName+" · "+pc.ram+" GB";
  /* stato override */
  var ov=[]; if(overrides.gpuName)ov.push("GPU: "+overrides.gpuName); if(overrides.cpuLabel)ov.push("CPU: "+overrides.cpuLabel); if(overrides.ram!=null)ov.push("RAM: "+overrides.ram+" GB"); if(overrides.storageGB!=null)ov.push("Disco: "+overrides.storageGB+" GB");
  $("#ovStatus").textContent=ov.length?("Spec manuali attive: "+ov.join(" · ")):"Nessuna spec manuale: sto usando il solo rilevamento automatico.";
  if(overrides.ram!=null){$("#ovRam").value=overrides.ram;$("#ovRamVal").textContent=overrides.ram+" GB"}
}
var EXAMPLE_PROFILES={
  casa:{name:"PC casa",gpuName:"RTX 4070",gpuScore:80,cpuLabel:"Intel Core i7-13700K · Ryzen 7 7700X / 5800X3D",cpuScore:86,ram:32,storageGB:512},
  portatile:{name:"Portatile",gpuName:"Intel Iris Xe (integrata)",gpuScore:20,cpuLabel:"Intel Core i5-10400F · Ryzen 5 3600 · i7-8700K",cpuScore:58,ram:16,storageGB:256}
};
function renderProfiles(currentPC){
  var box=$("#pcCompare");if(!box)return;
  function rowHTML(name,sub,counts,isCurrent,pid){
    return '<div class="compat-row" style="align-items:center"><span><b style="color:#fff">'+esc(name)+'</b><span class="muted small block">'+esc(sub)+' — <span class="ok-t">'+counts.optimal+' ottimali</span> · '+counts.playable+' giocabili · <span class="bad-t">'+counts.blocked+' bloccati</span>'+(counts.unknown?(' · '+counts.unknown+' da verificare'):"")+'</span></span>'+
      (isCurrent?'<span class="tag">ATTUALE</span>':'<span class="row gap"><button class="mini-btn" data-apply-profile="'+pid+'">Applica</button><button class="mini-btn inlib" data-del-profile="'+pid+'" title="Elimina configurazione">✕</button></span>')+'</div>';
  }
  var html=rowHTML("Configurazione attuale",currentPC.gpuName+" · "+currentPC.ram+" GB",countsForPC(currentPC),true,null);
  profiles.forEach(function(p){html+=rowHTML(p.name,p.gpuName+" · "+p.ram+" GB",countsForPC(profileToPC(p)),false,p.id)});
  var missingEx=Object.keys(EXAMPLE_PROFILES).filter(function(k){return !profiles.some(function(p){return norm(p.name)===norm(EXAMPLE_PROFILES[k].name)})});
  if(missingEx.length){
    html+='<div class="row gap" style="margin-top:10px">'+missingEx.map(function(k){return '<button class="btn ghost sm" data-add-example="'+k+'">＋ Esempio: '+esc(EXAMPLE_PROFILES[k].name)+'</button>'}).join("")+'</div>'+
      '<p class="muted small" style="margin-top:8px">Oppure salva qui sopra la configurazione attuale con un nome (PC casa, portatile, PC del lavoro…) e confronta in un attimo su quale dei tuoi PC gira ogni gioco.</p>';
  }
  box.innerHTML=html;
}
function saveProfiles(){lsSet(LS.profiles,profiles)}
function applyProfile(id){
  var p=null;profiles.forEach(function(x){if(x.id===id)p=x});if(!p)return;
  overrides={gpuName:p.gpuName,gpuScore:p.gpuScore,cpuLabel:p.cpuLabel,cpuScore:p.cpuScore,ram:p.ram,storageGB:p.storageGB};
  lsSet(LS.ov,overrides);populateOverrides();renderAll();
  toast("Configurazione <b>"+esc(p.name)+"</b> applicata: verdetti ricalcolati per questo PC.","ok");
}
function deleteProfile(id){
  profiles=profiles.filter(function(x){return x.id!==id});saveProfiles();renderAll();
  toast("Configurazione eliminata.");
}
function addExampleProfile(key){
  var ex=EXAMPLE_PROFILES[key];if(!ex)return;
  profiles.push(Object.assign({id:"pf-"+Date.now().toString(36)},ex));saveProfiles();renderAll();
  toast("Aggiunta la configurazione di esempio <b>"+esc(ex.name)+"</b>: confronto aggiornato qui sotto.","ok");
}
function markChecked(id){
  checkedMap[id]=new Date().toISOString();lsSet(LS.checked,checkedMap);
  var g=getGame(id);renderAll();
  if(g)openDetail(g.id,"reqs");
  toast("Promemoria aggiornato: compatibilità ricontrollata oggi.");
}
function compatRow(label,color,n){return '<div class="compat-row"><span>'+esc(label)+'</span><b style="color:#fff;background:'+color+';border-radius:8px;padding:2px 10px;color:#0a0c14">'+n+'</b></div>'}
function rankHTML(list){
  if(!list.length)return '<p class="muted small">Libreria vuota.</p>';
  return '<div class="rank-list">'+list.map(function(g){var ev=evaluate(g);return '<div class="rank-row" data-open-game="'+g.id+'"><b>'+esc(g.title)+'</b><span>'+(g.min.gs)+'–'+(g.rec.gs)+' GPU · '+esc(ev.short)+'</span></div>'}).join("")+'</div>';
}

/* ---------------- RILEVAMENTO PC ---------------- */
function detectGPUString(){
  try{
    var cv=document.createElement("canvas");
    var gl=cv.getContext("webgl2")||cv.getContext("webgl")||cv.getContext("experimental-webgl");
    if(!gl)return "";
    var ext=gl.getExtension("WEBGL_debug_renderer_info");
    if(ext){var r=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL); if(r)return String(r);}
    return String(gl.getParameter(gl.RENDERER)||"");
  }catch(e){return ""}
}
function classifyGPU(raw){
  var s=(raw||"").toLowerCase();
  for(var i=0;i<GPU_DB.length;i++){var keys=GPU_DB[i].keys;for(var j=0;j<keys.length;j++){if(s.indexOf(keys[j])>=0)return GPU_DB[i]}}
  return {name:"GPU non riconosciuta ("+(raw?raw.slice(0,26)+"…":"n/d")+")",score:18};
}
async function detectPC(){
  var raw=detectGPUString();
  var clean=raw;
  var m=raw.match(/\(([^)]+)\)/); if(m)clean=m[1];
  clean=clean.replace(/ANGLE \(/i,"").replace(/, Direct3D.+$/i,"").replace(/\s*\(TM\)/gi,"").trim();
  if(clean.length>64)clean=clean.slice(0,64)+"…";
  var cls=classifyGPU(raw);
  var ua=navigator.userAgent||"", os="Sconosciuto";
  if(/Windows NT 10/.test(ua))os="Windows 10 / 11 (64-bit)";
  else if(/Windows/.test(ua))os="Windows";
  else if(/Mac OS X|Macintosh/.test(ua))os="macOS";
  else if(/Android/.test(ua))os="Android";
  else if(/Linux/.test(ua))os="Linux";
  else if(/iPhone|iPad/.test(ua))os="iOS";
  var res=(window.screen?window.screen.width+"×"+window.screen.height:"—");
  if(window.devicePixelRatio&&window.devicePixelRatio>1)res+=" @"+Math.round(window.devicePixelRatio*100)+"%";
  var storageGB=null;
  try{ if(navigator.storage&&navigator.storage.estimate){var est=await navigator.storage.estimate(); if(est.quota)storageGB=Math.round((est.quota-(est.usage||0))/1073741824);} }catch(e){}
  var conn=(navigator.connection&&navigator.connection.effectiveType)?navigator.connection.effectiveType.toUpperCase():"";
  autoPC={cores:navigator.hardwareConcurrency||4,ram:navigator.deviceMemory||null,os:os,res:res,
    gpuName:cls.name,gpuScore:cls.score,rawGpu:clean,storageGB:storageGB,conn:conn,at:new Date().toISOString()};
  lsSet(LS.pc,autoPC);
  renderPC();
  return autoPC;
}
function populateOverrides(){
  var gsel=$("#ovGpu");
  gsel.innerHTML='<option value="">— usa rilevamento automatico —</option>'+GPU_DB.map(function(g){return '<option value="'+g.score+'|'+esc(g.name)+'">'+esc(g.name)+' · potenza '+g.score+'/100</option>'}).join("");
  if(overrides.gpuName)gsel.value=overrides.gpuScore+"|"+overrides.gpuName;
  var csel=$("#ovCpu");
  csel.innerHTML='<option value="">— usa rilevamento automatico (core logici) —</option>'+CPU_PRESETS.map(function(c){return '<option value="'+c.score+'|'+esc(c.label)+'">'+esc(c.label)+' · '+c.score+'/100</option>'}).join("");
  if(overrides.cpuLabel)csel.value=overrides.cpuScore+"|"+overrides.cpuLabel;
  if(overrides.storageGB!=null)$("#ovStorage").value=overrides.storageGB;
  $("#ovRam").addEventListener("input",function(){ $("#ovRamVal").textContent=this.value+" GB"; });
}

/* ---------------- DETTAGLIO GIOCO ---------------- */
var currentDetail=null;
function detailHTML(g,ev){
  var fav=favorites.indexOf(g.id)>=0;
  var vb=verdictBannerText(ev);
  var cu=heroUrl(g);
  var rows=ev.checks.map(function(c){
    var cls=c.level==="ok"?"cell-ok":(c.level==="mid"?"cell-mid":"cell-no");
    var sym=c.level==="ok"?"✓ ":(c.level==="mid"?"! ":"✕ ");
    var pct=Math.round((c.level==="ok"?100:c.level==="mid"?62:28));
    var col=c.level==="ok"?"#34d399":(c.level==="mid"?"#fbbf24":"#fb7185");
    return '<tr><td>'+esc(c.label)+'</td><td>'+esc(c.min)+'<span class="req-note">minimo</span></td><td>'+esc(c.rec)+'<span class="req-note">consigliato</span></td><td class="mine"><span class="'+cls+'">'+sym+esc(c.mine)+'</span><div class="score-bar"><i style="width:'+pct+'%;background:'+col+'"></i></div></td></tr>';
  }).join("");
  if(!ev.checks.length)rows='<tr><td colspan="4">Spec non ancora verificate per questo titolo personalizzato.</td></tr>';
  var isWin=norm(ev.pc.os).indexOf("window")>=0;
  var osRow='<tr><td>Sistema operativo</td><td>'+esc(g.os||"Windows 10 64-bit")+'<span class="req-note">minimo</span></td><td>'+esc(g.os||"Windows 10 64-bit")+'<span class="req-note">consigliato</span></td><td class="mine"><span class="'+(isWin?"cell-ok":"cell-mid")+'">'+(isWin?"✓ ":"! ")+esc(ev.pc.os)+'</span></td></tr>';
  var sizeRow='<tr><td>Spazio su disco</td><td>'+(g.size||"?")+' GB<span class="req-note">minimo</span></td><td>'+(g.size||"?")+' GB<span class="req-note">consigliato</span></td><td class="mine">'+(ev.pc.storageGB!=null?('<span class="'+(ev.pc.storageGB>=g.size?"cell-ok":"cell-no")+'">'+(ev.pc.storageGB>=g.size?"✓ ":"✕ ")+ev.pc.storageGB+' GB liberi (indicati)</span>'):'<span class="cell-mid">! Da indicare nella scheda PC</span>')+'</td></tr>';
  var featIcons=["◆","✦","⬢","◈","◎","▲","●","■"];
  var feats=(g.tags||[]).map(function(t,i){return '<div class="feature"><div class="f-ic" style="color:var(--cyan)">'+featIcons[i%featIcons.length]+'</div><b>'+esc(t)+'</b><p>'+esc(gameplayTip(g,t))+'</p></div>'}).join("");
  var presetBlock="";
  if(g.custom){
    presetBlock='<h4 class="mini-h" style="margin-top:26px">Imposta la fascia di questo gioco (per giochi fuori catalogo)</h4><p class="muted small">Non trovando schede pubbliche, scegli la fascia di potenza: aggiorneremo minimi/consigliati e il verdetto sul tuo PC.</p><div class="preset-row">'+
      Object.keys(PRESETS).map(function(k){return '<button data-preset="'+k+'" data-game="'+g.id+'">'+PRESETS[k].label+'</button>'}).join("")+'</div>';
  }
  return '<div class="detail-scroll"><div class="d-hero"><div class="d-hero-bg">'+(cu?'<img alt="" src="'+cu+'" onerror="this.remove()">':"")+fallbackArt(g,true)+'</div><div class="d-hero-grad"></div>'+
    '<div class="d-hero-content"><div class="d-genres">'+(g.genres||[]).map(function(t){return '<span class="gtag">'+esc(t)+'</span>'}).join("")+'<span class="gtag">'+(g.year||"")+'</span>'+(g.custom?'<span class="gtag">Personalizzato</span>':"")+'</div>'+
    '<h2>'+esc(g.title)+'</h2><p class="d-sub">'+esc(ev.label)+' · '+esc(ev.fpsText)+'</p>'+
    '<div class="d-actions"><button class="btn primary" data-dtab-link="video">▶ &nbsp;Trailer &amp; screenshot</button>'+
    '<button class="btn '+(inLibrary(g.id)?"ghost":"primary")+'" data-toggle-lib="'+g.id+'">'+(inLibrary(g.id)?"✓ Nella tua libreria — rimuovi":"＋ Aggiungi alla mia libreria")+'</button>'+
    '<button class="btn ghost" data-fav="'+g.id+'">'+(fav?"★ Preferito":"☆ Preferito")+'</button>'+
    '<a class="btn ghost" target="_blank" rel="noopener" href="https://store.epicgames.com/it/browse?q='+encodeURIComponent(g.title)+'">Pagina Epic ↗</a>'+
    '<button class="btn ghost" data-check-game="'+g.id+'">⟳ Segna ricontrollato oggi</button></div></div></div>'+
    '<div class="d-body"><div class="d-tabs">'+
      '<button class="d-tab on" data-dtab="overview">Panoramica &amp; gameplay</button>'+
      '<button class="d-tab" data-dtab="video">Video &amp; screenshot</button>'+
      '<button class="d-tab" data-dtab="reqs">Requisiti &amp; compatibilità</button></div>'+
    '<div class="d-panel on" data-panel="overview"><p class="d-desc">'+esc(g.desc||"Titolo aggiunto manualmente alla tua libreria Epic. Aggiungendo note o impostando la fascia di potenza potrai confrontarlo col tuo PC.")+'</p>'+
      '<div class="feature-grid">'+feats+'</div>'+
      '<div class="d-facts"><div class="fact"><span>ANNO</span><b>'+(g.year||"—")+'</b></div><div class="fact"><span>DIMENSIONI</span><b>'+(g.size||"?")+' GB</b></div><div class="fact"><span>GENERE</span><b>'+esc((g.genres||[]).join(", ")||"—")+'</b></div><div class="fact"><span>IL TUO VERDETTO</span><b>'+esc(ev.short)+'</b></div><div class="fact"><span>FPS STIMATI</span><b>'+esc(ev.fpsText)+'</b></div><div class="fact"><span>ULTIMO CONTROLLO</span><b>'+(checkedAt(g.id)?fmtDate(checkedAt(g.id)):"Mai")+'</b></div></div></div>'+
    '<div class="d-panel" data-panel="video"><div class="video-box" id="dVideoBox"><div class="media-loading">Cerco trailer e screenshot…</div></div>'+
      '<h4 class="mini-h">Screenshot &amp; immagini di gameplay</h4><div class="shots" id="dShots"><div class="media-loading">Caricamento galleria…</div></div>'+
      '<p class="muted small" style="margin-top:14px">Trailer ufficiali del publisher: dal feed Steam quando il sito gira in locale con <code style="color:var(--cyan)">python3 server.py</code>, altrimenti embed YouTube ufficiale (funziona anche online). Screenshot dai feed pubblici del publisher.</p>'+
      '<div class="row gap" style="margin-top:10px"><a class="btn ghost sm" target="_blank" rel="noopener" href="https://store.epicgames.com/it/browse?q='+encodeURIComponent(g.title)+'">Apri su Epic Games Store ↗</a></div></div>'+
    '<div class="d-panel" data-panel="reqs"><div class="verdict-banner vb-'+ev.status+'"><b>'+esc(vb.t)+'</b>'+esc(vb.b)+'</div>'+
      '<table class="req-table"><thead><tr><th>COMPONENTE</th><th>MINIMI</th><th>CONSIGLIATI</th><th>IL TUO PC</th></tr></thead><tbody>'+rows+osRow+sizeRow+'</tbody></table>'+
      '<p class="muted small" style="margin-top:8px">Confronto basato su potenza stimata della tua GPU/CPU. Driver aggiornati, SSD e chiudere le app in background migliorano sempre le prestazioni reali.</p>'+presetBlock+'</div>'+
    '</div></div>';
}
function gameplayTip(g,t){
  var tips={
    "Costruzione":"Costruisci e modifica in tempo reale: chi costruisce più veloce vince i fight.",
    "Eventi live":"Eventi a tempo con milioni di giocatori: capita una volta, non si ripete.",
    "Open world vivo":"Esplora liberamente: le scelte aprono missioni e finali diversi.",
    "Build e cyberware":"Dozzine di skill-alberi: respec e sperimenta le build più creative."
  };
  return tips[t]||("Una delle caratteristiche che definiscono «"+g.title+"»: provala nella sezione video qui sopra prima di installare i suoi "+(g.size||"?")+" GB.");
}
function openDetail(id,tab){
  var g=getGame(id); if(!g)return;
  currentDetail=g;
  var ev=evaluate(g);
  $("#detailContent").innerHTML=detailHTML(g,ev);
  $("#detailModal").hidden=false;
  document.body.style.overflow="hidden";
  $$(".modal.detail .detail-scroll")[0]&&($$(".modal.detail .detail-scroll")[0].scrollTop=0);
  if(tab)switchDTab(tab);
  loadMedia(g);
}
function closeDetail(){ $("#detailModal").hidden=true; document.body.style.overflow=""; currentDetail=null; }
function switchDTab(name){
  $$(".d-tab").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-dtab")===name)});
  $$(".d-panel").forEach(function(p){p.classList.toggle("on",p.getAttribute("data-panel")===name)});
}
function fallbackShots(g){
  if(!g.steam)return [];
  var b="https://cdn.cloudflare.steamstatic.com/steam/apps/"+g.steam+"/";
  return [b+"library_hero.jpg",b+"header.jpg",b+"capsule_616x353.jpg",b+"library_600x900.jpg"].map(function(u){return{full:u,thumb:u}});
}
async function fetchSteamData(appid){
  /* 1) ponte locale server.py (stessa origine, niente CORS) — 2) feed Steam diretto */
  var urls=["/api/steam?appid="+appid,"https://store.steampowered.com/api/appdetails?appids="+appid+"&cc=IT&l=italian"];
  for(var i=0;i<urls.length;i++){
    try{
      var ctrl=("AbortController" in window)?new AbortController():null;
      var to=ctrl?setTimeout(function(){ctrl.abort()},9000):null;
      var r=await fetch(urls[i],ctrl?{signal:ctrl.signal}:{});
      if(to)clearTimeout(to);
      if(!r.ok)continue;
      var j=await r.json();
      var d=j&&j[appid]&&j[appid].success?j[appid].data:null;
      if(d)return d;
    }catch(e){/* prova il metodo successivo */}
  }
  return null;
}
async function loadMedia(g){
  var box=$("#dVideoBox"), shotsEl=$("#dShots");
  if(!box)return;
  if(mediaCache[g.id]){renderMedia(g,mediaCache[g.id]);return}
  if(!g.steam){
    var fb={movies:[],shots:[]};
    mediaCache[g.id]=fb; renderMedia(g,fb); return;
  }
  try{
    var d=await fetchSteamData(g.steam);
    if(!d)throw new Error("vuoto");
    var movies=(d.movies||[]).map(function(m){return {src:m.hls_h264||m.hls||(m.mp4&&(m.mp4.max||m.mp4["480"]))||null,poster:m.thumbnail,name:m.name,highlight:!!m.highlight}}).filter(function(m){return m.src}).sort(function(a,b){return (b.highlight?1:0)-(a.highlight?1:0)});
    var shots=(d.screenshots||[]).slice(0,9).map(function(s){return{full:s.path_full,thumb:s.path_thumbnail}});
    var data={movies:movies,shots:shots.length?shots:fallbackShots(g)};
    mediaCache[g.id]=data; renderMedia(g,data);
  }catch(e){
    var data2={movies:[],shots:fallbackShots(g)};
    mediaCache[g.id]=data2; renderMedia(g,data2);
  }
}
function mountVideo(box,mv){
  if(box._hls){try{box._hls.destroy()}catch(e){} box._hls=null}
  box.innerHTML='<video controls playsinline preload="metadata"'+(mv.poster?' poster="'+esc(mv.poster)+'"':"")+'></video>';
  var v=box.querySelector("video"); if(!v||!mv.src)return;
  if(/\.m3u8(\?|$)/.test(mv.src)){
    if(window.Hls&&window.Hls.isSupported()){var h=new window.Hls();box._hls=h;h.loadSource(mv.src);h.attachMedia(v);}
    else v.src=mv.src; /* Safari riproduce HLS nativamente */
  }else v.src=mv.src;
}
function renderMedia(g,data){
  var box=$("#dVideoBox"), shotsEl=$("#dShots");
  if(!box||!shotsEl)return;
  if(data.movies&&data.movies.length){
    var m=data.movies[0];
    mountVideo(box,m);
    if(data.movies.length>1){
      box.insertAdjacentHTML("afterend",'<div class="preset-row" style="margin-top:12px">'+data.movies.slice(0,4).map(function(mm,i){return '<button data-movie="'+i+'">Trailer '+(i+1)+'</button>'}).join("")+'</div>');
    }
    box._movies=data.movies;
  }else if(g.yt){
    /* Embed del trailer ufficiale YouTube: funziona anche su hosting statico (Netlify/Vercel) */
    box.innerHTML='<iframe src="https://www.youtube-nocookie.com/embed/'+esc(g.yt)+'?rel=0" title="Trailer ufficiale di '+esc(g.title)+' su YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    box.insertAdjacentHTML("afterend",'<div class="row gap" style="margin-top:12px"><a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+esc(g.yt)+'">Apri il trailer su YouTube ↗</a><a class="btn ghost sm" target="_blank" rel="noopener" href="https://store.epicgames.com/it/browse?q='+encodeURIComponent(g.title)+'">Pagina Epic del gioco ↗</a></div>');
  }else{
    /* Giochi personalizzati/importati: link diretto alla ricerca del trailer ufficiale */
    var pu=heroUrl(g);
    box.innerHTML='<div style="position:relative;height:100%">'+(pu?'<img src="'+pu+'" alt="" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">':"")+
      '<div style="position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(0deg,rgba(4,5,9,.82),rgba(4,5,9,.25));text-align:center;padding:20px"><div><p style="font-family:Orbitron;font-weight:800;font-size:1.1rem;margin-bottom:8px">TRAILER UFFICIALE</p><p class="muted small" style="max-width:460px;margin:0 auto 14px">Per questo titolo personalizzato non abbiamo un trailer collegato: cerca il trailer ufficiale su YouTube o apri la pagina Epic.</p><div class="row gap center"><a class="btn primary sm" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query='+encodeURIComponent(g.title+" official trailer")+'">▶ Trailer su YouTube ↗</a><a class="btn ghost sm" target="_blank" rel="noopener" href="https://store.epicgames.com/it/browse?q='+encodeURIComponent(g.title)+'">Pagina Epic ↗</a></div></div></div>';
  }
  shotsEl.innerHTML=(data.shots&&data.shots.length)?data.shots.map(function(s){
    return '<div class="shot" data-shot="'+esc(s.full)+'"><img loading="lazy" alt="Screenshot di '+esc(g.title)+'" src="'+esc(s.thumb||s.full)+'" onerror="this.parentNode.remove()"></div>';
  }).join(""):'<p class="media-empty" style="grid-column:1/-1">Nessuno screenshot disponibile offline. Apri la pagina Epic del gioco per la galleria ufficiale.</p>';
}

/* ---------------- IMPORT EPIC ---------------- */
function matchCatalog(raw){
  var n=norm(raw); if(!n)return null;
  var best=null,bestScore=0;
  CATALOG.forEach(function(g){
    var cands=[norm(g.title)].concat((g.aliases||[]).map(norm));
    cands.forEach(function(c){
      var score=0;
      if(n===c)score=1;
      else if(c.length>3&&(n.indexOf(c)>=0||c.indexOf(n)>=0))score=0.96;
      else{
        var a=n.split(" "),b=c.split(" "),inter=0;
        a.forEach(function(t){if(b.indexOf(t)>=0&&t.length>2)inter++});
        if(inter)score=Math.min(0.92,(2*inter/(a.length+b.length))*(inter/Math.min(a.length,b.length)>=0.6?1:0.7));
      }
      if(score>bestScore){bestScore=score;best=g}
    });
  });
  return bestScore>=0.55?{game:best,score:bestScore}:null;
}
function slugify(s){return norm(s).replace(/\s+/g,"-").slice(0,42)||("gioco-"+Date.now())}
function makeCustom(title){
  var id="custom-"+slugify(title)+"-"+Math.abs(Array.prototype.reduce.call(title,function(a,c){return (a*31+c.charCodeAt(0))|0},7)).toString(36);
  var g={id:id,title:title,steam:null,year:"—",size:0,genres:["Personalizzato"],pop:0,custom:true,unknownSpecs:true,
    aliases:[],grad:["#312e81","#8b5cf6"],os:"Windows 10/11 64-bit",
    desc:"Gioco importato dalla tua libreria Epic ma non presente nel catalogo SHOWDOWN con schede pubbliche. Imposta la fascia di potenza nella scheda per confrontarlo col tuo PC.",
    tags:["Importato da Epic","Da verificare"],
    min:{cpu:"Da verificare",gpu:"Da verificare",ram:8,vram:4,cs:40,gs:36},
    rec:{cpu:"Da verificare",gpu:"Da verificare",ram:16,vram:6,cs:60,gs:56}};
  customGames[id]=g; return g;
}
function importTitles(rawList,sourceLabel){
  var addCustom=$("#chkCustom")?$("#chkCustom").checked:true;
  var seen={},added=[],already=[],customs=[],skipped=[];
  rawList.forEach(function(raw){
    var title=String(raw||"").trim();
    if(title.length<2)return;
    var key=norm(title); if(seen[key])return; seen[key]=1;
    if(/^https?:/i.test(title))return;
    if(NON_GAME_TITLES.indexOf(key)>=0){skipped.push(title);return}
    var m=matchCatalog(title);
    if(m){
      if(inLibrary(m.game.id))already.push(m.game.title);
      else{library.push(m.game.id);added.push(m.game.title)}
    }else if(addCustom){
      var cg=makeCustom(title);
      if(inLibrary(cg.id))already.push(title);
      else{library.push(cg.id);customs.push(title)}
    }else skipped.push(title);
  });
  saveLib(); saveCustom();
  var report={added:added,already:already,customs:customs,skipped:skipped,source:sourceLabel,total:rawList.length};
  showImportReport(report);
  renderAll();
  toast("Import completato: "+added.length+" giochi riconosciuti, "+customs.length+" personalizzati, "+already.length+" già presenti.",added.length||customs.length?"ok":"warn");
  return report;
}
function showImportReport(r){
  var panel=$("#importReportPanel"); panel.hidden=false;
  var html='<p class="muted">Fonte: <b style="color:#fff">'+esc(r.source||"import")+'</b> · letti '+r.total+' nomi · '+
    '<span class="ok-t"><b>'+r.added.length+' aggiunti al catalogo</b></span> · '+r.customs.length+' personalizzati · '+r.already.length+' già presenti · '+r.skipped.length+' ignorati.</p>';
  function items(arr,cls){return arr.length?'<div class="report-list">'+arr.map(function(t){return '<div class="report-item '+cls+'">'+esc(t)+'</div>'}).join("")+'</div>':""}
  html+=items(r.added,"")+(r.customs.length?'<h4 class="mini-h">Personalizzati (imposta la fascia nella scheda)</h4>'+items(r.customs,"custom"):"")+(r.already.length?'<h4 class="mini-h">Già in libreria</h4>'+items(r.already,""):"");
  if(!r.added.length&&!r.customs.length)html+='<p class="muted small" style="margin-top:10px">Nessun nome leggibile: controlla che il file contenga i nomi dei giochi (manifesti .item, .json, .txt/.csv o pagina salvata).</p>';
  $("#importReport").innerHTML=html;
  panel.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function parseTextList(text){
  var out=[];
  String(text||"").split(/\r?\n/).forEach(function(line){
    line.split(/[,;]/).forEach(function(p){
      var t=p.trim().replace(/^[-•\u2022*]\s*/,"").replace(/^\d+[.)]\s*/,"").replace(/^["']|["']$/g,"").trim();
      if(t.length>=2&&!/^https?:/i.test(t))out.push(t);
    });
  });
  return out;
}
var NON_GAME_TITLES=["epic online services","unreal engine","epic games launcher","epic launcher","easy anti cheat","easyanticheat","battleye","mod io","modio"];
function extractTitles(obj,out,depth){
  if(depth>6)return;
  if(typeof obj==="string"){if(obj.trim().length>=2)out.push(obj);return}
  if(Array.isArray(obj)){obj.forEach(function(v){extractTitles(v,out,depth+1)});return}
  if(obj&&typeof obj==="object"){
    var keys=["DisplayName","displayName","app_title","appTitle","game_title","product_name","name","title","AppName"];
    for(var i=0;i<keys.length;i++){if(typeof obj[keys[i]]==="string"){out.push(obj[keys[i]]);return}}
    var containers=["games","library","installed","items","results","data","ownedGames"];
    var found=false;
    containers.forEach(function(k){if(obj[k]){found=true;extractTitles(obj[k],out,depth+1)}});
    if(found)return;
    Object.keys(obj).forEach(function(k){var v=obj[k];if(v&&typeof v==="object")extractTitles(v,out,depth+1)});
  }
}
function parseAnyFileText(name,text){
  var lower=(name||"").toLowerCase();
  if(lower.endsWith(".item")||lower.endsWith(".json")){
    try{var out=[];extractTitles(JSON.parse(text),out,0);if(out.length)return out;}catch(e){}
    return parseTextList(text.replace(/[{}\[\]",]/g,"\n"));
  }
  if(lower.endsWith(".html")||lower.endsWith(".htm")){
    var doc=new DOMParser().parseFromString(text,"text/html");
    var plain=(doc.body?doc.body.innerText||"":"");
    var found=[]; var nl=norm(plain);
    CATALOG.forEach(function(g){var cands=[norm(g.title)].concat((g.aliases||[]).map(norm));for(var i=0;i<cands.length;i++){if(cands[i].length>4&&nl.indexOf(cands[i])>=0){found.push(g.title);break}}});
    if(found.length)return found;
    return parseTextList(plain);
  }
  return parseTextList(text);
}
async function importFiles(fileList,label){
  var files=Array.prototype.slice.call(fileList||[]);
  if(!files.length){toast("Nessun file selezionato.","warn");return}
  toast("Leggo "+files.length+" file in locale…");
  var all=[];
  for(var i=0;i<files.length;i++){
    try{var t=await files[i].text(); all=all.concat(parseAnyFileText(files[i].name,t));}catch(e){}
  }
  if(!all.length){toast("Non sono riuscito a leggere nomi di giochi da questi file.","bad");return}
  importTitles(all,label||(files.length===1?files[0].name:files.length+" file"));
}
function collectEntryFiles(entry,out){
  return new Promise(function(res){
    if(entry.isFile){entry.file(function(f){out.push(f);res()})}
    else if(entry.isDirectory){
      var rd=entry.createReader(), all=[];
      (function readBatch(){
        rd.readEntries(function(ents){
          if(!ents.length){res();return}
          var pending=ents.length;
          ents.forEach(function(e){collectEntryFiles(e,out).then(function(){if(--pending===0)readBatch()})});
        },function(){res()});
      })();
    }else res();
  });
}
async function handleDrop(e){
  e.preventDefault();
  var files=[];
  var items=e.dataTransfer&&e.dataTransfer.items;
  if(items&&items.length&&items[0].webkitGetAsEntry){
    for(var i=0;i<items.length;i++){var en=items[i].webkitGetAsEntry();if(en)await collectEntryFiles(en,files);}
  }
  if(!files.length&&e.dataTransfer)files=Array.prototype.slice.call(e.dataTransfer.files||[]);
  if(files.length)importFiles(files,"trascinamento");
}

/* ---------------- TOAST / VIEWS ---------------- */
function toast(msg,type){
  var box=$("#toasts"); var el=document.createElement("div");
  el.className="toast "+(type||""); el.innerHTML=msg;
  box.appendChild(el);
  setTimeout(function(){el.classList.add("out");setTimeout(function(){el.remove()},450)},4600);
}
function switchView(name){
  $$(".view").forEach(function(v){v.classList.toggle("active",v.id==="view-"+name)});
  $$(".nav-btn").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-view")===name)});
  lsSet(LS.view,name);
  $("#sidebar").classList.remove("open"); $("#sidebarScrim").classList.remove("on");
  window.scrollTo({top:0,behavior:"smooth"});
}

/* ---------------- PARTICELLE ---------------- */
function initParticles(){
  if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  var cv=$("#particles"); if(!cv)return;
  var ctx=cv.getContext("2d"),W,H,pts=[];
  function resize(){W=cv.width=cv.offsetWidth;H=cv.height=cv.offsetHeight;
    pts=[];var n=Math.min(110,Math.floor(W*H/16000));
    for(var i=0;i<n;i++)pts.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.8+.4,s:Math.random()*.35+.08,o:Math.random()*.7+.2,hue:[187,258,324][i%3]});
  }
  resize(); window.addEventListener("resize",resize);
  (function loop(){
    ctx.clearRect(0,0,W,H);
    pts.forEach(function(p){p.y-=p.s;p.x+=Math.sin(p.y/60)*.15;if(p.y<-6){p.y=H+6;p.x=Math.random()*W}
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fillStyle="hsla("+p.hue+",95%,75%,"+(p.o*(0.6+0.4*Math.sin(p.y/50)))+")";ctx.fill();});
    requestAnimationFrame(loop);
  })();
}

/* ---------------- RENDER ALL ---------------- */
function renderAll(){ renderStats(); renderHero(); renderHome(); renderLibrary(); renderCatalog(); renderPC(); }

/* ---------------- EVENTI ---------------- */
function bindEvents(){
  $("#mainNav").addEventListener("click",function(e){var b=e.target.closest(".nav-btn");if(b)switchView(b.getAttribute("data-view"))});
  $$("[data-goto]").forEach(function(b){b.addEventListener("click",function(){switchView(b.getAttribute("data-goto"))})});
  $("#btnMenu").addEventListener("click",function(){$("#sidebar").classList.add("open");$("#sidebarScrim").classList.add("on")});
  $("#sidebarScrim").addEventListener("click",function(){$("#sidebar").classList.remove("open");this.classList.remove("on")});
  $("#topPcBadge").addEventListener("click",function(){switchView("pc")});
  $("#globalSearch").addEventListener("input",function(){searchQ=this.value.trim();renderHome();renderLibrary();renderCatalog()});
  $("#libFilters").addEventListener("click",function(e){var b=e.target.closest("[data-filter]");if(!b)return;libFilter=b.getAttribute("data-filter");$$("#libFilters .chip").forEach(function(c){c.classList.toggle("active",c===b)});renderLibrary()});
  $("#libSort").addEventListener("change",renderLibrary);
  $("#btnExportCsv").addEventListener("click",exportCSV);
  $("#btnExportPdf").addEventListener("click",exportPDF);
  $("#btnSaveProfile").addEventListener("click",function(){
    var name=($("#pfName").value||"").trim();var pc=getPC();
    if(!name)name="Configurazione "+(profiles.length+1);
    var data={gpuName:pc.gpuName,gpuScore:pc.gpuScore,cpuLabel:pc.cpuLabel,cpuScore:pc.cpuScore,ram:pc.ram,storageGB:pc.storageGB};
    var found=null;profiles.forEach(function(p){if(norm(p.name)===norm(name))found=p});
    if(found)Object.assign(found,data);else profiles.push(Object.assign({id:"pf-"+Date.now().toString(36),name:name},data));
    saveProfiles();renderAll();
    toast("Configurazione <b>"+esc(name)+"</b> salvata: la trovi nel confronto qui accanto.","ok");
  });
  $("#catSort").addEventListener("change",renderCatalog);
  $("#catFilters").addEventListener("click",function(e){var b=e.target.closest("[data-genre]");if(!b)return;catGenre=b.getAttribute("data-genre");renderCatalog()});
  /* delega click globale */
  document.addEventListener("click",function(e){
    var chkBtn=e.target.closest("[data-check-game]"); if(chkBtn){markChecked(chkBtn.getAttribute("data-check-game"));return}
    var applyP=e.target.closest("[data-apply-profile]"); if(applyP){applyProfile(applyP.getAttribute("data-apply-profile"));return}
    var delP=e.target.closest("[data-del-profile]"); if(delP){deleteProfile(delP.getAttribute("data-del-profile"));return}
    var exP=e.target.closest("[data-add-example]"); if(exP){addExampleProfile(exP.getAttribute("data-add-example"));return}
    var presetBtn=e.target.closest("[data-preset]");
    if(presetBtn){applyPreset(presetBtn.getAttribute("data-game"),presetBtn.getAttribute("data-preset"));return}
    var movieBtn=e.target.closest("[data-movie]");
    if(movieBtn){var box=$("#dVideoBox");var mv=box&&box._movies&&box._movies[+movieBtn.getAttribute("data-movie")];if(mv){var keep=box._movies;mountVideo(box,mv);box._movies=keep;var vv=box.querySelector("video");if(vv){var pr=vv.play();if(pr&&pr.catch)pr.catch(function(){})}}return}
    var shot=e.target.closest("[data-shot]");
    if(shot){$("#lightboxImg").src=shot.getAttribute("data-shot");$("#lightbox").hidden=false;return}
    var fav=e.target.closest("[data-fav]");
    if(fav){e.stopPropagation();toggleFav(fav.getAttribute("data-fav"));return}
    var add=e.target.closest("[data-add]");
    if(add){e.stopPropagation();addToLibrary(add.getAttribute("data-add"));return}
    var rem=e.target.closest("[data-remove]");
    if(rem){e.stopPropagation();removeFromLibrary(rem.getAttribute("data-remove"));return}
    var tog=e.target.closest("[data-toggle-lib]");
    if(tog){var id=tog.getAttribute("data-toggle-lib");inLibrary(id)?removeFromLibrary(id):addToLibrary(id);openDetail(id,"reqs");return}
    var dt=e.target.closest("[data-dtab-link]");
    if(dt){switchDTab(dt.getAttribute("data-dtab-link"));var p=$('.d-panel[data-panel="'+dt.getAttribute("data-dtab-link")+'"]');if(p)p.scrollIntoView({behavior:"smooth"});return}
    var tab=e.target.closest("[data-dtab]");
    if(tab){switchDTab(tab.getAttribute("data-dtab"));return}
    if(e.target.closest("[data-close-detail]")){closeDetail();return}
    var heroDot=e.target.closest("[data-hero]");
    if(heroDot){heroIdx=+heroDot.getAttribute("data-hero");renderHeroSlide();return}
    var open=e.target.closest("[data-open-game]");
    if(open){openDetail(open.getAttribute("data-open-game"),open.getAttribute("data-tab")||null);return}
  });
  document.addEventListener("keydown",function(e){
    var tag=(document.activeElement&&document.activeElement.tagName)||"";
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();var s=$("#globalSearch");s.focus();s.select();return}
    if(e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(tag)){e.preventDefault();var s2=$("#globalSearch");s2.focus();s2.select();return}
    if(e.key==="Escape"){$("#lightbox").hidden=true;if(!$("#detailModal").hidden)closeDetail();}
  });
  $("#lightbox").addEventListener("click",function(){this.hidden=true});
  $("#btnDismissDemo").addEventListener("click",function(){lsSet(LS.demo,true);renderStats()});
  /* PC override */
  $("#btnApplyOv").addEventListener("click",function(){
    var gv=$("#ovGpu").value, cv=$("#ovCpu").value;
    if(gv){var gp=gv.split("|");overrides.gpuScore=+gp[0];overrides.gpuName=gp.slice(1).join("|")}else{delete overrides.gpuScore;delete overrides.gpuName}
    if(cv){var cp=cv.split("|");overrides.cpuScore=+cp[0];overrides.cpuLabel=cp.slice(1).join("|")}else{delete overrides.cpuScore;delete overrides.cpuLabel}
    overrides.ram=+$("#ovRam").value;
    var st=parseInt($("#ovStorage").value,10); if(!isNaN(st)&&st>=0)overrides.storageGB=st; else delete overrides.storageGB;
    lsSet(LS.ov,overrides); renderAll();
    toast("Spec aggiornate: tutti i verdetti sono stati ricalcolati sul tuo PC.","ok");
  });
  $("#btnResetOv").addEventListener("click",function(){overrides={};lsDel(LS.ov);$("#ovGpu").value="";$("#ovCpu").value="";$("#ovStorage").value="";renderAll();toast("Torno al solo rilevamento automatico.")});
  var redetect=function(){detectPC().then(function(){renderAll();toast("Rilevamento aggiornato: "+getPC().gpuName+" · "+getPC().cores+" core.","ok")})};
  $("#btnRedetect").addEventListener("click",redetect);
  $("#btnRedetectSide").addEventListener("click",redetect);
  /* IMPORT */
  $("#inputFolder").addEventListener("change",function(){importFiles(this.files,"cartella Manifests");this.value=""});
  $("#inputFile").addEventListener("change",function(){importFiles(this.files,"file caricati");this.value=""});
  $("#btnImportPaste").addEventListener("click",function(){
    var list=parseTextList($("#pasteList").value);
    if(!list.length){toast("Incolla almeno un nome di gioco per riga.","warn");return}
    importTitles(list,"elenco incollato");
  });
  ["dropFolder","dropAnywhere"].forEach(function(id){
    var z=document.getElementById(id); if(!z)return;
    ["dragenter","dragover"].forEach(function(ev){z.addEventListener(ev,function(e){e.preventDefault();z.classList.add("drag")})});
    ["dragleave","drop"].forEach(function(ev){z.addEventListener(ev,function(){z.classList.remove("drag")})});
    z.addEventListener("drop",handleDrop);
  });
  document.addEventListener("dragover",function(e){e.preventDefault()});
  document.addEventListener("drop",function(e){if(!e.target.closest(".dropzone"))e.preventDefault()});
  $("#btnLocalScan").addEventListener("click",async function(){
    var btn=this; btn.disabled=true; var old=btn.innerHTML; btn.innerHTML="Scansione del PC in corso…";
    try{
      var r=await fetch("/api/local-scan");
      if(!r.ok)throw new Error("endpoint assente");
      var data=await r.json();
      var names=(data&&data.names)||[];
      if(!names.length){
        toast("Nessun manifesto trovato nelle cartelle Epic/Legendary/Heroic di questo PC. Se il Launcher Epic è installato, controlla che i giochi siano installati oppure usa il picker qui sotto.","warn");
      }else{
        importTitles(names,"scansione locale del PC ("+names.length+" manifesti da "+((data.dirs||[]).length||1)+" cartelle)");
      }
    }catch(e){
      toast("Scansione automatica disponibile solo in locale: apri il sito con <b>python3 server.py</b> sul tuo PC. Online usa la cartella Manifests qui sotto — è lo stesso contenuto.","bad");
    }
    btn.disabled=false; btn.innerHTML=old;
  });
  $("#btnLoadDemo").addEventListener("click",function(){
    library=DEMO_IDS.slice(); saveLib(); lsDel(LS.demo); renderAll();
    toast("Libreria dimostrativa caricata: 12 giochi. Importa la tua vera collezione quando vuoi.","ok");
  });
  $("#btnClearLib").addEventListener("click",function(){
    if(!confirm("Svuotare la tua libreria SHOWDOWN? I giochi personalizzati importati resteranno salvati ma non più in libreria."))return;
    library=[]; saveLib(); renderAll(); toast("Libreria svuotata. Importa i tuoi giochi Epic dalla sezione dedicata.","warn");
  });
}
function applyPreset(gameId,key){
  var g=customGames[gameId]||getGame(gameId); if(!g)return;
  var p=PRESETS[key]; if(!p)return;
  g.min=JSON.parse(JSON.stringify(p.min)); g.rec=JSON.parse(JSON.stringify(p.rec)); g.unknownSpecs=false;
  if(g.custom)customGames[gameId]=g;
  saveCustom(); renderAll(); openDetail(gameId,"reqs");
  toast("Fascia «"+p.label+"» applicata a «"+g.title+"»: verdetto ricalcolato.","ok");
}
function toggleFav(id){
  var i=favorites.indexOf(id);
  if(i>=0)favorites.splice(i,1); else favorites.push(id);
  lsSet(LS.fav,favorites); renderAll();
  if(currentDetail&&currentDetail.id===id)openDetail(id,($(".d-tab.on")||{}).getAttribute?$(".d-tab.on").getAttribute("data-dtab"):null);
}
function addToLibrary(id){
  if(inLibrary(id))return;
  library.push(id); saveLib(); renderAll();
  var g=getGame(id); toast("«"+(g?g.title:id)+"» aggiunto alla tua libreria.","ok");
}
function removeFromLibrary(id){
  var i=library.indexOf(id); if(i<0)return;
  library.splice(i,1); saveLib(); renderAll();
  var g=getGame(id); toast("«"+(g?g.title:id)+"» rimosso dalla libreria.");
}

/* ---------------- INIT ---------------- */
function init(){
  if(!lsGet(LS.checked,null)){DEMO_IDS.forEach(function(id,i){checkedMap[id]=new Date(Date.now()-(i<4?45:2)*864e5).toISOString()});lsSet(LS.checked,checkedMap);}
  bindEvents();
  populateOverrides();
  initParticles();
  renderStats(); renderPC();
  detectPC().then(function(){ renderAll(); });
  renderAll();
  var lastView=lsGet(LS.view,null);
  if(lastView&&document.getElementById("view-"+lastView))switchView(lastView);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init); else init();
})();
