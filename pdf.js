/* MSS intake form: builds the filled intake sheet as a real PDF (no libraries).
   Same layout as the printout: page images + Helvetica text at the FIELDS positions. */
const HELV_W = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500]; // Helvetica widths (1/1000 em) for WinAnsi codes 32..255
const WIN = {0x20AC:0x80,0x201A:0x82,0x0192:0x83,0x201E:0x84,0x2026:0x85,0x2020:0x86,0x2021:0x87,0x02C6:0x88,0x2030:0x89,0x0160:0x8A,0x2039:0x8B,0x0152:0x8C,0x017D:0x8E,
  0x2018:0x91,0x2019:0x92,0x201C:0x93,0x201D:0x94,0x2022:0x95,0x2013:0x96,0x2014:0x97,0x02DC:0x98,0x2122:0x99,0x0161:0x9A,0x203A:0x9B,0x0153:0x9C,0x017E:0x9E,0x0178:0x9F};
function winCodes(s){
  const out=[];
  for(const ch of String(s).normalize("NFC")){
    let c=ch.codePointAt(0);
    if(c===0x20B1){out.push(80);continue;}            // peso sign -> P
    if(c===10||c===13||c===9) c=32;
    if(WIN[c]) c=WIN[c]; else if(c>255||(c>=0x80&&c<=0x9F)||c<32) c=63; // '?'
    out.push(c);
  }
  return out;
}
const textW=(codes,fs)=>codes.reduce((a,c)=>a+(HELV_W[c-32]||556),0)*fs/1000;
function pdfStr(codes){ // literal string with escapes, as a binary JS string
  let s="(";
  for(const c of codes){ if(c===40||c===41||c===92) s+="\\"+String.fromCharCode(c); else s+=String.fromCharCode(c); }
  return s+")";
}
const n2=v=>(Math.round(v*100)/100).toString();

async function imageToJpeg(src, maxW){
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
  const sc=maxW?Math.min(1,maxW/img.naturalWidth):1;
  const c=document.createElement("canvas");c.width=Math.round(img.naturalWidth*sc);c.height=Math.round(img.naturalHeight*sc);
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
  const url=c.toDataURL("image/jpeg",0.82);const bin=atob(url.split(",")[1]);
  const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  return {bytes,w:c.width,h:c.height};
}

function pageOps(pageIndex, sig){
  const H=792, ops=["q 612 0 0 792 0 0 cm /Bg Do Q"];
  if(sig&&pageIndex===1){ // signature (drawn under the text): left 62, top 266, 190 x 36, fit inside, bottom-centred
    const bw=190,bh=36,s=Math.min(bw/sig.w,bh/sig.h),w=sig.w*s,h=sig.h*s;
    ops.push(`q ${n2(w)} 0 0 ${n2(h)} ${n2(62+(bw-w)/2)} ${n2(H-(266+bh))} cm /Sig Do Q`);
  }
  ops.push("0 g");
  for(const f of FIELDS){
    if(f.p!==pageIndex) continue;
    if(f.t==="c"){
      if(!data[f.n]) continue;
      const lw=1.3*f.w/10, x0=f.x+f.w*0.15, x1=f.x+f.w*0.85, y0=H-(f.y+f.h*0.15), y1=H-(f.y+f.h*0.85);
      ops.push(`${n2(lw)} w 1 J 0 G ${n2(x0)} ${n2(y0)} m ${n2(x1)} ${n2(y1)} l S ${n2(x1)} ${n2(y0)} m ${n2(x0)} ${n2(y1)} l S`);
      continue;
    }
    const v=printVal(f.n); if(!v) continue;
    let fs=f.fs||9;
    if(f.m){ // wrapped text, shrink until it fits the box
      let lines;
      for(;;){
        const words=winCodes(v).reduce((a,c)=>{if(c===32){a.push([]);}else a[a.length-1].push(c);return a;},[[]]);
        lines=[];let cur=[];
        for(const w of words){const t=cur.length?cur.concat([32],w):w; if(textW(t,fs)<=f.w-2||!cur.length)cur=t; else {lines.push(cur);cur=w;}}
        if(cur.length)lines.push(cur);
        if(lines.length*fs*1.15<=f.h-1||fs<=5)break; fs-=0.25;
      }
      lines.forEach((ln,i)=>ops.push(`BT /F1 ${n2(fs)} Tf ${n2(f.x+1)} ${n2(H-(f.y+1+fs*0.93+i*fs*1.15))} Td ${pdfStr(ln)} Tj ET`));
    } else {
      const codes=winCodes(v);
      while(textW(codes,fs)>f.w-2&&fs>4.5) fs-=0.25;
      ops.push(`BT /F1 ${n2(fs)} Tf ${n2(f.x+1)} ${n2(H-(f.y+f.h-0.6-fs*0.21))} Td ${pdfStr(codes)} Tj ET`);
    }
  }
  return ops.join("\n");
}

async function buildPdf(){
  const enc=new TextEncoder(), parts=[], offs=[]; let len=0;
  const put=x=>{const b=typeof x==="string"?enc.encode(x):x;parts.push(b);len+=b.length;};
  const putBin=s=>{const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)&255;parts.push(b);len+=b.length;};
  const obj=(id,fn)=>{offs[id]=len;put(`${id} 0 obj\n`);fn();put("\nendobj\n");};
  const bgs=[await imageToJpeg(BG[0]),await imageToJpeg(BG[1])];
  const sig=data.signature?await imageToJpeg(data.signature,600):null;
  // ids: 1 catalog, 2 pages, 3 font, 4-5 bg images, 6 sig, 7-8 contents, 9-10 page objects
  put("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1,()=>put("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2,()=>put("<< /Type /Pages /Kids [9 0 R 10 0 R] /Count 2 >>"));
  obj(3,()=>put("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"));
  const img=(id,im)=>obj(id,()=>{put(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`);put(im.bytes);put("\nendstream");});
  img(4,bgs[0]); img(5,bgs[1]);
  if(sig) img(6,sig); else obj(6,()=>put("null"));
  [0,1].forEach(p=>{const s=pageOps(p,sig);obj(7+p,()=>{put(`<< /Length ${s.length} >>\nstream\n`);putBin(s);put("\nendstream");});});
  [0,1].forEach(p=>obj(9+p,()=>put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${7+p} 0 R /Resources << /Font << /F1 3 0 R >> /XObject << /Bg ${4+p} 0 R${sig&&p===1?" /Sig 6 0 R":""} >> >> >>`)));
  const xref=len;
  put("xref\n0 11\n0000000000 65535 f \n"+offs.slice(1,11).map(o=>String(o).padStart(10,"0")+" 00000 n \n").join(""));
  put(`trailer\n<< /Size 11 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts,{type:"application/pdf"});
}
function pdfFileName(ref){
  const nm=[data.client_last_name,data.client_first_name].filter(Boolean).join(", ").replace(/[\\/:*?"<>|#%&{}$!'@+`=]/g,"").trim()||"Patient";
  return `Intake - ${nm} - ${data.date_of_intake||today()}${ref?" - Ref "+ref:""}.pdf`;
}
