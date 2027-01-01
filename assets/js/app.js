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
var LS={lib:"showdown_lib_v1",custom:"showdown_custom_v1",fav:"showdown_fav_v1",pc:"showdown_pc_auto_v1",ov:"showdown_pc_ov_v1",view:"showdown_view_v1",profiles:"showdown_pc_profiles_v1",checked:"showdown_checked_v1",scan:"showdown_scan_v1",epic:"showdown_epic_apps_v1",inst:"showdown_installed_v1",steam:"showdown_steam_apps_v1",instSteam:"showdown_steam_installed_v1",steamScan:"showdown_steam_scan_v1",srcs:"showdown_sources_v1",redeemed:"showdown_redeemed_v1",syncBackup:"showdown_sync_backup_v1",scanReport:"showdown_scan_report_v1",instSizes:"showdown_installed_sizes_v1",probable:"showdown_probable_v1",types:"showdown_types_v1",catupd:"showdown_catalog_updates_v1"};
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
var library=lsGet(LS.lib,null); /* null = prima visita: libreria VUOTA, niente giochi dimostrativi */
var firstVisit=(library===null);
if(firstVisit) library=[];
/* Pulizia una tantum: rimuove i 12 giochi dimostrativi salvati dalle versioni precedenti
   (DEMO_IDS resta solo per questa migrazione; il Catalogo non viene toccato). */
if(!lsGet("showdown_mock_cleanup_v1",false)){
  var keptLib=library.filter(function(id){return DEMO_IDS.indexOf(id)<0});
  if(keptLib.length!==library.length){library=keptLib; try{localStorage.setItem(LS.lib,JSON.stringify(library))}catch(e){}}
  try{localStorage.setItem("showdown_mock_cleanup_v1","true")}catch(e){}
}
var customGames=lsGet(LS.custom,{});
var favorites=lsGet(LS.fav,[]);
var profiles=lsGet(LS.profiles,[]);
var checkedMap=lsGet(LS.checked,{});
var epicApps=lsGet(LS.epic,{});
var installedTitles=lsGet(LS.inst,[]);
var steamApps=lsGet(LS.steam,{});
var installedSteam=lsGet(LS.instSteam,[]);
var installedSteamSet=null;
var installedSet=null;
var gameSources=lsGet(LS.srcs,{}); /* id gioco -> [fonti scansione], es. ["manifest","localconfig"] */
function saveSources(){lsSet(LS.srcs,gameSources)}
/* Etichette leggibili delle fonti di scansione (server.py) */
var SOURCE_LABELS={manifest:"manifest Steam",localconfig:"cache Steam",librarycache:"locandine Steam",stats:"statistiche Steam","epic-manifest":"manifesto Epic","epic-cache":"cache Launcher Epic","live-steam":"gratis Steam","live-epic":"gratis Epic"};
function gameSourceKeys(g){
  if(!g)return [];
  var v=g.sources||gameSources[g.id]||null;
  if(Array.isArray(v))return v.slice();
  if(typeof v==="string")return v.split("+").filter(Boolean);
  return [];
}
function gameSourceLabel(g){
  var ks=gameSourceKeys(g);
  if(!ks.length)return "";
  return ks.map(function(k){return SOURCE_LABELS[k]||k}).join(" · ");
}
function hasAnyScan(){
  return (installedTitles&&installedTitles.length)||(installedSteam&&installedSteam.length)||!!lsGet(LS.scan,null)||!!lsGet(LS.steamScan,null);
}
var installedSizes=lsGet(LS.instSizes,{});
var probableGames=lsGet(LS.probable,{});
var gameTypes=lsGet(LS.types,{});
var catUpdates=lsGet(LS.catupd,{});
function saveScanMaps(){lsSet(LS.instSizes,installedSizes);lsSet(LS.probable,probableGames);lsSet(LS.types,gameTypes)}
function saveCatUpdates(){lsSet(LS.catupd,catUpdates)}
function isProbable(g){return !!(g&&(g.probable||probableGames[g.id]))}
function gameTypeOf(g){return (g&&(g.type||gameTypes[g.id]))||""}
function applyCatPatch(g,patch){
  if(!g||!patch)return;
  if(patch.min)g.min=Object.assign({},g.min,patch.min);
  if(patch.rec)g.rec=Object.assign({},g.rec,patch.rec);
  if(patch.size!=null)g.size=patch.size;
  if(patch.os)g.os=patch.os;
}
function applyCatUpdates(){
  Object.keys(catUpdates).forEach(function(id){
    for(var i=0;i<CATALOG.length;i++)if(CATALOG[i].id===id){applyCatPatch(CATALOG[i],catUpdates[id]);break}
  });
}
applyCatUpdates();
var epicStrippedCache=null;
function epicTitleKey(s){
  var n=norm(s);
  ["complete edition","ultimate edition","definitive edition","enhanced edition","directors cut","director s cut","game of the year edition","goty edition","remake","remastered","re elected","spacers choice edition","season pass edition"].forEach(function(w){
    if(n.slice(-(w.length+1))===" "+w)n=n.slice(0,-(w.length+1)).trim();
  });
  n=n.replace(/\s+\d{4}$/,"").trim();
  if(n.slice(0,4)==="the ")n=n.slice(4);
  return n;
}
function epicAppFor(g){
  if(!g)return null;
  var byTitle=epicApps[norm(g.title)];
  if(byTitle)return byTitle;
  if(g.epicApp)return g.epicApp;
  if(!epicStrippedCache){
    epicStrippedCache={};
    Object.keys(epicApps).forEach(function(k){
      var sk=epicTitleKey(k);
      if(sk&&!epicStrippedCache[sk])epicStrippedCache[sk]=epicApps[k];
    });
  }
  return epicStrippedCache[epicTitleKey(g.title)]||null;
}
function epicSlugFor(g){
  if(!g||!g.title)return null;
  if(g.epicSlug)return g.epicSlug;
  var s=norm(String(g.title).replace(/['’`]/g,"")).replace(/\s+/g,"-").replace(/^-+|-+$/g,"");
  return s||null;
}
function epicDownloadUrl(g){
  if(!g||!g.title)return null;
  if(!hasStore(g,"Epic"))return null;
  var slug=epicSlugFor(g);
  return slug?("com.epicgames.launcher://store/p/"+slug):null;
}
function rememberEpicApps(data){
  if(!data)return;
  if(Array.isArray(data.installed)){installedTitles=data.installed;installedSet=null;lsSet(LS.inst,installedTitles);}
  if(!data.appIds)return;
  var changed=false;
  Object.keys(data.appIds).forEach(function(t){
    var k=norm(t);
    if(epicApps[k]!==data.appIds[t]){epicApps[k]=data.appIds[t];changed=true;}
  });
  if(changed){epicStrippedCache=null;lsSet(LS.epic,epicApps);}
}
function rememberSteamApps(data){
  if(!data)return;
  if(Array.isArray(data.installed)){installedSteam=data.installed;installedSteamSet=null;lsSet(LS.instSteam,installedSteam);}
  if(!data.appIds)return;
  var changed=false;
  Object.keys(data.appIds).forEach(function(t){
    var id=String(data.appIds[t]||"");
    if(!id)return;
    if(steamApps[norm(t)]!==id){steamApps[norm(t)]=id;changed=true;}
  });
  if(changed)lsSet(LS.steam,steamApps);
}
function storeList(g){
  var s=g.store||(g.steam?"Entrambi":"Epic");
  if(s==="Entrambi")return ["Epic","Steam"];
  if(s==="Steam")return ["Steam"];
  if(s==="Epic")return ["Epic"];
  return String(s).split("+");
}
function hasStore(g,name){return storeList(g).indexOf(name)>=0}
function steamUrl(g){return g.steam?("https://store.steampowered.com/app/"+g.steam+"/"):null}
function isInstalled(g){
  if(!g)return false;
  if(!installedSet){
    installedSet={};
    (installedTitles||[]).forEach(function(t){
      installedSet[norm(t)]=1;
      var k=epicTitleKey(t);
      if(k)installedSet["§"+k]=1;
    });
  }
  if(installedSet[norm(g.title)])return true;
  var k2=epicTitleKey(g.title);
  if(k2&&installedSet["§"+k2])return true;
  if(g.steam){
    if(installedSteamSet===null){
      installedSteamSet={};
      (installedSteam||[]).forEach(function(id){installedSteamSet[String(id)]=1});
    }
    if(installedSteamSet[String(g.steam)])return true;
  }
  return false;
}
var autoPC=lsGet(LS.pc,{cores:8,ram:16,os:"Windows",res:"—",gpuName:"Rilevamento…",gpuScore:40,rawGpu:"",storageGB:null,conn:""});
var overrides=lsGet(LS.ov,{});
var libFilter="all", libStore="all", catGenre="Tutti", catF2P=false, catSteam=false, searchQ="";
var liveFreeState={games:[],loading:false,error:null,generatedAt:null,errors:[],fallback:false};
var redeemedMap=lsGet(LS.redeemed,{}); /* chiave slug/titolo Epic -> data (ISO) in cui l'utente l'ha segnato riscattato */
function saveRedeemed(){lsSet(LS.redeemed,redeemedMap)}
function redeemedKey(f){return (f&&f.slug)?("epic:"+f.slug):("epic:"+norm(f&&f.title||""))}
var onlyReal=false;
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
  pc.cpuScore=(overrides.cpuScore!=null?overrides.cpuScore:(autoPC.cpuScoreReal!=null?autoPC.cpuScoreReal:cpuScoreFromCores(pc.cores)));
  pc.cpuLabel=overrides.cpuLabel||(autoPC.cpuName?autoPC.cpuName+" · "+pc.cores+" core":(pc.cores+" core logici · modello da precisare"));
  pc.cpuSource=overrides.cpuLabel?"manual":(autoPC.cpuName?"server":"auto");
  pc.ram=(overrides.ram!=null?overrides.ram:(autoPC.ram||16));
  pc.ramSource=(overrides.ram!=null?"manual":(autoPC.ramReal?"server":"auto"));
  pc.storageGB=(overrides.storageGB!=null?overrides.storageGB:(autoPC.storageGB!=null?autoPC.storageGB:null));
  pc.storageSource=(overrides.storageGB!=null?"manual":(autoPC.storageReal?"server":"auto"));
  pc.vram=vramFromScore(pc.gpuScore);
  return pc;
}
function cpuScoreFromCores(c){ if(c>=16)return 84; if(c>=12)return 76; if(c>=8)return 64; if(c>=6)return 50; if(c>=4)return 36; return 22; }
function cpuTierScore(name){
  var s=norm(name);
  if(!s||s==="sconosciuto")return null;
  if(/i9|ryzen 9|threadripper|13900|14900|12900|11900|10900|7950|9950/.test(s))return 86;
  if(/i7|ryzen 7|12700|13700|14700|10700|9700k|7700|7800|9800|5800/.test(s))return 78;
  if(/i5|ryzen 5|12400|13400|14400|12600|13600|14600|8400|9400|10400|11400|5600|7600|9600|3600|2600/.test(s))return 64;
  if(/i3|ryzen 3|pentium gold|12100|13100|14100|9100|10100|3300|3100/.test(s))return 44;
  if(/celeron|pentium|core 2 duo|atom/.test(s))return 18;
  return null;
}
function gpuTierScore(name){
  var s=norm(name);
  if(/rtx 50|4090|4080|5090|5080/.test(s))return 95;
  if(/rtx 4070|rtx 4060|4070|4060|7800|7900/.test(s))return 82;
  if(/rtx 3060|rtx 3070|rtx 3080|6700|6800|7700/.test(s))return 70;
  if(/gtx 1660|gtx 1650|rx 5600|rx 5500|6500 xt/.test(s))return 48;
  if(/gtx 1060|gtx 1050|rx 580|rx 570|rx 560/.test(s))return 34;
  if(/uhd|iris|integrat|apple m1/.test(s))return 20;
  return null;
}
function vramFromScore(s){ if(s>=90)return 16; if(s>=80)return 12; if(s>=62)return 8; if(s>=48)return 6; if(s>=36)return 4; if(s>=22)return 2; return 1; }
function gpuTierLabel(s){ if(s>=85)return "Fascia Ultra — 4K e ray tracing"; if(s>=70)return "Fascia Alta — 1440p fluido"; if(s>=50)return "Fascia Media — 1080p solido"; if(s>=32)return "Fascia Entry — 1080p con compromessi"; return "Grafica integrata / entry — giochi leggeri"; }

/* ---------------- VALUTAZIONE COMPATIBILITÀ ---------------- */
function evaluate(game,pcOverride){
  var pc=pcOverride||getPC();
  if(game.unknownSpecs){
    if(game.noData)return {status:"unknown",label:"DATI NON DISPONIBILI",short:"Senza dati",checks:[],fpsText:"Nessuna scheda pubblica trovata (Steam, Epic, PCGamingWiki): usa fascia o collegamento manuale qui sotto",pc:pc,game:game};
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
  if(g.noData)return {t:"«"+g.title+"»: dati non disponibili online",b:"Ho cercato su Steam, sulla scheda Epic e su PCGamingWiki senza trovare requisiti pubblici. Puoi collegare manualmente una scheda qui sotto oppure assegnare una fascia stimata: il verdetto sarà una stima, non un dato certo."};
  return {t:"Requisiti di «"+g.title+"» da verificare",b:"Questo gioco è stato aggiunto come personalizzato e non è nel catalogo con schede pubbliche. Scegli sotto la fascia di potenza per ottenere un verdetto."};
}

/* ---------------- MEDIA / IMMAGINI ---------------- */
window.__liveCoverErr=function(img){
  var list=[]; try{list=JSON.parse(img.getAttribute("data-fallbacks")||"[]")}catch(e){list=[]}
  var next=list.shift();
  if(next){img.setAttribute("data-fallbacks",JSON.stringify(list)); img.src=next;}
  else img.remove();
};
function coverUrl(g){ if(g&&g.coverImage)return g.coverImage; return g&&g.steam?("https://cdn.cloudflare.steamstatic.com/steam/apps/"+g.steam+"/library_600x900.jpg"):null; }
function coverCandidatesFor(g){
  var list=[];
  function push(u){if(u&&list.indexOf(u)<0)list.push(u)}
  if(!g)return list;
  push(g.coverImage);
  if(g.steam){
    var sid=String(g.steam);
    if(typeof location!=="undefined"&&/^https?:$/.test(location.protocol)&&/^(127\.0\.0\.1|localhost)$/i.test(location.hostname)){
      push("/api/steam-cover?appid="+sid);
    }
    push("https://cdn.cloudflare.steamstatic.com/steam/apps/"+sid+"/library_600x900.jpg");
    push("https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/"+sid+"/library_600x900.jpg");
    push("https://cdn.cloudflare.steamstatic.com/steam/apps/"+sid+"/header.jpg");
    push("https://cdn.akamai.steamstatic.com/steam/apps/"+sid+"/header.jpg");
    push("https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/"+sid+"/header.jpg");
    push("https://cdn.cloudflare.steamstatic.com/steam/apps/"+sid+"/capsule_616x353.jpg");
  }
  return list;
}
function heroUrl(g){ return g&&g.steam?("https://cdn.cloudflare.steamstatic.com/steam/apps/"+g.steam+"/library_hero.jpg"):(g&&g.coverImage?g.coverImage:null); }
function fallbackArt(g,big){
  var initials=g.title.split(/\s+/).filter(Boolean).slice(0,2).map(function(w){return w.charAt(0).toUpperCase()}).join("");
  var c=g.grad||["#312e81","#7c3aed"];
  var stores=storeList(g);
  var storeLabel=stores.indexOf("Steam")>=0&&stores.indexOf("Epic")>=0?"EPIC + STEAM":(stores[0]||"EPIC GAMES STORE");
  if(big){
    return '<div class="fallback-art" style="background:linear-gradient(155deg,'+c[0]+','+c[1]+')"><span class="fa-mono">'+esc(initials)+'</span></div>';
  }
  return '<div class="fallback-art" style="background:linear-gradient(155deg,'+c[0]+','+c[1]+')">'+
    '<span class="fa-mono">'+esc(initials)+'</span>'+
    '<span class="fa-title">'+esc(g.title)+'</span><span class="fa-sub">'+esc(storeLabel)+'</span></div>';
}
function verdictPill(ev){ return '<span class="verdict v-'+ev.status+'">'+(ev.status==="optimal"?"● ":ev.status==="playable"?"▶ ":ev.status==="compromise"?"! ":"✕ ")+esc(ev.label)+'</span>'; }

/* ---------------- CARD ---------------- */
function cardHTML(g,ev,inLib,delay){
  var fav=favorites.indexOf(g.id)>=0;
  var covs=coverCandidatesFor(g);
  var cu=covs[0]||null;
  var cuFallbacks=covs.slice(1);
  var dl=epicDownloadUrl(g);
  var stores=storeList(g);
  var tags=(g.genres||[]).slice(0,2).map(function(t){return '<span class="gtag">'+esc(t)+'</span>'}).join("");
  var storeTags=stores.map(function(s){var slug=s.toLowerCase()==="entrambi"?"both":s.toLowerCase();return '<span class="gtag store-'+slug+'">'+esc(s)+'</span>'}).join("");
  var storeLinks=[];
  if(dl)storeLinks.push('<a class="mini-btn" data-epic-dl href="'+dl+'" title="Apre la pagina del gioco nel Launcher Epic">🎮 Apri in Epic</a>');
  if(hasStore(g,"Steam")&&g.steam)storeLinks.push('<a class="mini-btn" href="'+steamUrl(g)+'" target="_blank" rel="noopener" title="Apre la pagina del gioco su Steam">Steam ↗</a>');
  var btn=inLib?'<button class="mini-btn inlib" data-remove="'+g.id+'" title="Rimuovi dalla libreria">✓ In libreria</button>'
               :'<button class="mini-btn" data-add="'+g.id+'">＋ Aggiungi</button>';
  return '<article class="card" data-open-game="'+g.id+'" style="animation-delay:'+Math.min((delay||0)*45,540)+'ms">'+
    '<div class="card-cover">'+fallbackArt(g)+
      (cu?'<img loading="lazy" alt="Copertina di '+esc(g.title)+'" src="'+esc(cu)+'" data-fallbacks="'+esc(JSON.stringify(cuFallbacks))+'" onerror="window.__liveCoverErr&&window.__liveCoverErr(this)">':"")+
      '<span class="shine"></span>'+verdictPill(ev)+((function(){if(isInstalled(g))return '<span class="installed-badge">✓ Già installato</span>';if(inLib&&hasAnyScan())return '<span class="installed-badge notinst">○ Non installato</span>';return ""})())+
      '<button class="fav-btn'+(fav?" on":"")+'" data-fav="'+g.id+'" aria-label="Preferito">'+(fav?"★":"☆")+'</button>'+
    '</div><div class="card-body">'+
      '<div class="card-title" title="'+esc(g.title)+'">'+esc(g.title)+'</div>'+
      '<div class="card-sub">'+storeTags+(g.year?" · "+g.year:"")+(g.custom?" · personalizzato":"")+' · <span class="fps-est">'+esc(ev.short)+'</span>'+(gameTypeOf(g)&&gameTypeOf(g)!=="game"?' · <span class="src-note">'+esc(gameTypeOf(g))+'</span>':"")+(isProbable(g)?' · <span class="src-note" title="Trovato solo nella cache delle locandine Steam: potrebbe essere un gioco solo sfogliato e non posseduto. Se non è tuo, rimuovilo con il pulsante “In libreria”.">probabile (solo locandine)</span>':"")+(gameSourceLabel(g)?' · <span class="src-note" title="Trovato da: '+esc(gameSourceLabel(g))+'">da '+esc(gameSourceLabel(g))+'</span>':"")+'</div>'+
      '<div class="card-tags">'+tags+'</div>'+
      ((g.size&&ev.pc.storageGB!=null)?('<div class="card-fit '+(ev.pc.storageGB>=g.size?"fit-ok":"fit-no")+'">'+(ev.pc.storageGB>=g.size?("✓ Ci entra nei "+ev.pc.storageGB+" GB liberi"):("✕ Supera i "+ev.pc.storageGB+" GB liberi"))+'</div>'):"")+
      '<div class="card-foot"><span class="card-size"><b'+(installedSizes[g.id]?' title="Dimensione reale su disco dal manifesto Steam"':"")+'>'+(installedSizes[g.id]||g.size||"?")+'</b> GB</span>'+storeLinks.join("")+btn+'</div>'+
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
  games.forEach(function(g){var e=evaluate(g); size+=(installedSizes[g.id]||g.size||0);
    if(e.status==="optimal")opt++; else if(e.status==="playable"||e.status==="compromise")play++; else if(e.status==="blocked")block++;});
  animateCount($("#statTotal"),games.length);
  animateCount($("#statOptimal"),opt);
  animateCount($("#statPlayable"),opt+play);
  animateCount($("#statBlocked"),block);
  $("#statSize").textContent=size>=1000?((size/1000).toFixed(1).replace(".",",")+" TB"):Math.round(size)+" GB";
  $("#navLibCount").textContent=games.length;
  $("#libTitleCount").textContent=games.length+(games.length===1?" gioco":" giochi");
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
  $("#homePlayable").innerHTML=playable.length?playable.map(function(x,i){return cardHTML(x.g,x.ev,true,i)}).join(""):emptyHTML("Nessun gioco “pronto” trovato","Importa la tua libreria oppure adatta le spec nella sezione Il mio PC.");
  var cat=CATALOG.filter(matchesSearch).sort(function(a,b){return b.pop-a.pop}).slice(0,4);
  $("#homeCatalog").innerHTML=cat.map(function(g,i){return cardHTML(g,evaluate(g),inLibrary(g.id),i)}).join("")||emptyHTML("Nessun risultato","Prova un’altra ricerca.");
  var f2p=CATALOG.filter(function(g){return g.f2p&&matchesSearch(g)}).sort(function(a,b){return (b.pop||0)-(a.pop||0)}).slice(0,6);
  $("#homeF2P").innerHTML=f2p.length?f2p.map(function(g,i){return cardHTML(g,evaluate(g),inLibrary(g.id),i)}).join(""):emptyHTML("Nessun free-to-play trovato","Prova un’altra ricerca.");
}

/* ---------------- RENDER: LIBRERIA & CATALOGO ---------------- */
function isDlcLike(g){
  var gt=gameTypeOf(g).toLowerCase();
  if(gt==="dlc"||gt==="tool"||gt==="video")return true;
  var n=norm(g.title);
  if(/\b(dlc|expansion|artbook|art book|wallpaper|soundtrack|outfit|addon)\b/.test(n))return true;
  if(/ (editor|resource archiver|dedicated server)$/.test(n))return true;
  if(n.indexOf(" season pass")>=0)return true;
  if(n.indexOf(" add on")>=0)return true;
  return false;
}
function libPass(ev,g){
  if(libStore==="steam"&&!hasStore(g,"Steam"))return false;
  if(libStore==="epic"&&!hasStore(g,"Epic"))return false;
  if(libFilter==="all")return true;
  if(libFilter==="fav")return favorites.indexOf(g.id)>=0;
  if(libFilter==="stale")return isStale(g);
  if(libFilter==="installed")return isInstalled(g);
  if(libFilter==="notinstalled")return !isInstalled(g);
  if(libFilter==="fits"){var pcF=getPC();return g.size>0&&pcF.storageGB!=null&&pcF.storageGB>=g.size;}
  if(libFilter==="playable")return ev.status==="playable";
  return ev.status===libFilter;
}
function getFilteredLibrary(){
  var sort=$("#libSort").value;
  var items=allLibraryGames().map(function(g,idx){return{g:g,ev:evaluate(g),idx:idx}}).filter(function(x){return matchesSearch(x.g)&&libPass(x.ev,x.g)&&(!onlyReal||!(isDlcLike(x.g)||isProbable(x.g)))});
  if(sort==="name")items.sort(function(a,b){return a.g.title.localeCompare(b.g.title)});
  else if(sort==="size")items.sort(function(a,b){return (b.g.size||0)-(a.g.size||0)});
  else if(sort==="ease")items.sort(function(a,b){return a.g.rec.gs-b.g.rec.gs});
  else items.sort(function(a,b){return a.idx-b.idx});
  return items;
}
function renderLibrary(){
  var items=getFilteredLibrary();
  $("#libraryGrid").innerHTML=items.length?items.map(function(x,i){return cardHTML(x.g,x.ev,true,i)}).join(""):emptyHTML("Nessun gioco con questo filtro","Importa la tua libreria o cambia filtro per vedere tutto.");
  $("#libResultLine").textContent=items.length+" giochi visualizzati · libreria totale: "+library.length+" giochi"+(libStore!=="all"?" · filtro store: "+(libStore==="steam"?"Steam":"Epic"):"");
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
function exportBackup(){
  var data={app:"SHOWDOWN",version:1,exportedAt:new Date().toISOString(),lib:library,customGames:customGames,favorites:favorites,epicApps:epicApps,installedTitles:installedTitles,scan:lsGet(LS.scan,null),checkedMap:checkedMap,profiles:profiles,overrides:overrides,autoPC:autoPC,sources:gameSources};
  var blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="showdown-backup-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href)},2500);
  toast("Backup salvato: libreria, copertine/requisiti Steam, preferiti, app Epic e impostazioni PC.","ok");
}
async function restoreBackupFile(file){
  try{
    var data=JSON.parse(await file.text());
    if(!data||!Array.isArray(data.lib)||typeof data.customGames!=="object")throw new Error("formato");
    if(!confirm("Ripristinare il backup? La libreria attuale verrà sostituita ("+data.lib.length+" giochi nel backup)."))return;
    library=data.lib.filter(function(id){return typeof id==="string"});
    customGames=data.customGames||{};
    favorites=Array.isArray(data.favorites)?data.favorites:[];
    epicApps=data.epicApps||{}; epicStrippedCache=null;
    if(Array.isArray(data.installedTitles)){installedTitles=data.installedTitles;installedSet=null;}
    if(data.checkedMap)checkedMap=data.checkedMap;
    if(data.sources&&typeof data.sources==="object"){gameSources=data.sources;saveSources();}
    if(Array.isArray(data.profiles))profiles=data.profiles;
    if(data.overrides)overrides=data.overrides;
    if(data.autoPC)autoPC=data.autoPC;
    saveLib(); saveCustom();
    lsSet(LS.fav,favorites); lsSet(LS.epic,epicApps); lsSet(LS.inst,installedTitles); lsSet(LS.checked,checkedMap); lsSet(LS.profiles,profiles); lsSet(LS.ov,overrides); lsSet(LS.pc,autoPC);
    if(data.scan)lsSet(LS.scan,data.scan);
    renderAll();
    toast("Backup ripristinato: "+library.length+" giochi, copertine e requisiti inclusi.","ok");
  }catch(e){toast("File di backup non valido.","bad");}
}
function renderCatalog(){
  var genres=["Tutti"]; CATALOG.forEach(function(g){(g.genres||[]).forEach(function(t){if(genres.indexOf(t)<0)genres.push(t)})});
  var cf=$("#catFilters");
  cf.innerHTML='<button class="chip f2p-chip'+(catF2P?" active":"")+'" data-f2p="1">🆓 Free-to-play</button>'+
    '<button class="chip steam-chip'+(catSteam?" active":"")+'" data-steam="1">Steam</button>'+
    genres.map(function(t){return '<button class="chip'+(t===catGenre?" active":"")+'" data-genre="'+esc(t)+'">'+esc(t)+'</button>'}).join("");
  var sort=$("#catSort").value;
  var items=CATALOG.filter(function(g){
    return matchesSearch(g)
      &&(catGenre==="Tutti"||(g.genres||[]).indexOf(catGenre)>=0)
      &&(!catF2P||g.f2p)
      &&(!catSteam||hasStore(g,"Steam"));
  }).map(function(g){return{g:g,ev:evaluate(g)}});
  if(sort==="name")items.sort(function(a,b){return a.g.title.localeCompare(b.g.title)});
  else if(sort==="ease")items.sort(function(a,b){return a.g.rec.gs-b.g.rec.gs});
  else if(sort==="size")items.sort(function(a,b){return (b.g.size||0)-(a.g.size||0)});
  else items.sort(function(a,b){return b.g.pop-a.g.pop});
  $("#catalogGrid").innerHTML=items.length?items.map(function(x,i){return cardHTML(x.g,x.ev,inLibrary(x.g.id),i)}).join(""):emptyHTML("Nessun titolo trovato","Prova con un altro nome, genere o filtro store.");
  $("#catResultLine").textContent=items.length+" titoli nel catalogo · "+CATALOG.filter(function(g){return inLibrary(g.id)}).length+" già nella tua libreria"+(catF2P||catSteam?" · filtro attivo":"");
}

/* ---------------- RENDER: FREE-TO-PLAY ---------------- */
function renderF2P(){
  var games=CATALOG.filter(function(g){return g.f2p}).map(function(g){return{g:g,ev:evaluate(g)}})
    .sort(function(a,b){return (b.g.pop||0)-(a.g.pop||0)});
  /* Niente doppioni: i titoli gia' presenti nella striscia live "Gratis ora" (non demo)
     non vengono ripetuti nella griglia del catalogo qui sotto. */
  var liveIds={};
  (liveFreeState.games||[]).forEach(function(f){if(!f.demo){var m=liveFreeCatalogMatch(f); if(m)liveIds[m.id]=1;}});
  var gridGames=games.filter(function(x){return !liveIds[x.g.id]});
  var dupCount=games.length-gridGames.length;
  $("#f2pGrid").innerHTML=gridGames.length?gridGames.map(function(x,i){return cardHTML(x.g,x.ev,inLibrary(x.g.id),i)}).join(""):emptyHTML("Tutti gratis qui sopra","In questo momento i titoli free-to-play del catalogo sono gia' nella striscia “Gratis ora” in cima alla sezione.");
  var mine=games.filter(function(x){return inLibrary(x.g.id)}).length;
  var play=games.filter(function(x){return x.ev.status==="optimal"||x.ev.status==="playable"}).length;
  var size=games.reduce(function(a,x){return a+(x.g.size||0)},0);
  $("#f2pTotal").textContent=games.length;
  $("#f2pMine").textContent=mine;
  $("#f2pPlay").textContent=play;
  $("#f2pSize").textContent=size+" GB";
  var nf=$("#navF2PCount"); if(nf)nf.textContent=games.length;
  $("#f2pResultLine").textContent=games.length+" titoli free-to-play · "+mine+" nella tua libreria · "+play+" ottimali o giocabili sul tuo PC"+(dupCount?" · "+dupCount+" gia' in “Gratis ora” qui sopra, non ripetuti sotto":"");
}

/* ---------------- RENDER: PC ---------------- */
function srcBadge(src){return '<span class="sp-src'+(src==="manual"?" man":"")+'">'+(src==="manual"?"MANUALE":"RILEVATO")+'</span>'}
function renderPC(){
  var pc=getPC();
  var cards=[
    {ic:"▣",label:"SCHEDA VIDEO · GPU",val:pc.gpuName,sub:gpuTierLabel(pc.gpuScore)+(pc.rawGpu&&pc.gpuSource==="auto"?" — "+pc.rawGpu:""),src:pc.gpuSource,gauge:pc.gpuScore},
    {ic:"⬢",label:"PROCESSORE · CPU",val:pc.cpuLabel,sub:pc.cpuSource==="server"?"Modello reale letto dal PC dal server locale.":(pc.cpuSource==="auto"?"Il browser rivela solo i core: scegli il modello nei selettori per la precisione.":"Model­lo impostato da te."),src:pc.cpuSource,gauge:pc.cpuScore},
    {ic:"▦",label:"MEMORIA RAM",val:pc.ram+" GB",sub:pc.ramSource==="server"?"Totale reale letto dal sistema operativo.":(pc.ramSource==="auto"?"Valore dichiarato dal browser (può essere limitato a 8 GB).":"Valore impostato da te."),src:pc.ramSource,gauge:Math.min(100,pc.ram/32*100)},
    {ic:"⭱",label:"SPAZIO DISCO",val:pc.storageGB!=null?(pc.storageGB+" GB liberi"):"Da indicare",sub:pc.storageGB!=null?(pc.storageSource==="server"?"Spazio libero reale sul disco di sistema, letto dal server locale.":"Confrontato con la dimensione di ogni gioco."):"Dicci lo spazio libero per i verdetti “ci sta?”.",src:pc.storageSource,gauge:pc.storageGB!=null?Math.min(100,pc.storageGB/8):0},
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
  try{
    var ctrl=("AbortController" in window)?new AbortController():null;
    var to=ctrl?setTimeout(function(){ctrl.abort()},3500):null;
    var rsp=await fetch("/api/pc-specs",ctrl?{signal:ctrl.signal}:undefined);
    if(to)clearTimeout(to);
    if(rsp.ok){
      var hw=await rsp.json();
      if(hw.cores)autoPC.cores=hw.cores;
      if(hw.cpuName){autoPC.cpuName=hw.cpuName;var csReal=cpuTierScore(hw.cpuName);if(csReal!=null)autoPC.cpuScoreReal=csReal;}
      if(hw.ramGB){autoPC.ram=hw.ramGB;autoPC.ramReal=true;}
      if(hw.freeGB!=null){autoPC.storageGB=hw.freeGB;autoPC.storageReal=true;}
      if(hw.gpuName){
        var gcReal=classifyGPU(hw.gpuName);
        var gsReal=(gcReal&&gcReal.score>18)?gcReal:(gpuTierScore(hw.gpuName)!=null?{name:hw.gpuName,score:gpuTierScore(hw.gpuName)}:null);
        if(gsReal){autoPC.gpuName=gsReal.name;autoPC.gpuScore=gsReal.score;autoPC.rawGpu=hw.gpuName;}
      }
    }
  }catch(e){/* server locale assente (file://): restano i valori del browser */}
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
  var dlUrl=epicDownloadUrl(g);
  var stores=storeList(g);
  var storeTags=stores.map(function(s){var slug=s.toLowerCase()==="entrambi"?"both":s.toLowerCase();return '<span class="gtag store-'+slug+'">'+esc(s)+'</span>'}).join("");
  var storeLinks=[];
  if(dlUrl)storeLinks.push('<a class="btn primary" data-epic-dl href="'+dlUrl+'">🎮 Apri nel Launcher ↗</a>');
  else if(hasStore(g,"Steam"))storeLinks.push('<a class="btn primary" href="'+steamUrl(g)+'" target="_blank" rel="noopener">♠ Apri su Steam ↗</a>');
  else storeLinks.push('<a class="btn ghost" target="_blank" rel="noopener" title="Si apre sul sito Epic: premi Scansiona o Sync in Importa per collegare questo gioco al Launcher" href="https://store.epicgames.com/it/browse?q='+encodeURIComponent(g.title)+'">Pagina Epic (web) ↗</a>');
  if(hasStore(g,"Steam")&&g.steam&&dlUrl)storeLinks.push('<a class="btn ghost" href="'+steamUrl(g)+'" target="_blank" rel="noopener">Steam ↗</a>');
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
      Object.keys(PRESETS).map(function(k){return '<button data-preset="'+k+'" data-game="'+g.id+'">'+PRESETS[k].label+'</button>'}).join("")+'</div>'+
      '<p class="muted small" style="margin-top:14px">Oppure collega tu la scheda giusta: incolla un <b>ID Steam</b> numerico o lo <b>slug Epic</b> (la parte dopo /p/ nella pagina Epic), poi rivaluta.</p><div class="row gap"><input type="text" id="manualLinkInput" placeholder="es. 1145360 oppure escape-academy" style="flex:1;padding:9px 12px;border-radius:9px;background:rgba(255,255,255,.06);border:1px solid var(--line);color:#fff"><button class="btn ghost" data-manual-link="'+g.id+'">Collega e rivaluta</button></div>';
  }
  return '<div class="detail-scroll"><div class="d-hero"><div class="d-hero-bg">'+(cu?'<img alt="" src="'+cu+'" onerror="this.remove()">':"")+fallbackArt(g,true)+'</div><div class="d-hero-grad"></div>'+
    '<div class="d-hero-content"><div class="d-genres">'+(g.genres||[]).map(function(t){return '<span class="gtag">'+esc(t)+'</span>'}).join("")+storeTags+'<span class="gtag">'+(g.year||"")+'</span>'+(g.custom?'<span class="gtag">Personalizzato</span>':"")+(isInstalled(g)?'<span class="gtag">✓ Già installato</span>':(inLibrary(g.id)&&hasAnyScan()?'<span class="gtag">○ Non installato</span>':""))+(gameTypeOf(g)&&gameTypeOf(g)!=="game"?'<span class="gtag">'+esc(gameTypeOf(g))+'</span>':"")+(isProbable(g)?'<span class="gtag" title="Trovato solo nella cache delle locandine Steam: potrebbe non essere tuo">Probabile: solo locandine</span>':"")+(gameSourceLabel(g)?'<span class="gtag" title="Trovato da">da '+esc(gameSourceLabel(g))+'</span>':"")+'</div>'+
    '<h2>'+esc(g.title)+'</h2><p class="d-sub">'+esc(ev.label)+' · '+esc(ev.fpsText)+'</p>'+
    '<div class="d-actions"><button class="btn primary" data-dtab-link="video">▶ &nbsp;Trailer &amp; screenshot</button>'+
    '<button class="btn '+(inLibrary(g.id)?"ghost":"primary")+'" data-toggle-lib="'+g.id+'">'+(inLibrary(g.id)?"✓ Nella tua libreria — rimuovi":"＋ Aggiungi alla mia libreria")+'</button>'+
    '<button class="btn ghost" data-fav="'+g.id+'">'+(fav?"★ Preferito":"☆ Preferito")+'</button>'+
    storeLinks.join("")+
    '<button class="btn ghost" data-check-game="'+g.id+'">⟳ Segna ricontrollato oggi</button></div></div></div>'+
    '<div class="d-body"><div class="d-tabs">'+
      '<button class="d-tab on" data-dtab="overview">Panoramica &amp; gameplay</button>'+
      '<button class="d-tab" data-dtab="video">Video &amp; screenshot</button>'+
      '<button class="d-tab" data-dtab="reqs">Requisiti &amp; compatibilità</button></div>'+
    '<div class="d-panel on" data-panel="overview"><p class="d-desc">'+esc(g.desc||"Titolo aggiunto manualmente alla tua libreria. Aggiungendo note o impostando la fascia di potenza potrai confrontarlo col tuo PC.")+'</p>'+
      '<div class="feature-grid">'+feats+'</div>'+
      '<div class="d-facts"><div class="fact"><span>ANNO</span><b>'+(g.year||"—")+'</b></div><div class="fact"><span>DIMENSIONI</span><b>'+(g.size||"?")+' GB</b></div>'+(installedSizes[g.id]?'<div class="fact"><span>INSTALLATO (REALE)</span><b>'+installedSizes[g.id]+' GB</b></div>':"")+'<div class="fact"><span>GENERE</span><b>'+esc((g.genres||[]).join(", ")||"—")+'</b></div><div class="fact"><span>STORE</span><b>'+esc(stores.join(" + "))+'</b></div><div class="fact"><span>IL TUO VERDETTO</span><b>'+esc(ev.short)+'</b></div><div class="fact"><span>FPS STIMATI</span><b>'+esc(ev.fpsText)+'</b></div><div class="fact"><span>ULTIMO CONTROLLO</span><b>'+(checkedAt(g.id)?fmtDate(checkedAt(g.id)):"Mai")+'</b></div></div></div>'+
    '<div class="d-panel" data-panel="video"><div class="video-box" id="dVideoBox"><div class="media-loading">Cerco trailer e screenshot…</div></div>'+
      '<h4 class="mini-h">Screenshot &amp; immagini di gameplay</h4><div class="shots" id="dShots"><div class="media-loading">Caricamento galleria…</div></div>'+
      '<p class="muted small" style="margin-top:14px">Trailer ufficiali del publisher: dal feed Steam quando il sito gira in locale con <code style="color:var(--cyan)">python3 server.py</code>, altrimenti embed YouTube ufficiale (funziona anche online). Screenshot dai feed pubblici del publisher.</p>'+
      '<div class="row gap" style="margin-top:10px">'+
        (hasStore(g,"Epic")?'<a class="btn ghost sm" target="_blank" rel="noopener" href="https://store.epicgames.com/it/browse?q='+encodeURIComponent(g.title)+'">Apri su Epic Games Store ↗</a>':"")+
        (hasStore(g,"Steam")&&g.steam?'<a class="btn ghost sm" target="_blank" rel="noopener" href="'+steamUrl(g)+'">Apri su Steam ↗</a>':"")+
      '</div></div>'+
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
  var detailX=$("#detailModal .modal-x"); if(detailX)detailX.focus();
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
    var ytLinks='<a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+esc(g.yt)+'">Apri il trailer su YouTube ↗</a>';
    if(hasStore(g,"Epic"))ytLinks+='<a class="btn ghost sm" target="_blank" rel="noopener" href="https://store.epicgames.com/it/browse?q='+encodeURIComponent(g.title)+'">Pagina Epic ↗</a>';
    if(hasStore(g,"Steam")&&g.steam)ytLinks+='<a class="btn ghost sm" target="_blank" rel="noopener" href="'+steamUrl(g)+'">Pagina Steam ↗</a>';
    box.insertAdjacentHTML("afterend",'<div class="row gap" style="margin-top:12px">'+ytLinks+'</div>');
  }else{
    /* Nessun ID YouTube: link diretto alla ricerca del trailer e alle pagine store */
    var pu=heroUrl(g);
    var storePages='';
    if(hasStore(g,"Steam")&&g.steam)storePages+='<a class="btn ghost sm" target="_blank" rel="noopener" href="'+steamUrl(g)+'">Pagina Steam ↗</a>';
    if(hasStore(g,"Epic"))storePages+='<a class="btn ghost sm" target="_blank" rel="noopener" href="https://store.epicgames.com/it/browse?q='+encodeURIComponent(g.title)+'">Pagina Epic ↗</a>';
    box.innerHTML='<div style="position:relative;height:100%">'+(pu?'<img src="'+pu+'" alt="" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">':"")+
      '<div style="position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(0deg,rgba(4,5,9,.82),rgba(4,5,9,.25));text-align:center;padding:20px"><div><p style="font-family:Orbitron;font-weight:800;font-size:1.1rem;margin-bottom:8px">TRAILER UFFICIALE</p><p class="muted small" style="max-width:460px;margin:0 auto 14px">'+(g.custom?"Per questo titolo personalizzato non abbiamo un trailer collegato. ":"Questo titolo non ha un trailer YouTube collegato: con il feed Steam locale (server.py) puoi caricare trailer e screenshot reali. ")+'Cerca il trailer ufficiale o apri la pagina del negozio.</p><div class="row gap center"><a class="btn primary sm" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query='+encodeURIComponent(g.title+" official trailer")+'">▶ Trailer su YouTube ↗</a>'+storePages+'</div></div></div>';
  }
  shotsEl.innerHTML=(data.shots&&data.shots.length)?data.shots.map(function(s){
    return '<div class="shot" data-shot="'+esc(s.full)+'"><img loading="lazy" alt="Screenshot di '+esc(g.title)+'" src="'+esc(s.thumb||s.full)+'" onerror="this.parentNode.remove()"></div>';
  }).join(""):'<p class="media-empty" style="grid-column:1/-1">Nessuno screenshot disponibile offline. Apri la pagina del negozio del gioco per la galleria ufficiale.</p>';
}

/* ---------------- IMPORT EPIC ---------------- */
function matchCatalog(raw,steamId){
  var wantSid=steamId?String(parseInt(steamId,10)||""):"";
  if(wantSid){
    for(var si=0;si<CATALOG.length;si++){
      if(CATALOG[si].steam&&String(CATALOG[si].steam)===wantSid){
        return {game:CATALOG[si],score:1};
      }
    }
  }
  var n=norm(raw); if(!n)return null;
  var nStrip=norm(stripEditionSuffix(raw));
  var best=null,bestScore=0;
  CATALOG.forEach(function(g){
    /* Se il gioco in importazione ha un AppID Steam e la voce di catalogo ha un AppID Steam diverso,
       NON associarli mai (evita di sostituire giochi reali con giochi sbagliati del catalogo). */
    if(wantSid&&g.steam&&String(g.steam)!==wantSid)return;
    var cands=[norm(g.title)].concat((g.aliases||[]).map(norm));
    cands.forEach(function(c){
      if(!c)return;
      var score=0;
      if(n===c)score=1;
      else if(nStrip.length>3&&nStrip===norm(stripEditionSuffix(c)))score=0.95;
      if(score>bestScore){bestScore=score;best=g}
    });
  });
  return bestScore>=0.95?{game:best,score:bestScore}:null;
}
function slugify(s){return norm(s).replace(/\s+/g,"-").slice(0,42)||("gioco-"+Date.now())}
function makeCustom(title){
  var id="custom-"+slugify(title)+"-"+Math.abs(Array.prototype.reduce.call(title,function(a,c){return (a*31+c.charCodeAt(0))|0},7)).toString(36);
  var g={id:id,title:title,steam:null,year:"—",size:0,genres:["Personalizzato"],pop:0,custom:true,unknownSpecs:true,
    aliases:[],grad:["#312e81","#8b5cf6"],os:"Windows 10/11 64-bit",
    desc:"Gioco importato dalla tua libreria ma non presente nel catalogo SHOWDOWN con schede pubbliche. Imposta la fascia di potenza nella scheda per confrontarlo col tuo PC.",
    tags:["Importato","Da verificare"],
    min:{cpu:"Da verificare",gpu:"Da verificare",ram:8,vram:4,cs:40,gs:36},
    rec:{cpu:"Da verificare",gpu:"Da verificare",ram:16,vram:6,cs:60,gs:56}};
  customGames[id]=g; return g;
}
function stripEditionSuffix(t){
  return String(t||"")
    .replace(/[™®©]/g,"")
    .replace(/\s*[-–—:]?\s*\b(definitive edition|complete edition|deluxe edition|game of the year edition|game of the year|goty edition|goty|enhanced edition|ultimate edition|free edition|special edition|standard edition|gold edition|platinum edition|collector'?s edition|legendary edition|anniversary edition|director'?s cut|spacer'?s choice edition|starter access|free access|trial)\s*$/i,"")
    .trim();
}
function findExistingCustom(title,steam,epicSlug){
  var wantSteam=steam?String(parseInt(steam,10)):"";
  var wantSlug=epicSlug?norm(epicSlug):"";
  var wantT=norm(title);
  var keys=Object.keys(customGames);
  var i,cg;
  for(i=0;i<keys.length;i++){cg=customGames[keys[i]]; if(!cg)continue;
    if(wantSteam&&cg.steam&&String(cg.steam)===wantSteam)return cg;
    if(wantSlug&&cg.epicSlug&&norm(cg.epicSlug)===wantSlug)return cg;
    if(norm(cg.title)===wantT)return cg;
  }
  var wantStrip=norm(stripEditionSuffix(title));
  if(wantStrip.length>3){
    for(i=0;i<keys.length;i++){cg=customGames[keys[i]]; if(cg&&norm(stripEditionSuffix(cg.title))===wantStrip)return cg;}
  }
  return null;
}
function importTitles(rawList,sourceLabel,opts){
  opts=opts||{};
  var addCustom=$("#chkCustom")?$("#chkCustom").checked:true;
  var seen={},added=[],already=[],customs=[],skipped=[];
  rawList.forEach(function(raw){
    var steam=null, epicSlug=null, bundle=null, packageId=null, title, sources=null, sizeGB=null, typ=null;
    if(raw&&typeof raw==="object"){ title=String(raw.title||raw.name||"").trim(); steam=raw.steam||null; epicSlug=raw.epicSlug||null; bundle=raw.bundle||null; packageId=raw.package||raw.packageId||raw.sub||raw.subId||null; sources=raw.sources||raw.source||null; sizeGB=raw.sizeGB||null; typ=raw.type||null; }
    else title=String(raw||"").trim();
    if(title.length<2)return;
    var key=norm(title); if(seen[key])return; seen[key]=1;
    if(/^https?:/i.test(title))return;
    if(NON_GAME_TITLES.indexOf(key)>=0){skipped.push(title);return}
    var m=matchCatalog(title,steam);
    var srcArr=sources?(Array.isArray(sources)?sources.slice():String(sources).split("+").filter(Boolean)):null;
    if(m){
      if(srcArr&&srcArr.length)gameSources[m.game.id]=srcArr;
      if(sizeGB)installedSizes[m.game.id]=sizeGB;
      if(typ)gameTypes[m.game.id]=typ;
      if(srcArr&&srcArr.length){if(srcArr.length===1&&srcArr[0]==="librarycache")probableGames[m.game.id]=true; else delete probableGames[m.game.id];}
      if(inLibrary(m.game.id))already.push(m.game.title);
      else{library.push(m.game.id);added.push(m.game.title)}
    }else if(addCustom){
      /* Unione duplicati: stesso AppID/slug/titolo di un personalizzato esistente?
         Allora si fonde nella voce esistente (conservando arricchimenti) invece di crearne una nuova. */
      var cg=findExistingCustom(title,steam,epicSlug);
      var isNewCustom=!cg;
      if(!cg)cg=makeCustom(title);
      if(opts.store){
        if(cg.store&&cg.store!==opts.store&&(cg.store==="Steam"||cg.store==="Epic"))cg.store="Entrambi";
        else if(!cg.store)cg.store=opts.store;
      }
      if(steam)cg.steam=parseInt(steam,10);
      if(bundle)cg.bundle=parseInt(bundle,10);
      if(packageId)cg.package=parseInt(packageId,10);
      if(epicSlug)cg.epicSlug=epicSlug;
      if(sizeGB)cg.size=Math.max(cg.size||0,Math.round(sizeGB));
      if(typ)cg.type=typ;
      if(srcArr&&srcArr.length){
        var mergedSrc=(cg.sources||[]).slice();
        srcArr.forEach(function(sx){if(mergedSrc.indexOf(sx)<0)mergedSrc.push(sx)});
        cg.sources=mergedSrc;
        if(sizeGB)installedSizes[cg.id]=sizeGB;
        if(typ)gameTypes[cg.id]=typ;
        cg.probable=(mergedSrc.length===1&&mergedSrc[0]==="librarycache");
        if(cg.probable)probableGames[cg.id]=true; else delete probableGames[cg.id];
      }
      if(inLibrary(cg.id))already.push(title);
      else{library.push(cg.id);if(isNewCustom)customs.push(title);else customs.push(title);}
    }else skipped.push(title);
  });
  saveLib(); saveCustom(); saveSources(); saveScanMaps();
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
  if(panel.scrollIntoView)panel.scrollIntoView({behavior:"smooth",block:"nearest"});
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
function parseSteamLibraryText(text){
  var out=[];
  var s=String(text||"").trim();
  if(s.charAt(0)==="{"||s.charAt(0)==="["){
    try{
      var j=JSON.parse(s);
      var arr=Array.isArray(j)?j:(j.games||j.library||j.owned||j.steam||[]);
      if(Array.isArray(arr)){
        arr.forEach(function(x){
          if(typeof x==="string"){out.push({title:x,steam:null});return}
          if(!x||typeof x!=="object")return;
          var t=x.title||x.name||x.AppName||x.displayName||x.game_title||"";
          var id=x.appid??x.appId??x.id??null;
          var bid=x.bundleId??x.bundle??null;
          var pid=x.packageId??x.package??x.subId??x.sub??null;
          if(typeof id==="string"&&/^\d+$/.test(id))id=parseInt(id,10);
          if(typeof bid==="string"&&/^\d+$/.test(bid))bid=parseInt(bid,10);
          if(typeof pid==="string"&&/^\d+$/.test(pid))pid=parseInt(pid,10);
          if(t&&id)out.push({title:String(t).trim(),steam:id});
          else if(t&&bid)out.push({title:String(t).trim(),bundle:bid});
          else if(t&&pid)out.push({title:String(t).trim(),package:pid});
          else if(t)out.push({title:String(t).trim(),steam:null});
        });
        if(out.length)return out;
      }
    }catch(e){}
  }
  String(text||"").split(/\r?\n/).forEach(function(line){
    line=line.trim(); if(!line)return;
    var bm=line.match(/^bundle:(\d{1,10})\s*\|\s*(.+)$/);
    if(bm){out.push({title:bm[2].trim(),bundle:parseInt(bm[1],10)});return}
    var pm=line.match(/^(package|sub):(\d{1,10})\s*\|\s*(.+)$/);
    if(pm){out.push({title:pm[3].trim(),package:parseInt(pm[2],10)});return}
    var m=line.match(/^(\d{1,10})\s*\|\s*(.+)$/);
    if(m){out.push({title:m[2].trim(),steam:parseInt(m[1],10)});return}
    out.push({title:line,steam:null});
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
function extractSteamEntries(obj,out,depth){
  if(depth>6)return;
  if(Array.isArray(obj)){obj.forEach(function(v){extractSteamEntries(v,out,depth+1)});return}
  if(!obj||typeof obj!=="object")return;
  var id=obj.appid??obj.appId??null, bid=obj.bundleId??obj.bundle??null, pid=obj.packageId??obj.package??obj.subId??obj.sub??null, name=obj.title||obj.name||obj.AppName||obj.displayName||"";
  if(id&&/^\d+$/.test(String(id))&&String(name).trim()){out.push({title:String(name).trim(),steam:parseInt(id,10)});return}
  if(bid&&/^\d+$/.test(String(bid))&&String(name).trim()){out.push({title:String(name).trim(),bundle:parseInt(bid,10)});return}
  if(pid&&/^\d+$/.test(String(pid))&&String(name).trim()){out.push({title:String(name).trim(),package:parseInt(pid,10)});return}
  Object.keys(obj).forEach(function(k){extractSteamEntries(obj[k],out,depth+1)});
}
function parseAnyFileText(name,text){
  var lower=(name||"").toLowerCase();
  if(lower.endsWith(".txt")||lower.endsWith(".csv")){
    var se=parseSteamLibraryText(text);
    if(se.some(function(x){return x.steam}))return se;
  }
  if(lower.endsWith(".item")||lower.endsWith(".json")){
    try{
      var j=JSON.parse(text);
      var se2=[];extractSteamEntries(j,se2,0);
      if(se2.length)return se2;
      var out=[];extractTitles(j,out,0);if(out.length)return out;
    }catch(e){}
    return parseTextList(text.replace(/[{}\[\]",]/g,"\n"));
  }
  if(lower.endsWith(".acf")){
    var am=String(text).match(/"appid"\s+"(\d+)"/);
    var nm=String(text).match(/"name"\s+"([^"]*)"/);
    if(nm&&am)return [nm[1].replace(/\\n/g," ").trim()];
    return [];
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
  if(name==="f2p"){
    var age=liveFreeState.generatedAt?Date.now()-Date.parse(liveFreeState.generatedAt):Infinity;
    if(!liveFreeState.games.length||!isFinite(age)||age>10*60000)fetchLiveFree(false);
  }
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
function renderInstallTips(){
  var box=$("#installTips"); if(!box)return;
  var rank={optimal:0,playable:1,compromise:2,blocked:3};
  var items=allLibraryGames().map(function(g){return{g:g,ev:evaluate(g)}})
    .filter(function(x){return x.ev.status!=="unknown"})
    .sort(function(a,b){return (rank[a.ev.status]-rank[b.ev.status])||((a.g.size||9999)-(b.g.size||9999))||((b.g.pop||0)-(a.g.pop||0))})
    .slice(0,8);
  var pc=getPC();
  var statsBox=$("#installStats");
  if(statsBox){
    var allG=allLibraryGames();
    var fits=allG.filter(function(g){return g.size>0&&pc.storageGB!=null&&pc.storageGB>=g.size});
    var fitsGB=fits.reduce(function(a,g){return a+(g.size||0)},0);
    var genreCount={},yearCount={old:0,ten:0,twenty:0,unknown:0};
    allG.forEach(function(g){
      var gn=(g.genres&&g.genres[0])||"Altro"; genreCount[gn]=(genreCount[gn]||0)+1;
      var y=parseInt(g.year,10);
      if(isNaN(y))yearCount.unknown++; else if(y<2010)yearCount.old++; else if(y<2020)yearCount.ten++; else yearCount.twenty++;
    });
    var topGenres=Object.keys(genreCount).sort(function(a,b){return genreCount[b]-genreCount[a]}).slice(0,4).map(function(k){return esc(k)+" ("+genreCount[k]+")"}).join(" · ");
    statsBox.innerHTML='<p class="muted small"><b style="color:#fff">Ci stanno ora nel disco ('+(pc.storageGB!=null?pc.storageGB+" GB liberi":"spazio non indicato")+'):</b> '+fits.length+' giochi · '+fitsGB+' GB · Generi: '+topGenres+' · Anni: 2020+ '+yearCount.twenty+' · 2010s '+yearCount.ten+' · prima del 2010 '+yearCount.old+' · anno ignoto '+yearCount.unknown+'</p>';
  }
  if(!items.length){box.innerHTML='<p class="muted small">Nessun gioco con verdetto calcolabile: arricchisci i personalizzati da Steam (sezione Importa) per ottenere requisiti e consigli basati sul tuo PC reale.</p>';return}
  box.innerHTML='<div class="rank-list">'+items.map(function(x){
    var g=x.g,ev=x.ev;
    var fit=(g.size&&pc.storageGB!=null)?(pc.storageGB>=g.size?'<span class="ok-t">✓ ci entra</span>':'<span class="bad-t">✕ supera lo spazio</span>'):"";
    return '<div class="rank-row" data-open-game="'+g.id+'"><b>'+esc(g.title)+'</b><span>'+esc(ev.short)+' · '+(g.size?g.size+" GB · ":"")+fit+'</span></div>';
  }).join("")+'</div>';
}
function renderAll(){ renderStats(); renderHero(); renderHome(); renderInstallTips(); renderLibrary(); renderCatalog(); renderF2P(); renderPC(); renderLiveFree(); }

/* ---------------- EVENTI ---------------- */
function bindEvents(){
  $("#mainNav").addEventListener("click",function(e){var b=e.target.closest(".nav-btn");if(b)switchView(b.getAttribute("data-view"))});
  $$("[data-goto]").forEach(function(b){b.addEventListener("click",function(){switchView(b.getAttribute("data-goto"))})});
  $("#btnMenu").addEventListener("click",function(){$("#sidebar").classList.add("open");$("#sidebarScrim").classList.add("on")});
  $("#sidebarScrim").addEventListener("click",function(){$("#sidebar").classList.remove("open");this.classList.remove("on")});
  $("#topPcBadge").addEventListener("click",function(){switchView("pc")});
  var searchTimer=null;
  $("#globalSearch").addEventListener("input",function(){var v=this.value;clearTimeout(searchTimer);searchTimer=setTimeout(function(){searchQ=v.trim();renderHome();renderLibrary();renderCatalog()},150)});
  $("#libFilters").addEventListener("click",function(e){
    var st=e.target.closest("[data-store]");
    if(st){libStore=st.getAttribute("data-store");$$("#libFilters .chip[data-store]").forEach(function(c){c.classList.toggle("active",c===st)});renderLibrary();return}
    var b=e.target.closest("[data-filter]");if(!b)return;libFilter=b.getAttribute("data-filter");$$("#libFilters .chip[data-filter]").forEach(function(c){c.classList.toggle("active",c===b)});renderLibrary();
  });
  var btnOnlyReal=$("#btnOnlyReal"); if(btnOnlyReal)btnOnlyReal.addEventListener("click",function(){onlyReal=!onlyReal;this.classList.toggle("active",onlyReal);renderLibrary();toast(onlyReal?"Vista: solo giochi veri (DLC/tool nascosti).":"Vista: tutti i giochi.","ok")});
  var btnPurge=$("#btnPurgeDlc"); if(btnPurge)btnPurge.addEventListener("click",function(){
    var victims=allLibraryGames().filter(isDlcLike);
    if(!victims.length){toast("Nessun DLC/tool evidente nella libreria.","warn");return}
    if(!confirm("Rimuovere "+victims.length+" voci DLC/tool/artbook dalla libreria? I giochi veri non vengono toccati."))return;
    victims.forEach(function(g){library=library.filter(function(x){return x!==g.id});if(g.custom)delete customGames[g.id];});
    saveLib(); saveCustom(); renderAll();
    toast("Rimossi "+victims.length+" DLC/tool dalla libreria.","ok");
  });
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
  $("#catFilters").addEventListener("click",function(e){
    var f2p=e.target.closest("[data-f2p]");
    if(f2p){catF2P=!catF2P;renderCatalog();return}
    var st=e.target.closest("[data-steam]");
    if(st){catSteam=!catSteam;renderCatalog();return}
    var b=e.target.closest("[data-genre]");if(!b)return;catGenre=b.getAttribute("data-genre");renderCatalog();
  });
  /* delega click globale */
  document.addEventListener("click",function(e){
    var chkBtn=e.target.closest("[data-check-game]"); if(chkBtn){markChecked(chkBtn.getAttribute("data-check-game"));return}
    var applyP=e.target.closest("[data-apply-profile]"); if(applyP){applyProfile(applyP.getAttribute("data-apply-profile"));return}
    var delP=e.target.closest("[data-del-profile]"); if(delP){deleteProfile(delP.getAttribute("data-del-profile"));return}
    var exP=e.target.closest("[data-add-example]"); if(exP){addExampleProfile(exP.getAttribute("data-add-example"));return}
    var manualBtn=e.target.closest("[data-manual-link]");
    if(manualBtn){var mg=getGame(manualBtn.getAttribute("data-manual-link"));var mi=$("#manualLinkInput");if(mg&&mi)enrichOneManual(mg,mi.value);return}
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
    var epicDl=e.target.closest("[data-epic-dl]"); if(epicDl)return;
    var open=e.target.closest("[data-open-game]");
    if(open){openDetail(open.getAttribute("data-open-game"),open.getAttribute("data-tab")||null);return}
  });
  document.addEventListener("keydown",function(e){
    var tag=(document.activeElement&&document.activeElement.tagName)||"";
    if(e.key==="Tab"){
      var openModal=null;
      ["#detailModal","#syncPreviewModal"].forEach(function(sel){var mm=$(sel); if(mm&&!mm.hidden)openModal=mm;});
      if(openModal){
        var focusables=Array.prototype.slice.call(openModal.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')).filter(function(el){return el.offsetParent!==null||el===document.activeElement});
        if(focusables.length){
          var firstF=focusables[0],lastF=focusables[focusables.length-1];
          if(e.shiftKey&&document.activeElement===firstF){e.preventDefault();lastF.focus();}
          else if(!e.shiftKey&&document.activeElement===lastF){e.preventDefault();firstF.focus();}
          return;
        }
      }
    }
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();var s=$("#globalSearch");s.focus();s.select();return}
    if(e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(tag)){e.preventDefault();var s2=$("#globalSearch");s2.focus();s2.select();return}
    if(e.key==="Escape"){$("#lightbox").hidden=true;var smp=$("#syncPreviewModal"); if(smp&&!smp.hidden)closeSyncPreview(false); else if(!$("#detailModal").hidden)closeDetail();}
  });
  $("#lightbox").addEventListener("click",function(){this.hidden=true});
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
  var EPIC_LIB_SNIPPET = `(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const seen = new Set(), titles = [];
  const skip = new Set(["home", "store", "library", "cart", "sign in", "log in", "epic games", "wishlist"]);
  const add = t => {
    if (!t) return;
    t = String(t).replace(/\\s+/g, " ").trim();
    if (t.length < 2 || t.length > 120) return;
    const k = t.toLowerCase();
    if (seen.has(k) || skip.has(k)) return;
    seen.add(k); titles.push(t);
  };
  const harvest = () => {
    document.querySelectorAll('a[href*="/p/"]').forEach(a => {
      const tEl = a.querySelector('[class*="title" i], h1, h2, h3, h4, h5, h6');
      if (tEl && tEl.innerText) { add(tEl.innerText.split("\\n")[0]); return; }
      const lines = (a.innerText || "").split("\\n").map(s => s.trim()).filter(Boolean);
      if (lines.length) add(lines[0]);
      else if (a.getAttribute("aria-label")) add(a.getAttribute("aria-label"));
    });
  };
  const scrollAll = () => {
    window.scrollTo(0, document.body.scrollHeight);
    document.querySelectorAll("*").forEach(el => {
      if (el.scrollHeight > el.clientHeight + 40 && el.clientHeight > 100) el.scrollTop = el.scrollHeight;
    });
  };
  let lastCount = -1, stable = 0;
  for (let i = 0; i < 80 && stable < 4; i++) {
    harvest(); scrollAll(); await sleep(700);
    if (titles.length === lastCount) stable++; else { stable = 0; lastCount = titles.length; }
  }
  harvest();
  if (!titles.length) {
    document.querySelectorAll('[class*="title" i]').forEach(el => add(el.innerText));
  }
  const text = titles.join("\\n");
  console.log("SHOWDOWN: trovati " + titles.length + " giochi nella libreria:\\n" + text);
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "epic-libreria.txt";
  document.body.appendChild(a); a.click(); a.remove();
  return titles;
})();`;
  var libBox = $("#libSnippetBox");
  if (libBox) libBox.value = EPIC_LIB_SNIPPET;
  var btnCopySnippet = $("#btnCopyLibSnippet");
  if (btnCopySnippet) btnCopySnippet.addEventListener("click", function(){
    var done = function(){ toast("Script copiato: incollalo nella Console (F12) sulla pagina della tua libreria Epic, poi premi Invio.","ok"); };
    var manual = function(){ if (libBox) { libBox.focus(); libBox.select(); } toast("Copia lo script dal riquadro qui sotto e incollalo nella Console (F12) su epicgames.com/library.","warn"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(EPIC_LIB_SNIPPET).then(done, manual);
    else manual();
  });
  var STEAM_LIB_SNIPPET = `(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const seen = new Map();
  const clean = t => String(t || '').replace(/\\s+/g, ' ').replace(/^(Rimuovi|Remove|Scarica|Download)\\s+/i, '').trim();
  const add = (id, title, kind) => {
    id = String(id || '').replace(/\\D/g, '');
    if (!/^\\d{1,10}$/.test(id)) return;
    title = clean(title);
    if (title.length < 2 || title.length > 160) return;
    const key = kind === 'bundle' ? 'b' + id : kind === 'package' ? 'p' + id : id;
    const prev = seen.get(key);
    if (!prev || title.length > prev.title.length) seen.set(key, {id, title, kind});
  };
  const harvest = () => {
    document.querySelectorAll('a[href*="/app/"], a[href*="/bundle/"], a[href*="/package/"], a[href*="/sub/"]').forEach(a => {
      const href = a.getAttribute('href') || '';
      const app = href.match(/\\/app\\/(\\d+)/);
      const bundle = href.match(/\\/bundle\\/(\\d+)/);
      const pkg = href.match(/\\/package\\/(\\d+)/) || href.match(/\\/sub\\/(\\d+)/);
      const tEl = a.querySelector('[class*="title" i], h1, h2, h3, h4, h5, h6');
      let title = '';
      if (tEl && (tEl.innerText || tEl.textContent)) title = (tEl.innerText || tEl.textContent).split('\\n')[0];
      else if (a.innerText || a.textContent) title = (a.innerText || a.textContent).split('\\n')[0];
      else if (a.getAttribute('aria-label')) title = a.getAttribute('aria-label');
      if (app) add(app[1], title, 'app');
      if (bundle) add(bundle[1], title, 'bundle');
      if (pkg) add(pkg[1], title, 'package');
    });
    document.querySelectorAll('tr').forEach(tr => {
      const link = tr.querySelector('a[href*="/app/"], a[href*="/bundle/"], a[href*="/package/"], a[href*="/sub/"]');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      const app = href.match(/\\/app\\/(\\d+)/);
      const bundle = href.match(/\\/bundle\\/(\\d+)/);
      const pkg = href.match(/\\/package\\/(\\d+)/) || href.match(/\\/sub\\/(\\d+)/);
      let title = ((link.innerText || link.textContent || '').split('\\n')[0] || '').trim();
      if (!title) title = (tr.innerText || tr.textContent || '').replace(/\\s+/g, ' ').slice(0, 160);
      if (app) add(app[1], title, 'app');
      if (bundle) add(bundle[1], title, 'bundle');
      if (pkg) add(pkg[1], title, 'package');
    });
  };
  const scrollAll = () => {
    window.scrollTo(0, document.body.scrollHeight);
    document.querySelectorAll('*').forEach(el => {
      if (el.scrollHeight > el.clientHeight + 40 && el.clientHeight > 100) el.scrollTop = el.scrollHeight;
    });
  };
  let last = -1, stable = 0;
  for (let i = 0; i < 80 && stable < 4; i++) {
    harvest(); scrollAll(); await sleep(700);
    if (seen.size === last) stable++; else { stable = 0; last = seen.size; }
  }
  harvest();
  const lines = Array.from(seen.values()).map(x => (x.kind === 'bundle' ? 'bundle:' + x.id : x.kind === 'package' ? 'package:' + x.id : x.id) + '|' + x.title);
  if (!lines.length) { console.log('SHOWDOWN: nessun gioco trovato. Apri https://store.steampowered.com/account/licenses/ mentre sei loggato.'); return []; }
  console.log('SHOWDOWN: trovati ' + lines.length + ' giochi/pacchetti nella libreria:\\n' + lines.join('\\n'));
  const blob = new Blob([lines.join('\\n')], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'steam-libreria.txt';
  document.body.appendChild(a); a.click(); a.remove();
  return lines;
})();`;
  var steamLibBox = $("#steamLibSnippetBox");
  if (steamLibBox) steamLibBox.value = STEAM_LIB_SNIPPET;
  var btnCopySteamSnippet = $("#btnCopySteamLibSnippet");
  if (btnCopySteamSnippet) btnCopySteamSnippet.addEventListener("click", function(){
    var done = function(){ toast("Script copiato: incollalo nella Console (F12) su store.steampowered.com/account/licenses/ mentre sei loggato, poi premi Invio.","ok"); };
    var manual = function(){ if (steamLibBox) { steamLibBox.focus(); steamLibBox.select(); } toast("Copia lo script dal riquadro e incollalo nella Console della pagina licenze Steam.","warn"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(STEAM_LIB_SNIPPET).then(done, manual);
    else manual();
  });
  function steamBestMatch(items,title){
    var want=norm(title); if(!want||!items||!items.length)return null;
    var altWant=norm(stripEditionSuffix(title));
    var wants=(altWant&&altWant!==want)?[want,altWant]:[want];
    var usable=items.filter(function(it){
      var hn=norm(it.name);
      if(/\b(soundtrack|artbook|dlc)\b/.test(hn)&&!/\b(soundtrack|artbook|dlc)\b/.test(want))return false;
      return true;
    });
    var i,j,it;
    for(j=0;j<wants.length;j++){
      for(i=0;i<usable.length;i++){ if(norm(usable[i].name)===wants[j])return usable[i]; }
    }
    for(j=0;j<wants.length;j++){
      for(i=0;i<usable.length;i++){
        it=usable[i];
        if(norm(String(it.name||"").split(":")[0])===wants[j])return it;
      }
    }
    var wt=want.split(" ");
    var best=null,bestScore=0;
    for(i=0;i<usable.length;i++){
      it=usable[i]; var have=norm(it.name).split(" ");
      var common=wt.filter(function(w){return have.indexOf(w)>=0}).length;
      var score=common/Math.max(wt.length,have.length);
      if(score>bestScore){bestScore=score;best=it;}
    }
    return bestScore>=0.8?best:null;
  }
  function steamSearchVariants(title){
    var out=[],seen={};
    function add(t){
      t=String(t||"").replace(/�/g,"-").trim().replace(/\s+/g," ");
      var k=norm(t);
      if(t.length>=2&&!seen[k]){seen[k]=1;out.push(t);}
    }
    add(title);
    add(stripEditionSuffix(String(title).replace(/�/g,"-")));
    add(String(title).replace(/�/g,"-").replace(/\s+-\s+/g,": "));
    return out.slice(0,3);
  }
  async function fetchOk(url){
    for(var a=0;a<2;a++){
      try{
        var r=await fetch(url);
        if(r.ok)return r;
        if(r.status===404||r.status===400||r.status===403)return null;
        if(r.status===429){
          await new Promise(function(res){setTimeout(res,2500*(a+1))});
          continue;
        }
      }catch(e){}
      if(a===0)await new Promise(function(res){setTimeout(res,800)});
    }
    return null;
  }
  function epicReqSystems(ej){
    try{
      var pages=ej&&ej.pages;
      var data=pages&&pages[0]&&pages[0].data;
      var reqs=data&&data.requirements;
      var systems=reqs&&reqs.systems;
      if(!Array.isArray(systems)||!systems.length)return null;
      for(var i=0;i<systems.length;i++){ if(norm(systems[i].systemType).indexOf("window")>=0)return systems[i].details||null; }
      return systems[0].details||null;
    }catch(e){return null;}
  }
  function parseEpicReq(details,isMin){
    var p={cpu:null,gpu:null,ram:null,vram:null,cs:null,gs:null,storageGB:null,os:null};
    if(!Array.isArray(details))return p;
    function numGB(txt){
      if(!txt)return null;
      var m=String(txt).match(/(\d+(?:[.,]\d+)?)\s*GB/i);
      if(m)return Math.round(parseFloat(m[1].replace(",",".")));
      m=String(txt).match(/(\d+)\s*MB/i);
      return m?Math.max(1,Math.round(parseInt(m[1],10)/1024)):null;
    }
    details.forEach(function(it){
      var label=norm(it.title);
      var val=isMin?it.minimum:it.recommended;
      if(!val)return;
      val=String(val).trim();
      if(label==="os"||label.indexOf("operating system")>=0)p.os=val;
      else if(label.indexOf("processor")>=0||label==="cpu")p.cpu=val;
      else if(label.indexOf("video memory")>=0||label==="vram")p.vram=numGB(val);
      else if(label.indexOf("graphics")>=0||label.indexOf("video")>=0)p.gpu=val;
      else if(label.indexOf("memory")>=0||label==="ram")p.ram=numGB(val);
      else if(label.indexOf("storage")>=0||label.indexOf("disk")>=0||label.indexOf("hard drive")>=0)p.storageGB=numGB(val);
    });
    if(p.cpu)p.cs=cpuTierScore(p.cpu);
    if(p.gpu){p.gs=classifyGPU(p.gpu).score; if(p.gs!=null&&p.gs<=18){var alt=gpuTierScore(p.gpu); if(alt!=null)p.gs=alt;}}
    if(p.vram==null&&p.gs!=null)p.vram=vramFromScore(p.gs);
    return p;
  }
  function stripReqHtml(html){
    var s=String(html||"").replace(/<br\s*\/?>/gi,"; ").replace(/<\/li\s*>/gi,"; ");
    var d=document.createElement("div"); d.innerHTML=s;
    return (d.textContent||"").replace(/\s+/g," ").trim();
  }
  function findReqLine(text,re){
    var m=text.match(re); if(!m)return null;
    var v=m[1].trim().replace(/^[•\-*]\s*/,"");
    var cut=v.search(/\s+(?:Processore|Processor|CPU|Memoria|Memory|RAM|Scheda video|Scheda grafica|Grafica|Graphics Card|Graphics|Video Card|GPU|Spazio|Storage|Archiviazione|Hard Drive|Sistema operativo|Operating System|DirectX|Note aggiuntive|Additional Notes)\s*\*?\s*[:：]/i);
    if(cut>0)v=v.slice(0,cut).trim();
    return v?v.slice(0,140):null;
  }
  function parseSteamReq(text){
    if(!text)return null;
    var t=stripReqHtml(text);
    var cpu=findReqLine(t,/(?:processore|processor|cpu)\s*\*?\s*[:：]\s*([^;]+)/i);
    var gpu=findReqLine(t,/(?:scheda video|scheda grafica|grafica|graphics card|graphics|video card|gpu)\s*\*?\s*[:：]\s*([^;]+)/i);
    var ramM=t.match(/(?:memoria|memory|ram)\s*[:：]\s*(\d+(?:[.,]\d+)?)\s*GB/i);
    var ramMB=!ramM?t.match(/(?:memoria|memory|ram)\s*[:：]\s*(\d+)\s*MB(?:\s*di\s*RAM)?/i):null;
    var stoM=t.match(/(?:spazio|storage|archiviazione|hard (?:drive|disk)|disk space)\s*[:：]\s*(\d+(?:[.,]\d+)?)\s*GB/i);
    var stoMB=!stoM?t.match(/(?:spazio|storage|archiviazione|hard (?:drive|disk)|disk space)\s*[:：]\s*(\d+)\s*MB/i):null;
    var osLine=findReqLine(t,/(?:sistema operativo|operating system)\s*\*?\s*[:：]\s*([^;]+)/i);
    var cs=cpu?cpuTierScore(cpu):null;
    var gs=gpu?classifyGPU(gpu).score:null;
    if(gs!=null&&gs<=18){var alt=gpuTierScore(gpu); if(alt!=null)gs=alt;}
    var out={cpu:cpu,gpu:gpu,ram:ramM?Math.round(parseFloat(ramM[1].replace(",","."))):(ramMB?Math.max(1,Math.round(parseInt(ramMB[1],10)/1024)):null),
      cs:cs,gs:gs,storageGB:stoM?Math.round(parseFloat(stoM[1].replace(",","."))):(stoMB?Math.max(1,Math.round(parseInt(stoMB[1],10)/1024)):null),os:osLine,vram:null};
    if(gs!=null)out.vram=vramFromScore(gs);
    var vm=gpu?gpu.match(/(\d+)\s*GB\s*(?:VRAM|GDDR|di memoria)/i):null;
    if(vm)out.vram=parseInt(vm[1],10);
    return out;
  }
  function applyParsedReq(g,parsed,isMin){
    if(!parsed)return;
    var tgt=isMin?g.min:g.rec;
    if(parsed.cpu)tgt.cpu=parsed.cpu;
    if(parsed.gpu)tgt.gpu=parsed.gpu;
    if(parsed.ram!=null)tgt.ram=parsed.ram;
    if(parsed.vram!=null)tgt.vram=parsed.vram;
    if(parsed.cs!=null)tgt.cs=parsed.cs;
    if(parsed.gs!=null)tgt.gs=parsed.gs;
  }
  function pcgwConvert(r){
    var p={cpu:null,gpu:null,ram:null,vram:null,cs:null,gs:null,storageGB:null,os:null};
    if(!r)return p;
    function numGB(txt){
      if(!txt)return null;
      var m=String(txt).match(/(\d+(?:[.,]\d+)?)\s*GB/i);
      if(m)return Math.round(parseFloat(m[1].replace(",",".")));
      m=String(txt).match(/(\d+)\s*MB/i);
      return m?Math.max(1,Math.round(parseInt(m[1],10)/1024)):null;
    }
    if(r.cpu)p.cpu=r.cpu;
    if(r.gpu)p.gpu=String(r.gpu).slice(0,140);
    p.ram=numGB(r.ram); p.storageGB=numGB(r.hd); p.vram=numGB(r.vram);
    if(r.os)p.os=r.os;
    if(p.cpu)p.cs=cpuTierScore(p.cpu);
    if(p.gpu){p.gs=classifyGPU(p.gpu).score; if(p.gs!=null&&p.gs<=18){var alt=gpuTierScore(p.gpu); if(alt!=null)p.gs=alt;}}
    if(p.vram==null&&p.gs!=null)p.vram=vramFromScore(p.gs);
    return p;
  }
  async function enrichOneManual(g,val){
    val=String(val||"").trim();
    if(!g||!val)return;
    try{
      if(/^\d+$/.test(val)){
        g.steam=parseInt(val,10);
        var dr=await fetchOk("/api/steam?appid="+g.steam);
        if(dr){
          var dj=await dr.json();
          var det=dj[String(g.steam)]&&dj[String(g.steam)].data;
          if(det&&Array.isArray(det.genres)&&det.genres.length)g.genres=det.genres.slice(0,3).map(function(x){return x.description});
          if(det){
            var pr=det.pc_requirements||{};
            var pm=parseSteamReq(pr.minimum), prc=parseSteamReq(pr.recommended);
            if(pm&&(pm.cpu||pm.gpu)){
              applyParsedReq(g,pm,true);
              if(prc&&(prc.cpu||prc.gpu))applyParsedReq(g,prc,false);
              else{var rr=g.rec; rr.cpu=g.min.cpu; rr.gpu=g.min.gpu; rr.ram=Math.max(g.min.ram,16); rr.vram=g.min.vram; rr.cs=Math.min(98,(g.min.cs||50)+10); rr.gs=Math.min(98,(g.min.gs||40)+10);}
              if(pm.storageGB)g.size=pm.storageGB;
              if(pm.os)g.os=pm.os.slice(0,60);
              g.unknownSpecs=false; g.noData=false;
              g.tags=(g.tags||[]).filter(function(t){return t!=="Da verificare"}).concat(["Requisiti Steam"]);
              saveCustom(); renderAll(); openDetail(g.id,"reqs");
              toast("Collegato a Steam "+g.steam+": requisiti aggiornati.","ok"); return;
            }
          }
        }
        toast("ID Steam collegato (copertina aggiornata) ma requisiti non trovati in quella scheda.","warn");
      }else{
        var slug=val.replace(/^.*\/(p|products?)\//,"").split(/[?#]/)[0].replace(/\/$/,"");
        g.epicSlug=slug;
        var er=await fetchOk("/api/epic-req?slug="+encodeURIComponent(slug));
        if(er){
          var ej=await er.json();
          var esys=epicReqSystems(ej);
          var em=parseEpicReq(esys,true), erc=parseEpicReq(esys,false);
          if(esys&&(em.cpu||em.gpu)){
            applyParsedReq(g,em,true);
            if(erc&&(erc.cpu||erc.gpu))applyParsedReq(g,erc,false);
            else{var r2=g.rec; r2.cpu=g.min.cpu; r2.gpu=g.min.gpu; r2.ram=Math.max(g.min.ram,16); r2.vram=g.min.vram; r2.cs=Math.min(98,(g.min.cs||50)+10); r2.gs=Math.min(98,(g.min.gs||40)+10);}
            if(em.storageGB)g.size=em.storageGB;
            if(em.os)g.os=em.os.slice(0,60);
            g.unknownSpecs=false; g.noData=false;
            g.tags=(g.tags||[]).filter(function(t){return t!=="Da verificare"}).concat(["Requisiti Epic"]);
            saveCustom(); renderAll(); openDetail(g.id,"reqs");
            toast("Collegato allo slug Epic "+slug+": requisiti aggiornati.","ok"); return;
          }
        }
        toast("Slug Epic collegato ma scheda/requisiti non trovati: controlla lo slug.","warn");
      }
    }catch(e){toast("Errore nel collegamento manuale.","bad");}
    saveCustom(); renderAll();
  }
  function epicCoverFromJson(ej){
    try{
      var p=ej&&ej.pages&&ej.pages[0]&&ej.pages[0].data;
      if(!p)return null;
      var hero=p.hero||{};
      if(hero.backgroundImageUrl)return hero.backgroundImageUrl;
      if(hero.portraitBackgroundImageUrl)return hero.portraitBackgroundImageUrl;
      if(p.meta&&Array.isArray(p.meta.image)&&p.meta.image[0]&&p.meta.image[0].src)return p.meta.image[0].src;
      if(p.gallery&&Array.isArray(p.gallery.galleryImages)&&p.gallery.galleryImages[0]&&p.gallery.galleryImages[0].src)return p.gallery.galleryImages[0].src;
      return null;
    }catch(e){return null}
  }
  async function enrichFromSteam(btn,silent){
    if(!btn||btn.disabled)return;
    var targets=Object.keys(customGames).map(function(id){return customGames[id]}).filter(function(g){
      return g&&inLibrary(g.id)&&(!g.steam||g.unknownSpecs||!g.coverImage);
    });
    targets.sort(function(a,b){return (b.steam?1:0)-(a.steam?1:0)});
    if(!targets.length){if(!silent)toast("Nessun gioco personalizzato in libreria senza copertina o requisiti Steam.","warn");return}
    if(!btn._old)btn._old=btn.innerHTML;
    btn.disabled=true;
    var matched=0,withReq=0,done=0,nextIdx=0,pcgwCooldownUntil=0;
    var CONCURRENCY=3;
    async function processOne(g){
      var hadTransientErr=false;
      try{
        var matchId=g.steam||null;
        if(!matchId){
          var variants=steamSearchVariants(g.title);
          for(var vi=0;vi<variants.length&&!matchId;vi++){
            var sr=await fetchOk("/api/steam-search?term="+encodeURIComponent(variants[vi]));
            if(sr){
              var sj=await sr.json();
              var match=steamBestMatch(sj.items||[],g.title);
              if(match){matchId=match.id; g.steam=match.id; g.store=(g.store==="Epic"?"Entrambi":"Steam"); matched++;}
            }else{
              hadTransientErr=true;
            }
          }
        }
        if(matchId){
          try{
            var dr=await fetchOk("/api/steam?appid="+matchId);
            if(dr&&dr.ok){
              var dj=await dr.json();
              var det=dj[String(matchId)]&&dj[String(matchId)].data;
              if(det){
                if(det.header_image)g.coverImage=det.header_image;
                if(Array.isArray(det.genres)&&det.genres.length)g.genres=det.genres.slice(0,3).map(function(x){return x.description});
                if(det.short_description)g.desc=det.short_description;
                var ym=String((det.release_date&&det.release_date.date)||"").match(/\d{4}/);
                if(ym)g.year=parseInt(ym[0],10);
                var pr=det.pc_requirements||{};
                var pMin=parseSteamReq(pr.minimum), pRec=parseSteamReq(pr.recommended);
                if(pMin&&(pMin.cpu||pMin.gpu)){
                  applyParsedReq(g,pMin,true);
                  if(pRec&&(pRec.cpu||pRec.gpu))applyParsedReq(g,pRec,false);
                  else{var r=g.rec; r.cpu=g.min.cpu; r.gpu=g.min.gpu; r.ram=Math.max(g.min.ram,16); r.vram=g.min.vram; r.cs=Math.min(98,(g.min.cs||50)+10); r.gs=Math.min(98,(g.min.gs||40)+10);}
                  if(pMin.storageGB)g.size=pMin.storageGB;
                  if(pMin.os)g.os=pMin.os.slice(0,60);
                  g.unknownSpecs=false; g.noData=false; withReq++;
                  g.tags=(g.tags||[]).filter(function(t){return t!=="Da verificare"}).concat(["Requisiti Steam"]);
                }
              }
            }
          }catch(e2){console.warn("[showdown] enrich Steam fallito per",g.title,matchId,e2)}
        }
        if((g.unknownSpecs||!g.coverImage)&&(hasStore(g,"Epic")||g.epicSlug)){
          try{
            var slugE=epicSlugFor(g);
            if(slugE){
              var er=await fetchOk("/api/epic-req?slug="+encodeURIComponent(slugE));
              if(er){
                var ejE=await er.json();
                if(!g.coverImage){
                  var ecov=epicCoverFromJson(ejE);
                  if(ecov)g.coverImage=ecov;
                }
                if(g.unknownSpecs){
                  var esys=epicReqSystems(ejE);
                  var eminE=parseEpicReq(esys,true), erecE=parseEpicReq(esys,false);
                  if(esys&&(eminE.cpu||eminE.gpu)){
                    applyParsedReq(g,eminE,true);
                    if(erecE&&(erecE.cpu||erecE.gpu))applyParsedReq(g,erecE,false);
                    else{var rE=g.rec; rE.cpu=g.min.cpu; rE.gpu=g.min.gpu; rE.ram=Math.max(g.min.ram,16); rE.vram=g.min.vram; rE.cs=Math.min(98,(g.min.cs||50)+10); rE.gs=Math.min(98,(g.min.gs||40)+10);}
                    if(eminE.storageGB)g.size=eminE.storageGB;
                    if(eminE.os)g.os=eminE.os.slice(0,60);
                    g.unknownSpecs=false; g.noData=false; withReq++;
                    g.tags=(g.tags||[]).filter(function(t){return t!=="Da verificare"}).concat(["Requisiti Epic"]);
                  }
                }
              }
            }
          }catch(e4){}
        }
        if(g.unknownSpecs&&Date.now()>pcgwCooldownUntil){
          try{
            var pr2=await fetch("/api/pcgw-req?title="+encodeURIComponent(g.title));
            if(pr2.status===429){
              pcgwCooldownUntil=Date.now()+60000;
            }else if(pr2.ok){
              var pj=await pr2.json();
              if(pj&&pj.found){
                var pminW=pcgwConvert(pj.min), precW=pcgwConvert(pj.rec);
                if(pminW.cpu||pminW.gpu){
                  applyParsedReq(g,pminW,true);
                  if(precW.cpu||precW.gpu)applyParsedReq(g,precW,false);
                  else{var rW=g.rec; rW.cpu=g.min.cpu; rW.gpu=g.min.gpu; rW.ram=Math.max(g.min.ram,16); rW.vram=g.min.vram; rW.cs=Math.min(98,(g.min.cs||50)+10); rW.gs=Math.min(98,(g.min.gs||40)+10);}
                  if(pminW.storageGB)g.size=pminW.storageGB;
                  if(pminW.os)g.os=("Windows "+pminW.os).slice(0,60);
                  g.unknownSpecs=false; g.noData=false; withReq++;
                  g.tags=(g.tags||[]).filter(function(t){return t!=="Da verificare"}).concat(["Requisiti PCGamingWiki"]);
                }
              }
            }
          }catch(e5){}
        }
        if(g.unknownSpecs&&!hadTransientErr)g.noData=true;
      }catch(e){}
      done++;
      btn.innerHTML="Steam: "+done+"/"+targets.length+" · "+esc(g.title.slice(0,22))+"…";
      if(done===1||done%5===0){try{saveCustom();renderAll();}catch(e3){}}
      await new Promise(function(res){setTimeout(res,150)});
    }
    var workers=[];
    for(var w=0;w<Math.min(CONCURRENCY,targets.length);w++){
      workers.push((async function(){
        while(true){
          var idx=nextIdx++;
          if(idx>=targets.length)break;
          await processOne(targets[idx]);
        }
      })());
    }
    await Promise.all(workers);
    saveCustom(); renderAll();
    btn.disabled=false; btn.innerHTML=btn._old;
    var noMatch=targets.filter(function(g){return !g.steam}).length;
    var remaining=Object.keys(customGames).filter(function(id){return customGames[id]&&customGames[id].unknownSpecs}).length;
    toast("Arricchimento Steam: "+matched+" nuove copertine, "+withReq+" con requisiti veri (Steam/Epic). "+noMatch+" senza match su Steam. Restano "+remaining+" “da verificare” (titoli non su Steam o senza requisiti pubblici: usa la fascia nella scheda).","ok");
  }
  async function fetchLauncherScan(){
    var r=await fetch("/api/local-scan");
    if(!r.ok)throw new Error("endpoint assente");
    return r.json();
  }

  /* ---------------- SYNC SICURA: anteprima, copia di ripristino, report salvati ---------------- */
  var pendingSync=null;
  function snapshotBeforeSync(label){
    lsSet(LS.syncBackup,{at:new Date().toISOString(),label:label||"prima della sincronizzazione",lib:library.slice(),custom:JSON.parse(JSON.stringify(customGames)),sources:JSON.parse(JSON.stringify(gameSources))});
    showSyncUndoPanel();
  }
  function showSyncUndoPanel(){
    var b=lsGet(LS.syncBackup,null); var panel=$("#syncUndoPanel"); if(!panel||!b)return;
    panel.hidden=false;
    var t=$("#syncUndoText");
    if(t)t.textContent="Copia salvata il "+fmtDate(Date.parse(b.at))+" ("+(b.label||"")+") con "+((b.lib||[]).length)+" giochi. Se l’ultima sincronizzazione ha rimosso qualcosa che non dovevi perdere, ripristina la libreria com’era.";
  }
  function restoreSyncBackup(){
    var b=lsGet(LS.syncBackup,null); if(!b){toast("Nessuna copia di ripristino disponibile.","warn");return}
    if(!confirm("Ripristinare la libreria alla copia di "+fmtDate(Date.parse(b.at))+"? Le modifiche fatte dopo la sincronizzazione andranno perse."))return;
    library=(b.lib||[]).slice(); customGames=b.custom||{}; gameSources=b.sources||{}; installedSet=null; installedSteamSet=null;
    saveLib(); saveCustom(); saveSources(); lsDel(LS.syncBackup);
    var panel=$("#syncUndoPanel"); if(panel)panel.hidden=true;
    renderAll(); toast("Libreria ripristinata alla copia prima della sincronizzazione.","ok");
  }
  function syncAddedTitles(entriesTitles,removedIds){
    var removedSet={}; (removedIds||[]).forEach(function(id){removedSet[id]=1});
    var libNorms={}; allLibraryGames().forEach(function(g){if(!removedSet[g.id])libNorms[norm(g.title)]=1});
    var seen={},out=[];
    entriesTitles.forEach(function(t){var k=norm(t); if(!libNorms[k]&&!seen[k]){seen[k]=1;out.push(t);}});
    return out;
  }
  function epicSyncPreview(data){
    var names=(data&&data.names)||[];
    var instNorms={}; (data.installed||[]).forEach(function(n){instNorms[norm(n)]=1});
    var entries=names.map(function(n){return {title:n,sources:[instNorms[norm(n)]?"epic-manifest":"epic-cache"]}});
    var newNorms={}; names.forEach(function(n){newNorms[norm(n)]=1});
    var prev=lsGet(LS.scan,null);
    var removedIds=[],removedTitles=[];
    if(Array.isArray(prev)&&prev.length){
      var prevNorms={}; prev.forEach(function(n){prevNorms[norm(n)]=1});
      library.forEach(function(id){
        var g=getGame(id);
        if(g&&prevNorms[norm(g.title)]&&!newNorms[norm(g.title)]){removedIds.push(id);removedTitles.push(g.title);}
      });
    }
    return {kind:"Epic (Launcher)",names:names,entries:entries,removedIds:removedIds,removedTitles:removedTitles,
      addedTitles:syncAddedTitles(names,removedIds),installedCount:(data.installed||[]).length,
      summary:names.length+" giochi trovati nei manifesti/cache Epic ("+((data.installed||[]).length)+" installati)."};
  }
  function steamSyncPreview(data){
    var apps=(data&&data.apps)||[];
    var ids=apps.map(function(a){return String(a.appid)});
    var installedCount=apps.filter(function(a){return a.installed}).length;
    var entries=apps.filter(function(a){return a.name}).map(function(a){return {title:a.name,steam:parseInt(a.appid,10),sources:a.sources||[],sizeGB:a.sizeGB||null,type:a.type||null}});
    var unnamed=(data&&data.meta&&data.meta.unnamed!=null)?data.meta.unnamed:apps.filter(function(a){return !a.name}).length;
    var prev=lsGet(LS.steamScan,null);
    var removedIds=[],removedTitles=[];
    if(Array.isArray(prev)&&prev.length){
      var prevSet={}; prev.forEach(function(x){prevSet[String(x)]=1});
      var newSet={}; ids.forEach(function(x){newSet[x]=1});
      library.forEach(function(id){
        var g=getGame(id);
        if(g&&g.custom&&g.steam&&prevSet[String(g.steam)]&&!newSet[String(g.steam)]){removedIds.push(id);removedTitles.push(g.title);}
      });
    }
    return {kind:"Steam (client loggato)",ids:ids,entries:entries,installedCount:installedCount,unnamed:unnamed,
      sourcesCounts:(data&&data.meta&&data.meta.sources)||{},removedIds:removedIds,removedTitles:removedTitles,
      addedTitles:syncAddedTitles(entries.map(function(e){return e.title}),removedIds),
      installedGB:(data&&data.meta&&data.meta.installedGB)||0,
      summary:ids.length+" giochi posseduti trovati nelle cache Steam ("+installedCount+" installati, "+(ids.length-installedCount)+" non installati)"+(((data&&data.meta&&data.meta.installedGB)>0)?", ≈"+((data.meta.installedGB).toLocaleString("it-IT"))+" GB installati (misura reale dai manifesti)":"")+(unnamed?", "+unnamed+" senza nome non importati (offline?): riprova con internet.":".")};
  }
  function syncSectionHTML(p){
    function list(arr,label){
      if(!arr.length)return "";
      var h='<p class="muted small" style="margin-top:10px"><b>'+esc(label)+':</b></p><div class="report-list">'+arr.slice(0,25).map(function(t){return '<div class="report-item">'+esc(t)+'</div>'}).join("")+'</div>';
      if(arr.length>25)h+='<p class="muted small">…e altri '+(arr.length-25)+'</p>';
      return h;
    }
    var h='<h4 class="mini-h" style="margin-top:14px">'+esc(p.kind)+'</h4>';
    if(p.note)return h+'<p class="muted small">'+esc(p.note)+'</p>';
    h+='<p class="muted small">'+esc(p.summary)+'</p>';
    h+=list(p.addedTitles,"Verranno aggiunti alla libreria");
    h+=list(p.removedTitles,"Verranno rimossi dalla tua libreria SHOWDOWN (non da Epic/Steam)");
    if(!p.addedTitles.length&&!p.removedTitles.length)h+='<p class="muted small">Nessuna modifica: la tua libreria è già allineata.</p>';
    return h;
  }
  function openSyncPreview(sections,onApply){
    pendingSync={onApply:onApply};
    var c=$("#syncPreviewContent"); if(!c)return;
    c.innerHTML='<h3 style="margin-top:0">Anteprima sincronizzazione</h3><p class="muted small">Nessuna modifica è stata ancora applicata. Controlla cosa verrà aggiunto e cosa verrà rimosso dalla tua libreria SHOWDOWN, poi conferma o annulla. Prima dell’applicazione viene comunque salvata una copia ripristinabile.</p>'+sections.map(syncSectionHTML).join("")+'<div class="row gap" style="margin-top:16px"><button class="btn ghost" data-close-sync-preview>Annulla, non applicare</button><button class="btn primary" data-confirm-sync>Applica modifiche</button></div>';
    var m=$("#syncPreviewModal"); if(m)m.hidden=false;
    var sx=$("#syncPreviewModal .modal-x"); if(sx)sx.focus();
  }
  function closeSyncPreview(apply){
    var m=$("#syncPreviewModal"); if(m)m.hidden=true;
    if(apply&&pendingSync){
      snapshotBeforeSync("prima della sincronizzazione");
      try{pendingSync.onApply();}
      catch(e){showSyncUndoPanel(); toast("Errore durante l’applicazione della sincronizzazione: puoi ripristinare la copia dal pannello in Importa.","bad");}
    }
    pendingSync=null;
  }
  function applyEpicPreview(p){
    p.removedIds.forEach(function(id){library=library.filter(function(x){return x!==id}); if(customGames[id])delete customGames[id];});
    saveLib(); saveCustom();
    lsSet(LS.scan,p.names);
    importTitles(p.entries,"aggiornamento dal Launcher (con anteprima)");
  }
  function renderSteamScanReport(report){
    var st=report&&report.steam; var el=$("#steamStatus"); if(!el||!st)return;
    var srcTxt=(st.sources&&Object.keys(st.sources).length)?(" · fonti: "+Object.keys(st.sources).map(function(k){return (SOURCE_LABELS[k]||k)+" ×"+st.sources[k]}).join(", ")):"";
    el.innerHTML="Ultima scansione Steam ("+fmtDate(Date.parse(st.at))+"): <b>"+st.owned+" posseduti</b> ("+st.installed+" installati, "+(st.owned-st.installed)+" non installati)"+(st.installedGB?", ≈"+st.installedGB+" GB installati (misura reale dai manifesti)":"")+srcTxt+(st.unnamed?". "+st.unnamed+" senza nome non importati (offline?): riprova la scansione con internet.":"")+". I giochi trovati solo nelle locandine (<i>locandine Steam</i>) sono probabili: se non li possiedi, rimuovili dalla libreria.";
  }
  function renderUnifiedScanReport(report){
    var el=$("#unifiedScanStatus"); if(!el||!report)return;
    var parts=[];
    if(report.epic)parts.push("Epic: "+report.epic.found+" trovati ("+report.epic.installed+" installati)");
    if(report.steam)parts.push("Steam: "+report.steam.owned+" posseduti ("+report.steam.installed+" installati)");
    if(!parts.length)return;
    var at=report.at||(report.epic&&report.epic.at)||(report.steam&&report.steam.at);
    el.textContent="Ultima scansione ("+fmtDate(Date.parse(at))+"): "+parts.join(" · ")+". Le sincronizzazioni passano sempre dall’anteprima.";
  }
  function writeSteamScanReport(p){
    var r=lsGet(LS.scanReport,{})||{};
    r.at=new Date().toISOString();
    r.steam={at:r.at,owned:p.ids.length,installed:p.installedCount,installedGB:p.installedGB||0,unnamed:p.unnamed,sources:p.sourcesCounts||{}};
    lsSet(LS.scanReport,r);
    renderSteamScanReport(r); renderUnifiedScanReport(r);
  }
  function saveEpicScanReport(p){
    var r=lsGet(LS.scanReport,{})||{};
    r.at=new Date().toISOString();
    r.epic={at:r.at,found:p.names.length,installed:p.installedCount,added:p.addedTitles.length,removed:p.removedTitles.length};
    lsSet(LS.scanReport,r);
    renderUnifiedScanReport(r);
  }
  function applySteamPreview(p){
    p.removedIds.forEach(function(id){library=library.filter(function(x){return x!==id}); if(customGames[id])delete customGames[id];});
    saveLib(); saveCustom();
    lsSet(LS.steamScan,p.ids);
    importTitles(p.entries,"scansione Steam locale ("+p.entries.length+" con nome, "+p.installedCount+" installati)",{store:"Steam"});
    writeSteamScanReport(p);
  }
  function enrichAfterSync(){
    var ebS=$("#btnEnrichSteam"); if(ebS&&!ebS.disabled)enrichFromSteam(ebS,true);
  }


  /* ---------------- AGGIORNAMENTO SCHEDE CATALOGO (con anteprima) ---------------- */
  var pendingCatalog=null;
  function mergedReqPatch(g,parsed,isMin){
    var tmp={min:JSON.parse(JSON.stringify(g.min)),rec:JSON.parse(JSON.stringify(g.rec))};
    applyParsedReq(tmp,parsed,isMin);
    return isMin?tmp.min:tmp.rec;
  }
  function openCatalogPreview(changed){
    pendingCatalog=changed;
    var c=$("#syncPreviewContent"); if(!c)return;
    var rows=changed.slice(0,30).map(function(x){
      return '<div class="report-item">'+esc(x.game.title)+' — '+esc(x.notes.join(", "))+'</div>';
    }).join("");
    c.innerHTML='<h3 style="margin-top:0">Aggiornamento schede catalogo</h3><p class="muted small">Ho confrontato le schede del catalogo con i requisiti pubblici Steam attuali. Verranno aggiornate <b>'+changed.length+' schede</b> (le altre sono già allineate o senza dati pubblici):</p><div class="report-list">'+rows+'</div>'+(changed.length>30?'<p class="muted small">…e altre '+(changed.length-30)+' schede</p>':"")+'<p class="muted small" style="margin-top:10px">Le modifiche vengono salvate nel browser e valgono anche dopo la chiusura; il codice del catalogo non viene toccato. Puoi rifare l’aggiornamento quando vuoi.</p><div class="row gap" style="margin-top:16px"><button class="btn ghost" data-close-sync-preview>Annulla, non applicare</button><button class="btn primary" data-confirm-catalog>Applica aggiornamenti</button></div>';
    var m=$("#syncPreviewModal"); if(m)m.hidden=false;
  }
  function applyCatalogPreview(){
    if(!pendingCatalog)return;
    pendingCatalog.forEach(function(x){
      catUpdates[x.game.id]=x.patch;
      applyCatPatch(x.game,x.patch);
    });
    saveCatUpdates();
    var n=pendingCatalog.length;
    pendingCatalog=null;
    renderAll();
    toast("Aggiornate "+n+" schede del catalogo con i requisiti Steam attuali.","ok");
  }
  async function refreshCatalogSpecs(btn){
    if(!btn||btn.disabled)return;
    btn.disabled=true; var old=btn.innerHTML;
    var targets=CATALOG.filter(function(g){return g.steam});
    var changed=[];
    for(var i=0;i<targets.length;i++){
      var g=targets[i];
      btn.innerHTML="Aggiornamento catalogo: "+(i+1)+"/"+targets.length+" · "+esc(g.title.slice(0,24))+"…";
      try{
        var dr=await fetchOk("/api/steam?appid="+g.steam);
        if(!dr||!dr.ok)continue;
        var dj=await dr.json();
        var det=dj[String(g.steam)]&&dj[String(g.steam)].data;
        if(!det)continue;
        var pr=det.pc_requirements||{};
        var pMin=parseSteamReq(pr.minimum), pRec=parseSteamReq(pr.recommended);
        if(!pMin||!(pMin.cpu||pMin.gpu))continue;
        var patch={},notes=[];
        if(pMin.storageGB&&pMin.storageGB!==g.size){patch.size=pMin.storageGB;notes.push("dimensione "+(g.size||"?")+" → "+pMin.storageGB+" GB");}
        var newMin=mergedReqPatch(g,pMin,true);
        if(JSON.stringify(newMin)!==JSON.stringify(g.min)){patch.min=newMin;notes.push("requisiti minimi aggiornati");}
        if(pRec&&(pRec.cpu||pRec.gpu)){
          var newRec=mergedReqPatch(g,pRec,false);
          if(JSON.stringify(newRec)!==JSON.stringify(g.rec)){patch.rec=newRec;notes.push("requisiti consigliati aggiornati");}
        }
        if(pMin.os&&pMin.os!==g.os&&!patch.min){patch.os=pMin.os.slice(0,60);notes.push("sistema operativo aggiornato");}
        if(notes.length)changed.push({game:g,patch:patch,notes:notes});
      }catch(e){}
      await new Promise(function(res){setTimeout(res,100)});
    }
    btn.disabled=false; btn.innerHTML=old;
    if(!changed.length){toast("Schede del catalogo già allineate ai requisiti Steam attuali (o senza dati pubblici nuovi).","ok");return}
    openCatalogPreview(changed);
  }

  async function syncFromLauncher(btn){
    var old=btn.innerHTML; btn.disabled=true; btn.innerHTML="Aggiornamento da Launcher…";
    try{
      var data=await fetchLauncherScan();
      rememberEpicApps(data);
      var names=(data&&data.names)||[];
      if(!names.length){
        toast("Cache del Launcher vuota o non trovata: apri il Launcher Epic, fai login e attendi il caricamento della libreria, poi riprova.","warn");
      }else{
        var p=epicSyncPreview(data);
        openSyncPreview([p],function(){
          applyEpicPreview(p); saveEpicScanReport(p);
          if(p.removedTitles.length)toast("Sync Epic applicata: rimossi "+p.removedTitles.length+" giochi non più nella libreria Epic ("+p.removedTitles.slice(0,4).join(", ")+(p.removedTitles.length>4?"…":"")+"). Copia di ripristino disponibile in Importa.","warn");
          enrichAfterSync();
        });
      }
    }catch(e){
      toast("Aggiornamento disponibile solo in locale con <b>python3 server.py</b>.","bad");
    }
    btn.disabled=false; btn.innerHTML=old;
  }
  async function fetchSteamScan(lite){
    var r=await fetch("/api/steam-scan"+(lite?"?lite=1":""));
    if(!r.ok)throw new Error("endpoint assente");
    return r.json();
  }
  function steamManifestFromFile(name,text){
    if(!/\.acf$/i.test(name||""))return null;
    var m=String(text||"").match(/"appid"\s+"(\d+)"/i);
    if(!m)return null;
    var f=String(text||"").match(/"StateFlags"\s+"(\d+)"/i)||String(text||"").match(/"stateflags"\s+"(\d+)"/i);
    var state=f?parseInt(f[1],10):0;
    var sz=String(text||"").match(/"SizeOnDisk"\s+"(\d+)"/i);
    return {appid:parseInt(m[1],10),installed:!!(state&4)&&!(state&(1|2048)),stateflags:state,sizeGB:sz?Math.round(parseInt(sz[1],10)/1e9*10)/10:null};
  }
  async function steamNameFor(appid){
    try{
      var r=await fetch("/api/steam?appid="+encodeURIComponent(appid));
      if(!r.ok)return null;
      var j=await r.json();
      var d=j&&j[appid]&&j[appid].data;
      return d&&d.name?d.name:null;
    }catch(e){return null}
  }
  async function importSteamFiles(fileList){
    var files=Array.prototype.slice.call(fileList||[]).filter(function(f){return /\.acf$/i.test(f.name)});
    if(!files.length){toast("Seleziona almeno un file appmanifest_*.acf.","warn");return}
    var seen={},apps=[];
    for(var i=0;i<files.length;i++){
      try{
        var text=await files[i].text();
        var p=steamManifestFromFile(files[i].name,text);
        if(!p||!p.installed)continue;
        var key=String(p.appid);
        if(seen[key])continue; seen[key]=1;
        apps.push({appid:p.appid,name:null,installed:true,stateflags:p.stateflags,sizeGB:p.sizeGB||null});
      }catch(e){}
    }
    if(!apps.length){toast("Nessun gioco installato letto dai manifesti .acf scelti.","warn");return}
    for(var j=0;j<apps.length;j++){
      if(!apps[j].name)apps[j].name=await steamNameFor(apps[j].appid);
    }
    var entries=apps.filter(function(a){return a.name}).map(function(a){return {title:a.name,steam:parseInt(a.appid,10),sizeGB:a.sizeGB||null}});
    if(!entries.length){toast("Rilevati "+apps.length+" giochi installati ma non ho trovato i titoli: avvia server.py per il feed Steam.","warn");return}
    lsSet(LS.steamScan,apps.map(function(a){return String(a.appid)}));
    importTitles(entries,"file manifesti Steam ("+apps.length+" installati)",{store:"Steam"});
    var ebS=$("#btnEnrichSteam"); if(ebS)enrichFromSteam(ebS,true);
  }
  async function syncFromSteam(btn){
    var old=btn.innerHTML; btn.disabled=true; btn.innerHTML="Scansione libreria Steam…";
    try{
      var data=await fetchSteamScan(false);
      rememberSteamApps(data);
      /* data.apps = TUTTI i posseduti trovati nelle cache del client loggato
         (installati e non). data.installed (solo AppID installati) resta in
         rememberSteamApps per il filtro "Installati" della libreria. */
      var p=steamSyncPreview(data);
      if(!p.entries.length){
        toast("Nessun gioco Steam trovato nelle cache locali: apri Steam, fai login e lascia che carichi la Libreria (come per la cache Epic), poi riprova — oppure usa il passo 4 qui sotto.","warn");
      }else{
        openSyncPreview([p],function(){
          applySteamPreview(p);
          toast("Libreria Steam letta dal client loggato: <b>"+p.ids.length+" giochi posseduti</b> ("+p.installedCount+" installati, "+(p.ids.length-p.installedCount)+" non installati)"+(p.unnamed?". "+p.unnamed+" senza nome non importati (sei offline? riprova con internet)":"")+".","ok");
          if(p.removedTitles.length)toast("Sync Steam applicata: rimossi "+p.removedTitles.length+" personalizzati non più posseduti ("+p.removedTitles.slice(0,4).join(", ")+(p.removedTitles.length>4?"…":"")+"). Copia di ripristino disponibile in Importa.","warn");
          enrichAfterSync();
        });
      }
    }catch(e){
      toast("Scansione Steam disponibile solo in locale con <b>python server.py</b>: avvia il server e riprova.","bad");
    }
    btn.disabled=false; btn.innerHTML=old;
  }
  async function unifiedSync(btn){
    var old=btn.innerHTML; btn.disabled=true; btn.innerHTML="Scansione Epic + Steam…";
    try{
      var results=await Promise.allSettled([fetchLauncherScan(),fetchSteamScan(false)]);
      var epicData=results[0].status==="fulfilled"?results[0].value:null;
      var steamData=results[1].status==="fulfilled"?results[1].value:null;
      if(epicData)rememberEpicApps(epicData);
      if(steamData)rememberSteamApps(steamData);
      var sections=[],ep=null,sp=null;
      if(epicData&&(epicData.names||[]).length){ep=epicSyncPreview(epicData);sections.push(ep);}
      else sections.push({kind:"Epic (Launcher)",note:"Nessun gioco Epic trovato: apri il Launcher Epic, fai login e lascia caricare la libreria, poi riprova. Se il Launcher non è mai stato aperto su questo PC, usa la cartella Manifests o il metodo dal browser qui sotto."});
      if(steamData){
        sp=steamSyncPreview(steamData);
        if(sp.entries.length)sections.push(sp);
        else{sections.push({kind:"Steam (client loggato)",note:"Nessun gioco Steam con nome trovato nelle cache locali: apri Steam, fai login e lascia caricare la Libreria, poi riprova."}); sp=null;}
      }else{
        sections.push({kind:"Steam (client loggato)",note:"Scansione Steam non disponibile (server locale non attivo?)."});
      }
      if(!ep&&!sp){
        toast("Nessun gioco trovato da Epic o Steam: controlla che i lanciatori siano loggati e riprova.","warn");
      }else{
        openSyncPreview(sections,function(){
          if(ep){applyEpicPreview(ep); saveEpicScanReport(ep);}
          if(sp){
            applySteamPreview(sp);
            toast("Libreria Steam letta dal client loggato: <b>"+sp.ids.length+" giochi posseduti</b> ("+sp.installedCount+" installati, "+(sp.ids.length-sp.installedCount)+" non installati)"+(sp.unnamed?". "+sp.unnamed+" senza nome non importati (sei offline? riprova con internet)":"")+".","ok");
          }
          enrichAfterSync();
        });
      }
    }catch(e){
      toast("Scansione unificata disponibile solo in locale con <b>python3 server.py</b>.","bad");
    }
    btn.disabled=false; btn.innerHTML=old;
  }
  var btnEnrich=$("#btnEnrichSteam"); if(btnEnrich)btnEnrich.addEventListener("click",function(){enrichFromSteam(this)});
  var btnBulk=$("#btnBulkPreset"); if(btnBulk)btnBulk.addEventListener("click",function(){
    var key=($("#bulkPreset")||{}).value||"medio";
    var preset=PRESETS[key]; if(!preset)return;
    var targets=Object.keys(customGames).map(function(id){return customGames[id]}).filter(function(g){return g&&g.unknownSpecs&&g.noData});
    if(!targets.length){toast("Nessun gioco “senza dati” da aggiornare: esegui prima l'arricchimento Steam/Epic/PCGamingWiki.","warn");return}
    if(!confirm("Assegnare la fascia stimata “"+preset.label+"” a "+targets.length+" giochi senza dati pubblici? I verdetti saranno stime, non requisiti reali."))return;
    targets.forEach(function(g){
      g.min=JSON.parse(JSON.stringify(preset.min));
      g.rec=JSON.parse(JSON.stringify(preset.rec));
      g.unknownSpecs=false; g.noData=false;
      g.tags=(g.tags||[]).filter(function(t){return t!=="Da verificare"}).concat(["Fascia stimata"]);
    });
    saveCustom(); renderAll();
    toast("Fascia '"+preset.label+"' assegnata a "+targets.length+" giochi senza dati (verdetti stimati).","ok");
  });
  var btnSync=$("#btnSyncLib"); if(btnSync)btnSync.addEventListener("click",function(){syncFromLauncher(this)});
  var btnSteamScan=$("#btnSteamScan"); if(btnSteamScan)btnSteamScan.addEventListener("click",function(){syncFromSteam(this)});
  var btnSyncSteam=$("#btnSyncSteam"); if(btnSyncSteam)btnSyncSteam.addEventListener("click",function(){syncFromSteam(this)});
  var btnUnified=$("#btnUnifiedScan"); if(btnUnified)btnUnified.addEventListener("click",function(){unifiedSync(this)});
  function dedupeScore(g){
    if(!g)return -1;
    var s=0;
    if(!g.custom)s+=1000;
    if(!g.unknownSpecs)s+=100;
    if(g.coverImage)s+=20;
    if(g.steam)s+=15;
    if(g.epicSlug)s+=10;
    if(g.size>0)s+=5;
    s+=gameSourceKeys(g).length;
    return s;
  }
  function findLibraryDuplicates(){
    var exactDupIds=[];
    var seenId={};
    var uniqueIds=[];
    library.forEach(function(id){
      if(seenId[id]){exactDupIds.push(id);}
      else{seenId[id]=1; if(getGame(id))uniqueIds.push(id);}
    });
    var groups=[];
    var claimed={};
    function addGroup(ids,reason){
      var clean=ids.filter(function(id,idx){return ids.indexOf(id)===idx&&!claimed[id]&&getGame(id)});
      if(clean.length<2)return;
      clean.sort(function(a,b){return dedupeScore(getGame(b))-dedupeScore(getGame(a))});
      var keep=clean[0], drop=clean.slice(1);
      claimed[keep]=1; drop.forEach(function(id){claimed[id]=1});
      groups.push({keep:keep,drop:drop,reason:reason});
    }
    var bySteam={};
    uniqueIds.forEach(function(id){
      var g=getGame(id);
      if(g&&g.steam){
        var k=String(g.steam);
        (bySteam[k]=bySteam[k]||[]).push(id);
      }
    });
    Object.keys(bySteam).forEach(function(k){
      if(bySteam[k].length>1)addGroup(bySteam[k],"stesso AppID Steam ("+k+")");
    });
    var byTitle={};
    uniqueIds.forEach(function(id){
      if(claimed[id])return;
      var g=getGame(id);
      if(!g)return;
      var k=norm(g.title);
      if(k)(byTitle[k]=byTitle[k]||[]).push(id);
    });
    Object.keys(byTitle).forEach(function(k){
      var ids=byTitle[k];
      if(ids.length<2)return;
      var sids={}; ids.forEach(function(id){var g=getGame(id); if(g&&g.steam)sids[String(g.steam)]=1});
      if(Object.keys(sids).length>1)return;
      addGroup(ids,"stesso titolo");
    });
    var byBase={};
    uniqueIds.forEach(function(id){
      if(claimed[id])return;
      var g=getGame(id);
      if(!g)return;
      var k=norm(stripEditionSuffix(g.title));
      if(k.length>3)(byBase[k]=byBase[k]||[]).push(id);
    });
    Object.keys(byBase).forEach(function(k){
      var ids=byBase[k];
      if(ids.length<2)return;
      var sids={}; ids.forEach(function(id){var g=getGame(id); if(g&&g.steam)sids[String(g.steam)]=1});
      if(Object.keys(sids).length>1)return;
      addGroup(ids,"stessa edizione / titolo base");
    });
    var missingIds=library.filter(function(id){return !getGame(id)});
    return {exactDupIds:exactDupIds,missingIds:missingIds,groups:groups,totalRemove:exactDupIds.length+missingIds.length+groups.reduce(function(a,x){return a+x.drop.length},0)};
  }
  function openDedupePreview(){
    var res=findLibraryDuplicates();
    if(!res.totalRemove){
      toast("Nessun duplicato trovato in libreria ("+allLibraryGames().length+" giochi unici).","ok");
      return;
    }
    var c=$("#syncPreviewContent"); if(!c)return;
    var rows=[];
    if(res.exactDupIds.length){
      rows.push('<div class="report-item"><b>'+res.exactDupIds.length+'</b> voci con ID ripetuto in libreria (rimosse automaticamente).</div>');
    }
    if(res.missingIds.length){
      rows.push('<div class="report-item"><b>'+res.missingIds.length+'</b> riferimenti orfani (gioco non più presente).</div>');
    }
    res.groups.slice(0,50).forEach(function(gr){
      var kg=getGame(gr.keep);
      var dropNames=gr.drop.map(function(id){var dg=getGame(id); return (dg?dg.title:id)+(dg&&dg.custom?" [pers.]":" [cat.]")}).join(", ");
      rows.push('<div class="report-item"><b>Mantieni:</b> '+esc(kg?kg.title:gr.keep)+(kg&&kg.custom?" [pers.]":" [cat.]")+'<br><span class="muted small"><b>Rimuovi:</b> '+esc(dropNames)+' — '+esc(gr.reason)+'</span></div>');
    });
    var extra=res.groups.length>50?'<p class="muted small">…e altri '+(res.groups.length-50)+' gruppi di duplicati</p>':"";
    c.innerHTML='<h3 style="margin-top:0">Duplicati trovati in libreria</h3>'+
      '<p class="muted small">Verranno rimosse <b>'+res.totalRemove+' voci duplicate/orfane</b> ('+res.groups.length+' gruppi uniti). I dati utili (copertine, AppID Steam, fonti, preferiti) vengono uniti sulla scheda mantenuta. Prima dell’applicazione viene salvata una copia ripristinabile.</p>'+
      '<div class="report-list">'+rows.join("")+'</div>'+extra+
      '<div class="row gap" style="margin-top:16px"><button class="btn ghost" data-close-sync-preview>Annulla</button><button class="btn primary" data-confirm-dedupe>Elimina '+res.totalRemove+' duplicati</button></div>';
    pendingDedupe=res;
    var m=$("#syncPreviewModal"); if(m)m.hidden=false;
    var sx=$("#syncPreviewModal .modal-x"); if(sx)sx.focus();
  }
  var pendingDedupe=null;
  function applyDedupePreview(){
    var res=pendingDedupe; pendingDedupe=null;
    if(!res)return;
    snapshotBeforeSync("prima dell’eliminazione duplicati");
    var seen={};
    var cleanLib=[];
    library.forEach(function(id){if(!seen[id]&&getGame(id)){seen[id]=1;cleanLib.push(id);}});
    var dropMap={};
    res.groups.forEach(function(gr){
      var kg=getGame(gr.keep);
      var kSrc=gameSourceKeys(kg);
      gr.drop.forEach(function(did){
        dropMap[did]=1;
        var dg=getGame(did);
        if(kg&&dg){
          if(kg.custom){
            if(!kg.steam&&dg.steam)kg.steam=dg.steam;
            if(!kg.epicSlug&&dg.epicSlug)kg.epicSlug=dg.epicSlug;
            if(!kg.coverImage&&dg.coverImage)kg.coverImage=dg.coverImage;
            if((!kg.year||kg.year==="—")&&dg.year&&dg.year!=="—")kg.year=dg.year;
            if((!kg.size||kg.size===0)&&dg.size>0)kg.size=dg.size;
            if(kg.store&&dg.store&&kg.store!==dg.store&&(kg.store==="Steam"||kg.store==="Epic")&&(dg.store==="Steam"||dg.store==="Epic"))kg.store="Entrambi";
            else if(!kg.store&&dg.store)kg.store=dg.store;
          }
          gameSourceKeys(dg).forEach(function(s){if(kSrc.indexOf(s)<0)kSrc.push(s)});
          if(favorites.indexOf(did)>=0&&favorites.indexOf(gr.keep)<0)favorites.push(gr.keep);
        }
        if(customGames[did])delete customGames[did];
        var fi=favorites.indexOf(did); if(fi>=0)favorites.splice(fi,1);
      });
      if(kg&&kSrc.length){
        gameSources[kg.id]=kSrc;
        if(kg.custom)kg.sources=kSrc;
        var onlyLC=(kSrc.length===1&&kSrc[0]==="librarycache");
        if(kg.custom)kg.probable=onlyLC;
        if(onlyLC)probableGames[kg.id]=true; else delete probableGames[kg.id];
      }
    });
    library=cleanLib.filter(function(id){return !dropMap[id]});
    saveLib(); saveCustom(); saveSources(); saveScanMaps(); lsSet(LS.fav,favorites);
    renderAll();
    toast("Eliminate "+res.totalRemove+" voci duplicate/orfane. Ora hai "+allLibraryGames().length+" giochi unici in libreria (copia di ripristino disponibile in Importa).","ok");
  }

  var btnRefreshCatalog=$("#btnRefreshCatalog"); if(btnRefreshCatalog)btnRefreshCatalog.addEventListener("click",function(){refreshCatalogSpecs(this)});
  var btnDedupeLib=$("#btnDedupeLib"); if(btnDedupeLib)btnDedupeLib.addEventListener("click",openDedupePreview);
  var syncModal=$("#syncPreviewModal");
  if(syncModal)syncModal.addEventListener("click",function(e){
    if(e.target.closest("[data-confirm-dedupe]")){applyDedupePreview(); var sm0=$("#syncPreviewModal"); if(sm0)sm0.hidden=true; return}
    if(e.target.closest("[data-confirm-catalog]")){applyCatalogPreview(); var sm=$("#syncPreviewModal"); if(sm)sm.hidden=true; return}
    if(e.target.closest("[data-confirm-sync]")){closeSyncPreview(true);return}
    if(e.target.closest("[data-close-sync-preview]")){pendingCatalog=null; pendingDedupe=null; closeSyncPreview(false);}
  });
  var btnUndoSync=$("#btnUndoSync"); if(btnUndoSync)btnUndoSync.addEventListener("click",restoreSyncBackup);
  var inpSteamFiles=$("#inputSteamFiles"); if(inpSteamFiles)inpSteamFiles.addEventListener("change",function(){if(this.files&&this.files[0])importSteamFiles(this.files);this.value=""});
  var inpSteamLib=$("#inputSteamLib"); if(inpSteamLib)inpSteamLib.addEventListener("change",function(){if(this.files&&this.files[0])importSteamLibraryFile(this.files[0]);this.value=""});
  var btnFetchOwned=$("#btnFetchSteamOwned"); if(btnFetchOwned)btnFetchOwned.addEventListener("click",function(){fetchSteamOwned(this)});
  var btnRefreshLive=$("#btnRefreshLiveFree"); if(btnRefreshLive)btnRefreshLive.addEventListener("click",function(){fetchLiveFree(true)});
  var chkLiveDemos=$("#chkLiveDemos"); if(chkLiveDemos)chkLiveDemos.addEventListener("change",function(){renderLiveFree()});
  var livePanel=$("#view-f2p");
  if(livePanel)livePanel.addEventListener("click",function(e){
    var red=e.target.closest("[data-live-redeemed]");
    if(red){var fr=liveFreeState.games[+red.getAttribute("data-live-redeemed")]; if(fr){var k=redeemedKey(fr); if(redeemedMap[k]){delete redeemedMap[k]; toast("Promemoria riscatto rimosso per «"+fr.title+"».","ok");}else{redeemedMap[k]=new Date().toISOString(); toast("Segnato come riscattato: «"+fr.title+"». Il promemoria resta finche' l'offerta e' in lista.","ok");} saveRedeemed(); renderLiveFree();}return}
    var add=e.target.closest("[data-live-add]");
    if(add){var f=liveFreeState.games[+add.getAttribute("data-live-add")]; if(f){var entry={title:f.title,sources:["live-"+f.store.toLowerCase()]}; if(f.appid)entry.steam=f.appid; if(f.slug)entry.epicSlug=f.slug; var rep=importTitles([entry],"gratis "+f.store,{store:f.store}); if(f.store==="Steam"&&rep&&rep.customs&&rep.customs.length){var ebLive=$("#btnEnrichSteam"); if(ebLive&&!ebLive.disabled)setTimeout(function(){enrichFromSteam(ebLive,true)},300);} }return}
    var rm=e.target.closest("[data-live-remove]");
    if(rm){var f2=liveFreeState.games[+rm.getAttribute("data-live-remove")]; if(f2){var m=liveFreeCatalogMatch(f2); if(m)removeFromLibrary(m.id); else {Object.keys(customGames).forEach(function(cid){var cg=customGames[cid]; if(cg&&((f2.appid&&String(cg.steam||"")===String(f2.appid))||norm(cg.title)===norm(f2.title)))removeFromLibrary(cid);});} renderLiveFree();}}
  });
  setTimeout(function(){
    try{var savedReport=lsGet(LS.scanReport,null); if(savedReport){if(savedReport.steam)renderSteamScanReport(savedReport); renderUnifiedScanReport(savedReport);} showSyncUndoPanel();}catch(e){}
    fetchLauncherScan().then(function(d){rememberEpicApps(d);renderAll();}).catch(function(){});
    fetchSteamScan(true).then(function(d){rememberSteamApps(d);renderAll();}).catch(function(){});
    var eb0=$("#btnEnrichSteam"); if(!eb0||eb0.disabled)return;
    var pending=Object.keys(customGames).filter(function(id){var g=customGames[id];return g&&inLibrary(g.id)&&(!g.steam||!g.coverImage||(g.unknownSpecs&&!g.noData))}).length;
    if(pending>0)enrichFromSteam(eb0,true);
  },1200);
  $("#btnLocalScan").addEventListener("click",async function(){
    var btn=this; btn.disabled=true; var old=btn.innerHTML; btn.innerHTML="Scansione del PC in corso…";
    try{
      var r=await fetch("/api/local-scan");
      if(!r.ok)throw new Error("endpoint assente");
      var data=await r.json();
      rememberEpicApps(data);
      var names=(data&&data.names)||[];
      if(!names.length){
        toast((data.dirs&&data.dirs.length)
          ? "Cartelle trovate, ma nessun gioco letto: i manifesti Epic esistono solo per i giochi <b>installati</b> su questo PC. Installa un gioco dal Launcher Epic (poi riprova la scansione) oppure usa il metodo dal browser qui sotto per l'intera libreria."
          : "Nessuna libreria trovata nelle cartelle controllate (manifesti Epic e cache del Launcher v2 incluse). Se il Launcher Epic è installato e hai fatto login, riaprilo per aggiornare la cache e riprova; in alternativa usa il metodo dal browser qui sotto per l'intera libreria.","warn");
      }else{
        lsSet(LS.scan,names);
        var instNorms2={}; (data.installed||[]).forEach(function(n){instNorms2[norm(n)]=1});
        importTitles(names.map(function(n){return {title:n,sources:[instNorms2[norm(n)]?"epic-manifest":"epic-cache"]}}),"scansione locale del PC ("+names.length+" giochi da "+((data.dirs||[]).length||1)+" cartelle)");
        var eb2=$("#btnEnrichSteam"); if(eb2)enrichFromSteam(eb2,true);
      }
    }catch(e){
      toast("Scansione automatica disponibile solo in locale: apri il sito con <b>python3 server.py</b> sul tuo PC. Online usa la cartella Manifests qui sotto — è lo stesso contenuto.","bad");
    }
    btn.disabled=false; btn.innerHTML=old;
  });
  var btnBackup=$("#btnBackupLib"); if(btnBackup)btnBackup.addEventListener("click",function(){exportBackup()});
  var inpRestore=$("#inputRestore"); if(inpRestore)inpRestore.addEventListener("change",function(){if(this.files[0])restoreBackupFile(this.files[0]);this.value=""});
  $("#btnClearLib").addEventListener("click",function(){
    if(!confirm("Svuotare la tua libreria SHOWDOWN? I giochi personalizzati importati resteranno salvati ma non più in libreria."))return;
    library=[]; saveLib(); renderAll(); toast("Libreria svuotata. Importa i tuoi giochi Epic dalla sezione dedicata.","warn");
  });
}
function applyPreset(gameId,key){
  var g=customGames[gameId]||getGame(gameId); if(!g)return;
  var p=PRESETS[key]; if(!p)return;
  g.min=JSON.parse(JSON.stringify(p.min)); g.rec=JSON.parse(JSON.stringify(p.rec)); g.unknownSpecs=false; g.noData=false;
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


  /* ---------------- GRATIS ORA (striscia live in Free-to-play) ---------------- */
  function liveFreeCatalogMatch(f){
    if(!f)return null;
    if(f.store==="Steam"){
      var sid=String(f.appid||"");
      for(var i=0;i<CATALOG.length;i++) if(CATALOG[i].steam&&String(CATALOG[i].steam)===sid)return CATALOG[i];
    }
    var n=norm(f.title||"");
    for(var j=0;j<CATALOG.length;j++){
      var g=CATALOG[j];
      if(f.slug&&g.epicSlug&&norm(g.epicSlug)===norm(f.slug))return g;
      var cands=[norm(g.title)].concat((g.aliases||[]).map(norm));
      for(var k=0;k<cands.length;k++){
        if(cands[k]&&(cands[k]===n||(cands[k].length>4&&n.indexOf(cands[k])>=0)))return g;
      }
    }
    return null;
  }
  function liveFreeCountdown(ts){
    var ms=ts-Date.now(); if(ms<=0)return "scaduto";
    var h=Math.floor(ms/3600000), d=Math.floor(h/24);
    return d>=1?("tra "+d+(d===1?" giorno":" giorni")):(h>=1?("tra "+h+(h===1?" ora":" ore")):"tra poco");
  }
  /* Catena di fallback copertine (definita in cima allo script come window.__liveCoverErr). */
  function liveFreeCardHTML(f,idx){
    var g=liveFreeCatalogMatch(f);
    var ev=g?evaluate(g):null;
    var inLib=g?inLibrary(g.id):(g?false:false);
    if(!g){ /* personalizzato gia' importato con questo AppID/titolo? */
      var keys=Object.keys(customGames);
      for(var ci=0;ci<keys.length;ci++){var cg=customGames[keys[ci]]; if(cg&&inLibrary(cg.id)&&((f.appid&&String(cg.steam||"")===String(f.appid))||norm(cg.title)===norm(f.title))){g=cg;inLib=true;break}}
    }
    /* Copertina: prima l'immagine gia' presente nella pagina Steam (store_item_assets,
       esiste davvero), poi capsule piu' grande derivata, poi i percorsi generici Akamai,
       infine la copertina del gioco in libreria. L'arte di fallback sta sempre dietro. */
    var coverCandidates=[];
    function pushCover(u){if(u&&coverCandidates.indexOf(u)<0)coverCandidates.push(u)}
    pushCover(f.image);
    if(f.image)pushCover(f.image.replace(/capsule_231x87_2x\.jpg(?:\?.*)?$/,"capsule_616x353.jpg"));
    if(g&&g.coverImage)pushCover(g.coverImage);
    if(f.store==="Steam"&&f.appid){
      pushCover("https://cdn.akamai.steamstatic.com/steam/apps/"+f.appid+"/capsule_616x353.jpg");
      pushCover("https://cdn.akamai.steamstatic.com/steam/apps/"+f.appid+"/header.jpg");
      pushCover("https://cdn.akamai.steamstatic.com/steam/apps/"+f.appid+"/library_600x900.jpg");
    }
    if(g)pushCover(coverUrl(g));
    var storeTags='<span class="gtag store-'+(f.store==="Steam"?"steam":"epic")+'">'+esc(f.store)+'</span>'+(f.demo?'<span class="gtag">Demo</span>':"");
    var when="";
    if(f.store==="Epic"){
      if(f.status==="upcoming"&&f.freeFrom)when="Gratis dal "+fmtDate(Date.parse(f.freeFrom));
      else if(f.freeUntil)when="Gratis fino al "+fmtDate(Date.parse(f.freeUntil))+" ("+liveFreeCountdown(Date.parse(f.freeUntil))+")";
      else when=f.note||"Gratis";
    }else{
      when=f.demo?"Demo gratuita":"Free-to-play / gratis";
      if(f.released)when+=" · uscito "+f.released;
    }
    var redeemed=f.store==="Epic"&&!!redeemedMap[redeemedKey(f)];
    var note=(redeemed?"✓ Segnato come riscattato — ":"")+(f.note||(f.store==="Steam"&&f.demo?"Demo, non il gioco completo":""));
    var verdict=ev?verdictPill(ev):'<span class="verdict v-unknown">Da analizzare</span>';
    var url=f.url||((f.store==="Steam"&&f.appid)?("https://store.steampowered.com/app/"+f.appid+"/"):("https://store.epicgames.com/p/"+(f.slug||"")));
    var claim='<a class="mini-btn" href="'+esc(url)+'" target="_blank" rel="noopener">'+(f.store==="Epic"?(f.codeRedemption?"Riscatta su Epic ↗":"Apri su Epic ↗"):"Apri su Steam ↗")+'</a>';
    var addBtn=inLib
      ? '<button class="mini-btn inlib" data-live-remove="'+idx+'" title="Rimuovi dalla libreria">✓ In libreria</button>'
      : '<button class="mini-btn" data-live-add="'+idx+'">＋ Aggiungi</button>';
    return '<article class="card free-card" style="animation-delay:'+Math.min((idx||0)*45,540)+'ms">'+
      '<div class="card-cover">'+fallbackArt(g||{title:f.title,store:f.store,grad:["#064e4b","#0ea5a4"]},false)+(coverCandidates.length?'<img loading="lazy" alt="Copertina di '+esc(f.title)+'" src="'+esc(coverCandidates[0])+'" data-fallbacks="'+esc(JSON.stringify(coverCandidates.slice(1)))+'" onerror="window.__liveCoverErr&&window.__liveCoverErr(this)">':"")+'</div>'+
      '<span class="shine"></span><span class="free-badge">🆓 GRATIS</span>'+
      (inLib?'<span class="installed-badge">✓ In libreria</span>':"")+
      '<div class="card-body">'+
        '<div class="card-title" title="'+esc(f.title)+'">'+esc(f.title)+'</div>'+
        '<div class="card-sub">'+storeTags+(g&&g.year?" · "+g.year:"")+(f.released&&f.store==="Steam"?" · uscito "+esc(f.released):"")+'</div>'+
        '<div class="card-tags">'+(note?'<span class="gtag">'+esc(note)+'</span>':"")+'</div>'+
        '<div class="free-meta">'+verdict+'<span class="muted small">'+esc(when)+'</span></div>'+
        '<div class="card-foot"><span class="card-size"><b>'+(g?(g.size||"?"):"?")+'</b> GB</span>'+claim+addBtn+(f.store==="Epic"&&f.freeUntil?'<button class="mini-btn'+(redeemed?" inlib":"")+'" data-live-redeemed="'+idx+'" title="Promemoria: segna che hai riscattato questo gioco gratis prima che scada">'+(redeemed?"✓ Riscattato":"Segna riscattato")+'</button>':"")+'</div>'+
      '</div></article>';
  }
  var f2pStore="all", f2pStatus="all", f2pSort="default";
  function liveItemInLib(f){
    var g=liveFreeCatalogMatch(f);
    if(g&&inLibrary(g.id))return true;
    var keys=Object.keys(customGames);
    for(var ci=0;ci<keys.length;ci++){
      var cg=customGames[keys[ci]];
      if(cg&&inLibrary(cg.id)&&((f.appid&&String(cg.steam||"")===String(f.appid))||norm(cg.title)===norm(f.title)))return true;
    }
    return false;
  }
  function liveReleaseMs(f){
    if(!f||!f.released)return 0;
    var t=Date.parse(f.released);
    return isNaN(t)?0:t;
  }
  function renderLiveFree(){
    var limGrid=$("#liveLimitedGrid"), uniGrid=$("#liveUnifiedGrid"), uniLine=$("#liveUnifiedLine");
    if(!uniGrid)return;
    var includeDemos=!!($("#chkLiveDemos")&&$("#chkLiveDemos").checked);
    var allItems=liveFreeState.games.map(function(f,i){return {f:f,i:i}}).filter(function(x){return includeDemos||!x.f.demo});
    var limitedItems=allItems.filter(function(x){return x.f.status==="free-now"||x.f.status==="upcoming"});
    var steamCount=allItems.filter(function(x){return x.f.store==="Steam"}).length;
    var epicCount=allItems.filter(function(x){return x.f.store==="Epic"}).length;
    var filtered=allItems.filter(function(x){
      if(f2pStore!=="all"&&x.f.store!==f2pStore)return false;
      if(f2pStatus==="free-now"&&!(x.f.status==="free-now"||x.f.status==="upcoming"))return false;
      if(f2pStatus==="inlib"&&!liveItemInLib(x.f))return false;
      if(f2pStatus==="notlib"&&liveItemInLib(x.f))return false;
      return true;
    });
    if(f2pSort==="name")filtered.sort(function(a,b){return String(a.f.title||"").localeCompare(String(b.f.title||""))});
    else if(f2pSort==="recent")filtered.sort(function(a,b){return liveReleaseMs(b.f)-liveReleaseMs(a.f)});
    if(liveFreeState.loading){
      var ld='<div class="empty" style="grid-column:1/-1"><div class="empty-art">◌</div><h3>Carico…</h3><p>Feed Steam + Epic.</p></div>';
      if(limGrid)limGrid.innerHTML=ld;
      uniGrid.innerHTML=ld;
    }else{
      if(limGrid){
        limGrid.innerHTML=limitedItems.length
          ? limitedItems.map(function(x){return liveFreeCardHTML(x.f,x.i)}).join("")
          : emptyHTML(liveFreeState.error?"Caricamento non riuscito":"Nessuna offerta a tempo ora",liveFreeState.error||"Al momento non risultano giveaway a scadenza. Premi Aggiorna gratis per ricontrollare.");
      }
      uniGrid.innerHTML=filtered.length
        ? filtered.map(function(x){return liveFreeCardHTML(x.f,x.i)}).join("")
        : emptyHTML("Nessun gioco con questi filtri","Prova a cambiare store o stato qui sopra.");
    }
    if(uniLine){
      uniLine.textContent=filtered.length+" mostrati su "+allItems.length+" ("+epicCount+" Epic · "+steamCount+" Steam"+(includeDemos?" · demo incluse":" · demo nascoste")+")";
    }
    var upd=$("#liveFreeUpdated");
    var redeemedCount=allItems.filter(function(x){return x.f.store==="Epic"&&redeemedMap[redeemedKey(x.f)]}).length;
    if(upd)upd.textContent=liveFreeState.fallback?("Feed offline (fallback catalogo): avvia python server.py per i gratis dal vivo"):liveFreeState.generatedAt?("Aggiornato "+fmtDate(Date.parse(liveFreeState.generatedAt))+" · "+epicCount+" Epic · "+steamCount+" Steam"+(redeemedCount?" · ✓ "+redeemedCount+" riscatt"+(redeemedCount===1?"o segnato":"ati segnati"):"")+(liveFreeState.errors&&liveFreeState.errors.length?" · feed parziali":"")):(liveFreeState.error?"Feed non disponibile: avvia python server.py":"Si carica aprendo questa sezione (serve python server.py attivo).");
  }
  var f2pFiltersEl=$("#f2pFilters");
  if(f2pFiltersEl)f2pFiltersEl.addEventListener("click",function(e){
    var st=e.target.closest("[data-f2p-store]");
    if(st){f2pStore=st.getAttribute("data-f2p-store");$$("#f2pFilters .chip[data-f2p-store]").forEach(function(c){c.classList.toggle("active",c===st)});renderLiveFree();return}
    var ss=e.target.closest("[data-f2p-status]");
    if(ss){f2pStatus=ss.getAttribute("data-f2p-status");$$("#f2pFilters .chip[data-f2p-status]").forEach(function(c){c.classList.toggle("active",c===ss)});renderLiveFree();return}
  });
  var f2pSortEl=$("#f2pSort");
  if(f2pSortEl)f2pSortEl.addEventListener("change",function(){f2pSort=this.value||"default";renderLiveFree();});
  async function fetchLiveFree(force){
    var btn=$("#btnRefreshLiveFree");
    if(btn){btn.disabled=true;btn.innerHTML="Aggiorno…"}
    liveFreeState.loading=true; liveFreeState.error=null; renderLiveFree();
    try{
      var r=await fetch("/api/free-games"+(force?"?refresh=1":""));
      if(!r.ok)throw new Error("HTTP "+r.status);
      var data=await r.json();
      liveFreeState.games=Array.isArray(data.games)?data.games:[];
      liveFreeState.fallback=false;
      liveFreeState.generatedAt=data.generatedAt||null;
      liveFreeState.errors=Array.isArray(data.errors)?data.errors:[];
      if(!liveFreeState.games.length)liveFreeState.error=(data.errors&&data.errors.length)?"Feed non raggiungibili: "+data.errors.join(" · "):"Nessun gioco gratis disponibile ora.";
    }catch(e){
      liveFreeState.games=CATALOG.filter(function(g){return g.f2p}).map(function(g){
        return {title:g.title,store:hasStore(g,"Steam")?"Steam":"Epic",appid:g.steam||null,slug:g.epicSlug||null,
          image:coverUrl(g),released:null,demo:false,note:"Free-to-play del catalogo",status:"catalog",
          codeRedemption:false,url:hasStore(g,"Steam")?steamUrl(g):("https://store.epicgames.com/p/"+(g.epicSlug||""))};
      });
      liveFreeState.errors=[];liveFreeState.fallback=true;liveFreeState.generatedAt=null;
      liveFreeState.error="Feed online non raggiungibile: avvia python server.py per il feed dal vivo; mostro i free-to-play del catalogo.";
    }
    liveFreeState.loading=false;
    if(btn){btn.disabled=false;btn.innerHTML="🔄 Aggiorna gratis"}
    renderLiveFree(); renderF2P();
  }

  /* ---------------- STEAM: LIBRERIAS COMPLETA ---------------- */
  async function importSteamLibraryFile(file){
    try{
      var text=await file.text();
      var entries=parseSteamLibraryText(text);
      if(!entries.length){toast("Nessun gioco letto dal file.","warn");return}
      importTitles(entries,"file "+file.name,{store:"Steam"});
      var st=$("#steamFullStatus"); if(st)st.textContent="Importati/aggiornati "+entries.length+" voci da "+file.name+" (AppID Steam conservati quando presenti).";
    }catch(e){toast("File non leggibile.","bad")}
  }
  function fetchSteamOwned(btn){
    var id=$("#inputSteamId"), key=$("#inputSteamKey"), status=$("#steamApiStatus");
    if(!id||!key)return;
    if(!/^\d{17}$/.test(id.value.trim())){status.textContent="Inserisci uno SteamID64 valido (17 numeri).";return}
    if(!key.value.trim()){status.textContent="Inserisci la Steam Web API Key.";return}
    btn.disabled=true; var old=btn.innerHTML; btn.innerHTML="Lettura libreria…";
    fetch("/api/steam-owned",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({steamid:id.value.trim(),api_key:key.value.trim()})})
      .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
      .then(function(res){
        if(!res.ok){var msg=(res.j&&res.j.error)||("HTTP "+res.status);throw new Error(msg)}
        var entries=(res.j.games||[]).filter(function(g){return g&&g.name}).map(function(g){return {title:g.name,steam:g.appid}});
        importTitles(entries,"API ufficiale Steam ("+entries.length+" proprietà)",{store:"Steam"});
        var full=$("#steamFullStatus"); if(full)full.textContent="Libreria completa letta: "+entries.length+" giochi. La chiave non è stata salvata.";
        status.textContent="Libreria completa letta: "+entries.length+" giochi. La chiave non è stata salvata.";
        key.value="";
      })
      .catch(function(e){status.textContent="Errore: "+(e.message||e)+". Controlla SteamID64/chiave e la privacy del profilo.";})
      .then(function(){btn.disabled=false;btn.innerHTML=old});
  }

  /* ---------------- INIT ---------------- */
function init(){
  bindEvents();
  populateOverrides();
  initParticles();
  renderStats(); renderPC();
  detectPC().then(function(){ renderAll(); });
  renderAll();
  var lastView=lsGet(LS.view,null);
  if(lastView==="free")lastView="f2p"; /* vista rimossa: si riparte dai Free-to-play */
  if(lastView&&document.getElementById("view-"+lastView))switchView(lastView);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init); else init();
})();
