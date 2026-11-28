// Money Book core: helpers, sheets, toast, theme, cloud sync and install, shared by both pages.
// Loaded before each page's own script. At call time it uses that page's KEY, SEED, snapshot, loadData and render,
// and calls the page's dataChanged() (if it has one) whenever its data changes.
const BOOK=document.documentElement.dataset.book==="salary"?"salary":"loans";
const $=s=>document.querySelector(s);
const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const num=n=>Number(n).toLocaleString("en-US",{maximumFractionDigits:2});
const fdate=(s)=>{if(!s)return"";const d=new Date(s+"T00:00:00");if(isNaN(d))return s;const o={day:"numeric",month:"short"};if(d.getFullYear()!==new Date().getFullYear())o.year="numeric";return d.toLocaleDateString("en-GB",o)};
const key=n=>(n||"").trim().toLowerCase();
function el(tag,attrs={},...kids){const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==="class")e.className=v;else if(k==="style")e.style.cssText=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(v!=null)e.setAttribute(k,v)}for(const c of kids.flat())if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(c));return e}
const ic=n=>svgIcon(n);
/* Lucide icons (ISC licence), embedded so they always load */
const ICONS={"check":"<path d=\"M20 6 9 17l-5-5\"/>","chevron-right":"<path d=\"m9 18 6-6-6-6\"/>","circle-check":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>","download":"<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><polyline points=\"7 10 12 15 17 10\"/><line x1=\"12\" x2=\"12\" y1=\"15\" y2=\"3\"/>","hand-coins":"<path d=\"M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17\"/><path d=\"m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9\"/><path d=\"m2 16 6 6\"/><circle cx=\"16\" cy=\"9\" r=\"2.9\"/><circle cx=\"6\" cy=\"5\" r=\"3\"/>","pencil":"<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"/><path d=\"m15 5 4 4\"/>","phone":"<path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z\"/>","plus":"<path d=\"M5 12h14\"/><path d=\"M12 5v14\"/>","search":"<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>","trash-2":"<path d=\"M3 6h18\"/><path d=\"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6\"/><path d=\"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2\"/><line x1=\"10\" x2=\"10\" y1=\"11\" y2=\"17\"/><line x1=\"14\" x2=\"14\" y1=\"11\" y2=\"17\"/>","upload":"<path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"/><polyline points=\"17 8 12 3 7 8\"/><line x1=\"12\" x2=\"12\" y1=\"3\" y2=\"15\"/>","user-plus":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\"/><line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\"/>","users":"<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>","x":"<path d=\"M18 6 6 18\"/><path d=\"m6 6 12 12\"/>","ban":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m4.9 4.9 14.2 14.2\"/>","rotate-ccw":"<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"/><path d=\"M3 3v5h5\"/>","log-out":"<path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><polyline points=\"16 17 21 12 16 7\"/><line x1=\"21\" x2=\"9\" y1=\"12\" y2=\"12\"/>","cloud":"<path d=\"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z\"/>","cloud-off":"<path d=\"m2 2 20 20\"/><path d=\"M5.782 5.782A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.307-.193\"/><path d=\"M21.532 16.5A4.5 4.5 0 0 0 17.5 10h-1.79A7.008 7.008 0 0 0 10 5.07\"/>","wallet":"<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\"/><path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\"/>","refresh-cw":"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\"/><path d=\"M21 3v5h-5\"/><path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\"/><path d=\"M8 16H3v5\"/>","lock":"<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\"/><path d=\"M7 11V7a5 5 0 0 1 10 0v4\"/>","sun":"<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2\"/><path d=\"M12 20v2\"/><path d=\"m4.93 4.93 1.41 1.41\"/><path d=\"m17.66 17.66 1.41 1.41\"/><path d=\"M2 12h2\"/><path d=\"M20 12h2\"/><path d=\"m6.34 17.66-1.41 1.41\"/><path d=\"m19.07 4.93-1.41 1.41\"/>","moon":"<path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\"/>","settings":"<path d=\"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>","briefcase":"<path d=\"M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16\"/><rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\"/>","coins":"<circle cx=\"8\" cy=\"8\" r=\"6\"/><path d=\"M18.09 10.37A6 6 0 1 1 10.34 18\"/><path d=\"M7 6h1v4\"/><path d=\"m16.71 13.88.7.71-2.82 2.82\"/>","layers":"<path d=\"m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z\"/><path d=\"m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65\"/><path d=\"m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65\"/>","clock":"<circle cx=\"12\" cy=\"12\" r=\"10\"/><polyline points=\"12 6 12 12 16 14\"/>","chevron-left":"<path d=\"m15 18-6-6 6-6\"/>","landmark":"<line x1=\"3\" x2=\"21\" y1=\"22\" y2=\"22\"/><line x1=\"6\" x2=\"6\" y1=\"18\" y2=\"11\"/><line x1=\"10\" x2=\"10\" y1=\"18\" y2=\"11\"/><line x1=\"14\" x2=\"14\" y1=\"18\" y2=\"11\"/><line x1=\"18\" x2=\"18\" y1=\"18\" y2=\"11\"/><polygon points=\"12 2 20 7 4 7\"/>"};
function svgIcon(n){const s=document.createElementNS("http://www.w3.org/2000/svg","svg");
  for(const[k,v]of Object.entries({xmlns:"http://www.w3.org/2000/svg",width:"24",height:"24",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":"2","stroke-linecap":"round","stroke-linejoin":"round",class:"lucide lucide-"+n,"aria-hidden":"true"}))s.setAttribute(k,v);
  s.innerHTML=ICONS[n]||"";return s}
function icons(){document.querySelectorAll("i[data-lucide]").forEach(i=>i.replaceWith(svgIcon(i.dataset.lucide)))}
const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
function tween(node,from,to){
  cancelAnimationFrame(node._raf);
  if(reduceMotion.matches||from==null||from===to||document.hidden){node.textContent=num(to);return}
  const t0=performance.now(),d=700;
  const step=t=>{const k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3);node.textContent=num(k<1?Math.round(from+(to-from)*e):to);if(k<1)node._raf=requestAnimationFrame(step)};
  node._raf=requestAnimationFrame(step);
}

/* ---------- shared helpers ---------- */
// cartoon avatars (DiceBear "micah"), used for people in Loans and for your own account
const AVATAR_BG="ffdfbf,ffd5dc,d1d4f9,c0aede,b6e3f4,c8f0d8,fbe7a8";
const avatarUrl=seed=>`https://api.dicebear.com/9.x/micah/svg?seed=${encodeURIComponent(seed)}&backgroundColor=${AVATAR_BG}&radius=50`;
// go through Cloudflare's sign-in again ("?fresh" makes the service worker let the request reach the network)
function signInAgain(){flushSave();location.href=location.pathname+"?fresh="+Date.now()}

/* ---------- storage ---------- */
const newId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function saveLocal(){try{localStorage.setItem(KEY,JSON.stringify(snapshot()))}catch{}}
// writing the device copy is deferred to idle time so taps stay smooth; it's flushed if you leave the page
const idle=window.requestIdleCallback?cb=>requestIdleCallback(cb,{timeout:500}):cb=>setTimeout(cb,200);
let saveQueued=false;
function saveSoon(){if(saveQueued)return;saveQueued=true;idle(()=>{if(saveQueued){saveQueued=false;saveLocal()}})}
function flushSave(){if(saveQueued){saveQueued=false;saveLocal()}}
addEventListener("pagehide",flushSave);
document.addEventListener("visibilitychange",()=>{if(document.hidden)flushSave()});
function persist(){trackDeletes();if(window.dataChanged)dataChanged();saveSoon();SYNC.dirty=true;saveMeta();schedulePush()}

/* ---------- deletions ---------- */
// When two devices' copies are combined, an item deleted on one would come back from the other. So each deletion
// is recorded as id → time (a "tombstone") and synced with the data under _deleted. Bringing an item back (undo)
// records a negative time, so whichever happened last wins. Tombstones older than 180 days are dropped.
// (KEY comes from the page's own script, which loads after this one, so it's only read once the page starts)
const tombKey=()=>KEY+"-deleted";
let TOMB={};
function loadTomb(){try{TOMB=JSON.parse(localStorage.getItem(tombKey())||"{}")||{}}catch{TOMB={}}}
let lastIds=null;
function idsOf(snap){const m=new Set();for(const o of Object.values(snap||{}))if(o&&typeof o==="object")for(const id of Object.keys(o))m.add(id);return m}
// call after loading data that didn't come from your own edits, so it isn't mistaken for deletions
function resetIds(){lastIds=idsOf(snapshot())}
function trackDeletes(){
  const now=Date.now(),cur=idsOf(snapshot());
  if(lastIds){for(const id of lastIds)if(!cur.has(id))TOMB[id]=now;
    for(const id of cur)if(!lastIds.has(id)&&TOMB[id]>0)TOMB[id]=-now}
  lastIds=cur;saveTomb();
}
function saveTomb(){const old=Date.now()-180*864e5;for(const[id,t]of Object.entries(TOMB))if(Math.abs(t)<old)delete TOMB[id];
  try{localStorage.setItem(tombKey(),JSON.stringify(TOMB))}catch{}}
function mergeTomb(a,b){const out={...a};for(const[id,t]of Object.entries(b||{}))if(!(id in out)||Math.abs(t)>Math.abs(out[id]))out[id]=t;return out}
const stripTomb=d=>{if(!d)return d;const{_deleted,...rest}=d;return rest};
// drop deleted items from a copy; reports whether anything was dropped
function applyTomb(snap){let dropped=false;const out={};
  for(const[c,o]of Object.entries(snap||{})){if(!o||typeof o!=="object"){out[c]=o;continue}
    out[c]={};for(const[id,v]of Object.entries(o)){if(TOMB[id]>0){dropped=true;continue}out[c][id]=v}}
  return{data:out,dropped}}
// combine your account's copy with this device's: deletions from either side stick, then this device's edits win
function combine(remote){TOMB=mergeTomb(TOMB,remote&&remote._deleted);saveTomb();
  const r=applyTomb(mergeSnap(stripTomb(remote),snapshot()));loadData(r.data);resetIds();return r}

/* ---------- cloud sync (Cloudflare) ---------- */
// each book's device storage key and its address in your account (the key names must never change: see CLAUDE.md)
const STORES={salary:{key:"salary-book-v1",api:"/api/data?book=salary"},loans:{key:"loan-book-v1",api:"/api/data"}};
const API=STORES[BOOK].api;
const EMAIL_KEY="loan-book-v1-email"; // last signed-in account, so your avatar shows before the first load
const SYNC={version:0,dirty:false,busy:false,again:false,timer:null,mode:"cloud",email:"",state:"",retry:null,retryMs:0,lastCheck:0};
function loadMeta(){try{const m=JSON.parse(localStorage.getItem(KEY+"-sync")||"{}");SYNC.version=m.version||0;SYNC.dirty=!!m.dirty;SYNC.email=SYNC.email||localStorage.getItem(EMAIL_KEY)||""}catch{}}
function saveMeta(){try{localStorage.setItem(KEY+"-sync",JSON.stringify({version:SYNC.version,dirty:SYNC.dirty}))}catch{}}
function setStatus(kind){
  const box=$("#syncLine");box.className="sync";
  const map={synced:["cloud","Saved to your account"],saving:["refresh-cw","Saving…"],
    offline:["cloud-off","Offline · changes will sync when you're back online"],error:["cloud-off","Couldn't reach your storage · will retry"],
    auth:["lock","Your sign-in expired"],local:["cloud-off","Saved on this device only"],loading:["refresh-cw","Loading your "+BOOK+"…"]};
  const[icon,text]=map[kind]||map.synced;
  if(kind==="synced")box.classList.add("ok");if(kind==="auth"||kind==="error")box.classList.add("warn");
  box.replaceChildren(...[svgIcon(icon),text,kind==="auth"?el("button",{type:"button",onclick:signInAgain},"Sign in again"):null].filter(Boolean));
  $("#bSignOut").hidden=SYNC.mode!=="cloud";
  $("#setDot").hidden=!(kind==="auth"||kind==="error");
  SYNC.state=kind;
  if(kind==="synced"){clearTimeout(SYNC.retry);SYNC.retry=null;SYNC.retryMs=0}
  paintSyncBar(kind);
}
// a banner under the header whenever your changes are stuck on this device, plus a badge on the installed app's icon
function paintSyncBar(kind){
  let bar=$("#syncBar");
  if(!bar){const main=$("main.page");if(!main)return;bar=el("div",{id:"syncBar",class:"syncbar",role:"status",hidden:""});main.before(bar)}
  // a single failed save is normal on a bad connection; only say so after a few retries (~35s) have failed
  const stuck=kind==="auth"||(kind==="error"&&SYNC.dirty&&SYNC.retryMs>=20000);
  bar.hidden=!stuck;
  if(stuck)bar.replaceChildren(svgIcon(kind==="auth"?"lock":"cloud-off"),
    el("span",{},kind==="auth"?"You're signed out. New changes are only on this device and won't reach your other devices.":"Couldn't save to your account. Changes are only on this device for now · retrying"),
    kind==="auth"?el("button",{type:"button",onclick:signInAgain},"Sign in again"):null);
  try{if(stuck)navigator.setAppBadge&&navigator.setAppBadge();else if(kind==="synced")navigator.clearAppBadge&&navigator.clearAppBadge()}catch{}
}
// talk to your account; a lost sign-in or a missing API (local / file use) throws {code}
async function api(method,body,url=API){
  const res=await fetch(url,{method,credentials:"same-origin",redirect:"manual",cache:"no-store",
    headers:body?{"content-type":"application/json"}:{},body:body?JSON.stringify(body):undefined});
  if(res.type==="opaqueredirect"||res.status===401||res.status===403)throw{code:"auth"};
  if(!(res.headers.get("content-type")||"").includes("json"))throw{code:"noapi"};
  return res;
}
function handleErr(e){
  if(e&&e.code==="auth")setStatus("auth");
  else if(e&&e.code==="noapi"){SYNC.mode="local";setStatus("local")}
  else{setStatus(navigator.onLine?"error":"offline");scheduleRetry()}
}
// failed saves and loads try again on their own: 5s, 10s, 20s … up to every 5 minutes
function scheduleRetry(){
  if(SYNC.mode!=="cloud"||SYNC.retry)return;
  SYNC.retryMs=Math.min(SYNC.retryMs?SYNC.retryMs*2:5000,300000);
  SYNC.retry=setTimeout(()=>{SYNC.retry=null;SYNC.dirty?push():pull()},SYNC.retryMs);
}
// fetch changes made on your other devices while this page stays open: every 30s while it's on screen,
// and whenever its window gets focus. Skipped while a sheet is open so a form isn't redrawn under you.
function checkNow(){
  if(SYNC.mode!=="cloud"||SYNC.busy||SYNC.state==="auth"||document.hidden||document.querySelector("dialog[open]"))return;
  if(Date.now()-SYNC.lastCheck<5000)return;
  SYNC.lastCheck=Date.now();SYNC.dirty?push():pull();
}
setInterval(checkNow,30000);
addEventListener("focus",checkNow);
function mergeSnap(remote,local){const out={};for(const k of new Set([...Object.keys(remote||{}),...Object.keys(local||{})]))out[k]={...(remote&&remote[k]||{}),...(local&&local[k]||{})};return out}
function schedulePush(){if(SYNC.mode!=="cloud")return;setStatus("saving");clearTimeout(SYNC.timer);SYNC.timer=setTimeout(push,700)}
async function push(){
  if(SYNC.mode!=="cloud"||!SYNC.dirty)return;
  if(SYNC.busy){SYNC.again=true;return}
  SYNC.busy=true;setStatus("saving");
  try{
    const r=await api("PUT",{baseVersion:SYNC.version,data:{...snapshot(),_deleted:TOMB}});
    if(r.status===409){const j=await r.json();combine(j.data);SYNC.version=j.version;saveLocal();saveMeta();render();SYNC.again=true}
    else if(!r.ok)throw{code:"error"};
    else{const j=await r.json();SYNC.version=j.version;SYNC.dirty=false;saveMeta();setStatus("synced")}
  }catch(e){handleErr(e)}
  finally{SYNC.busy=false;if(SYNC.again){SYNC.again=false;push()}}
}
async function pull(){
  if(SYNC.mode!=="cloud")return;
  try{
    const r=await api("GET");const j=await r.json();SYNC.email=j.email||"";try{if(j.email)localStorage.setItem(EMAIL_KEY,j.email)}catch{}
    if(j.data&&!SYNC.dirty&&j.version===SYNC.version)return setStatus("synced");
    if(j.data){
      if(SYNC.dirty){combine(j.data);SYNC.version=j.version;saveLocal();saveMeta();render();await push()}
      else{TOMB=mergeTomb(TOMB,j.data._deleted);saveTomb();const t=applyTomb(stripTomb(j.data));loadData(t.data);resetIds();SYNC.version=j.version;
        // your account still had something this device knows was deleted: send the corrected copy back
        if(t.dropped)SYNC.dirty=true;saveLocal();saveMeta();render();if(t.dropped)await push();else setStatus("synced")}
    }else{
      SYNC.version=j.version||0;
      if(Object.values(snapshot()).some(c=>Object.keys(c).length)){SYNC.dirty=true;saveMeta();await push()}else setStatus("synced");
    }
  }catch(e){handleErr(e)}
}
window.addEventListener("online",()=>{SYNC.dirty?push():pull()});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")SYNC.dirty?push():pull()});

/* ---------- sheets ---------- */
function openSheet(d){clearTimeout(d._t);d.classList.remove("closing");if(!d.open)d.showModal()}
function closeSheet(d){if(!d.open||d.classList.contains("closing"))return;
  d.classList.add("closing");d._t=setTimeout(()=>{d.classList.remove("closing");d.close();rehomeToast(d)},reduceMotion.matches?0:210)}
// keep a visible toast on screen when the sheet holding it closes
function rehomeToast(d){const t=$("#toast");if(!d.contains(t))return;const on=t.matches(":popover-open")&&!t.classList.contains("out");
  if(t.matches(":popover-open"))t.hidePopover();document.body.append(t);
  if(on){t.style.animation="none";t.showPopover();requestAnimationFrame(()=>t.style.animation="")}}

/* ---------- toast ---------- */
let tt;
function toast(msg,undo){const t=$("#toast");$("#toastMsg").textContent=msg;const u=$("#toastUndo");u.hidden=!undo;u.onclick=()=>{hideToast();undo()};
  clearTimeout(tt);t.classList.remove("out");
  const host=[...document.querySelectorAll("dialog[open]:not(.closing)")].pop()||document.body;
  if(t.matches(":popover-open"))t.hidePopover();
  if(t.parentNode!==host)host.append(t);
  t.showPopover();
  tt=setTimeout(hideToast,5000)}
function hideToast(){const t=$("#toast");if(!t.matches(":popover-open")||t.classList.contains("out"))return;clearTimeout(tt);t.classList.add("out");tt=setTimeout(()=>{t.classList.remove("out");t.hidePopover()},200)}

/* ---------- sheet wiring ---------- */
document.querySelectorAll("dialog").forEach(d=>d.addEventListener("cancel",e=>{e.preventDefault();closeSheet(d)}));
document.querySelectorAll("dialog>.sheet").forEach(sh=>{sh.tabIndex=-1;sh.autofocus=true});
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>closeSheet(b.closest("dialog")));
document.querySelectorAll("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d)closeSheet(d)}));
$("#bSet").onclick=()=>{openSheet($("#dSet"));icons()};

/* ---------- theme (one setting for both pages) ---------- */
const THEME_KEY="loan-book-v1-theme";
const themeMetas=[...document.querySelectorAll('meta[name="theme-color"]')];
function applyTheme(t){
  if(t)document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;
  themeMetas.forEach(m=>m.content=(t?t==="dark":m.media.includes("dark"))?"#0E0E10":"#EFEFEE");
  for(const b of $("#themeSeg").children)b.setAttribute("aria-pressed",String(b.dataset.v===(t||"system")));
}
$("#themeSeg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  const t=b.dataset.v==="system"?null:b.dataset.v;try{t?localStorage.setItem(THEME_KEY,t):localStorage.removeItem(THEME_KEY)}catch{}applyTheme(t)});
{let t=null;try{t=localStorage.getItem(THEME_KEY)}catch{}applyTheme(t)}

/* ---------- start ---------- */
// load this device's copy, draw it, then fetch the latest from your account
function startBook(){
  let saved=null;try{saved=localStorage.getItem(KEY)}catch{}
  let data=null;try{data=saved&&JSON.parse(saved)}catch{}
  loadData(data||SEED);resetIds();loadTomb();loadMeta();
  if(location.protocol==="file:")SYNC.mode="local";
  icons();render();setStatus(SYNC.mode==="local"?"local":"loading");pull();
}
// signing out clears this device's copy of both books, so first check nothing is waiting to upload
const SIGNOUT_KEYS=[...Object.values(STORES).flatMap(({key})=>[key,key+"-sync",key+"-deleted"]),EMAIL_KEY];
function unsyncedBooks(){const out=[];for(const b of["salary","loans"]){let d=false;
  if(b===BOOK)d=SYNC.dirty;else try{d=!!JSON.parse(localStorage.getItem(STORES[b].key+"-sync")||"{}").dirty}catch{}
  if(d)out.push(b)}return out}
$("#bSignOut").addEventListener("click",e=>{
  const a=e.currentTarget,clear=()=>{try{for(const k of SIGNOUT_KEYS)localStorage.removeItem(k)}catch{}};
  const left=unsyncedBooks();
  if(!left.length||!window.confirmSheet){clear();return}
  e.preventDefault();
  confirmSheet({title:"Sign out and lose changes?",icon:"trash-2",ok:"Sign out anyway",no:"Keep them",
    msg:`Your ${left.join(" and ")} changes haven't reached your account yet. Signing out deletes them from this device.`})
    .then(yes=>{if(yes){clear();location.href=a.href}});
});

/* ---------- PWA ---------- */
if("serviceWorker" in navigator&&location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}))}
let installEvt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e;$("#bInstall").hidden=false});
$("#bInstall").onclick=async()=>{if(!installEvt)return;installEvt.prompt();await installEvt.userChoice.catch(()=>{});installEvt=null;$("#bInstall").hidden=true};
window.addEventListener("appinstalled",()=>{$("#bInstall").hidden=true;toast("Money Book installed")});
// iPhone has no install prompt: show a one-time hint in Safari
(function(){const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=navigator.standalone||matchMedia("(display-mode: standalone)").matches;
  let seen=false;try{seen=localStorage.getItem("loan-book-v1-iosHint")}catch{}
  if(ios&&!standalone&&!seen){setTimeout(()=>toast("To install: tap Share, then Add to Home Screen"),1500);try{localStorage.setItem("loan-book-v1-iosHint","1")}catch{}}})();
