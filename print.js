/* MSS intake form: printable sheet (admin only). FIELDS = box positions in points. */
const BG=["page1.png","page2.png"];
/* ---------- printable sheet ---------- */
function printVal(k){
  const v=data[k]; if(v==null||v==="") return "";
  if(DATES.has(k)){const [y,m,d]=String(v).split("-");return d?`${d}/${m}/${y}`:v;}
  if(TIMES.has(k)){const [H,M]=String(v).split(":").map(Number);if(isNaN(H))return v;return `${(H%12)||12}:${String(M).padStart(2,"0")} ${H<12?"AM":"PM"}`;}
  if(MONEY.has(k)) return fmtMoney(v);
  return String(v);
}
const XSVG='<svg viewBox="0 0 10 10"><path d="M1.5 1.5L8.5 8.5M8.5 1.5L1.5 8.5" stroke="#000" stroke-width="1.3" stroke-linecap="round"/></svg>';
function buildSheet(){
  const S=$("#sheet"); S.innerHTML="";
  const pages=BG.map(src=>{const p=h("div",{class:"pg"},h("img",{class:"bg",src,alt:""}));S.append(p);return p;});
  for(const f of FIELDS){
    const pg=pages[f.p];
    if(f.t==="c"){ if(data[f.n]){const e=h("div",{class:"pc",style:`left:${f.x}pt;top:${f.y}pt;width:${f.w}pt;height:${f.h}pt`});e.innerHTML=XSVG;pg.append(e);} continue; }
    const v=printVal(f.n); if(!v) continue;
    pg.append(h("div",{class:"pf"+(f.m?" m":""),"data-fs":f.fs,style:`left:${f.x}pt;top:${f.y}pt;width:${f.w}pt;height:${f.h}pt;font-size:${f.fs}pt`},v));
  }
  if(data.signature) pages[1].append(h("img",{class:"psig",src:data.signature,style:"left:62pt;top:266pt;width:190pt;height:36pt"}));
  return S;
}
function fitText(root){
  root.querySelectorAll(".pf").forEach(e=>{
    let fs=parseFloat(e.dataset.fs);
    if(e.classList.contains("m")){while(e.scrollHeight>e.clientHeight+0.5&&fs>5){fs-=0.25;e.style.fontSize=fs+"pt";}}
    else{while(e.scrollWidth>e.clientWidth+0.5&&fs>4.5){fs-=0.25;e.style.fontSize=fs+"pt";}}
  });
}
function waitImgs(root){return Promise.all([...root.querySelectorAll("img")].map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r;})));}
async function openPreview(){
  const S=buildSheet(); $("#sheetHolder").append(S); $("#previewWrap").classList.remove("hidden");
  await waitImgs(S); fitText(S); scalePreview();
}
function scalePreview(){
  const H=$("#sheetHolder"), S=$("#sheet"); if(!S||!H.contains(S)) return;
  const natural=816, sc=Math.min(1,(window.innerWidth-24)/natural);
  H.style.width=natural+"px"; H.style.transform=`scale(${sc})`;
  H.style.height=(S.offsetHeight)+"px"; H.style.marginBottom=(S.offsetHeight*(sc-1))+"px";
  H.style.marginLeft=Math.max(12,(window.innerWidth-natural*sc)/2)+"px";
}
function closePreview(){$("#previewWrap").classList.add("hidden");document.body.append($("#sheet"));$("#sheetHolder").style.cssText="";}
async function doPrint(){
  const S=buildSheet(); if(!$("#sheetHolder").contains(S)) document.body.append(S);
  await waitImgs(S); fitText(S);
  const PR=$("#printRoot"); PR.innerHTML=""; PR.append(S.cloneNode(true));
  if(window.onPrinted) window.onPrinted();
  setTimeout(()=>window.print(),60);
}
window.addEventListener("afterprint",()=>{$("#printRoot").innerHTML="";});
window.addEventListener("resize",scalePreview);

window.addEventListener("afterprint",()=>{$("#printRoot").innerHTML="";});
window.addEventListener("resize",scalePreview);
