/* MSS intake form: shared form builder (patient + admin) */
/* ---------- form definition ---------- */
const MONEY = new Set(["monthly_income","subtotal_family_income","other_income_amount","other_income_amount_2","rent_amount",
  "exp_food","exp_education","exp_clothing","exp_transportation","exp_househelp","exp_medical","exp_insurance","exp_others",
  "rec_hospital_bill_amount","rec_laboratory_amount","rec_medical_supplies_amount"]);
for(let i=1;i<=10;i++) MONEY.add(`fam${i}_income`);
const DATES = new Set(["date_of_intake","date_of_birth"]);
const TIMES = new Set(["time_of_interview"]);
const CIVIL = ["Single","Married","Live-in","Widowed","Separated","Annulled"];
const SEX = ["Male","Female"];
const EDUC = ["Postgraduate","College","High School","Elementary","None","Vocational"];
const EXPENSES = [["exp_food","Food","Pagkain"],["exp_education","Education","Edukasyon"],["exp_clothing","Clothing","Damit"],
  ["exp_transportation","Transportation","Pamasahe"],["exp_househelp","Househelp","Kasambahay"],["exp_medical","Medical expenditure","Gastos sa gamot"],
  ["exp_insurance","Insurance",""],["exp_others","Others","Iba pa"]];
const PROBLEMS = [["problem_health","Health condition of patient","Kalagayan ng kalusugan"],["problem_food_nutrition","Food / Nutrition","Pagkain"],
  ["problem_employment","Employment","Trabaho"],["problem_economic","Economic resources","Pinansyal"],["problem_housing","Housing","Tirahan"],["problem_others","Others","Iba pa"]];
const ASSESS = [["assess_financially_capable","Family is financially capable to support the present health needs of the patient due to previous medical expenses, thus they need medical assistance."],
  ["assess_lack_resources","Family lack the necessary resources to support the health needs of the patient thus in need of medical assistance."],
  ["assess_checkup_requirement","Patient needs to undergo a medical check-up as basic school requirements/employment requirements, thus he/she decided to request for a medical assistance."],
  ["assess_resources_exhausted","Family resources were exhausted due to costly medical treatment and could not support the present health needs of the patient, thus he/she is in need of medical assistance."]];
const RECS = [["rec_hospital_bill","Hospital Bill"],["rec_laboratory","Laboratory and Diagnostic Procedures"],["rec_medical_supplies","Medical Supplies"]];

let data = {}, currentId = null, dirty = false, famCount = 1;

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
function h(tag, attrs={}, ...kids){
  const e = document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(v==null || v===false) continue;
    if(k==="class") e.className=v; else if(k==="html") e.innerHTML=v;
    else if(k.startsWith("on")) e.addEventListener(k.slice(2),v); else e.setAttribute(k,v===true?"":v);
  }
  for(const c of kids.flat()) if(c!=null && c!==false) e.append(c.nodeType?c:document.createTextNode(c));
  return e;
}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast._t);toast._t=setTimeout(()=>t.classList.remove("show"),2200);}
function num(v){const n=parseFloat(String(v??"").replace(/[^0-9.\-]/g,""));return isFinite(n)?n:0;}
function fmtMoney(v){if(v==null||v==="")return "";const s=String(v).replace(/,/g,"");if(!/^-?\d+(\.\d+)?$/.test(s))return String(v);const n=+s;return n.toLocaleString("en-PH",{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});}
function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function nowTime(){const d=new Date();return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;}
function fullName(){return [data.client_first_name,data.client_middle_name,data.client_last_name,data.client_extension].filter(Boolean).join(" ").trim();}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

/* ---------- field builders ---------- */
function field(k,label,sub,opt={}){
  const id="f_"+k, isM=MONEY.has(k);
  let input;
  if(opt.select){
    input=h("select",{class:"x",id,"data-k":k},h("option",{value:""},"— Select —"),...opt.select.map(o=>h("option",{value:o},o)));
  }else if(opt.area){
    input=h("textarea",{class:"x",id,"data-k":k,placeholder:opt.ph||""});
  }else{
    const type=DATES.has(k)?"date":TIMES.has(k)?"time":opt.type||"text";
    input=h("input",{class:"x"+(isM?" money":""),id,"data-k":k,type,placeholder:opt.ph||"",
      inputmode:isM?"decimal":opt.inputmode||null,list:opt.list||null,autocapitalize:opt.caps||"words"});
  }
  return h("div",{class:"f "+(opt.w||"")},
    h("label",{class:"l",for:id},label," ",sub?h("i",{},`(${sub})`):null),
    h("div",{class:"in-w"},isM?h("span",{class:"peso"},"₱"):null,input),
    opt.help?h("div",{class:"help"},opt.help):null);
}
function chips(items,single,opt={}){
  return h("div",{class:"f"},
    opt.label?h("label",{class:"l"},opt.label," ",opt.sub?h("i",{},`(${opt.sub})`):null):null,
    h("div",{class:"chips","data-group":single?items.map(i=>i[0]).join(","):null},
      ...items.map(([k,l])=>h("span",{class:"chip"+(opt.block?" block":""),role:"checkbox",tabindex:"0","data-c":k},h("span",{class:"bx"}),h("span",{},l)))));
}
function card(id,title,sub,hint,kids,cls=""){
  return h("section",{class:"card "+cls,id},h("h2",{},title," ",sub?h("small",{},sub):null),hint?h("p",{class:"hint"},hint):null,h("div",{class:"grid"},...kids));
}

/* ---------- build the form ---------- */
function buildForm(){
  const F=$("#form"); F.innerHTML="";
  const ADMIN = window.MODE==="admin";
  F.append(...[
    ADMIN ? card("s-int","Interview","","",[
      field("date_of_intake","Date of intake / interview","Petsa ng Interbyu",{w:"h keep"}),
      field("time_of_interview","Time of interview","Oras ng Interbyu",{w:"h keep"}),
      field("philhealth_no","PhilHealth Identification No.","",{inputmode:"numeric",ph:"e.g. 12-345678901-2"})
    ]) : null,
    card("s-inf","Informant","Taga-bantay","The person accompanying or answering for the patient.",[
      field("informant_name","Name of informant","Pangalan ng Taga-bantay"),
      field("informant_relation","Relation to patient","Relasyon sa Pasyente",{w:"h",ph:"e.g. Mother, Spouse, Self"}),
      field("informant_contact","Contact number","",{w:"h",type:"tel",inputmode:"tel",ph:"09XX XXX XXXX"}),
      field("informant_address","Address","Tirahan"),
      ADMIN ? null : field("philhealth_no","PhilHealth Identification No.","",{inputmode:"numeric",ph:"Leave blank if none"})
    ].filter(Boolean)),
    card("s-a","A. Identifying Information","Impormasyon ng Pasyente","",[
      field("client_last_name","Last name","Apelyido",{w:"h"}),
      field("client_first_name","First name","Pangalan",{w:"h"}),
      field("client_middle_name","Middle name","Gitnang Pangalan",{w:"h"}),
      field("client_extension","Extension","Sr., Jr., III",{w:"h"}),
      field("date_of_birth","Date of birth","Petsa ng Kapanganakan",{w:"h keep"}),
      field("age","Age","Edad",{w:"h keep",inputmode:"numeric",help:"Fills in from date of birth"}),
      field("sex","Sex","Kasarian",{w:"h keep",select:SEX}),
      field("civil_status","Civil status","",{w:"h keep",select:CIVIL}),
      field("religion","Religion","Relihiyon",{w:"h"}),
      field("nationality","Nationality","",{w:"h",ph:"e.g. Filipino"}),
      field("place_of_birth","Place of birth","Lugar ng Kapanganakan"),
      field("permanent_address","Permanent address","",{help:"Street No., Barangay, City/Municipality, Province, Region"}),
      field("present_address","Present address","",{help:"Street No., Barangay, City/Municipality, Province, Region"}),
      h("div",{class:"f",style:"margin-top:-6px"},h("button",{class:"lnk",type:"button",onclick:()=>{setVal("present_address",data.permanent_address||"");}},"Same as permanent address")),
      chips([["educ_postgraduate","Postgraduate"],["educ_college","College"],["educ_high_school","High School"],["educ_elementary","Elementary"],["educ_none","None"]],true,{label:"Highest educational attainment"}),
      field("educ_specify","Specify","",{ph:"e.g. BS Nursing, Grade 10, 2nd year college"}),
      field("occupation","Occupation","Trabaho",{w:"h"}),
      field("monthly_income","Monthly income","Income kada Buwan",{w:"h"})
    ]),
    card("s-b","B. Family Composition","Mga Kasama sa Bahay","List the members of the household (up to 10).",[h("div",{class:"f",id:"famBox"})]),
    card("s-c","C. Household Monthly Expenses","Buwanang Gastos","",[
      chips([["house_owned","Owned"],["house_rented","Rented"]],true,{label:"House / lot",sub:"Bahay/Lupa"}),
      field("rent_amount","Rent per month","Upa",{w:"h"}),
      chips([["light_electricity","Electricity"],["light_candle","Candle"],["light_kerosene","Kerosene"]],false,{label:"Light source",sub:"Ilaw"}),
      field("water_source","Water source","Pinagkukunan ng Tubig",{w:"h"}),
      field("water_district","Water district","",{w:"h"}),
      chips([["artesian_public","Public"],["artesian_owned","Owned"]],true,{label:"Artesian well",sub:"Poso"}),
      ...EXPENSES.map(([k,l,s])=>field(k,l,s,{w:"h keep"})),
      h("div",{class:"f"},h("div",{class:"total"},h("span",{},"Total monthly expenses"),h("span",{id:"expTotal"},"₱0")))
    ]),
    card("s-d","D. Problem Presented","Problema","Check all that apply and describe briefly.",[
      h("div",{class:"f"},...PROBLEMS.map(([k,l,s])=>h("div",{class:"prob"},
        h("div",{class:"chips"},h("span",{class:"chip",role:"checkbox",tabindex:"0","data-c":k},h("span",{class:"bx"}),h("span",{},l,s?h("span",{style:"color:var(--muted)"},` · ${s}`):null))),
        h("input",{class:"x","data-k":k+"_specify",placeholder:"Specify / Ilarawan",autocapitalize:"sentences"}))))
    ]),
    card("s-cert","Certification","Pagpapatunay","",[
      h("div",{class:"f"},h("p",{class:"cert",id:"certText"})),
      field("ako_si_name","AKO SI (full name)","Buong Pangalan"),
      ADMIN ? field("client_printed_name","Name below signature","Pangalan ng Kliyente",{help:"Printed under the signature line"}) : null,
      h("div",{class:"f"},
        h("label",{class:"l"},"Signature ",h("i",{},"(Lagda) — optional, you can also sign on paper")),
        h("div",{class:"sigwrap"},h("canvas",{id:"sig"}),h("div",{class:"sigline"}),h("div",{class:"sigph",id:"sigph"},(window.MODE==="admin"?"Patient may sign here, or on the printed copy":"Sign here with your finger"))),
        h("button",{class:"lnk red",type:"button",onclick:clearSig},"Clear signature"),
        h("div",{class:"help"},"Thumb mark is done on the printed copy.")),
      ADMIN ? null : chips([["certify_agree","Oo, totoo at tama ang aking mga sagot. / I certify that my answers are true and correct."]],false,{block:true})
    ].filter(Boolean)),
    ADMIN ? staffCard() : null
  ].filter(Boolean));
  $("#secNav").innerHTML="";
  [["s-int","Interview"],["s-inf","Informant"],["s-a","A. Patient"],["s-b","B. Family"],["s-c","C. Expenses"],["s-d","D. Problem"],["s-cert","Sign"],["s-staff","Staff"]]
    .filter(([id])=>document.getElementById(id)).forEach(([id,l])=>$("#secNav").append(h("a",{href:"#"+id},l)));
  bindAll(F);
  initSig();
}
function staffCard(){
  const recs=RECS.map(([k,l])=>h("div",{class:"rec"},
    h("div",{class:"chips",style:"margin-bottom:8px"},h("span",{class:"chip",role:"checkbox",tabindex:"0","data-c":k},h("span",{class:"bx"}),h("span",{},l))),
    h("div",{class:"grid"},field(k+"_amount","Amount","",{w:"t"}),field(k+"_mode","Mode","",{w:"t"}),field(k+"_fund","Fund source","",{w:"t"}))));
  return h("section",{class:"card staff",id:"s-staff"},
    h("details",{class:"staffbox"},h("summary",{},"For MSS staff only — E. Assessment, F. Recommendations"),
      h("div",{class:"grid",style:"margin-top:12px"},
        field("control_no","Control No.","",{w:"h"}),
        field("mss_id_no","Medical Social Service ID No.","",{w:"h"}),
        chips(ASSESS.map(([k,l])=>[k,l]),false,{label:"E. Social worker's assessment",block:true}),
        field("assess_notes_1","Assessment notes (box 1)","",{w:"h",area:true}),
        field("assess_notes_2","Assessment notes (box 2)","",{w:"h",area:true}),
        h("div",{class:"f"},h("label",{class:"l"},"F. Recommendations"),...recs),
        field("interviewed_by","Interviewed by (MSS worker)","")
      )));
}
function renderFamily(){
  const box=$("#famBox"); box.innerHTML="";
  for(let i=1;i<=famCount;i++){
    const p=`fam${i}_`;
    const m=h("div",{class:"mem"},
      h("div",{class:"mem-h"},h("b",{},`Member ${i}`),famCount>1?h("button",{class:"lnk red",type:"button",onclick:()=>removeMember(i)},"Remove"):null),
      h("div",{class:"grid"},
        field(p+"name","Last / First / Middle name","",{}),
        field(p+"relation","Relation to patient","",{w:"h",ph:"e.g. Wife, Son"}),
        field(p+"age","Age","",{w:"h keep",inputmode:"numeric"}),
        field(p+"sex","Sex","",{w:"h keep",select:SEX}),
        field(p+"civil_status","Civil status","",{w:"h keep",select:CIVIL}),
        field(p+"education","Highest educational attainment","",{w:"h",select:EDUC}),
        field(p+"occupation","Occupation","",{w:"h"}),
        field(p+"income","Monthly income","",{w:"h"})));
    box.append(m);
  }
  if(famCount<10) box.append(h("button",{class:"btn2",type:"button",onclick:()=>{famCount++;renderFamily();}},"+ Add family member"));
  box.append(h("div",{class:"grid",style:"margin-top:14px"},
    field("subtotal_family_income","Sub-total family income","",{help:"Adds up the members' incomes automatically — you can change it"}),
    field("other_income_source","Other source of income","",{w:"h",ph:"e.g. Remittance, pension"}),
    field("other_income_amount","Amount","",{w:"h"}),
    field("other_income_source_2","Other source of income (2)","",{w:"h"}),
    field("other_income_amount_2","Amount","",{w:"h"})));
  bindAll(box);
}
function removeMember(i){
  const keys=["name","sex","age","civil_status","relation","education","occupation","income"];
  for(let j=i;j<10;j++) keys.forEach(k=>{data[`fam${j}_${k}`]=data[`fam${j+1}_${k}`]||"";});
  keys.forEach(k=>delete data[`fam10_${k}`]);
  famCount--; recalc(); renderFamily(); markDirty();
}

/* ---------- binding ---------- */
function bindAll(root){
  root.querySelectorAll("[data-k]").forEach(inp=>{
    const k=inp.dataset.k;
    inp.value=data[k]??"";
    if(inp._b) return; inp._b=1;
    inp.addEventListener("input",()=>{data[k]=inp.value;onChange(k);});
    inp.addEventListener("change",()=>{data[k]=inp.value;onChange(k);});
  });
  root.querySelectorAll("[data-c]").forEach(c=>{
    const k=c.dataset.c; c.classList.toggle("on",!!data[k]); c.setAttribute("aria-checked",!!data[k]);
    if(c._b) return; c._b=1;
    const tog=()=>{
      const on=!data[k]; const grp=c.parentElement.dataset.group;
      if(on && grp) grp.split(",").forEach(g=>{data[g]=false;});
      data[k]=on; syncChecks(); onChange(k);
    };
    c.addEventListener("click",tog);
    c.addEventListener("keydown",e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();tog();}});
  });
}
function syncChecks(){document.querySelectorAll("[data-c]").forEach(c=>{c.classList.toggle("on",!!data[c.dataset.c]);c.setAttribute("aria-checked",!!data[c.dataset.c]);});}
function setVal(k,v){data[k]=v;document.querySelectorAll(`[data-k="${k}"]`).forEach(i=>{if(i.value!==v)i.value=v;});onChange(k);}
function onChange(k){
  if(k==="date_of_birth" && data.date_of_birth){
    const b=new Date(data.date_of_birth+"T00:00"), t=new Date();
    let a=t.getFullYear()-b.getFullYear(); if(t.getMonth()<b.getMonth()||(t.getMonth()===b.getMonth()&&t.getDate()<b.getDate()))a--;
    if(a>=0&&a<130){data.age=String(a);const i=$('[data-k="age"]');if(i)i.value=data.age;}
  }
  if(/^client_(first|middle|last)_name$|^client_extension$/.test(k)){
    const n=fullName();
    if(!data._akoManual){data.ako_si_name=n;const i=$('[data-k="ako_si_name"]');if(i)i.value=n;}
    if(!data._nameManual){data.client_printed_name=n;const i=$('[data-k="client_printed_name"]');if(i)i.value=n;}
  }
  if(k==="ako_si_name") data._akoManual=true;
  if(k==="client_printed_name") data._nameManual=true;
  if(/^fam\d+_income$/.test(k)) recalc(true);
  if(k==="subtotal_family_income") data._subManual=!!data.subtotal_family_income;
  if(k.startsWith("exp_")) recalc();
  updateCert(); markDirty();
}
function recalc(fromMember){
  let s=0,any=false; for(let i=1;i<=10;i++){const v=data[`fam${i}_income`];if(v){any=true;s+=num(v);}}
  if(fromMember){data._subManual=false;}
  if(!data._subManual){data.subtotal_family_income=any?String(s):"";const i=$('[data-k="subtotal_family_income"]');if(i)i.value=data.subtotal_family_income;}
  let e=0; EXPENSES.forEach(([k])=>e+=num(data[k])); const t=$("#expTotal"); if(t) t.textContent="₱"+e.toLocaleString("en-PH",{maximumFractionDigits:2});
}
function updateCert(){
  const n=data.ako_si_name||"________________";
  const el=$("#certText"); if(el) el.textContent=`AKO SI, ${n}, AY NAGPAPATUNAY NA ANG IMPORMASYONG NAKASULAT SA IBABAW AY TOTOO AT TAMA, PINAPAHINTULUTAN KO DIN ANG MGA NATURANG IMPORMASYON SA IBA PANG AHENSYA NG GOBYERNO PARA SA ANUMANG NAAANGKOP NA PAG GAMIT.`;
}
function markDirty(){ dirty=true; if(window.onDirty) window.onDirty(); }
function loadData(d,fc){
  data=Object.assign({},d||{});
  famCount=fc||Math.max(1,...Array.from({length:10},(_,i)=>i+1).filter(i=>["name","sex","age","civil_status","relation","education","occupation","income"].some(k=>data[`fam${i}_${k}`])));
  buildForm(); renderFamily(); recalc(); updateCert(); dirty=false;
}

/* ---------- signature ---------- */
let sigCtx, drawing=false, sigHas=false;
function initSig(){
  const c=$("#sig"); const r=window.devicePixelRatio||1;
  const fit=()=>{const w=c.clientWidth||600;c.width=w*r;c.height=160*r;sigCtx=c.getContext("2d");sigCtx.scale(r,r);sigCtx.lineWidth=2.2;sigCtx.lineCap="round";sigCtx.lineJoin="round";sigCtx.strokeStyle="#0a1a3a";
    if(data.signature){const im=new Image();im.onload=()=>{const ar=im.width/im.height;let hh=150,ww=hh*ar;if(ww>w-10){ww=w-10;hh=ww/ar;}sigCtx.drawImage(im,(w-ww)/2,160-hh-5,ww,hh);};im.src=data.signature;}
    $("#sigph").classList.toggle("hidden",!!data.signature);};
  fit(); sigHas=!!data.signature;
  const pos=e=>{const b=c.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
  c.onpointerdown=e=>{drawing=true;c.setPointerCapture(e.pointerId);const [x,y]=pos(e);sigCtx.beginPath();sigCtx.moveTo(x,y);sigCtx.lineTo(x+.1,y+.1);sigCtx.stroke();sigHas=true;$("#sigph").classList.add("hidden");};
  c.onpointermove=e=>{if(!drawing)return;const [x,y]=pos(e);sigCtx.lineTo(x,y);sigCtx.stroke();};
  c.onpointerup=c.onpointercancel=()=>{if(!drawing)return;drawing=false;data.signature=trimSig(c);markDirty();};
}
function trimSig(c){
  const ctx=c.getContext("2d"),{width:w,height:hh}=c,d=ctx.getImageData(0,0,w,hh).data;
  let x0=w,y0=hh,x1=0,y1=0;
  for(let y=0;y<hh;y+=2)for(let x=0;x<w;x+=2){if(d[(y*w+x)*4+3]>10){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
  if(x1<=x0) return "";
  x0=Math.max(0,x0-6);y0=Math.max(0,y0-6);x1=Math.min(w,x1+6);y1=Math.min(hh,y1+6);
  const sc=Math.min(1,500/(x1-x0)); const o=document.createElement("canvas");o.width=Math.round((x1-x0)*sc);o.height=Math.round((y1-y0)*sc);
  o.getContext("2d").drawImage(c,x0,y0,x1-x0,y1-y0,0,0,o.width,o.height); return o.toDataURL("image/png");
}
function clearSig(){data.signature="";sigHas=false;const c=$("#sig");sigCtx.clearRect(0,0,c.width,c.height);$("#sigph").classList.remove("hidden");markDirty();}


/* Data sent to / saved in Firebase: no empty values, no internal flags */
function cleanData(d){
  const o={};
  for(const [k,v] of Object.entries(d)){
    if(k.startsWith("_")||k==="certify_agree") continue;
    if(v===""||v===false||v==null) continue;
    o[k]=typeof v==="string"?v.slice(0,k==="signature"?150000:2000):v;
  }
  return o;
}
function patientName(d){return [d.client_last_name,d.client_first_name].filter(Boolean).join(", ");}
