/* Semantic host adapter. Existing nodes retain listeners, routing, focus, ownership and order. */
(function(){
  'use strict';
  const G=window.FluidGenerator,C=window.FluidContour, FX=window.FX;
  if(!G||!C||!FX?.active)return;
  // html.lite (telefonat e dobët, js/fluid.js): format mbeten, por statike — pa susta, pa lindje, pa rrëshqitje
  const lite=()=>document.documentElement.classList.contains('lite');
  const registered=new WeakMap(), groups=new WeakMap(), activePanes=new Set(), waiting=new Set();
  const scopeOf=()=>FX.learn?.module()||'kreu';
  const route=()=>location.hash.replace(/^#\/?/,'').split('/')[0];
  const privateRoute=k=>/^(rrefimi|shqyrtimi|shenime|diptiket|kungimi|kanuni|mjekesia|autori|au-|mbrojtesi|emri|sfida|lutja|kathizma)/.test(k);
  const native='a[href],button,input,select,textarea,summary,[role="button"],[role="switch"],[role="dialog"],article,figure,audio,video';
  const rect=el=>{const r=el.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};};
  const overlaps=(a,b,tol=1)=>a.x<b.x+b.w-tol&&a.x+a.w>b.x+tol&&a.y<b.y+b.h-tol&&a.y+a.h>b.y+tol;
  const contains=(r,b,p=1.6)=>b.x>=r.x-p&&b.y>=r.y-p&&b.x+b.w<=r.x+r.w+p&&b.y+b.h<=r.y+r.h+p;
  const kindFor=(el,k)=>{
    if(el.dataset.fluidKind)return el.dataset.fluidKind;
    if(el.matches('dialog,[role="dialog"]'))return 'panel';
    if(el.matches('article,blockquote'))return 'reader';
    if(el.matches('figure')||el.querySelector('img'))return el.querySelectorAll('img').length>1?'gallery':'image';
    if(el.matches('video,audio')||/^(kinema|transmetime|radio|muzika)/.test(k))return 'media';
    if(/^(kalendari|numerimi|viti|pashkalia)/.test(k))return 'calendar';
    if(/^(ikona|imazhet)/.test(k))return 'gallery';
    if(/^(lutj|kanuni|komboskini)/.test(k))return 'prayer';
    if(/^(bib|sherbes|noli|vepra|psaltir|dhiata|leximet|kanonet)/.test(k))return 'book';
    if(/^(gazet|lajm|postim)/.test(k))return 'article';
    return el.matches('a[href]')?'navigation':'action';
  };
  function descriptor(el,provided={}){
    const href=provided.route||el.getAttribute('href')||el.dataset.url||'', key=href.replace(/^#\//,'').split('/')[0];
    const kind=provided.kind||kindFor(el,key), domId=el.id||el.dataset.id||el.dataset.ntb||el.dataset.s;
    const id=provided.id||href||domId||el.getAttribute('aria-controls')||el.textContent.trim().slice(0,80);
    const images=[...el.querySelectorAll('img')];
    return {...provided,id,scope:provided.scope||scopeOf(),node:el,kind,key,route:href,content:el,
      intrinsicImages:images.map(i=>({width:i.naturalWidth,height:i.naturalHeight,url:i.currentSrc||i.src})),
      families:provided.families||G.families[kind]||G.families.navigation,
      materials:provided.materials||['paper','satin','image-glass','smoked-glass'],
      artwork:images.length>0,ambient:images.map(i=>i.currentSrc||i.src),actions:[...el.querySelectorAll(native)],
      relationships:provided.relationships||window.FSX?.groups?.[key]?.[1]?.map(x=>({route:'#/'+x[0],label:x[2],icon:window.FSX.icon?.(x[1])}))||[],
      presentation:el.dataset.fluidDensity||'preview',interaction:el.matches(':focus-within')?'focus':'rest',
      minWidth:Math.max(44,provided.minWidth||0),preferredWidth:provided.preferredWidth||210,
      preference:privateRoute(key)?0:Math.min(1,(FX.learn?.score(scopeOf(),key,0)||0)/100),
      context:provided.context??(el.matches('[aria-current],[aria-expanded="true"]')?.92:el.classList.contains('fresh')?.65:.25)};
  }
  function register(el,cap={}){if(el instanceof Element)registered.set(el,cap);return el;}
  function textRegions(el){
    const box=rect(el),walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),range=document.createRange(),out=[];
    while(walker.nextNode()){
      const node=walker.currentNode;
      if(!node.nodeValue.trim()||node.parentElement.closest('svg,[hidden],[aria-hidden="true"]'))continue;
      range.selectNodeContents(node);
      for(const r of range.getClientRects())if(r.width&&r.height)out.push({x:r.left-box.x,y:r.top-box.y,w:r.width,h:r.height,type:'text'});
    }return out;
  }
  function measureNode(el){
    const r=rect(el),inside={x:0,y:0,w:r.w,h:r.h};
    const regions=textRegions(el),local=n=>{const b=rect(n);return {...b,x:b.x-r.x,y:b.y-r.y};};
    const art=[...el.querySelectorAll('img')].map(n=>({...local(n),type:'art',n}));
    const hits=[...el.querySelectorAll('button,a[href],input,select,summary')].filter(n=>!n.closest('[hidden]')).map(local).filter(b=>b.w&&b.h);
    if(!r.w||!r.h)return {reason:'hidden'};
    if(regions.some(b=>!contains(inside,b)))return {reason:'text-bounds'};
    if(art.some(b=>!contains(inside,b)))return {reason:'artwork-bounds'};
    if(art.some(b=>b.n.naturalWidth&&getComputedStyle(b.n).objectFit==='cover'&&el.closest('[data-artwork="sacred"]')))return {reason:'artwork-crop'};
    if(hits.some(b=>b.w<43.9||b.h<43.9||!contains(inside,b)))return {reason:'touch-footprint'};
    if(hits.some((b,i)=>hits.slice(i+1).some(a=>overlaps(a,b))))return {reason:'action-collision'};
    if(regions.some((a,i)=>regions.slice(i+1).some(b=>overlaps(a,b,3))))return {reason:'text-collision'};
    const floating=art.filter(b=>!b.n.closest('[data-fluid-stack]'));
    if(regions.some(t=>floating.some(a=>overlaps(t,a))))return {reason:'art-text-collision'};
    return {h:Math.max(44,r.h),regions:regions.concat(art.map(({n,...b})=>b)),touch:hits,mode:r.w<145?'compact':r.w<270?'preview':'expanded'};
  }
  let lockedUntil=0,pressed=false,flushTimer=0,queued=false,serial=0,profileEpoch=0;
  const now=()=>performance.now();
  // përzgjedhja e tekstit lexohet vetëm kur ndryshon (getSelection().toString() në çdo kuadër ishte i shtrenjtë)
  let selOn=false;document.addEventListener('selectionchange',()=>{const s=document.getSelection();selOn=!!s&&!s.isCollapsed&&s.rangeCount>0&&!!String(s).trim();});
  const blocked=()=>pressed||now()<lockedUntil||selOn||!!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]');
  /* Kompozimi bëhet PAS vizatimit të kuadrit (faqja e re shfaqet menjëherë), një grup për kuadër; po kaloi buxhetin (~6 ms),
     grupi tjetër pret kohën e lirë. Grupet larg ekranit (>600 px) presin derisa t'u afrohesh. */
  const RIC0=window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>8}),40));
  const later=f=>requestAnimationFrame(()=>setTimeout(f,0));
  function schedule(box){if(!box?.isConnected)return;const st=groups.get(box);if(st&&!st.near)return;waiting.add(box);if(!queued){queued=true;later(drain);}}
  function drain(){
    queued=false;clearTimeout(flushTimer);
    if(blocked()){flushTimer=setTimeout(drain,Math.max(140,lockedUntil-now()+25));return;}
    let box=null;for(const b of waiting){waiting.delete(b);if(b.isConnected&&groups.get(b)?.near!==false){box=b;break;}}
    if(!box)return;
    const t0=now();compose(box);
    if(waiting.size){queued=true;if(now()-t0>6)RIC0(drain,{timeout:300});else later(drain);}
  }
  // pa getComputedStyle për çdo fëmijë: kutitë pa vizatim (display:none) s'kanë drejtkëndësha
  function members(box){return [...box.children].filter(n=>!n.hidden&&!n.hasAttribute('data-fluid-decoration')&&!n.hasAttribute('data-probe')&&n.getClientRects().length>0);}
  function invalidate(box){const s=groups.get(box);if(s)s.cache=null;schedule(box);}
  const ro=new ResizeObserver(entries=>{for(const e of entries){const st=groups.get(e.target);if(st&&Math.abs(st.width-e.contentRect.width)>1)invalidate(e.target);}});
  function mountGroup(box){
    if(!groups.has(box)){
      groups.set(box,{width:0,cache:null,selected:null,last:0,near:false});ro.observe(box);
      const mo=new MutationObserver(changes=>{
        if(changes.some(m=>!m.target.parentElement?.closest('[data-fluid-decoration],[data-probe]')&&
          (m.type!=='childList'||[...m.addedNodes,...m.removedNodes].some(n=>n.nodeType!==1||!n.matches('[data-probe],[data-fluid-decoration]')))))invalidate(box);
      });
      mo.observe(box,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','src','open','aria-expanded']});
      groups.get(box).observer=mo;
      near.observe(box);   // kompozohet vetëm kur është pranë ekranit (faqet hapen pa matje të panevojshme)
      dress(box);
      return;
    }
    schedule(box);
  }
  /* Pamja përfundimtare që në kuadrin e parë: qelizat me simbol (forma, ngjyra) dhe faqosja e kujtuar vendosen
     menjëherë, para vizatimit (thirret nga mount, brenda të njëjtës detyrë me ndërtimin e faqes). Vetëm faqosja e
     panjohur (hera e parë në këtë gjerësi) pret matjet e plota më vonë. Asnjë formë e vjetër, asnjë grup i fshehur. */
  function dress(box){
    const st=groups.get(box);
    try{
      if(privateRoute(route())||box.closest('[data-fluid-preserve],article,[role="dialog"]'))return;
      const r=box.getBoundingClientRect();st.near=r.bottom>-600&&r.top<innerHeight+600;
      composeGroup(box,true);
    }catch(e){}finally{st.observer?.takeRecords();}
  }
  const near=new IntersectionObserver(es=>es.forEach(e=>{const st=groups.get(e.target);
    if(!st||!e.target.isConnected){near.unobserve(e.target);return;}
    st.near=e.isIntersecting;if(st.near&&st.cache==null)schedule(e.target);}),{rootMargin:'600px 0px'});
  // All reads happen after the probe batch is attached. Only the winner is applied to live nodes.
  function measuredEntities(box,nodes,width,gap) {
    const es=nodes.map(n=>descriptor(n,registered.get(n))), host=document.createElement('div');
    host.className=box.className;host.dataset.probe='';host.dataset.fluidGrid='';host.setAttribute('aria-hidden','true');host.inert=true;
    const tables=es.map(()=>new Map()), probes=[];
    for(let i=0;i<es.length;i++){
      const e=es[i];
      for(let span=2;span<=G.tracks;span++){
        const w=G.spanWidth(width,gap,span);if(w<44)continue;
        const n=e.node.cloneNode(true);n.removeAttribute('id');n.querySelectorAll('[data-fluid-decoration]').forEach(s=>s.remove());delete n.dataset.fluidSkin;for(const x of n.querySelectorAll('[id]'))x.removeAttribute('id');
        n.style.setProperty('width',w+'px','important');n.style.setProperty('height','auto','important');n.style.setProperty('transform','none','important');n.dataset.fluidItem='';
        host.append(n);probes.push({i,span,n});
      }
    }
    box.parentNode.insertBefore(host,box.nextSibling);
    try{for(const p of probes)tables[p.i].set(p.span,measureNode(p.n));}finally{host.remove();}
    es.forEach((e,i)=>{
      const table=tables[i];e.measure=w=>table.get(Math.round((w+gap)*G.tracks/(width+gap)));
      const valid=[...table.entries()].filter(([,m])=>!m.reason);
      if(valid.length){e.minWidth=Math.max(e.minWidth,G.spanWidth(width,gap,valid[0][0]));
        e.protectedRegions=valid[0][1].regions;e.densityLevels=[...new Set(valid.map(([,m])=>m.mode))];}
    });return es;
  }
  function compose(box){try{composeGroup(box);}finally{delete box.dataset.fluidPending;groups.get(box)?.observer?.takeRecords();}}
  function composeGroup(box,memoOnly){
    if(privateRoute(route())||box.closest('[data-fluid-preserve],article,[role="dialog"]'))return;
    const st=groups.get(box);if(!st)return;let nodes=members(box);
    if(!nodes.length||nodes.length>18||panels.get(box)?._fluid?.running)return;
    const width=box.clientWidth-parseFloat(getComputedStyle(box).paddingLeft)-parseFloat(getComputedStyle(box).paddingRight);
    if(width<60)return;
    const gap=10, cacheKey=[Math.round(width),profileEpoch,document.documentElement.style.getPropertyValue('--read-size')].join('/');
    if(st.cache===cacheKey)return;
    if(!panels.has(box)){contextLinks(box,nodes.map(n=>descriptor(n,registered.get(n))));nodes=members(box);}
    // e njëjta përmbajtje në të njëjtën gjerësi (p.sh. kthim te një faqe): rikthehet zgjedhja e mëparshme pa sonda matjeje
    const sig=hsig(cacheKey+'|'+box.className+'|'+nodes.map(n=>n.tagName+':'+(n.getAttribute('href')||'')+':'+n.className+':'+n.textContent.trim().length).join(','));
    const memo=layoutMemo.get(sig);
    if(memo&&memo.items.length===nodes.length){
      box.dataset.fluidGrid='';
      nodes.forEach((n,i)=>{const a=memo.items[i];n.dataset.fluidItem='';n.dataset.fluidDensity=a.mode;n.dataset.fluidMaterial=a.material;n.style.setProperty('--span',a.span);});
      if(!nodes.some(n=>measureNode(n).reason)){
        st.cache=cacheKey;st.width=width;st.selected=memo;st.last=now();
        skinBatch(nodes,memo.items);return;
      }
    }
    if(memoOnly)return;
    const es=measuredEntities(box,nodes,width,gap);
    es.forEach(e=>{if(!e.material)e.material=e.kind==='book'||e.kind==='reader'?'paper':e.kind==='media'?'smoked-glass':e.artwork?'image-glass':'satin';});
    if(es.some(e=>!e.id)||new Set(es.map(e=>e.id)).size!==es.length)return;
    const start=now(), report=G.plan(es,{width,gap,limit:100,previous:st.selected,cooldown:now()-st.last<1400});
    st.cache=cacheKey;st.width=width;
    const before=nodes.map(rect),was=st.selected;
    let chosen=null;
    const conservative=report.candidates.slice().sort((a,b)=>Math.min(...b.items.map(i=>i.w))-Math.min(...a.items.map(i=>i.w))||b.score-a.score);
    for(const candidate of new Set([report.selected,...report.candidates.slice(0,3),...conservative.slice(0,2)].filter(Boolean))){
      box.dataset.fluidGrid='';
      nodes.forEach((n,i)=>{const a=candidate.items[i];n.dataset.fluidItem='';n.dataset.fluidDensity=a.mode;
        n.dataset.fluidMaterial=a.material;n.style.setProperty('--span',a.span);});
      const bad=nodes.map(n=>measureNode(n).reason).find(Boolean);
      if(!bad){chosen=candidate;break;}
      report.rejected[bad]=(report.rejected[bad]||0)+1;
      report.rejected['live-guard']=(report.rejected['live-guard']||0)+1;
    }
    if(!chosen){delete box.dataset.fluidGrid;nodes.forEach(n=>{delete n.dataset.fluidItem;delete n.dataset.fluidDensity;delete n.dataset.fluidMaterial;delete n.dataset.fluidSkin;surfaces.get(n)?.remove();surfaces.delete(n);n.style.removeProperty('--span');});}
    else if(was&&was.key!==chosen.key&&!FX.reduced()&&!lite())slide(nodes,before);
    if(chosen){skinBatch(nodes,chosen.items);
      if(layoutMemo.size>300)layoutMemo.delete(layoutMemo.keys().next().value);
      layoutMemo.set(sig,{key:chosen.key,items:chosen.items.map(a=>({span:a.span,mode:a.mode,material:a.material,family:a.family}))});lmSave();}
    if(chosen?.key!==was?.key)st.last=now();
    st.selected=chosen;st.summary={valid:report.candidates.length,selected:chosen?.key||null,rejected:report.rejected,planMs:now()-start};

  }
  const geometryCanvas=document.createElement('canvas').getContext('2d');
  // zgjedhjet e faqosjes ruhen edhe pas mbylljes: hapjet e tjera s'i rimatin faqet (sondat ishin pjesa më e rëndë)
  const LM_KEY='fs.fx.layout.1';
  const hsig=(t)=>{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return (h>>>0).toString(36)+'.'+t.length.toString(36);};
  const layoutMemo=new Map(), skinMemo=new Map();
  try{const o=JSON.parse(localStorage.getItem(LM_KEY)||'{}');for(const k in o)layoutMemo.set(k,o[k]);}catch(e){}
  let lmT=0;const lmSave=()=>{clearTimeout(lmT);lmT=setTimeout(()=>{try{localStorage.setItem(LM_KEY,JSON.stringify(Object.fromEntries([...layoutMemo].slice(-240))));}catch(e){}},1200);};
  const surfaces=new WeakMap();
  // skinFor vetëm lexon dhe kthen shkrimin; skinBatch i bën të gjitha leximet para çdo shkrimi (një rillogaritje e faqes, jo një për kartë)
  function skinBatch(nodes,items){const ws=nodes.map((n,i)=>skinFor(n,items[i]));for(const w of ws)if(w)w();}
  function skinFor(node,item){
    if(node.closest('[data-artwork],[data-fluid-preserve],[data-fluid-stack]')||node.querySelector('img,video,canvas,[data-artwork],[data-fluid-stack]'))return null;
    const r=rect(node),skey=node.tagName+':'+node.className+':'+node.textContent.trim().length+'|'+Math.round(r.w)+'x'+Math.round(r.h)+'|'+item.family+'|'+item.mode;
    if(skinMemo.has(skey)){const d=skinMemo.get(skey);return ()=>paint(node,d,r);}
    const measure=measureNode(node);if(measure.reason)return null;
    const bounds={x:1,y:1,w:r.w-2,h:r.h-2};
    const protectedBoxes=[...measure.regions,...measure.touch];
    for(const glyph of node.querySelectorAll('svg:not([data-fluid-decoration]), [role=img]')){
      const b=rect(glyph);if(b.w>3&&b.h>3)protectedBoxes.push({...b,x:b.x-r.x,y:b.y-r.y});
    }
    const containsAll=path=>protectedBoxes.every(b=>[[b.x,b.y],[b.x+b.w,b.y],[b.x,b.y+b.h],[b.x+b.w,b.y+b.h]].every(([x,y])=>geometryCanvas.isPointInPath(path,x,y)));
    const exponent=item.family==='capsule'?2.6:item.mode==='expanded'?4.5:5.8;
    const tries=[{curvature:exponent,side:'right',anchor:.65,bend:item.family==='concave'?-Math.min(13,r.h*.12):0},{curvature:7},{curvature:10}];
    const d=tries.map(o=>C.contour(bounds,o)).find(d=>containsAll(new Path2D(d)));
    if(skinMemo.size>600)skinMemo.delete(skinMemo.keys().next().value);
    skinMemo.set(skey,d||'');return ()=>paint(node,d,r);
  }
  function paint(node,d,r){
    let skin=surfaces.get(node);
    if(!d){if(skin)skin.remove();surfaces.delete(node);delete node.dataset.fluidSkin;return;}
    if(!skin){skin=document.createElementNS(svgNS,'svg');skin.dataset.fluidDecoration='';skin.setAttribute('aria-hidden','true');skin.setAttribute('focusable','false');
      const path=document.createElementNS(svgNS,'path');skin.append(path);node.prepend(skin);surfaces.set(node,skin);}
    skin.setAttribute('viewBox','0 0 '+r.w+' '+r.h);skin.lastChild.setAttribute('d',d);node.dataset.fluidSkin='';
  }

  const moving=new WeakMap();
  function slide(nodes,before){
    nodes.forEach((node,i)=>{
      const end=rect(node),dx=before[i].x-end.x,dy=before[i].y-end.y;if(Math.abs(dx)+Math.abs(dy)<2)return;
      // Only animate a translation when its swept content footprint is clear of siblings.
      const swept={x:Math.min(end.x,before[i].x),y:Math.min(end.y,before[i].y),w:end.w+Math.abs(dx),h:end.h+Math.abs(dy)};
      if(nodes.some((n,j)=>i!==j&&overlaps(swept,rect(n))))return;
      const p=new C.Phase(0).aim(1);moving.set(node,p);FX.clock.add(dt=>{
        if(moving.get(node)!==p||!node.isConnected)return false;
        const active=p.step(dt);node.style.transform=active?'translate('+dx*(1-p.x)+'px,'+dy*(1-p.x)+'px)':'';return active;
      });
    });
  }
  const panels=new WeakMap();
  function clearDetached(){
    for(const pane of activePanes){
      if(pane.isConnected)continue;
      const state=pane._fluid;if(state){state.stop=true;state.layer.remove();}
      activePanes.delete(pane);
    }
  }
  // Kartat me simbol (dyert, hyrjet, grupet, gazetat, listat, thirrjet) marrin të njëjtën logjikë kudo: një qelizë me formë të vetën.
  const BUD_SEL='a.door, a.qk, a.kn-cta, a.game-cta, a.ch-n, a.gzc, a.kl-i, button.nt-b, a.hub-card, button.mtf-open';
  function symOf(node){
    let s=node.querySelector(':scope > .v8-sym, :scope > .dm, :scope > .kn-cta-ic, :scope > .gc-ic, :scope > .gzc-paper, :scope > .mtf-ic');
    if(!s){const f=node.firstElementChild;
      if(f&&(f.matches('svg')||(f.matches('span, i, em')&&(f.querySelector('svg')||(f.textContent.trim().length>0&&f.textContent.trim().length<=3&&!f.children.length)))))s=f;}
    if(!s||s.closest('[data-artwork]'))return null;
    if(s.matches('svg')){const w=document.createElement('i');w.className='v8-medal';s.before(w);w.append(s);s=w;}
    else if(!s.matches('.dm, .kn-cta-ic, .gc-ic, .gzc-paper, .mtf-ic'))s.classList.add('v8-medal');
    s.classList.add('v8-sym');return s;
  }
  function contextLinks(box,es){
    const any=es.some(e=>e.relationships.length);
    let pane=panels.get(box);
    if(any&&!pane){pane=document.createElement('div');pane.className='v8-context';pane.dataset.fluidDecoration='';pane.hidden=true;
      box.after(pane);panels.set(box,pane);}
    for(const e of es){
      // qeliza ekzistuese (p.sh. përmbajtja erdhi më vonë): vetëm forma, nëse s'e ka ende
      if(e.node.matches('.v8-unit')){const n=e.node.firstElementChild;if(n?.matches(BUD_SEL)&&!e.node._bud)bud(e.node,n,e.id);continue;}
      const rel=e.relationships.length>0;
      if(e.node.parentElement!==box||!(rel?e.node.matches('a'):e.node.matches(BUD_SEL)))continue;
      if(!rel&&!symOf(e.node))continue;
      // A wrapper provides one atomic grid footprint; the original element keeps its listeners and route.
      const cell=document.createElement('div');cell.className='v8-unit';cell.dataset.fluidItem='';
      cell.style.setProperty('--span',e.node.style.getPropertyValue('--span'));box.insertBefore(cell,e.node);
      cell.append(e.node);register(cell,{...registered.get(e.node),id:e.id,kind:e.kind,route:e.route,relationships:e.relationships});
      if(rel){
        // e gjithë karta shpalos nënfaqet poshtë saj, pa hapur faqe të re (butoni mbetet vetëm për gjendjen)
        const b=document.createElement('button');b.type='button';b.className='v8-disclose';b.tabIndex=-1;b.setAttribute('aria-hidden','true');
        pane.id=pane.id||'v8-links-'+(++serial);b.setAttribute('aria-expanded','false');cell.append(b);cell.dataset.noxfer='';
        b.addEventListener('click',()=>togglePanel(box,pane,b,e));
        e.node.setAttribute('aria-expanded','false');e.node.setAttribute('aria-controls',pane.id);
        if(e.key==='leximet'&&/^(lexo|sot)$/.test(route())){
          e.node.setAttribute('role','button');
          e.node.addEventListener('keydown',ev=>{if(ev.key===' '){ev.preventDefault();if(!ev.repeat)e.node.click();}});
        }
        e.node.addEventListener('click',ev=>{if(ev.button||ev.metaKey||ev.ctrlKey||ev.shiftKey)return;ev.preventDefault();togglePanel(box,pane,b,e);});
      }
      if(e.node.matches(BUD_SEL))bud(cell,e.node,e.id);
    }
  }
  /* Të gjitha sythat maten dhe vizatohen bashkë, në hapin e ResizeObserver-it (pas faqosjes, para vizatimit):
     asnjë lexim pas shkrimit, asnjë rillogaritje e detyruar për çdo kartë. */
  const budRO=new ResizeObserver(es=>{
    const sts=es.map(e=>e.target._budSt).filter(st=>st&&st.cell.isConnected);
    sts.forEach(st=>st.read());
    sts.forEach(st=>{st.write();
      if(!st.born){st.born=true;st.G.set(1);}   // forma e plotë që në kuadrin e parë (pa «lindje» pas shfaqjes)
      st.draw();});
  });
  /* Forma e kartës: simboli del jashtë buzës së sipërme dhe e çan/fryn kartën rreth vetes, si lëng i shtyrë nga brenda.
     Pozicioni, lartësia, gjerësia dhe valët vijnë nga identiteti i kartës: çdo kartë unike, gjithmonë e njëjta.
     Lindja: sa herë hapet faqja, karta lind nga simboli (një pikë rreth tij që derdhet anash e poshtë deri në formën e plotë).
     Prekja e ul pak; hapja e grupit e ngre. Teksti dhe simboli mbeten gjithmonë brenda formës së plotë. */
  const f1=n=>Math.round(n*10)/10, lerp=(a,b,t)=>a+(b-a)*t;
  const seeded=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296;};};
  function budPath(o,lift,X0,X1,Y1){
    const w=Math.max(8,X1-X0),h=Y1,cx=o.cx-X0,A=o.A*lift,y0=o.top,r=Math.max(4,Math.min(o.r,(h-y0)/2,w/4)),k=r*.64;
    const bw=w*.62,bx=w*o.bf*.6;
    const E=t=>{const m=Math.exp(-((Math.abs(t-cx)/(t<cx?o.sl:o.sr))**o.p));return y0-A*m+o.tw*(1-m)*Math.sin(o.tp+t/w*Math.PI*o.tf);};
    const Bt=t=>h-o.bd+o.bA*Math.sin(Math.PI*Math.min(1,Math.max(0,(t-bx)/bw)))+o.bw2*(1+Math.sin(o.bp+t/w*Math.PI*o.bf2))/2;
    const dE=t=>E(t+.5)-E(t-.5),dB=t=>Bt(t+.5)-Bt(t-.5),T=(x,y)=>f1(x+X0)+' '+f1(y);
    const n=Math.max(10,Math.round((w-2*r)/8)),top=[],bot=[];
    for(let i=0;i<=n;i++){const t=r+(w-2*r)*i/n;top.push([t,E(t)]);const u=w-r-(w-2*r)*i/n;bot.push([u,Bt(u)]);}
    const spline=pts=>{let d='';for(let i=0;i<pts.length-1;i++){const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
      d+='C'+T(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6)+' '+T(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6)+' '+T(p2[0],p2[1]);}return d;};
    const L=top[0],Rt=top[top.length-1],B0=bot[0],B1=bot[bot.length-1];
    return 'M'+T(0,L[1]+r)+'C'+T(0,L[1]+r-k)+' '+T(L[0]-k,L[1]-dE(L[0])*k)+' '+T(L[0],L[1])+spline(top)+
      'C'+T(Rt[0]+k,Rt[1]+dE(Rt[0])*k)+' '+T(w,Rt[1]+r-k)+' '+T(w,Rt[1]+r)+
      'C'+T(w-o.wr,lerp(Rt[1]+r,B0[1]-r,.33))+' '+T(w-o.wr,lerp(Rt[1]+r,B0[1]-r,.67))+' '+T(w,B0[1]-r)+'C'+T(w,B0[1]-r+k)+' '+T(B0[0]+k,B0[1]+dB(B0[0])*k)+' '+T(B0[0],B0[1])+spline(bot)+
      'C'+T(B1[0]-k,B1[1]-dB(B1[0])*k)+' '+T(0,B1[1]-r+k)+' '+T(0,B1[1]-r)+
      'C'+T(o.wl,lerp(B1[1]-r,L[1]+r,.33))+' '+T(o.wl,lerp(B1[1]-r,L[1]+r,.67))+' '+T(0,L[1]+r)+'Z';
  }
  // ngjyra të ngopura dhe të forta (jo të zbehta): mesi i ndritshëm, buza e thellë
  const TONES=[['#9c1f38','#5a0f20','#2a0610','255,170,130'],['#1f56b8','#133276','#081738','150,200,255'],['#178a5e','#0c5236','#04261a','150,240,180'],
    ['#b07a10','#6a4606','#2e1d02','255,214,110'],['#7a2cb8','#46156e','#200836','220,170,255'],['#0f8a92','#085257','#03272a','130,235,235'],
    ['#b84a16','#6c260a','#2e0f03','255,180,120'],['#3f46c8','#252a7c','#0e1040','180,185,255'],['#a3247e','#5e1048','#2a0620','255,160,220'],
    ['#5f8a1c','#37520e','#172405','215,240,130']];
  function bud(cell,node,id){
    const dm=symOf(node);if(cell._bud||!dm)return;
    const rnd=seeded('bud:'+id);
    const o={A:25+rnd()*7,p:2.6+rnd()*1.1,sl:30+rnd()*9,sr:30+rnd()*9,fx:.12+rnd()*.76,r:20+rnd()*9,gap:5+rnd()*2,
      tw:2+rnd()*2.6,tf:1.2+rnd()*1.6,tp:rnd()*6.28,bw2:2+rnd()*3.4,bf2:1.4+rnd()*1.8,bp:rnd()*6.28,wl:2+rnd()*3.5,wr:2+rnd()*3.5,
      bd:2+rnd()*2,bA:rnd()*2.6,bf:rnd()*.6};
    o.top=Math.ceil(o.A+o.tw+3);
    node.classList.add('v8-bud');cell.classList.add('v8-budded');
    // S: ngjeshja e formës rreth simbolit (1 = e plotë). Amortizim kritik: pa kërcim, pa dridhje kur prekja bëhet rrëshqitje.
    const S=new FX.Spring(1,{k:260,c:33,m:1}),G=new FX.Spring(1,{k:230,c:25,m:1}),st={o,S,G,open:false,run:false,cell,node};cell._bud=st;
    const idx=Math.max(0,[...cell.parentNode.children].indexOf(cell));
    // ngjyra: çdo kartë e errët merr tonin e vet nga një gamë e qetë kishtare (fqinjët kurrë të njëjtë)
    {node.classList.add('v8-toned');const base=Math.floor(seeded('tone:'+(location.hash.split('/')[1]||'')+':'+(cell.parentNode.className||''))()*TONES.length),t=node.getAttribute('data-tone')==='gold'?['#c8952c','#8a5a12','#3d2606','255,214,120']:TONES[(base+idx)%TONES.length];
      node.style.setProperty('background','radial-gradient(90% 70% at 86% 4%, rgba(255,244,220,.17), transparent 46%), radial-gradient(120% 90% at 0% 0%, rgba('+t[3]+',.26), transparent 56%), radial-gradient(90% 80% at 100% 100%, rgba('+t[3]+',.12), transparent 60%), linear-gradient(162deg, '+t[0]+' 0%, '+t[1]+' 58%, '+t[2]+' 100%)','important');
      node.style.setProperty('--tone-glow','rgba('+t[3]+',.55)');
      node.style.setProperty('--t0',t[0]);node.style.setProperty('--t1',t[1]);node.style.setProperty('--t2',t[2]);node.style.setProperty('--t3','rgb('+t[3]+')');}
    // mjaftojnë matjet e ResizeObserver-it: kuadrot e lëvizjes vetëm shkruajnë (pa lexime që detyrojnë rillogaritjen e faqes)
    const M={w:0,h:0,sw:42,sh:42,pl:0};
    node.style.setProperty('--bud-pad',f1(o.top-o.A+o.gap)+'px');   // varet vetëm nga identiteti i kartës
    st.read=()=>{M.w=node.offsetWidth;M.h=node.offsetHeight;M.sw=dm.offsetWidth||42;M.sh=dm.offsetHeight||M.sw;M.pl=parseFloat(getComputedStyle(node).paddingLeft)||0;};
    st.write=()=>{const R=M.sw/2,lo=Math.max(R+14,o.r+30),hi=M.w-R-14;
      o.cx=lo<hi?Math.round(lo+(hi-lo)*o.fx):M.w/2;dm.style.marginLeft=f1(o.cx-R-M.pl)+'px';};
    const draw=()=>{
      const {w,h,sw,sh}=M;if(!w||!h)return;
      const R=sw/2,pad=o.top-o.A+o.gap;
      // simboli (rrethi) është burimi dhe nuk lëviz kurrë: asnjë zhvendosje, shkallëzim apo ngritje e tij.
      // Çdo ngjeshje/hapje ndodh rreth tij: anët dhe fundi i formës mblidhen drejt rrethit, buza e sipërme mbetet.
      const g=Math.min(1,Math.max(0,Math.min(G.x,S.x))),half=Math.max(R,sh/2)+o.gap+2,cy=pad+sh/2;
      const X0=lerp(o.cx-half,0,g),X1=lerp(o.cx+half,w,g),Y1=lerp(Math.min(h,cy+half),h,g);
      const cp="path('"+budPath(o,1,X0,X1,Y1)+"')";if(node.__cp!==cp){node.__cp=cp;node.style.clipPath=cp;}
    };
    const run=()=>{if(st.run)return;st.run=true;
      FX.clock.add(dt=>{const a=S.step(dt),b=G.step(dt);draw();if((a&&b)||!cell.isConnected){st.run=false;return false;}return true;});};
    st.draw=draw;st.go=run;st.idx=idx;
    // te html.lite: forma ndryshon menjëherë (pa sustë)
    st.aim=t=>{S.to(t);if(FX.reduced()||lite()){S.set(t);draw();return;}run();};
    // lindin vetëm kartat që shihen (vendoset te budRO); të tjerat janë gati kur u afrohesh
    // shtypja vetëm pas një çasti të qetë (prekja që kthehet në rrëshqitje nuk e lëviz formën); prekja e shkurtër jep një puls të butë
    let pt=0,pt2=0,down=false,px=0,py=0;
    const cancel=()=>{down=false;clearTimeout(pt);clearTimeout(pt2);pt=pt2=0;st.aim(1);};
    node.addEventListener('pointerdown',e=>{if(e.button)return;clearTimeout(pt);clearTimeout(pt2);down=true;px=e.clientX;py=e.clientY;pt=setTimeout(()=>{pt=0;if(down)st.aim(.94);},90);},{passive:true});
    node.addEventListener('pointermove',e=>{if(down&&Math.abs(e.clientX-px)+Math.abs(e.clientY-py)>8)cancel();},{passive:true});
    node.addEventListener('pointerup',()=>{if(!down)return;down=false;
      if(pt){clearTimeout(pt);pt=0;st.aim(.94);pt2=setTimeout(()=>{pt2=0;st.aim(1);},110);}else st.aim(1);},{passive:true});
    node.addEventListener('pointercancel',cancel,{passive:true});
    node.addEventListener('pointerleave',()=>{if(down)cancel();},{passive:true});
    node._budSt=st;budRO.observe(node);
  }
  /* Çdo kartelë përmbajtjeje merr të njëjtën formë të lëngshme si dyert (buzë të buta që valëzojnë, qoshe organike);
     kur ka medalion ([data-bud]) ai del mbi buzën e sipërme dhe e fryn kartën rreth vetes. Forma vjen nga identiteti
     i kartës (gjithmonë e njëjta për të njëjtën kartë), matet me një ResizeObserver të vetëm, pa lëvizje gjatë leximit. */
  const SKIN_SEL=['.fast-card','.today-card.td-tile','.today-geron','.py-go','.sp-hero','.sp-way','.radio-card','.qz-daily','.qz-mode2','.qz-rank','.qz-badges',
    '.set-sec','.set-fold','.set-link','.soul-ask','.me-card','.nd-bulk','.list-item','.cd-hero','.cd-tri','.jr-card','.jr-hero','.lv-card','.lv-hero','.mzw-post','.pg-ev','.pgr',
    '.kn-card','.vp-h','.kal-tip','.news-card','.note-card','.card','.hub-card:not(.v8-bud)','.gzc:not(.v8-bud)','.kl-i:not(.v8-bud)','.lg-card','.ql-card','.lj-card'].join(',');
  const LQ_OFF='.kn-card,.lv-card,.mzw-post,.set-link,.list-item,.pg-ev';   // postera, foto dhe rreshta: vetëm forma
  // matja e të gjitha kartave para çdo shkrimi (forma vendoset në hapin e ResizeObserver-it, para vizatimit: pa blic)
  const skinRO=new ResizeObserver(es=>{const ns=es.map(e=>e.target).filter(n=>n._skinRead&&n.isConnected);ns.forEach(n=>n._skinRead());ns.forEach(n=>n._skinWrite());});
  function skin(node,key,pos){
    if(node._skin||node.matches('.v8-bud')||node.closest('.v8-bud,[data-fluid-preserve],.ax-sheet,.nreel'))return null;
    if(node.parentElement?.closest(SKIN_SEL))return null;   // kartë brenda kartës: vetëm e jashtmja merr formë
    const sym=node.querySelector('[data-bud]'),rnd=seeded('skin:'+key);
    const o={A:sym?24+rnd()*5:0,p:2.6+rnd()*1.1,sl:30+rnd()*9,sr:30+rnd()*9,r:18+rnd()*8,tw:1.4+rnd()*2.2,tf:1.2+rnd()*1.6,tp:rnd()*6.28,
      bw2:1.6+rnd()*2.8,bf2:1.4+rnd()*1.8,bp:rnd()*6.28,wl:1.6+rnd()*2.8,wr:1.6+rnd()*2.8,bd:1.6+rnd()*1.6,bA:rnd()*2.2,bf:rnd()*.6};
    o.top=Math.ceil(o.A+o.tw+2);node.classList.add('fx-skin-card');if(sym)node.classList.add('fx-skin-bud');
    // materiali i gjallë: dy dritë të lëngshme me tonin e kartës lëvizin ngadalë brenda formës (asnjë bllok i ngurtë)
    if(!node.matches(LQ_OFF)){const t=TONES[Math.floor(rnd()*TONES.length)],t2=TONES[Math.floor(rnd()*TONES.length)],lq=document.createElement('i');
      lq.className='fx-liquid';lq.setAttribute('aria-hidden','true');lq.dataset.fluidDecoration='';
      lq.style.setProperty('--lq1',t[3].replace(/,/g,' '));lq.style.setProperty('--lq2',t2[3].replace(/,/g,' '));lq.style.setProperty('--lqd',(-rnd()*20).toFixed(1)+'s');
      if((pos||getComputedStyle(node).position)==='static')node.style.position='relative';node.prepend(lq);lqIO.observe(lq);}
    let d='';
    node._skinRead=()=>{const w=node.offsetWidth,h=node.offsetHeight;if(w<60||h<30){d='';return;}
      if(sym){const sr=sym.getBoundingClientRect(),nr=node.getBoundingClientRect();o.cx=sr.left-nr.left+sr.width/2;o.sl=o.sr=Math.max(30,sr.width*1.05);
        // buza e sipërme kalon në mes të medalionit: gjysma e tij del jashtë, si te dyert
        o.top=Math.round(sr.top-nr.top+sr.height*.55);o.A=Math.max(0,Math.min(o.top-2,sr.height*.55+10));}
      else o.cx=w/2;
      d="path('"+budPath(o,1,0,w,h)+"')";};
    node._skinWrite=()=>{if(d&&node.__cp!==d){node.__cp=d;node.style.clipPath=d;}};
    node._skin=()=>{node._skinRead();node._skinWrite();};
    return node;
  }
  // faqet me shumë karta (Kinemaja, Shkolla…): forma jepet vetëm kur karta i afrohet ekranit, pa ngrirë hapjen e faqes
  // radha: kartat që afrohen marrin formë në copa të vogla (≤5 ms), jashtë kuadrove të scroll-it
  const skinQ=[];let skinQT=0;const RIC=window.requestIdleCallback||((f)=>setTimeout(()=>f({timeRemaining:()=>8}),40));
  const skinRun=(dl)=>{skinQT=0;const batch=[];while(skinQ.length&&batch.length<12&&(!dl||dl.timeRemaining()>1)){const n=skinQ.shift();if(n._skinKey!=null&&n.isConnected)batch.push(n);}
    const pos=batch.map(n=>n.matches(LQ_OFF)?'':getComputedStyle(n).position);   // leximet para shkrimeve
    batch.forEach((n,i)=>{const s=skin(n,n._skinKey,pos[i]);if(s)skinRO.observe(s);});
    if(skinQ.length)skinQT=RIC(skinRun,{timeout:250});};
  const SHUT='details:not([open])>:not(summary)';
  // kapitulli që sapo u hap: kartat e para marrin formën menjëherë, të tjerat kur afrohen
  function skinOpen(d){
    if(lite())return;
    const q=[...d.querySelectorAll(SKIN_SEL)].filter(n=>!n._skin&&n._skinKey!=null&&n._skinKey!=='lite'&&!n.closest(SHUT)).slice(0,16);if(!q.length)return;
    q.forEach(n=>skinIO.unobserve(n));
    const pos=q.map(n=>n.matches(LQ_OFF)?'':getComputedStyle(n).position);
    q.forEach((n,i)=>{const s=skin(n,n._skinKey,pos[i]);if(s)skinRO.observe(s);});
  }
  const skinIO=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){skinIO.unobserve(e.target);skinQ.push(e.target);}if(skinQ.length&&!skinQT)skinQT=RIC(skinRun,{timeout:250});},{rootMargin:'1400px 0px'});
  // materiali i gjallë animohet vetëm kur karta është në ekran (kartat jashtë s'harxhojnë GPU)
  const lqIO=new IntersectionObserver(es=>{for(const e of es){const on=e.isIntersecting;if(e.target.classList.contains('lq-on')!==on)e.target.classList.toggle('lq-on',on);}},{rootMargin:'80px 0px'});
  /* html.lite: formë marrin vetëm kartat e ekranit të parë; të tjerat mbajnë qoshet organike statike (css/lite.css) */
  function skinAll(root){
    if(!root?.querySelectorAll)return;
    const seen=new Map(),all=[...root.querySelectorAll(SKIN_SEL)].filter(n=>!n._skin&&n._skinKey==null);if(!all.length)return;
    const L=lite(),lazy=!L&&all.length>16;
    // leximet para shkrimeve: pozicioni (për materialin) dhe cilat karta janë në ekranin e parë.
    // Kartat e ekranit të parë marrin formën përfundimtare menjëherë (para vizatimit), edhe në faqet me shumë karta.
    let tops=null;
    if(L||lazy){const lim=innerHeight*(L?1.1:1.5);tops=new Array(all.length).fill(Infinity);let far=0;
      // brenda së njëjtës listë, pas 3 kartave poshtë ekranit të dytë s'lexohen të tjerat (çdo lexim detyronte faqosjen);
      // një listë tjetër (prind tjetër) lexohet sërish nga e para
      let par=null;
      for(let i=0;i<all.length;i++){let p=all[i].parentElement;if(p&&p.childElementCount<2)p=p.parentElement;if(p!==par){par=p;far=0;}else if(far>=3)continue;
        if(all[i].closest(SHUT))continue;   // kartat brenda një kapitulli të mbyllur s'duken: marrin formën kur hapet
        const t=all[i].getBoundingClientRect().top;tops[i]=t;if(t>lim)far++;else far=0;}}
    const first=L?tops.map(t=>t<innerHeight*1.1):null;
    const now1=i=>L?first[i]:!lazy||tops[i]<innerHeight*1.5;
    const pos=all.map((n,i)=>!now1(i)||n.matches(LQ_OFF)?'':getComputedStyle(n).position);
    const made=[];
    all.forEach((n,i)=>{
      const k=(n.className||'')+'|'+(n.getAttribute('href')||'')+'|'+(n.textContent||'').trim().slice(0,40);const c=(seen.get(k)||0)+1;seen.set(k,c);
      if(L&&!first[i]){n._skinKey='lite';n.classList.add('fx-skin-lite');return;}
      if(!now1(i)){n._skinKey=k+'|'+c;skinIO.observe(n);}else made.push(skin(n,k+'|'+c,pos[i]));});
    for(const n of made)if(n)skinRO.observe(n);
  }
  FX.skinAll=skinAll;
  /* Lexueshmëria kudo: çdo tekst që bie mbi një sfond me kontrast të dobët merr ngjyrën e qartë të kundërt
     (krem mbi të errët, kafe e thellë mbi të çelët). Ngjyrat që lexohen mirë nuk preken. */
  const PC=c=>{c=String(c||'');let m;
    if((m=c.match(/^rgba?\(([^)]+)\)/))){const v=m[1].split(/[\s,/]+/).filter(Boolean).map(Number);return {r:v[0]/255,g:v[1]/255,b:v[2]/255,a:v[3]==null?1:v[3]};}
    if((m=c.match(/^color\(srgb ([^)]+)\)/))){const v=m[1].split(/[\s/]+/).filter(Boolean).map(Number);return {r:v[0],g:v[1],b:v[2],a:v[3]==null?1:v[3]};}
    if((m=c.match(/^okl(?:ab|ch)\(([^)]+)\)/))){const v=m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat);const l=v[0]>1?v[0]/100:v[0];return {r:l*l*l,g:l*l*l,b:l*l*l,a:v[3]==null?1:v[3],lin:1};}
    return null;};
  const lumOf=c=>{if(c.lin)return c.r;const f=v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4;return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b);};
  const layersOf=v=>{const out=[];let d=0,cur='';for(const ch of v){if(ch==='(')d++;else if(ch===')')d--;if(ch===','&&!d){out.push(cur);cur='';}else cur+=ch;}out.push(cur);return out;};
  // ndriçimi i faqes sipas temës (më parë ishte gjithmonë «e çelët», ndaj në temën e errët titujt dilnin kafe mbi kafe)
  const isDark=()=>{const R=document.documentElement;return R.dataset.theme==='dark'||(!R.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);};
  let PAGE=isDark()?.03:.86;
  function bgLum(el){let e=el,acc=null,cov=0;
    while(e&&e!==document.body){const cs=getComputedStyle(e);
      if(cs.backgroundImage&&cs.backgroundImage!=='none'){if(/url\(/.test(cs.backgroundImage))return null;
        // shtresat nga sipër poshtë: e para që ka ngjyra të plota (jo dritat e tejdukshme) është ajo që shihet pas tekstit
        for(const layer of layersOf(cs.backgroundImage)){const op=(layer.match(/(rgba?|color|okl(?:ab|ch))\([^()]*\)/g)||[]).map(PC).filter(x=>x&&x.a>=.55);
          if(op.length){const L=op.reduce((s,x)=>s+lumOf(x)*x.a+PAGE*(1-x.a),0)/op.length;return acc==null?L:acc+(1-cov)*L;}}}
      const c=PC(cs.backgroundColor);if(c&&c.a>0){const L=lumOf(c);acc=(acc||0)+(1-cov)*c.a*L;cov+=(1-cov)*c.a;if(cov>.85)return acc/cov;}
      e=e.parentElement;}
    return acc==null?PAGE:acc+(1-cov)*PAGE;}
  const LG_SKIP='.nreel,[data-artwork],.kn-pos,.ax-sheet,svg,.fx-liquid,input,textarea,select,.cal-c,.qz-medal';
  function legible(root){
    if(!root?.querySelectorAll)return;
    const els=[...root.querySelectorAll('b,strong,small,p,span,em,i,h1,h2,h3,h4,a,button,label,li,q,summary,time,div')].filter(el=>!el._lg);let ix=0;
    const RICl=window.requestIdleCallback||((f)=>setTimeout(()=>f({timeRemaining:()=>8}),40));
    const step=(dl)=>{const t0=performance.now();
    for(;ix<els.length;ix++){if(performance.now()-t0>4||(dl&&dl.timeRemaining()<1))return RICl(step,{timeout:400});
      const el=els[ix];
      if(el._lg||!el.isConnected||el.closest(LG_SKIP)||el.closest(SHUT))continue;
      let txt=false;for(const n of el.childNodes)if(n.nodeType===3&&/\p{L}/u.test(n.textContent)){txt=true;break;}
      if(!txt)continue;el._lg=1;
      const cs=getComputedStyle(el),fg=PC(cs.color);if(!fg)continue;
      const bl=bgLum(el);if(bl==null)continue;
      const fl=lumOf(fg)*fg.a+bl*(1-fg.a),cr=(Math.max(fl,bl)+.05)/(Math.min(fl,bl)+.05);
      // vetëm rastet e qarta: tekst i çelët mbi të çelët, ose i errët mbi të errët (ngjyrat e mesme s'preken)
      const lightOnLight=fl>.42&&bl>.55, darkOnDark=fl<.12&&bl<.08;
      if(cr<3.2&&(lightOnLight||darkOnDark)){el.style.setProperty('color',darkOnDark?'#fff4de':'#3a1610','important');el.style.setProperty('opacity','1','important');el.dataset.lg='1';}
    }};
    step(null);
  }
  FX.legible=legible;
  // kur ndërrohet tema: hiqen ngjyrat e vendosura më parë dhe kontrolli bëhet nga e para
  const relegible=()=>{PAGE=isDark()?.03:.86;
    document.querySelectorAll('[data-lg]').forEach(el=>{el.style.removeProperty('color');el.style.removeProperty('opacity');delete el.dataset.lg;});
    document.querySelectorAll('#paneList *, #paneMain *').forEach(el=>{if(el._lg)el._lg=0;});
    for(const id of ['paneList','paneMain'])legible(document.getElementById(id));};
  new MutationObserver(()=>{const d=isDark()?.03:.86;if(d!==PAGE)relegible();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{const d=isDark()?.03:.86;if(d!==PAGE)relegible();});}catch(e){}
  {let q=0;const mo=new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;for(const id of ['paneList','paneMain']){const el=document.getElementById(id);skinAll(el);(window.requestIdleCallback||setTimeout)(()=>legible(el),{timeout:600});}});});
    for(const id of ['paneList','paneMain']){const el=document.getElementById(id);if(el)mo.observe(el,{childList:true,subtree:true});}}
  const svgNS='http://www.w3.org/2000/svg';
  // Atlas IX: nënkategoritë dalin si shtresë mbi faqen (me ngjyrën e kartës), jo brenda rreshtit
  const toneOf=n=>{const cs=getComputedStyle(n),v=k=>cs.getPropertyValue(k).trim();return {'--t0':v('--t0')||'#5a1c28','--t1':v('--t1')||'#33101a','--t2':v('--t2')||'#1d0a0f','--t3':v('--t3')||'rgb(236,170,120)'};};
  const specOf=(node,rels)=>({title:((node.querySelector(':scope > b, .gzc-t, .mtf-t, b')||node).textContent||'').trim(),sym:node.querySelector('.v8-sym')?.innerHTML||'',
    tone:toneOf(node),items:rels.map(a=>({route:a.route,label:a.label,icon:a.icon,invoke:a.invoke,children:a.children}))});
  function togglePanel(box,pane,button,e){
    const inlineScripture=e.key==='leximet'&&/^(lexo|sot)$/.test(route());
    if(window.AxLayers&&!inlineScripture){window.AxLayers.sheet(specOf(e.node,e.relationships),e.node);return;}
    let state=pane._fluid;
    const same=state?.button===button, open=!(same&&state.phase.target===1);
    if(!same){
      if(state){state.button.setAttribute('aria-expanded','false');state.node?.setAttribute('aria-expanded','false');
        const pc=state.button.parentNode;if(pc?._bud){pc._bud.open=false;pc._bud.aim(1);}pc?.classList.remove('v8-open');
        state.stop=true;state.layer.remove();}
      activePanes.add(pane);pane.textContent='';pane.style.height='auto';
      for(const action of e.relationships){const a=document.createElement('a');a.href=action.route||'#';
        if(action.icon){const i=document.createElement('i');i.className='v8-ci';i.setAttribute('aria-hidden','true');i.innerHTML=action.icon;a.append(i);}
        const s=document.createElement('span');s.textContent=action.label;a.append(s);
        if(action.invoke)a.addEventListener('click',ev=>{ev.preventDefault();action.invoke();});
        pane.append(a);}
      // rreshti mbetet i paprekur: nënkategoritë hyjnë pas kartës së fundit të rreshtit që shihet, dhe shtyjnë vetëm ato poshtë
      const cell=button.parentNode;if(pane.parentNode===box)pane.remove();
      const top=cell.getBoundingClientRect().top;let last=cell;
      for(let n=cell.nextElementSibling;n;n=n.nextElementSibling){if(n===pane||n.matches('.v8-context'))continue;
        if(Math.abs(n.getBoundingClientRect().top-top)<10)last=n;else break;}
      last.after(pane);pane.hidden=false;
      const layer=document.createElementNS(svgNS,'svg');layer.classList.add('v8-motion');layer.setAttribute('aria-hidden','true');
      const paths=['v8-parent','v8-neck','v8-child'].map(cl=>{const p=document.createElementNS(svgNS,'path');p.setAttribute('class',cl);layer.append(p);return p;});
      const grad=document.createElementNS(svgNS,'linearGradient');
      grad.id='v8-wash-'+(++serial);const stops=[];
      for(const alpha of [1,.93,.08]){const stop=document.createElementNS(svgNS,'stop');stop.style.stopColor='var(--v8-wash, #4a1822)';stop.setAttribute('stop-opacity',alpha);grad.append(stop);stops.push(stop);}
      const defs=document.createElementNS(svgNS,'defs');defs.append(grad);layer.prepend(defs);
      paths[2].style.fill='url(#'+grad.id+')';document.body.append(layer);
      state={button,node:e.node,phase:new C.Phase(),layer,paths,grad,stops};pane._fluid=state;
    }
    button.setAttribute('aria-expanded',String(open));e.node.setAttribute('aria-expanded',String(open));state.phase.aim(open?1:0);
    const bc=button.parentNode;if(bc?._bud){bc._bud.open=open;bc._bud.aim(1);}
    bc?.classList.toggle('v8-open',open);
    if(!open&&pane.contains(document.activeElement))e.node.focus({preventScroll:true});
    if(open){pane.hidden=false;if(!privateRoute(e.key))FX.learn?.pref(scopeOf(),e.key,1);}
    pane.style.height='auto';
    const pre=rect(button.parentNode),dest=rect(pane),anchorBox=rect(e.node);
    const protect=textRegions(e.node).map(r=>({...r,x:r.x+anchorBox.x,y:r.y+anchorBox.y}));
    pane.style.height=Math.ceil(dest.h*C.smooth(.015,.68,state.phase.x))+'px';
    const scrollHost=box.closest('.pane')||document.scrollingElement, scrollY=scrollHost.scrollTop;
    state.layer.style.display='';
    const rel=C.relate(pre,dest,{related:true,protected:protect});
    const gradientAxes={left:[1,0,0,0],right:[0,0,1,0],top:[0,1,0,0],bottom:[0,0,0,1]};
    (gradientAxes[rel.side]||gradientAxes.bottom).forEach((v,i)=>state.grad.setAttribute(['x1','y1','x2','y2'][i],v));
    const tick=dt=>{
      if(state.stop||!pane.isConnected){state.layer.remove();return false;}
      if(FX.reduced()){state.phase.x=state.phase.target;state.phase.v=0;}
      const active=state.phase.step(dt),p=state.phase.x, s=C.sample(pre,dest,p,state.phase.v,{related:true,protected:protect});
      state.paths[0].setAttribute('d',s.parent);state.paths[1].setAttribute('d',s.neck);state.paths[2].setAttribute('d',s.child);
      const room=C.smooth(.015,.68,p);pane.style.height=active?Math.round(dest.h*room)+'px':'auto';
      state.layer.style.transform='translateY('+(scrollY-scrollHost.scrollTop)+'px)';
      state.stops[1].setAttribute('offset',Math.max(0,s.material*1.20-.24));state.stops[2].setAttribute('offset',Math.min(1,s.material*1.20+.02));
      state.layer.style.opacity=active?String(Math.min(1,4*p,5*(1-p))):'0';
      pane.style.opacity=String(s.content);pane.style.visibility=s.content<.02?'hidden':'visible';pane.inert=s.content<.92;pane.style.pointerEvents=s.content<.92?'none':'';
      if(!active){state.running=false;state.layer.style.display='none';if(!p){pane.hidden=true;pane.style.visibility='';}return false;}return true;
    };
    state.tick=tick;if(!state.running){state.running=true;FX.clock.add(dt=>state.tick(dt));}
  }
  // Native navigational groups can register without a CSS class or a layout template.
  // Horizontal scrollers, mixed-content navigation, forms and toolbars retain their own layout.
  function discoverNavigation(root){
    for(const nav of root.querySelectorAll('nav')){
      if(nav.hasAttribute('data-fluid-group')||nav.closest('article,form,[data-fluid-preserve],[role=dialog]')||nav.children.length<2||nav.children.length>18)continue;
      const cs=getComputedStyle(nav);
      if(/auto|scroll/.test(cs.overflowX)||!['grid','block'].includes(cs.display))continue;
      if([...nav.children].every(el=>el.matches('a[href^="#/"]')&&el.children.length>0))nav.dataset.fluidGroup='';
    }
  }
  function mount(root){
    if(!root||!root.querySelectorAll||privateRoute(route()))return;
    discoverNavigation(root);
    if(root.matches('[data-fluid-group]'))mountGroup(root);
    for(const b of root.querySelectorAll('[data-fluid-group]'))mountGroup(b);
  }
  function arrive(){refreshFloating();clearDetached();mount(document.getElementById('paneList'));mount(document.getElementById('paneMain'));skinAll(document.getElementById('paneList'));skinAll(document.getElementById('paneMain'));RIC0(()=>{legible(document.getElementById('paneList'));legible(document.getElementById('paneMain'));},{timeout:700});}
  document.addEventListener('load',ev=>{const b=ev.target.closest?.('[data-fluid-group]');if(b)invalidate(b);},true);
  document.fonts?.addEventListener?.('loadingdone',()=>document.querySelectorAll('[data-fluid-group]').forEach(invalidate));
  document.addEventListener('toggle',ev=>{if(ev.target.open){mount(ev.target);skinOpen(ev.target);legible(ev.target);}},true);
  document.addEventListener('pointerdown',ev=>{pressed=true;const n=ev.target.closest?.(native);if(n&&!FX.reduced())n.dataset.fluidPressed='';},true);
  function released(){pressed=false;lockedUntil=now()+200;document.querySelectorAll('[data-fluid-pressed]').forEach(n=>delete n.dataset.fluidPressed);}
  for(const type of ['pointerup','pointercancel','blur'])window.addEventListener(type,released,true);
  for(const type of ['scroll','input','keydown'])document.addEventListener(type,()=>{lockedUntil=now()+650;},{capture:true,passive:true});
  // Existing floating controls can participate without V8 taking ownership of their action or contents.
  const floating=new Map();
  function positionFloating(node){
    if(!node.isConnected){floating.delete(node);return;}
    const size=rect(node);if(!size.w||!size.h)return;
    const vv=window.visualViewport;
    const viewport={x:vv?.offsetLeft||0,y:vv?.offsetTop||0,w:vv?.width||innerWidth,h:vv?.height||innerHeight};
    const obstacles=[...document.body.children].filter(el=>el!==node&&!el.contains(node)&&!el.hidden&&
      getComputedStyle(el).position==='fixed'&&!el.hasAttribute('aria-hidden')&&getComputedStyle(el).pointerEvents!=='none').map(rect).filter(r=>r.w>0&&r.h>0);
    const nav=document.querySelector('nav[aria-label="Navigimi"]');if(nav)obstacles.push(rect(nav));
    const margin=12,left=viewport.x+margin,right=viewport.x+viewport.w-size.w-margin;
    const top=viewport.y+margin,bottom=viewport.y+viewport.h-size.h-margin;
    if(right<left||bottom<top)return;
    const candidates=[{x:right,y:bottom},{x:left,y:bottom},{x:right,y:top},{x:left,y:top}];
    for(const r of obstacles)for(const x of [left,right])candidates.push({x,y:r.y-size.h-margin},{x,y:r.y+r.h+margin});
    const prev=floating.get(node),target=prev?.position||candidates[0];
    const valid=candidates.filter(p=>p.y>=top&&p.y<=bottom&&!obstacles.some(r=>overlaps({...p,w:size.w,h:size.h},r,0)));
    valid.sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y));
    if(!valid[0])return;
    const p=valid[0];node.style.setProperty('left',p.x+'px');node.style.setProperty('top',p.y+'px');
    node.style.right='auto';node.style.bottom='auto';floating.get(node).position=p;
  }
  function registerFloating(node,capabilities={}){
    const original=[node.style.left,node.style.top,node.style.right,node.style.bottom];
    register(node,{...capabilities,kind:'utility'});floating.set(node,{position:null});
    positionFloating(node);
    return ()=>{floating.delete(node);[node.style.left,node.style.top,node.style.right,node.style.bottom]=original;};
  }
  let floatTick=0;
  const refreshFloating=()=>{if(!floating.size||floatTick)return;floatTick=requestAnimationFrame(()=>{floatTick=0;for(const n of floating.keys())positionFloating(n);});};
  window.visualViewport?.addEventListener('resize',refreshFloating);window.addEventListener('resize',refreshFloating);

  // Hosts emitting dynamic content may mount it directly, including a separately shipped text assistant.
  document.addEventListener('fluid:mount',ev=>mount(ev.target));
  document.addEventListener('fluid:register',ev=>{const n=ev.target;register(n,ev.detail||{});if(n.parentElement?.hasAttribute('data-fluid-group'))invalidate(n.parentElement);});
  window.FluidHost={register,registerFloating,mount,arrive,measureNode,descriptor,relate:C.relate,
    profileChanged(){profileEpoch++;document.querySelectorAll('[data-fluid-group]').forEach(invalidate);},
    inspect:box=>groups.get(box)?.summary||null};
})();
