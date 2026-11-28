// Money Book: parts both pages share (confirm sheet, backup chooser, account card).
// Loaded after each page's own script, so it uses that page's $, el, openSheet, closeSheet, toast,
// snapshot, loadData, persist, render, SYNC and setStatus.
(function(){
const pl=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const BOOKS={
  salary:{...STORES.salary,label:"salary",app:"salary-book",version:1,
    ok:d=>!!d&&typeof d.sources==="object"&&typeof d.entries==="object",size:d=>pl(Object.keys(d.entries).length,"payment")},
  loans:{...STORES.loans,label:"loans",app:"loan-book",version:2,
    ok:d=>!!d&&typeof d.loans==="object"&&typeof d.payments==="object",size:d=>pl(Object.keys(d.loans).length,"loan")}
};

const svg=n=>svgIcon(n).outerHTML; // same Lucide set as the pages (core.js ICONS)

document.body.insertAdjacentHTML("beforeend",`
<dialog id="dConfirm" class="small"><div class="sheet">
  <div class="cf-ic" id="cfIc"></div>
  <div><h2 class="cf-t" id="cfTitle"></h2><p class="cf-msg" id="cfMsg"></p></div>
  <div class="acts"><button type="button" class="btn" id="cfNo">Cancel</button><button type="button" class="btn red" id="cfYes"></button></div>
</div></dialog>
<dialog id="dChoose" class="small"><div class="sheet">
  <div class="sh"><h2 id="chTitle"></h2><button type="button" class="x" id="chX" aria-label="Close">${svg("x")}</button></div>
  <div class="choices" id="chList"></div>
</div></dialog>
<input type="file" id="mbFile" accept=".json,application/json" hidden>`);

/* ---------- stacked sheets: back goes one sheet down, ✕ closes the whole stack ---------- */
const pageOpen=window.openSheet;
window.openSheet=function(d){
  if(!d.open){const under=[...document.querySelectorAll("dialog[open]:not(.closing)")].pop();d._under=under||null;d.classList.toggle("nested",!!under)}
  pageOpen(d);
};
function closeStack(d){const all=[];for(let x=d;x&&x.open;x=x._under)all.push(x);all.forEach(x=>closeSheet(x))}
for(const sh of document.querySelectorAll("dialog .sh")){
  const b=el("button",{type:"button",class:"x back","aria-label":"Back"});b.innerHTML=svg("chevron-left");
  b.onclick=()=>closeSheet(sh.closest("dialog"));sh.prepend(b);
}
document.querySelectorAll("dialog [data-close]").forEach(b=>b.onclick=()=>closeStack(b.closest("dialog")));

/* ---------- drag a sheet down to close it (phones) ---------- */
const bottomSheets=matchMedia("(max-width:599px)");
function addGrab(d){
  const sheet=d.querySelector(".sheet");if(!sheet||sheet.querySelector(".grab")||d.classList.contains("page-sheet"))return;
  sheet.prepend(el("div",{class:"grab","aria-hidden":"true"}));
  let y0=null,dy=0,t0=0,pid=null;
  d.addEventListener("pointerdown",e=>{
    if(!bottomSheets.matches||y0!=null||e.target.closest("button,a,input,select,textarea,label"))return;
    if(!e.target.closest(".grab,.sh"))return;
    y0=e.clientY;dy=0;t0=performance.now();pid=e.pointerId;d.setPointerCapture(pid);d.style.transition="none";d._dragging=true;
  });
  // while dragging, the release lands on the dialog itself, which would count as a tap on the backdrop: swallow that click
  d.addEventListener("click",e=>{if(d._dragging){d._dragging=false;e.stopImmediatePropagation()}},true);
  d.addEventListener("pointermove",e=>{if(y0==null||e.pointerId!==pid)return;dy=Math.max(0,e.clientY-y0);d.style.transform=dy?`translateY(${dy}px)`:""});
  const end=()=>{
    if(y0==null)return;const speed=dy/Math.max(1,performance.now()-t0);y0=null;d.style.transition="";
    if(dy>110||(dy>30&&speed>.6)){if(d._res)finish(d,null);else closeSheet(d)}  // slides on down from where you let go
    else{d.style.transition="transform .28s var(--ease-out)";d.style.transform=""}
  };
  d.addEventListener("pointerup",end);d.addEventListener("pointercancel",end);
  d.addEventListener("close",()=>{d.style.transform="";d.style.transition=""});
}

/* ---------- confirm and choice sheets ---------- */
// each sheet resolves its promise once: with the tapped answer, or with no answer when dismissed
function finish(d,v){const r=d._res;d._res=null;closeSheet(d);if(r)r(v)}
for(const d of[$("#dConfirm"),$("#dChoose")]){
  const sh=d.querySelector(".sheet");sh.tabIndex=-1;sh.autofocus=true;
  d.addEventListener("cancel",e=>{e.preventDefault();finish(d,null)});
  d.addEventListener("click",e=>{if(e.target===d)finish(d,null)});
  d.addEventListener("close",()=>{if(d._res)finish(d,null)});
}
document.querySelectorAll("dialog").forEach(addGrab);
$("#cfNo").onclick=()=>finish($("#dConfirm"),false);
$("#cfYes").onclick=()=>finish($("#dConfirm"),true);
$("#chX").onclick=()=>{const d=$("#dChoose"),under=d._under;finish(d,null);if(under)closeStack(under)};

window.confirmSheet=({title,msg="",ok="Delete",no="Cancel",icon="trash-2"})=>new Promise(res=>{
  const d=$("#dConfirm");if(d._res)d._res(false);d._res=v=>res(!!v);
  $("#cfIc").innerHTML=svg(icon);$("#cfIc").classList.toggle("neutral",icon!=="trash-2"&&icon!=="lock");
  $("#cfTitle").textContent=title;$("#cfMsg").textContent=msg;$("#cfMsg").hidden=!msg;$("#cfYes").textContent=ok;$("#cfNo").textContent=no;
  openSheet(d);
});
function chooseSheet(title,options){return new Promise(res=>{
  const d=$("#dChoose");if(d._res)d._res(null);d._res=res;$("#chTitle").textContent=title;
  $("#chList").replaceChildren(...options.map(o=>{const b=el("button",{class:"choice",type:"button",onclick:()=>finish(d,o.v)});
    b.innerHTML=`<span class="aic">${svg(o.icon)}</span><span class="ch-t"><b></b><span></span></span>${svg("chevron-right")}`;
    b.querySelector("b").textContent=o.label;b.querySelector(".ch-t span").textContent=o.sub;return b}));
  openSheet(d);
})}
const KINDS=[{v:"salary",label:"Salary",sub:"Sources and payments",icon:"wallet"},
  {v:"loans",label:"Loans",sub:"People, loans and repayments",icon:"hand-coins"},
  {v:"all",label:"Everything",sub:"Salary and loans in one file",icon:"layers"}];

/* ---------- backups ---------- */
async function readBook(b){
  if(b===BOOK)return snapshot();
  if(SYNC.mode==="cloud"){try{const r=await api("GET",null,BOOKS[b].api);
    if(r.ok){const j=await r.json();if(j.data)return stripTomb(j.data)}}catch{}}
  try{return JSON.parse(localStorage.getItem(BOOKS[b].key))}catch{return null}
}
// replace the other page's data: in your account when online, and in this device's copy so that page opens with it
async function writeBook(b,data){
  const keep=meta=>{try{localStorage.setItem(BOOKS[b].key,JSON.stringify(data));localStorage.setItem(BOOKS[b].key+"-sync",JSON.stringify(meta))}catch{}};
  if(SYNC.mode==="cloud"){
    try{for(let i=0;i<2;i++){
      const cur=await (await api("GET",null,BOOKS[b].api)).json();
      const r=await api("PUT",{baseVersion:cur.version||0,data},BOOKS[b].api);
      if(r.ok){keep({version:(await r.json()).version,dirty:false});return true}
      if(r.status!==409)break;
    }}catch{}
    return false;
  }
  keep({version:0,dirty:true});return true;
}
function download(data,name){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  const a=el("a",{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function pickFile(){return new Promise(res=>{const f=$("#mbFile");f.value="";
  f.onchange=()=>res(f.files[0]||null);f.oncancel=()=>res(null);f.click()})}

$("#bExport").onclick=async()=>{
  const v=await chooseSheet("Export backup",KINDS);if(!v)return;
  const at=new Date().toISOString(),books=v==="all"?["salary","loans"]:[v],got={};
  for(const b of books)got[b]=await readBook(b);
  const data=v==="all"?{app:"money-book",version:1,exported:at,salary:got.salary||{sources:{},entries:{}},loans:got.loans||{people:{},loans:{},payments:{}}}
    :{app:BOOKS[v].app,version:BOOKS[v].version,exported:at,...(got[v]||{})};
  download(data,`money-book-${v==="all"?"everything":v}-${at.slice(0,10)}.json`);
  closeSheet($("#dSet"));toast("Backup downloaded");
};
$("#bImport").onclick=async()=>{
  const v=await chooseSheet("Import backup",KINDS);if(!v)return;
  const f=await pickFile();if(!f)return;
  let d;try{d=JSON.parse(await f.text())}catch{return toast("That file isn't a Money Book backup.")}
  const books=v==="all"?["salary","loans"]:[v],parts={};
  // an "Everything" file holds both books; a single-book file is the book itself
  for(const b of books){const p=d&&BOOKS[b].ok(d[b])?d[b]:BOOKS[b].ok(d)?d:null;
    if(!p)return toast(`That file has no ${BOOKS[b].label} backup.`);parts[b]=p}
  const what=books.map(b=>BOOKS[b].size(parts[b])).join(" and ");
  if(!await confirmSheet({title:v==="all"?"Replace all your data?":`Replace your ${BOOKS[v].label}?`,
    msg:`What's saved now is replaced with this backup (${what}).`,ok:"Replace",icon:"upload"}))return;
  closeSheet($("#dSet"));
  let undo=null,failed=false;
  for(const b of books){
    if(b===BOOK){const prev=snapshot();loadData(parts[b]);if(window.afterImport)afterImport();persist();render();undo=()=>{loadData(prev);persist();render()}}
    else if(!await writeBook(b,parts[b]))failed=true;
  }
  if(failed)toast(`Couldn't reach your account to replace the ${BOOK==="salary"?"loans":"salary"} data. Try again online.`);
  else toast(`Loaded ${what}`,books.length===1?undo:null);
};

/* ---------- instant tab switching ---------- */
// the other tab is prerendered in the background, so switching just swaps to the ready page
if(HTMLScriptElement.supports&&HTMLScriptElement.supports("speculationrules")){
  const s=document.createElement("script");s.type="speculationrules";
  s.textContent=JSON.stringify({prerender:[{source:"list",urls:[BOOK==="salary"?"/loans":"/"]}]});
  document.head.append(s);
}
// save anything pending before leaving, and have a prerendered page catch up with it when it's shown
// a tap answers at once: the pill slides and the page dims to a skeleton while the next one opens
const root=document.documentElement;
document.querySelectorAll(".tabs a").forEach(a=>a.addEventListener("click",e=>{
  if(window.flushSave)flushSave();
  if(e.metaKey||e.ctrlKey||e.shiftKey||a.hasAttribute("aria-current"))return;
  root.classList.add("leaving","to-"+(a.getAttribute("href")==="/"?"salary":"loans"));
}));
addEventListener("pageshow",()=>root.classList.remove("leaving","to-salary","to-loans"));
if(document.prerendering)document.addEventListener("prerenderingchange",()=>{
  try{const d=JSON.parse(localStorage.getItem(KEY));if(d){loadData(d);resetIds();render()}loadTomb()}catch{}
  loadMeta();pull();
},{once:true});

/* ---------- updates ---------- */
// the app shell opens from this device's saved copy; when a new version has been saved, reload once (never over an open sheet)
if("serviceWorker" in navigator){
  const had=!!navigator.serviceWorker.controller;let done=false;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(!had||done)return;
    const go=()=>{if(done||document.querySelector("dialog[open]"))return;done=true;location.reload()};
    go();if(!done)document.addEventListener("close",go,true);
  });
}
if(new URLSearchParams(location.search).has("fresh"))history.replaceState(null,"",location.pathname);

/* ---------- version history ---------- */
// your account keeps a copy of this book from each hour you made changes, for 30 days; restoring one
// replaces what's there now (and can be undone straight after)
const HIST_API="/api/history"+(BOOK==="salary"?"?book=salary":"");
const histUrl=id=>HIST_API+(HIST_API.includes("?")?"&":"?")+"id="+encodeURIComponent(id);
const NOUN={people:["person","people"],loans:["loan","loans"],payments:["payment","payments"],sources:["source","sources"],entries:["payment","payments"]};
const countLine=c=>Object.entries(c||{}).map(([k,n])=>`${n} ${(NOUN[k]||[k,k])[n===1?0:1]}`).join(" · ")||"Empty";
const whenLine=iso=>{const d=new Date(iso);return isNaN(d)?iso:d.toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})};
async function getJson(u){const r=await api("GET",null,u);if(!r.ok)throw new Error(String(r.status));return r.json()}
{const hb=el("button",{class:"btn",id:"bHistory",type:"button"});hb.innerHTML=svg("clock")+"Earlier versions";$("#bImport").after(hb);
hb.onclick=async()=>{
  let list;try{list=(await getJson(HIST_API)).versions||[]}catch{return toast("Couldn't load earlier versions. Check you're online and signed in.")}
  if(!list.length)return toast("No earlier versions yet. One is kept each hour you make changes.");
  const id=await chooseSheet(`Earlier ${BOOK==="salary"?"salary":"loans"}`,list.slice(0,48).map(v=>({v:v.id,label:whenLine(v.savedAt||v.id),sub:countLine(v.counts),icon:"clock"})));
  if(!id)return;
  let old;try{old=await getJson(histUrl(id))}catch{return toast("Couldn't load that version. Try again.")}
  if(!await confirmSheet({title:"Restore this version?",icon:"clock",ok:"Restore",
    msg:`Your ${BOOK==="salary"?"salary":"loans"} go back to how they were on ${whenLine((list.find(v=>v.id===id)||{}).savedAt||id)}: ${countLine(Object.fromEntries(Object.entries(stripTomb(old.data)||{}).map(([k,o])=>[k,Object.keys(o||{}).length])))}.`}))return;
  closeSheet($("#dSet"));
  const prev=snapshot();loadData(stripTomb(old.data)||SEED);if(window.afterImport)afterImport();persist();render();
  toast("Restored",()=>{loadData(prev);persist();render()});
};}

/* ---------- account card ---------- */
function paintAccount(){
  const e=SYNC.email||"",letter=(e[0]||"M").toUpperCase();
  $("#acctEmail").textContent=e||(SYNC.mode==="local"?"This device":"Your account");
  // signed in only: your own cartoon avatar (same style as the people in Loans). It's seeded by a SHA-256 hash
  // of your email, so the avatar service never sees the address. The letter stays until the picture has loaded.
  const signedIn=e&&SYNC.mode==="cloud"&&SYNC.state!=="auth";
  const seed=signedIn?emailSeed(e):null;
  if(signedIn&&!seeds.has(e))hashEmail(e).then(paintAccount);
  const src=seed?avatarUrl(seed):"";
  for(const box of[$("#acctAv"),$("#hdrAv")]){
    if(!box||(src&&box.dataset.src===src))continue;
    box.dataset.src=src;box.classList.remove("has-img");box.textContent=letter;
    if(!src)continue;
    const img=new Image();img.alt="";img.decoding="async";
    img.onload=()=>{if(box.dataset.src!==src)return;box.classList.add("has-img");box.replaceChildren(img)};
    img.src=src;
  }
}
const seeds=new Map();
function emailSeed(e){return seeds.get(e)||null}
async function hashEmail(e){
  if(seeds.has(e))return;
  try{const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(e.trim().toLowerCase()));
    seeds.set(e,[...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,"0")).join(""))}catch{seeds.set(e,"")} // no hashing available: keep the letter
}
// the two books at a glance on the profile page; the other one opens its tab
function paintBooks(){
  const read=b=>{if(b===BOOK)return snapshot();try{return JSON.parse(localStorage.getItem(BOOKS[b].key))||null}catch{return null}};
  const n=o=>Object.keys(o||{}).length,sal=read("salary"),lo=read("loans");
  const tile=(b,icon,title,line)=>{const t=el("a",{class:"pbook",href:b==="salary"?"/":"/loans"});
    t.innerHTML=`<span class="aic">${svg(icon)}</span><span class="pb-t"><b></b><span></span></span>${svg("chevron-right")}`;
    t.querySelector("b").textContent=title;t.querySelector(".pb-t span").textContent=line;
    if(b===BOOK)t.onclick=e=>{e.preventDefault();closeSheet($("#dSet"))};return t};
  $("#profBooks").replaceChildren(
    tile("salary","wallet","Salary",sal?`${pl(n(sal.entries),"payment")} · ${pl(n(sal.sources),"source")}`:"Nothing yet"),
    tile("loans","hand-coins","Loans",lo?`${pl(n(lo.loans),"loan")} · ${pl(n(lo.people),"person").replace("persons","people")}`:"Nothing yet"));
}
$("#bSet").addEventListener("click",paintBooks);
const pageStatus=window.setStatus;
window.setStatus=function(kind){const was=SYNC.state;pageStatus(kind);paintAccount();if(kind==="auth"&&was!=="auth")warnSignedOut()};
// signed out: say so in a dialog the moment it's noticed, once per page load (the banner stays after you dismiss it).
// If a sheet is open you're mid-edit, so it waits until that sheet closes.
let warnedOut=false;
function warnSignedOut(){
  if(warnedOut||SYNC.mode!=="cloud")return;
  if(document.querySelector("dialog[open]")){document.addEventListener("close",function again(){
    if(document.querySelector("dialog[open]"))return;document.removeEventListener("close",again,true);if(SYNC.state==="auth")warnSignedOut()},true);return}
  warnedOut=true;
  confirmSheet({title:"You're signed out",icon:"lock",ok:"Sign in again",no:"Not now",
    msg:"Changes you make now stay on this device only and won't reach your other devices until you sign in."})
    .then(yes=>{if(yes)signInAgain()});
}
paintAccount();
})();
