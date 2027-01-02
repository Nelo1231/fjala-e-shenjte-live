#!/usr/bin/env node
/* Audit i çifteve Paravargu/Vargu në entry point Lexime.forDate.
   Vetëm strukturë dhe përputhje referencesh; prania nuk dëshmon
   se përzgjedhja liturgjike është e saktë (duhen Tipikoja/GOARCH).
   Përdorimi: node tools/audit_apostulli_paravargu.cjs --year 2027
   Opsionale: --repo PATH --tipikoja PATH (js/json) --strict
   Në CI: data/tipikoja.js duhet të ketë year:2027 dhe 365 data;
   --strict kthen 1 për datë, parse ose çift që mungon.
*/
"use strict";
const fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");
const args=process.argv.slice(2);
const opt=(name,fallback)=>{const i=args.indexOf(name); return i>=0?args[i+1]:fallback};
const repo=path.resolve(opt("--repo",process.cwd()));
const year=Number(opt("--year",new Date().getFullYear()));
if(!Number.isInteger(year)||year<1900||year>2200) throw Error("Viti nuk është i vlefshëm");
const resolve=p=>path.isAbsolute(p)?p:path.resolve(repo,p);
const read=p=>fs.readFileSync(resolve(p),"utf8");
const tipPath=opt("--tipikoja","data/tipikoja.js");
const ctx={};ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
for(const p of ["data/apostulli.js","data/ungjilli.js","js/lexime.js"])vm.runInContext(read(p),ctx,{filename:p});
let tp;
if(/\.json$/i.test(tipPath))tp=JSON.parse(read(tipPath));
else {vm.runInContext(read(tipPath),ctx,{filename:tipPath});tp=ctx.FS_DATA.tipikoja;}
const ap=ctx.FS_DATA.apostulli, ug=ctx.FS_DATA.ungjilli, L=ctx.Lexime;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const normalize=s=>String(s||"").normalize("NFC").trim().replace(/\s+/g," ");
const isReading=s=>/\bAPOSTULL(?:I|IT|IN)?\b/.test(s);
// Identifikim i burimit: mos numëro Orët/Ajazmën si lexime Liturgjie.
// Në vigjilje, Liturgjia mund të jetë nën Mbrëmësoren; kreu «E SHËN VASILIT TË MADH» vazhdon kreun liturgjik.
function sourceAudit(entry) {
  const B=entry.blocks||[], firstLit=B.findIndex(b=>b.t==="h"&&/liturgji/i.test(b.x));
  const rows=[];let current="",inLit=false,seenLit=false;
  // Recognize the explicit biblical chapter/verse citation independently
  // of whether the source has parentheses or a dash before it.
  const marker=/\b(APOSTULL(?:I|IT|IN)?|UNGJILL(?:I|IT|IN)?)\b/g;
  for(let i=0;i<B.length;i++){
    const b=B[i];
    if(b.t==="h"){
      const newHeading=normalize(b.x);
      if(i===firstLit||/liturgji/i.test(newHeading)){inLit=true;seenLit=true;}
      else if(inLit&&/^E SHËN VASILIT TË MADH$/i.test(newHeading)){ /* continuation */ }
      else inLit=false;
      current=newHeading;continue;
    }
    if(b.t==="saints"||b.t==="fast")continue;
    const line=String(b.x||""), ms=[...line.matchAll(marker)];
    for(let k=0;k<ms.length;k++){
      const m=ms[k], kind=m[1].startsWith("APOST")?"apostle":"gospel";
      const tail=line.slice(m.index+m[0].length,ms[k+1]?.index??line.length);
      const scope=/^\s*(?:i|e)?\s*(?:m[ëe]ngjesor|s[ëe] m[ëe]ngjesores)/i.test(tail)?"matins":
        /\b(?:ora|orët|oreve|orëve|ajazëm|ujit|pasdark)/i.test(current)?"other_hours_or_water":
        inLit?"lit":!seenLit&&/mbr[ëe]m[ëe]sore/i.test(current)?"vespers_possibly_liturgy":"other_or_unspecified";
      // Scope ends at the first closing bracket, or sentence where no
      // bracket exists. Preserve malformed syntax; never repair it here.
      const citations=[...tail.matchAll(/(?:^|[\s(–—-])((?:[1-3]\s*)?[\p{L}]{1,8}\.?\s*:?\s*\d+\s*:[\d\s:.,;–—-]*(?:(?:dhe|e)\s*\d+:\d+[\d\s:.,;–—-]*)?)/gu)]
        .map(x=>normalize(x[1]).replace(/[.,;\s]+$/,""))
        .filter(x=>{const p=L.parseRef(x,kind==="gospel");return p&&(["MAT","MRK","LUK","JHN"].includes(p.book)===(kind==="gospel"));});
      const single=kind==="apostle"?[...tail.matchAll(/(?:^|[\s(–—-])((?:[1-3]\s*)?[\p{L}]{1,8}\.?\s+\d+\s*[-–]\s*\d+)(?=\s*(?:[.)]|$))/gu)].map(x=>normalize(x[1])).find(x=>["PHM","2JN","3JN","JUD"].includes(L.parseRef(x,false)?.book)):null;
      const reference=citations[0]||single||null;
      rows.push({block:i,kind,scope,heading:current,reference,syntax:reference?spanSignature(reference,L.parseRef(reference,kind==="gospel")?.book).state:"implicit_or_unresolved_reference"});
    }
  }
  return rows;
}
// Compare numeric coverage endpoints without treating harmless differences
// in cross-chapter notation as a mismatch. Internal segment differences
// are still reviewable; chapter length is not assumed.
function spanSignature(value,book) {
 const t=String(value||"");
 const s=t.match(/\d+\s*:/),single=!s&&["PHM","2JN","3JN","JUD"].includes(book)?t.match(/(\d+\s*[-–]\s*\d+)\s*$/):null;
 if(!s&&!single)return {state:"unavailable"};
 const body=(s?t.slice(s.index):"1:"+single[1]).trim().replace(/[–—]/g,"-").replace(/\s+(?:dhe|e)\s+/g,",").replace(/\s/g,"").replace(/[.,;]+$/,"");
 let ch=null;const segments=[];
 for(const piece of body.split(/[,;]/)){
   const m=/^(?:(\d+):)?(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(piece);
   if(!m)return {state:"malformed",body};
   ch=m[1]?Number(m[1]):ch;if(ch===null)return {state:"malformed",body};
   const endChapter=m[3]?Number(m[3]):ch;
   const start=[ch,Number(m[2])],end=[endChapter,Number(m[4]||m[2])];
   if(end[0]<start[0]||(end[0]===start[0]&&end[1]<start[1]))return {state:"malformed",body};
   segments.push({start,end});ch=endChapter;
 }
 return {state:"parsed",start:segments[0].start,end:segments.at(-1).end,segments};
}
function spanComparison(a,b,book){
 const x=spanSignature(a,book),y=spanSignature(b,book);
 if(x.state!=="parsed"||y.state!=="parsed")return {state:x.state==="malformed"||y.state==="malformed"?"hold_malformed_ref":"unavailable",tipikon:x,local:y};
 const eq=(p,q)=>JSON.stringify(p)===JSON.stringify(q);
 return {state:!eq(x.start,y.start)||!eq(x.end,y.end)?"hold_endpoint_mismatch":!eq(x.segments,y.segments)?"review_segment_notation_or_gap":"same_span",tipikon:x,local:y};
}
function gospelSyntax(ref){
 const parts=String(ref||"").split(/[,;]\s*(?=(?:[1-3]\s*)?[\p{L}]{1,8}\.?\s*:?\s*\d+\s*:)/u);
 if(parts.length>1)return parts.every(x=>spanSignature(x).state==="parsed")?"review_composite_reference":"malformed";
 return spanSignature(ref).state;
}
function pairState(pre){
  if(!Array.isArray(pre)||!pre.length)return "missing_pair";
  if(pre.length<3||!normalize(pre[0]).match(/^Paravarg/i)||!normalize(pre[1])||!/^Varg(?:u|jet)?\s*:\s*\S/i.test(normalize(pre[2])))return "incomplete_pair";
  return "pair_present_not_semantically_certified";
}
const counts={calendarDays:0,tipikonDates:0,missingTipikonDates:0,daysWithoutParsedApostle:0,daysWithoutExplicitApostle:0,daysWithSourceLabelUnparsed:0,daysWithAdditionalSourceReadings:0,daysWithPossibleHoursOrWaterReadings:0,parsedApostles:0,pairsPresent:0,pairsMissing:0,pairsIncomplete:0,parsedReferencesMissing:0,itemsMissing:0,sourceLitReferencesUnmatched:0,exceptions:0};
const days=[];
for(let d=new Date(year,0,1,12);d.getFullYear()===year;d.setDate(d.getDate()+1)){
  const date=iso(d);counts.calendarDays++;
  const e=L.entryOf(tp,d);if(!e){counts.missingTipikonDates++;days.push({date,status:"missing_tipikon_date"});continue;}
  counts.tipikonDates++;
  const source=sourceAudit(e); const sourceA=source.filter(s=>s.kind==="apostle");
  if(!sourceA.length)counts.daysWithoutExplicitApostle++;
  if(sourceA.some(s=>!s.reference))counts.daysWithSourceLabelUnparsed++;
  if(sourceA.length>1)counts.daysWithAdditionalSourceReadings++;
  if(source.some(s=>s.scope==="other_hours_or_water"))counts.daysWithPossibleHoursOrWaterReadings++;
  let r;
  try{r=L.forDate(d,tp,ap,ug)}catch(err){counts.exceptions++;days.push({date,status:"exception",error:String(err.message),source});continue;}
  const readings=(r?.apostle||[]).map(a=>{
    const state=pairState(a.pre);counts.parsedApostles++;
    if(state==="missing_pair")counts.pairsMissing++;else if(state==="incomplete_pair")counts.pairsIncomplete++;else counts.pairsPresent++;
    if(!L.parseRef(a.ref,false))counts.parsedReferencesMissing++;
    if(!a.item?.v?.length)counts.itemsMissing++;
    return {desc:a.desc,ref:a.ref,book:a.book,sourceTitle:a.item?.title||null,sourceRef:a.item?.ref||null,pre:a.pre||null,pairState:state,span:spanComparison(a.ref,a.item?.ref,a.book)};
  });
  if(!readings.length)counts.daysWithoutParsedApostle++;
  // Multiset: çdo lexim i dytë në Liturgji duhet të përfshihet, jo vetëm një ref unik.
  const refKey=s=>normalize(s).replace(/\s/g,"").replace(/[–—]/g,"-");
  const remaining=readings.map(r=>refKey(r.ref));
  const unmatched=sourceA.filter(s=>s.scope==="lit"&&s.reference).filter(s=>{
    const i=remaining.indexOf(refKey(s.reference));if(i<0)return true;remaining.splice(i,1);return false;
  });
  counts.sourceLitReferencesUnmatched+=unmatched.length;
  const status=readings.length?readings.some(r=>r.pairState!=="pair_present_not_semantically_certified")?"pair_problem":"readings_present_not_semantically_certified":sourceA.some(s=>s.scope==="lit")?"explicit_liturgy_apostle_not_parsed":sourceA.length?"other_or_unspecified_readings_review":"no_explicit_apostle_not_necessarily_error";
  days.push({date,status,source,readings,gospel:(r?.gospel||[]).map(g=>({ref:g.ref,sourceTitle:g.item?.title||null,sourceRef:g.item?.ref||null,syntax:gospelSyntax(g.ref)})),unmatchedLitReferences:unmatched});
}
const malformed=days.flatMap(d=>(d.readings||[]).filter(r=>r.span.state==="hold_malformed_ref").map(r=>({date:d.date,ref:r.ref,local:r.sourceRef}))).concat(days.flatMap(d=>(d.gospel||[]).filter(g=>g.syntax==="malformed").map(g=>({date:d.date,ref:g.ref}))));
const endpointMismatches=days.flatMap(d=>(d.readings||[]).filter(r=>r.span.state==="hold_endpoint_mismatch").map(r=>({date:d.date,ref:r.ref,local:r.sourceRef})));
const sourceMalformed=days.flatMap(d=>(d.source||[]).filter(s=>s.syntax==="malformed").map(s=>({date:d.date,kind:s.kind,scope:s.scope,ref:s.reference})));
const issueCount=counts.missingTipikonDates+counts.pairsMissing+counts.pairsIncomplete+counts.parsedReferencesMissing+counts.sourceLitReferencesUnmatched+counts.exceptions+counts.itemsMissing+malformed.length+sourceMalformed.length+endpointMismatches.length;
// Gjurmët e pakrahasuara me GOARCH/Tipikonë nuk shënohen kurrë si certified.
const report={year,tipikonTitle:tp.title,tipikonYear:tp.year??null,scope:"Prania e çifteve dhe parsimi i referencave në Lexime.forDate. Orët/ajazma dhe ditët pa referencë të shprehur mbahen për shqyrtim, jo gabim automatik. Përzgjedhja e saktë liturgjike kërkon krahasim me burimin.",counts,issueCount,malformed,sourceMalformed,endpointMismatches,days};
console.log(JSON.stringify(report,null,2));
if(args.includes("--strict")&&issueCount>0)process.exitCode=1;
