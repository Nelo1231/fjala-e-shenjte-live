/* Fjala e Shenjtë · Atlas i lëvizjes IX — motori burimor (motion · renderer · actions · integration), i kopjuar nga paketa e 100 grafikave.
   Përshtatja: FjalaMotion eksporton edhe format (surface, ring, neck) dhe ndihmësit, që shtresat e aplikacionit të përdorin të njëjtën lëvizje. */
/* Fjala e Shenjtë • independent fluid studies. Coordinates are CSS pixels in a responsive viewBox. */
(function(root){
'use strict';
const F = [
 ['Unaza që mbyllet','0–5,75 s','Boshllëku i pikës ngushtohet. Masa mbyllet dhe zgjatet në një kapsulë.'],
 ['Gjiri i fotografisë','6–13,75 s','Dy shpatulla të lëmuara tërheqin anën e imazhit. Në hapësirën e liruar formohet një kontroll.'],
 ['Nga boshti te fjala','14–17,5 s','Bërthama vertikale zgjerohet horizontalisht. Kontrolli vendoset në zgavrën anësore.'],
 ['Paneli nga skaji','19–23,5 s','Skaji i poshtëm i sipërfaqes ngrihet dhe zbulon panelin. Titulli del pasi hapet vend.'],
 ['Kontur në dritë','24–29,5 s','Konturi mbetet i tejdukshëm ndërsa materiali i ndriçuar e përshkon nga njëri skaj.'],
 ['Degëzimi i radhës','29,25–35 s','Nga rreshti kryesor formohen degë me madhësi të ndryshme. Lidhja hollohet pranë ndarjes.'],
 ['Hapësirë mes rreshtave','35–38,5 s','Rreshtat largohen me hapjen e një vendi të ri. Konturi dhe pastaj përmbajtja zënë atë vend.'],
 ['Atmosferë nga imazhi','38,5–43,5 s','Fusha e ngjyrës rritet bashkë me sipërfaqen e imazhit. Informacioni ulet mbi material lokal.'],
 ['Kontrolle përreth','43,75–49 s','Sipërfaqja kryesore ruan qendrën. Kontrollet ndahen në hapësirat e lira përreth saj.'],
 ['Kthimi në rresht','49–57,25 s','Kontrollet tërhiqen të parat. Imazhi kontraktohet, ndërsa drita e ambientit zbehet.'],
 ['Nga dritarja te mjedisi','58–78 s','Përbërja përshtatet me hapësirën. Në ekran të gjerë njësitë shfaqen krah për krah.']
];
const compatible={gallery:[8,9,7],image:[1,3,7,8,9,10],calendar:[4,5,6,10],book:[0,2,4,5,6,8,10],reader:[2,3,4,6],article:[3,4,6,10],media:[2,5,8,9,10],prayer:[0,2,4],utility:[0,2,5,10]};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
function smooth(x,a=0,b=1){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
const num=x=>+x.toFixed(2), box=(x,y,w,h)=>({x,y,w:Math.max(.02,w),h:Math.max(.02,h)});
function between(a,b,t){return box(mix(a.x,b.x,t),mix(a.y,b.y,t),mix(a.w,b.w,t),mix(a.h,b.h,t))}
const center=b=>[b.x+b.w/2,b.y+b.h/2];
function seed(x,y,s=3){return box(x-s/2,y-s/2,s,s)}
function lines(s,max,measure,size=18){const out=[];let line='';
 for(const word of s.split(/\s+/)){if(!word)continue;
 if(line&&measure(line+' '+word,size)>max){out.push(line);line=''}
 if(measure(word,size)>max){for(const ch of word){if(line&&measure(line+ch,size)>max){out.push(line);line=''}line+=ch}}
 else line+=(line?' ':'')+word;
 }if(line)out.push(line);return out}
const font=(n)=>n+'px Georgia, serif';
// The atlas samples compatible families for inspection. A mounted surface chooses from the live intent.
function familyFor(e,keys,width,intent,hasPeers){
 const weight=new Array(F.length).fill(0);
 const prefer=(i,n)=>{weight[i]+=n};
 const image=Boolean(e.art),sequence=['book','calendar','reader','article'].includes(e.kind);
 if(image){prefer(7,4);prefer(8,hasPeers?3:0)}else if(sequence){prefer(4,3);prefer(6,hasPeers?2:0)}else prefer(2,3);
 if(width>525&&hasPeers)prefer(10,4);
 if(intent==='insert'&&hasPeers)prefer(6,15);
 if(intent==='related'&&hasPeers)prefer(image?8:5,14);
 if(intent==='inspect')prefer(image?1:3,13);
 if(intent==='restore')prefer(9,15);
 if(intent==='expand')prefer(image?7:2,10);
 if(intent==='materialize')prefer(4,12);
 if(intent==='focus')prefer(image?8:0,11);
 const extra=intent==='insert'&&hasPeers?[6]:intent==='inspect'?[image&&e.kind!=='gallery'?1:3]:intent==='restore'?[9]:[];
 const pool=Array.from(new Set(keys.concat(extra))).filter(i=>e.kind!=='gallery'||![1,3].includes(i));
 return pool.reduce((a,b)=>weight[a]>=weight[b]?a:b);
}
function createScene(entity,all,width,measure,options={}){
 const W=clamp(width,260,800), H=W<450?466:480, id=entity.id;
 const privateItem=['#/rrefimi','#/shenimet'].includes(entity.route)||['Rrëfimi','Shënimet','Ditari i Kungimit','Diptikët'].includes(entity.title);
 const title=entity.art?entity.detail:entity.title;
 const keys=compatible[entity.kind]||[4,6], same=all.filter(e=>e.kind===entity.kind);
 const ix=Math.max(0,same.findIndex(e=>e.id===id));
 let family=keys[ix%keys.length];
 if(entity.kind==='image'&&ix===0)family=1;
 const tWidth=measure(title,20), content=entity.detail||entity.module;
 const siblings=privateItem?[]:all.filter(e=>e.id!==id&&e.title!==entity.title&&e.module===entity.module&&e.kind===entity.kind);
 siblings.sort((a,b)=>Number(b.detail===entity.detail)-Number(a.detail===entity.detail)||Math.abs(all.indexOf(entity)-all.indexOf(a))-Math.abs(all.indexOf(entity)-all.indexOf(b)));
 const peers=siblings.filter((s,i,a)=>a.findIndex(q=>s.art?q.original===s.original:q.title===s.title)===i).slice(0,3);
 if(!options.study)family=familyFor(entity,keys,W,options.intent,peers.length>0);
 if(!peers.length&&[5,6,8,10].includes(family))family=4;
 const inset=clamp(W*.09,22,67), usable=W-2*inset;
 const wanted=clamp(0.6+tWidth/1450+(entity.art?.09:0),.62,1);
 let best=null,validCandidates=0;
 // Width and alignment search. Only reachable, text-fitting destinations enter the pool.
 for(let i=0;i<25;i++)for(const alignment of [.20,.38,.50,.62,.80]){
  const w=usable*(.57+i*.43/24), face=entity.art?20:clamp(19+W/140,20,25);
  const textRows=lines(title,w-30,measure,face), lineH=face*1.12;
  const capH=clamp(54+textRows.length*lineH+12*Math.min(2,tWidth/w),69,215);
  if(w<104||capH<textRows.length*lineH+18)continue;
  validCandidates++;
  const ratio=entity.intrinsic?entity.intrinsic[0]/entity.intrinsic[1]:1.8;
  const artH=clamp(w/ratio,118,225);
  const h=entity.art?artH:capH;
  const x=inset+(usable-w)*alignment;
  const targetA=options.side==='left'?.8:options.side==='right'?.2:clamp(.5+(measure(content,12)%59-29)/150,.24,.76);
  const score=1-Math.abs(w/usable-wanted)*1.55-Math.abs(alignment-targetA)*.20-Math.max(0,textRows.length-2)*.12;
  const v={w,h,x,score,face,lineH,textRows,capH,artH};if(!best||score>best.score)best=v;
 }
 const a=best||{w:usable,h:90,x:inset,face:18,lineH:22,textRows:lines(title,usable-28,measure),capH:90,artH:130};
 const outward=options.side==='left'?-1:options.side==='right'?1:(a.x+a.w/2<=W/2?1:-1);
 const warm=['#BC563E','#E1A570','#EED7AD'], violet=['#676396','#A898C3','#D9C7D7'], leaf=['#396859','#88A687','#C8C8A0'], gold=['#A26834','#DCA56C','#ECE0C2'];
 const palette=entity.art?(entity.field||[entity.palette,entity.palette,'#CBBFAD']):({calendar:warm,book:gold,reader:leaf,media:violet,utility:leaf,prayer:violet,article:warm}[entity.kind]||warm);
 const anchor=clamp(.39+.16*tWidth/(tWidth+80)+.07*measure(content,14)/(measure(content,14)+80),.37,.65);
 return {entity,peers,title,validCandidates,family,F:F[family],W,H,a,measure,outward,palette,anchor,art:entity.art,privateItem};
}
// Four tangent-continuous edges, each with an optional signed inward pocket.
function surface(b,rad,edge=-1,depth=0,pos=.5,span=.30){
 const {x,y,w,h}=b,r=clamp(rad,.005,Math.min(w,h)*.499);
 const pts=[[x+r,y],[x+w-r,y],[x+w,y+r],[x+w,y+h-r],[x+w-r,y+h],[x+r,y+h],[x,y+h-r],[x,y+r]];
 const corners=[[x+w,y],[x+w,y+h],[x,y+h],[x,y]];
 const normals=[[0,1],[-1,0],[0,-1],[1,0]];
 const pair=v=>v.map(num).join(' ');let d='M'+pair(pts[0]);
 for(let i=0;i<4;i++){
  const u=pts[2*i],v=pts[2*i+1],n=normals[i],depthI=i===edge?depth:0;
  const p=clamp(pos,.24,.76),s=Math.min(span,p,1-p),q=(t,h=0)=>pair([mix(u[0],v[0],t)+n[0]*h,mix(u[1],v[1],t)+n[1]*h]);
  if(i===edge)d+=' L'+q(p-s)+' C'+q(p-.58*s)+' '+q(p-.65*s,depthI)+' '+q(p-.28*s,depthI)+' L'+q(p+.28*s,depthI)+' C'+q(p+.65*s,depthI)+' '+q(p+.58*s)+' '+q(p+s);
  d+=' L'+pair(v)+' Q'+pair(corners[i])+' '+pair(pts[(2*i+2)%8]);
 }return d+'Z';
}
function ring(b,opening,drop,straight=0){const [x,y]=center(b),rx=b.w*.5,ry=b.h*.5,k=.5523;
 function oval(a,c,tip){return 'M'+[x,y-c].map(num)+' C'+[x+k*a*tip,y-c,x+a,y-k*c,x+a,y].map(num)+' C'+[x+a,y+k*c,x+k*a,y+c,x,y+c].map(num)+' C'+[x-k*a,y+c,x-a,y+k*c,x-a,y].map(num)+' C'+[x-a,y-k*c,x-k*a*tip,y-c,x,y-c].map(num)+'Z'}
 const shelf=Math.max(0,rx-ry)*straight,curveX=rx-shelf;
 const P=(...v)=>v.map(num).join(' ');
 const outer='M'+P(x-shelf,y-ry)+' L'+P(x+shelf,y-ry)+' C'+P(x+shelf+k*curveX*(1-drop*.81),y-ry,x+rx,y-k*ry,x+rx,y)+' C'+P(x+rx,y+k*ry,x+shelf+k*curveX,y+ry,x+shelf,y+ry)+' L'+P(x-shelf,y+ry)+' C'+P(x-shelf-k*curveX,y+ry,x-rx,y+k*ry,x-rx,y)+' C'+P(x-rx,y-k*ry,x-shelf-k*curveX*(1-drop*.81),y-ry,x-shelf,y-ry)+'Z';
 return outer+' '+oval(Math.max(.01,rx*opening),Math.max(.01,ry*opening),1-drop*.81);
}
function neck(p,q,r,phase){
 const dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
 const at=(t,z)=>[num(p[0]+dx*t+nx*z),num(p[1]+dy*t+ny*z)].join(' ');
 const mid=r*(1-.92*smooth(phase,.1,.8));return 'M'+at(0,r)+' C'+at(.33,r)+' '+at(.30,mid)+' '+at(.5,mid)+' S'+at(.7,r)+' '+at(1,r)+' L'+at(1,-r)+' C'+at(.7,-r)+' '+at(.70,-mid)+' '+at(.5,-mid)+' S'+at(.33,-r)+' '+at(0,-r)+'Z';
}
function geometry(s,p){
 const {W,H,a,entity:e,family:f,anchor,peers}=s; p=clamp(p);
 const t=f===9?1-p:p, k=smooth(t), inset=clamp(W*.08,18,50), mid=H*.5, cx=W*.5;
 const g=[],add=(type,key,attrs,txt)=>g.push({type,key,attrs,txt});
 const path=(key,d,fill,alpha=1,extra={})=>add('path',key,{d,fill,opacity:num(clamp(alpha)),...extra});
 const capsule=(key,b,fill,alpha,rad,edge,depth,pos)=>path(key,surface(b,rad===undefined?b.h/2:rad,edge,depth,pos),fill,alpha);
 const label=(key,str,b,size,alpha,col='#212421',align='middle',serif=true)=>{
  if(!str||alpha<.001||b.h<12||b.w<25)return;
  const L=lines(str,Math.max(16,b.w-18),s.measure,size);
  const lh=size*1.09,can=b.h>=L.length*lh+3&&b.w>=25;
  L.forEach((line,i)=>add('text',key+i,{x:num(align==='start'?b.x+11:b.x+b.w/2),y:num(b.y+b.h/2+(i-(L.length-1)/2)*lh+size*.31),'font-size':num(size),'font-family':serif?'Georgia,serif':'Arial,sans-serif','text-anchor':align,fill:col,opacity:num(can?alpha:0)},line));
 };
 const white='url(#porcelain)',glass='url(#glass)',dark='url(#ink)',gold='url(#metal)';
 const rim={stroke:'#fff','stroke-opacity':'.54','stroke-width':1,'vector-effect':'non-scaling-stroke'};
 const plate=(key,b,material,progress,rad=20,edge=-1,d=0,pos=.5)=>{
  const shape=surface(b,rad,edge,d,pos);
  path(key+'r',shape,'none',smooth(progress,0,.28),rim);
  path(key+'f',shape,material,smooth(progress,.14,.81),{mask:'url(#wash)'});
 };
 const photo=(b,shape,alpha)=>{
  if(!e.art)return;
  add('clip','pictureClip',{d:shape});
  add('image','picture',{x:num(b.x),y:num(b.y),width:num(b.w),height:num(b.h),href:e.art,preserveAspectRatio:e.kind==='gallery'?'xMidYMid meet':'xMidYMid slice',opacity:num(alpha),'clip-path':e.kind==='gallery'?'none':'url(#pictureClip)'});
 };
 function peerText(i){const q=peers[i];return q?(q.art?q.detail:q.title):''}
 const peer=(i,b,prog,material=white)=>{
  plate('c'+i,b,material,prog,Math.min(25,b.h*.49));
  const q=peers[i];if(!q)return;
  const canArt=q.art&&b.w>=69;
  if(canArt){const h=clamp(b.h-8,1,37);add('image','thumb'+i,{href:q.art,x:num(b.x+8),y:num(b.y+(b.h-h)/2),width:num(h),height:num(h),preserveAspectRatio:'xMidYMid meet',opacity:num(smooth(prog,.49,.87))})}
  const dx=canArt?clamp(b.h-8,1,37)+6:0,txtbox=box(b.x+dx,b.y,b.w-dx,b.h);
  label('childText'+i,peerText(i),txtbox,clamp(W/35,11,14),smooth(prog,.6,.94));
 };
 function heading(key,b,alpha,col='#212421'){
  const darkText=col!=='#fff',size=a.face,rows=lines(s.title,Math.max(22,b.w-18),s.measure,size),titleHeight=rows.length*size*1.09+5;
  const sub=e.detail&&e.detail!==s.title?e.detail:e.module;
  const extraRows=lines(sub,Math.max(22,b.w-22),s.measure,11);
  const showSub=extraRows.length<=3&&b.h>=titleHeight+extraRows.length*12+15;
  const subH=showSub?extraRows.length*12+7:0;
  const y=b.y+(b.h-titleHeight-subH)/2;
  label(key,s.title,box(b.x,y,b.w,titleHeight),size,alpha,col);
  if(showSub)label(key+'Detail',sub,box(b.x,y+titleHeight+1,b.w,subH),11,alpha*(darkText?.73:.8),col);
 }
 const normal=box(a.x,mid-a.h/2,a.w,a.h);
 const narrow=clamp(23+s.measure(s.title,16)*.13,27,69);
 const small=box(cx-narrow/2,mid-43,narrow,86);
 const state={light:.5,lightX:.4,lightY:.4,wash:1,flow:null,rows:[],actions:[]};
 function main(b,alpha=1){if(e.kind==='gallery'){
   const w=Math.min(b.w*.8,b.h*.85),cx=b.x+b.w/2;
   for(let i=Math.min(2,peers.length)-1;i>=0;i--){const side=i===0?-1:1,rotation=side*(10-6*k),px=cx+side*w*(.18-.07*k),py=b.y+b.h*.55;
    add('image','stack'+i,{href:peers[i].art,x:num(px-w*.34),y:num(b.y+b.h*.1),width:num(w*.68),height:num(b.h*.82),preserveAspectRatio:'xMidYMid meet',transform:'rotate('+num(rotation)+' '+num(px)+' '+num(py)+')',opacity:num(alpha)});
   }
  }
  if(e.art){const h=e.kind==='gallery'?b.h-12:b.h;photo(box(b.x+(e.kind==='gallery'?6:0),b.y+(e.kind==='gallery'?6:0),b.w-(e.kind==='gallery'?12:0),Math.max(1,h)),surface(b,18),alpha)}
 else heading('mainText',b,alpha)}
 if(f===0){
  const u=smooth(t,0,.49),v=smooth(t,.30,.90),sx=clamp(a.w*.31,50,90);
  const b=between(box(cx-sx/2,mid-54,sx,108),box(cx-11,mid-43,22,86),u);
  const dest=between(b,normal,v);
  const contour=ring(dest,.64*(1-u),1-smooth(t,.02,.25),v);
  path('jewel',contour,gold,1,{'fill-rule':'evenodd'});
  path('body',contour,dark,v,{'fill-rule':'evenodd'});
  heading('mainText',normal,smooth(v,.85,1),'#fff');
  state.light=.24+.49*Math.sin(t*Math.PI);
 }else if(f===1||f===3){
  const vertical=f===3,edge=vertical?2:(s.outward>0?1:3);
  const targetW=W-2*inset,contentSpan=s.measure(peerText(0)||e.module,14);
  const ratioH=e.art?targetW*e.intrinsic[1]/e.intrinsic[0]:0;
  const targetH=e.art?156+147*ratioH/(ratioH+165):clamp(177+a.capH*.48+Math.min(27,s.measure(s.title,12)*.07),202,287);
  const b=box(inset,mid-targetH/2,targetW,targetH),amount=vertical?clamp(63+contentSpan*.14,73,110):clamp(contentSpan+55,70,Math.min(targetW*.46,146));
  const notch=amount*smooth(t,.015,.82);
  const shape=surface(b,19,edge,notch,vertical?.5:anchor,.46);
  path('hero',shape,dark);photo(b,shape,1);
  if(!e.art){
   if(e.icon)add('image','editorialIcon',{href:e.icon+'night',x:num(b.x+b.w/2-12),y:num(b.y+20),width:24,height:24,opacity:1});
   heading('mainText',box(b.x+8,b.y+(e.icon?50:15),b.w-16,Math.max(60,b.h-145)),1,'#fff');
  }
  const lin=vertical?cx:(edge===1?b.x+b.w:b.x);
  const sideY=b.y+19+(b.h-38)*(edge===3?1-anchor:anchor);
  const origin=vertical?seed(cx,b.y+b.h):seed(lin,sideY);
  const end=vertical?box(cx-Math.min(a.w,211)/2,b.y+b.h-70,Math.min(a.w,211),63):box(edge===1?lin-amount+12:lin+2,sideY-24,amount-16,48);
  const child=between(origin,end,smooth(t,.21,.87));
  if(peers[0])state.actions.push({entity:peers[0].id,b:child,z:t});
  const title=peers.length?peerText(0):e.module;
  plate('context',child,white,smooth(t,.2,.87),vertical?20:15);
  if(!vertical&&peers[0]&&peers[0].art){
   const q=peers[0],side=clamp(child.h-8,1,34);
   add('image','contextThumb',{href:q.art,x:num(child.x+4),y:num(child.y+(child.h-side)/2),width:num(side),height:num(side),preserveAspectRatio:'xMidYMid meet',opacity:num(smooth(t,.56,.87))});
   label('contextText',title,box(child.x+side+3,child.y,child.w-side-5,child.h),11,smooth(t,.68,.94));
  }else label('contextText',title,child,clamp(W/35,11,15),smooth(t,.68,.94));
  state.light=.33+.27*k;state.lightX=edge===3?.18:.8;
 }else if(f===2){
  const h=clamp(a.capH+9,80,168),b=between(small,box(inset,mid-h/2,W-2*inset,h),k),side=s.outward>0;
  const pocket=27*smooth(t,.39,.87);
  capsule('body',b,dark,1,Math.min(b.h*.44,33),side?1:3,pocket,.5);
  heading('mainText',box(b.x+(side?7:40),b.y,b.w-49,b.h),smooth(t,.64,.98),'#fff');
  const x=side?b.x+b.w:b.x,r=16*smooth(t,.36,.83);
  capsule('access',seed(x,mid,r*2),gold,smooth(t,.39,.82));
  path('chevron','M'+[x-2,mid-4].map(num)+'l4 4 -4 4','none',smooth(t,.72,1),{stroke:'#302721','stroke-width':1.7});
 }else if(f===4){
  const dest=normal, b=between(box(dest.x+4,mid-12,clamp(s.measure(s.title,14)+22,43,dest.w*.91),24),dest,smooth(t,0,.87));
  plate('body',b,white,Math.max(.18,t),Math.min(23,b.h*.38));
  heading('mainText',dest,smooth(t,.57,.92));
  state.wash=t;state.light=.56+.32*k;
 }else if(f===5||f===6){
  const n=Math.min(peers.length,f===5?3:2),rowH=clamp(a.capH,60,113),gap=10;
  let y=mid-(rowH+n*53)/2;
  if(f===6)y+=28;
  const first=box(inset,y,W-2*inset,rowH);capsule('body',first,white,1,25);heading('mainText',first,1);
  y+=rowH+gap;
  const flow=[];
  for(let i=0;i<n;i++){
   const born=f===6&&i===n-1?1:smooth(t,.01+i*.105,.74+i*.10);
   const labelWidth=clamp(s.measure(peerText(i),14)+60,100,W-2*inset);
   const h=clamp(lines(peerText(i),labelWidth-23,s.measure,14).length*16+19,41,80);
   const left=f===5&&i===1?W-inset-labelWidth:inset;
   const dest=box(left,y,labelWidth,h),pt=[left+(i%2?.7:.3)*labelWidth,y-gap-1];
   const child=between(seed(pt[0],pt[1],5),dest,born);
   if(f===5)path('link'+i,neck(pt,center(child),Math.min(10,h*.19),born),white,Math.sin(Math.PI*born)*.8);
   peer(i,child,born);state.rows.push({y:dest.y,x:left,width:child.w,height:child.h,slot:(h+gap)*born,alpha:smooth(born,.6,.94),entity:peers[i].id});flow.push(num((h+gap)*born));y+=(h+gap)*born;
  }
  state.flow=flow;state.light=.65+.20*k;
 }else{
  const large=f===10,wide=large&&W>525,n=Math.min(peers.length,wide?2:f===7?2:3);
  const ww=wide?usableWidth(W)*.49:Math.min(W-inset*2,Math.max(a.w,e.art?174:132));
  const hh=e.art?clamp(ww/(e.intrinsic[0]/e.intrinsic[1]),122,205):clamp(a.capH+18,93,175);
  const home=box(wide?inset:cx-ww/2,mid-hh/2,ww,hh);
  const compactW=clamp(a.w*.62,96,195), from=box(inset,mid-24,compactW,48);
  const b=between(from,home,k);
  capsule('body',b,e.art?dark:white,1,Math.min(21,b.h*.39));main(b,e.art?1:smooth(t,.47,.91));
  if(!e.art)label('compact',e.module,from,14,1-smooth(t,0,.31));
  for(let i=0;i<n;i++){
   const pw=clamp(s.measure(peerText(i),13)+(peers[i].art?60:30),82,wide?W*.36:(n>1&&i<2?(W-2*inset-9)/2:W-2*inset));
   const ph=clamp(lines(peerText(i),pw-(peers[i].art?42:20),s.measure,13).length*15+16,39,83);
   let dest,pt;
   if(wide){dest=box(W-inset-pw,mid-61+i*78,pw,ph);pt=[home.x+home.w,mid+(i-.5)*36]}
   else if(i===2||f===7&&i===1){dest=box(cx-pw/2,home.y+home.h+13,pw,ph);pt=[cx,home.y+home.h-5]}
   else{const left=i===0?inset:W-inset-pw;dest=box(left,home.y-ph-13,pw,ph);pt=[clamp(left+pw/2,home.x+12,home.x+home.w-12),home.y+5]}
   const z=smooth(t,.18+i*.07,.83+i*.06),child=between(seed(pt[0],pt[1]),dest,z);
   path('bridge'+i,neck(pt,center(child),clamp(pw*.08,4,10),z),glass,Math.sin(Math.PI*z)*.7);
   peer(i,child,z);state.actions.push({entity:peers[i].id,b:child,z});
  }
  state.light=.16+.77*k;state.lightX=center(b)[0]/W;state.lightY=center(b)[1]/H;
 }
 return {nodes:g,state};
}
function usableWidth(W){return W-2*clamp(W*.08,18,50)}
// Closed-form critical damping. Retargeting leaves both position and velocity intact.
class Spring{
 constructor(value=0){this.x=value;this.v=0;this.goal=value}
 tick(dt,rate=1){const w=6.3, d=this.x-this.goal,b=this.v+w*d,t=Math.min(.1,dt)*rate,k=Math.exp(-w*t);
 this.x=this.goal+(d+b*t)*k;this.v=(this.v-w*b*t)*k;
 if(Math.abs(this.x-this.goal)<.00045&&Math.abs(this.v)<.003){this.x=this.goal;this.v=0}return this.x}
 seek(value){this.x=this.goal=clamp(value);this.v=0}
}
root.FjalaMotion={families:F,createScene,geometry,Spring,font,surface,ring,neck,smooth,clamp,mix,box,between,seed,center};
})(typeof window==='undefined'?globalThis:window);

(function(root){
'use strict';
const NS='http://www.w3.org/2000/svg', XL='http://www.w3.org/1999/xlink';
const el=t=>document.createElementNS(NS,t);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function defs(s){
 const [a,b,c]=s.palette;
 return '<defs><linearGradient id="base" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#20292b"/><stop offset=".5" stop-color="#343338"/><stop offset="1" stop-color="#172527"/></linearGradient>'+
 '<radialGradient id="field" cx=".22" cy=".12" r=".97"><stop stop-color="'+a+'"/><stop offset=".52" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></radialGradient>'+
 '<radialGradient id="shadow" cx=".80" cy=".12" r=".94"><stop stop-color="#fff4dc" stop-opacity=".61"/><stop offset=".45" stop-color="#fff4dc" stop-opacity="0"/><stop offset="1" stop-color="#18252b" stop-opacity=".24"/></radialGradient>'+
 '<linearGradient id="porcelain" x2=".8" y2="1"><stop stop-color="#fffdf8"/><stop offset=".62" stop-color="#f7f1e7"/><stop offset="1" stop-color="#e3dcd1"/></linearGradient>'+
 '<linearGradient id="glass" x2=".7" y2="1"><stop stop-color="#fff9f5" stop-opacity=".84"/><stop offset=".6" stop-color="#ddd9cf" stop-opacity=".53"/><stop offset="1" stop-color="#a3a69d" stop-opacity=".75"/></linearGradient>'+
 '<linearGradient id="ink" x2=".8" y2="1"><stop stop-color="#363f41"/><stop offset=".55" stop-color="#202629"/><stop offset="1" stop-color="#101717"/></linearGradient>'+
 '<linearGradient id="metal" x2=".9" y2="1"><stop stop-color="#8886a3"/><stop offset=".22" stop-color="#e8d9fe"/><stop offset=".50" stop-color="#fff5d8"/><stop offset=".72" stop-color="#e8b69c"/><stop offset="1" stop-color="#b8bdcc"/></linearGradient>'+
 '<linearGradient id="fieldMask"><stop id="lit" stop-color="white"/><stop id="veil" stop-color="black"/></linearGradient>'+
 '<mask id="wash" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fieldMask)"/></mask>'+
 '<clipPath id="pictureClip"><path/></clipPath></defs>';
}
function renderTree(s,p){
 const f=FjalaMotion.geometry(s,p),n=f.nodes;
 const w=f.state.wash,L=f.state.light,norm=v=>+v.toFixed(3);
 const background=[{type:'rect',key:'back',attrs:{width:s.W,height:s.H,fill:'url(#base)'}},
 {type:'rect',key:'atmos',attrs:{width:s.W,height:s.H,fill:'url(#field)',opacity:norm(L)}},
 {type:'rect',key:'illum',attrs:{width:s.W,height:s.H,fill:'url(#shadow)',opacity:.84}}];
 return {nodes:background.concat(n),state:f.state,special:{lit:{offset:norm(Math.max(0,1.55*w-.55))},veil:{offset:norm(Math.min(1,.07+1.55*w))},field:{cx:norm(f.state.lightX-.13),cy:norm(f.state.lightY-.21)},pictureClip:{d:(n.find(x=>x.type==='clip')||{attrs:{d:''}}).attrs.d}}};
}
let serial=0;
function attrs(node,a,assets,scope=''){
 for(const k in a){
  const v=k==='href'?(assets[a[k]]||a[k]):String(a[k]).replace(/^url\(#/, 'url(#'+scope);
  if(k==='href'){if(node.getAttributeNS(XL,'href')!==v)node.setAttributeNS(XL,'xlink:href',v)}
  else if(node.getAttribute(k)!==v)node.setAttribute(k,v);
 }
}
function mount(svg,s,assets){
 svg.setAttribute('viewBox','0 0 '+s.W+' '+s.H);const scope='fj'+(++serial)+'-';svg.innerHTML=defs(s).replace(/id="/g,'id="'+scope).replace(/url\(#/g,'url(#'+scope);
 const stage=el('g');svg.appendChild(stage);const objects=new Map(),special={};
 ['lit','veil','field','pictureClip'].forEach(id=>{special[id]=svg.querySelector('#'+scope+id+(id==='pictureClip'?' path':''))});
 return p=>{
  const fr=renderTree(s,p),alive=new Set();let previous=null;
  for(const n of fr.nodes){
   if(n.type==='clip')continue;alive.add(n.key);
   let o=objects.get(n.key);
   if(!o){o=el(n.type);o.setAttribute('data-part',n.key);objects.set(n.key,o)}
   if((previous?previous.nextSibling:stage.firstChild)!==o)stage.insertBefore(o,previous?previous.nextSibling:stage.firstChild);
   previous=o;attrs(o,n.attrs,assets,scope);if(n.txt!==undefined&&o.textContent!==n.txt)o.textContent=n.txt;
  }
  for(const [key,o] of objects)if(!alive.has(key)){o.remove();objects.delete(key)}
  Object.keys(fr.special).forEach(k=>attrs(special[k],fr.special[k],assets,scope));
  return fr;
 };
}
// A portable SMIL edition for each graphic. Exports use the same geometry as the live evaluator.
function standalone(s,assets){
 const count=28, frames=[],timeline=[];
 for(let i=0;i<=count;i++){const t=i/count;frames.push(renderTree(s,t*t*(3-2*t)));timeline.push(.43*t)}
 const seq=frames.concat([frames[count]],frames.slice(0,-1).reverse(),[frames[0]]);
 const times=timeline.concat([.55],timeline.slice(1).map(t=>.55+t),[1]).map(t=>t.toFixed(5)).join(';');
 const ids=new Map();
 function encode(key,tag,attrs,txt,i){
  let item=ids.get(key);if(!item){item={tag,txt,frames:new Map()};ids.set(key,item)}item.frames.set(i,attrs);
 }
 seq.forEach((v,i)=>{
  Object.entries(v.special).forEach(([key,a])=>encode('@'+key,'special',a,'',i));
  v.nodes.forEach(n=>{if(n.type!=='clip')encode(n.key+(n.type==='text'?'|'+n.txt:''),n.type,n.attrs,n.txt,i)});
 });
 function valuesFor(item){
  const fallback=item.frames.values().next().value;return seq.map((_,i)=>item.frames.get(i)||Object.assign({},fallback,{opacity:0}));
 }
 const anim=(key,vals)=>'<animate attributeName="'+key+'" dur="6s" repeatCount="indefinite" keyTimes="'+times+'" values="'+vals.map(esc).join(';')+'"/>';
 let d=defs(s),body='';
 for(const [key,item] of ids){
  const vs=valuesFor(item),first=vs[0];let aa='',an='';
  for(let k of Object.keys(first)){
   const vals=vs.map(v=>String(v[k]===undefined?first[k]:v[k]));if(k==='href')vals[0]=assets[vals[0]]||vals[0];
   aa+=' '+(k==='href'?'xlink:href':k)+'="'+esc(vals[0])+'"';
   if(k!=='href'&&vals.some(v=>v!==vals[0]))an+=anim(k,vals);
  }
  if(item.tag==='special'){
   const id=key.slice(1);
   if(id==='pictureClip')d=d.replace('<path/>','<path'+aa+'>'+an+'</path>');
   else if(id==='lit'||id==='veil')d=d.replace(new RegExp('<stop id="'+id+'"([^>]*?)/>'),'<stop id="'+id+'"$1'+aa+'>'+an+'</stop>');
   else d=d.replace(/(<radialGradient id="field"[^>]*>)/,'$1'+an);
  }else body+='<'+item.tag+aa+'>'+an+(item.txt?esc(item.txt):'')+'</'+item.tag+'>';
 }
 return '<svg xmlns="'+NS+'" xmlns:xlink="'+XL+'" viewBox="0 0 '+s.W+' '+s.H+'" width="'+s.W+'" height="'+s.H+'" role="img"><title>'+esc(s.title)+'</title><desc>'+esc(s.F[0]+'. '+s.F[2])+'</desc>'+d+body+'</svg>';
}
root.FjalaRender={mount,standalone,renderTree};
})(window);

/* Interactive DOM layer. A host supplies its existing action dispatcher. */
(function(root){
function mount(container,scene,dispatch){
 container.textContent='';
 const rows=document.createElement('div'),loose=document.createElement('div');container.append(rows,loose);
 rows.style.position=loose.style.position='absolute';rows.style.width='100%';
 const slots=[],buttons=[],scale=container.clientWidth/scene.W;
 function bind(parent,id){
  const entity=scene.peers.find(q=>q.id===id);
  const b=document.createElement('button');b.type='button';b.className='surfaceAction';
  b.textContent=entity.art?entity.detail:entity.title;b.setAttribute('aria-label',entity.title);
  b.onclick=e=>{e.stopPropagation();dispatch(entity)};b.onpointerdown=e=>e.stopPropagation();b.onpointerup=e=>e.stopPropagation();
  parent.appendChild(b);return b;
 }
 return frame=>{
  const s=frame.state;
  if(s.rows.length)rows.style.top=s.rows[0].y/scene.H*100+'%';
  s.rows.forEach((r,i)=>{
   if(!slots[i]){const slot=document.createElement('div');slot.style.position='relative';rows.appendChild(slot);slots[i]={slot,b:bind(slot,r.entity)}}
   const {slot,b}=slots[i];
   slot.style.height=r.slot*scale+'px';b.style.cssText='left:'+r.x*scale+'px;width:'+r.width*scale+'px;height:'+r.height*scale+'px;opacity:'+r.alpha+';font-size:'+Math.max(11,Math.min(14,scene.W/35))*scale+'px';
   if(r.alpha>.98){b.style.minHeight='44px';b.style.minWidth='44px'}
   b.disabled=r.alpha<.98;
  });
  s.actions.forEach((r,i)=>{
   const b=buttons[i]||(buttons[i]=bind(loose,r.entity)),q=r.b;
   b.classList.add('transparentAction');
   b.style.cssText='left:'+q.x*scale+'px;top:'+q.y*scale+'px;width:'+q.w*scale+'px;height:'+q.h*scale+'px';
   if(r.z>.92){b.style.minHeight='44px';b.style.minWidth='44px'}
   b.disabled=r.z<.92;
  });
 };
}
root.FjalaActions={mount};
})(window);

/* Mount inside a dedicated application surface. The app retains its own router and data. */
(function(root){
'use strict';
function attach(host,{entity,collection,assets={},dispatch,intent='expand',expanded=false}){
 if(typeof dispatch!=='function')throw new TypeError('Kërkohet veprimi ekzistues i aplikacionit.');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),actions=document.createElement('div');
 const shell=document.createElement('div');shell.className='fj-study-host';shell.append(svg,actions);host.appendChild(shell);
 svg.setAttribute('role','img');svg.setAttribute('aria-label',entity.title);
 const measureContext=document.createElement('canvas').getContext('2d'),memo=new Map();
 function measure(text,size){const key=size+'|'+text;if(!memo.has(key)){measureContext.font=FjalaMotion.font(size);memo.set(key,measureContext.measureText(text).width)}return memo.get(key)}
 const spring=new FjalaMotion.Spring(expanded?1:0),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let scene,paint,bind,request=0,last=0,disposed=false,observedWidth=0;
 function redraw(){if(paint)bind(paint(spring.x))}
 function layout(){
  if(disposed||!shell.clientWidth)return;
  observedWidth=shell.clientWidth;
  scene=FjalaMotion.createScene(entity,collection,observedWidth,measure,{intent});
  shell.classList.toggle('fj-flow',scene.family===5||scene.family===6);
  paint=FjalaRender.mount(svg,scene,assets);bind=FjalaActions.mount(actions,scene,dispatch);redraw();
 }
 function tick(now){
  if(last)spring.tick((now-last)/1000);last=now;redraw();
  if(spring.x!==spring.goal||spring.v)request=requestAnimationFrame(tick);else{request=0;last=0}
 }
 function setExpanded(open){
  spring.goal=open?1:0;
  if(reduced.matches){cancelAnimationFrame(request);request=0;last=0;spring.seek(spring.goal);redraw()}
  else if(!request)request=requestAnimationFrame(tick);
 }
 const observer=new ResizeObserver(()=>{if(shell.clientWidth!==observedWidth)layout()});observer.observe(shell);
 if(document.fonts)document.fonts.ready.then(()=>{if(!disposed){memo.clear();layout()}});
 layout();
 return {setExpanded,seek(p){cancelAnimationFrame(request);request=0;last=0;spring.seek(p);redraw()},
  setContext(nextIntent){if(intent!==nextIntent){intent=nextIntent;layout()}},
  update(next,others){entity=next;collection=others;svg.setAttribute('aria-label',entity.title);layout()},
  dispose(){disposed=true;observer.disconnect();cancelAnimationFrame(request);shell.remove()}};
}
root.FjalaSurface={attach};
})(window);
