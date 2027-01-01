#!/usr/bin/env node
"use strict";
// Route HTML regression using the real viewDay/prokHtml and authorized
// same-date service fixture; no network or repository mutation.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const app=read("js/app.js");
new vm.Script(app);
const ctx={};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(read("js/lexime.js"),ctx);
const Lexime=ctx.Lexime, doc=JSON.parse(read("data/sherbesa-ditore-2027-01-01.json")).lit;
const snippet=(a,b)=>{const start=app.indexOf(a); assert(start>=0,a);const end=app.indexOf(b,start);assert(end>start,b);return app.slice(start,end);};
const helper=snippet("  function datedApostlePre(","  async function viewDay(");
const prok=snippet("  function prokLine(","  // faqja «Paravargjet e Apostullit»");
const day=snippet("  async function viewDay(","  /* =====================================================================\n     BIBLA E PLOTË");
const index=JSON.parse(read("data/sherbesa-ditore.json"));
const rd={book:"Kolosianëve",verses:[8,9,10,11,12].map(v=>({c:2,v,t:"READ_"+v}))};
const expected=doc.blocks.find(b=>b.kind==="verse"&&b.role==="Paravargu").text,
  expectedV=doc.blocks[doc.blocks.findIndex(b=>b.kind==="verse"&&b.role==="Paravargu")+2].text;
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
async function render({reading=rd,service=doc,dateKey="2027-1-1",lx=null,hasIndex=true,staleRoute=null}={}) {
  let loads=0, navHandle;
  class DateFixture extends Date {constructor(){super(2027,0,1,12);}}
  const mainPane={innerHTML:"",scrollTop:0,firstElementChild:{}};
  const t={key:dateKey,date:"1 janar 2027",epistle:reading};
  const deps={window:ctx,Lexime,Date:DateFixture,Today:{data:t,niceDisplay:()=>reading.book+" 2:8–12",load:async()=>t},
    dkey:d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join("-"),
    datedServiceValid:d=>!!d&&Array.isArray(d.blocks)&&typeof d.data==="string",datedServiceIndexValid:()=>true,
    datedServiceData:async()=>{
      if(staleRoute){navHandle.navigate("#/kreu");mainPane.innerHTML="NEW_PAGE";if(staleRoute==="away-back")navHandle.navigate("#/dita/apostulli");}
      return hasIndex?index:{};
    },
    datedService:async()=>{loads++;return service?{doc:service}:null;},
    tipikonReadings:async()=>lx,decemberTypikonDay:()=>false,mainPane,navigator:{onLine:true},location:{hash:"#/dita/apostulli"},
    setNav(){},setMode(){},enter(){},esc,icon:()=>"",capFirst:s=>s.charAt(0).toUpperCase()+s.slice(1),
    ntCode:()=>"",passageHtml:verses=>verses.map(v=>"<p>"+esc(v.t)+"</p>").join(""),
    "$$":()=>[],"$":()=>({isConnected:false}),svcElMount(){},officialVerses:async()=>{},sdElMark(){},ngaHtml:()=>""};
  const factory=new Function(...Object.keys(deps),"let boNav=0;\n"+helper+prok+day+"\nreturn {viewDay,navigate(hash){location.hash=hash;boNav++;}};");
  navHandle=factory(...Object.values(deps));await navHandle.viewDay("apostulli");
  return {html:mainPane.innerHTML,loads};
}
(async()=>{
  const baseline=JSON.stringify(doc);
  const yes=await render();
  assert.equal((yes.html.match(/class="prokimen"/g)||[]).length,1);
  assert(yes.html.includes(esc(expected)));assert(yes.html.includes(esc(expectedV)));
  assert(yes.html.includes("Vargu:"));assert(yes.html.includes("Psalmi 48"));
  assert.equal((yes.html.match(/READ_\d+/g)||[]).length,5);
  assert(yes.html.indexOf(esc(expected))<yes.html.indexOf("READ_8"));
  for(const options of [
    {reading:{...rd,book:"Romakëve"}},{reading:{...rd,verses:rd.verses.slice(1)}},
    {reading:{...rd,verses:rd.verses.filter(v=>v.v!==10)}},
    {service:null},{service:{...doc,data:"2027-01-02"}},{dateKey:"2026-12-31"},{hasIndex:false},
  ]){const r=await render(options);assert(!r.html.includes('class="prokimen"'));assert(r.html.includes("READ_"));}
  for(const staleRoute of ["away","away-back"]){const stale=await render({staleRoute});assert.equal(stale.html,"NEW_PAGE");}
  const existing=await render({lx:{title:"Fixture",apostle:[{ref:"Kol. 2:8-12",desc:"i datës",item:{ref:"Kol. 2:8-12",v:["READ_8"]},pre:["Paravargu.","EXISTING.","Varg: EXISTING_V."]}]}});
  assert.equal(existing.loads,0);assert.equal((existing.html.match(/class="prokimen"/g)||[]).length,1);assert(existing.html.includes("EXISTING_V."));
  assert.equal(JSON.stringify(doc),baseline);
  console.log("PASS: exact same-date local pair appears once before unchanged reading; mismatches, missing date, stale cache and existing Tipikon readings do not add fallback. Stale route and away/back do not overwrite another page. Liturgy fixture unchanged.");
})().catch(e=>{console.error(e);process.exitCode=1;});
