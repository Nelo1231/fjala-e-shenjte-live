/* Shtresa e kartave (FluidHost): nyjat ekzistuese mbajnë dëgjuesit, rrugët, fokusin dhe rendin.
   Forma është një e vetme për gjithë app-in: drejtkëndësh simetrik me qoshe të njëjta, i vizatuar vetëm nga css/qelq.css.
   Këtu nuk llogaritet asnjë kontur, asnjë clip-path dhe asnjë faqosje me matje (motori i vjetër generator/contours nuk ngarkohet më):
   grupi merr vetëm kutitë .v8-unit, medaljonin e simbolit, ngjyrën e kartës (TONES) dhe shenjën e kartës teke në fund. */
(function(){
  'use strict';
  const FX=window.FX;
  if(!FX?.active)return;
  const registered=new WeakMap(), groups=new WeakSet(), panels=new WeakMap(), activePanes=new Set();
  const scopeOf=()=>FX.learn?.module()||'kreu';
  const route=()=>location.hash.replace(/^#\/?/,'').split('/')[0];
  const privateRoute=k=>/^(rrefimi|shqyrtimi|shenime|diptiket|kungimi|kanuni|mjekesia|autori|au-|mbrojtesi|emri|sfida|lutja|kathizma)/.test(k);
  const rect=el=>{const r=el.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height};};
  const overlaps=(a,b,tol=1)=>a.x<b.x+b.w-tol&&a.x+a.w>b.x+tol&&a.y<b.y+b.h-tol&&a.y+a.h>b.y+tol;
  const RIC0=window.requestIdleCallback||(f=>setTimeout(()=>f({timeRemaining:()=>8}),40));
  function descriptor(el,provided=registered.get(el)||{}){
    const href=provided.route||el.getAttribute('href')||el.dataset.url||'', key=href.replace(/^#\//,'').split('/')[0];
    const id=provided.id||href||el.id||el.dataset.id||el.dataset.ntb||el.dataset.s||el.textContent.trim().slice(0,80);
    return {...provided,id,scope:provided.scope||scopeOf(),node:el,key,route:href,
      relationships:provided.relationships||window.FSX?.groups?.[key]?.[1]?.map(x=>({route:'#/'+x[0],label:x[2],icon:window.FSX.icon?.(x[1])}))||[]};
  }
  function register(el,cap={}){if(el instanceof Element)registered.set(el,cap);return el;}

  /* ---------- grupet e kartave ---------- */
  const waiting=new Set();let queued=0;
  const schedule=box=>{waiting.add(box);if(!queued)queued=requestAnimationFrame(()=>{queued=0;const bs=[...waiting];waiting.clear();for(const b of bs)if(b.isConnected)compose(b);});};
  const members=box=>[...box.children].filter(n=>!n.hidden&&!n.matches('[data-fluid-decoration],.fx-nested')&&!n.querySelector(':scope > .fx-nested, :scope > [hidden]'));
  function mountGroup(box){
    if(groups.has(box)){schedule(box);return;}
    if(privateRoute(route())||box.closest('[data-fluid-preserve],article,[role="dialog"]'))return;
    groups.add(box);compose(box);
    // përmbajtja që vjen më vonë ose që fshihet nga kërkimi: vetëm këto dy ndryshime rishikojnë grupin
    new MutationObserver(ms=>{if(ms.some(m=>m.type==='attributes'?m.target!==box&&m.target.parentNode===box||m.target.parentNode?.matches?.('.v8-unit'):[...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&!n.matches('[data-fluid-decoration]'))))schedule(box);})
      .observe(box,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  }
  function compose(box){
    const nodes=members(box);if(!nodes.length)return;
    contextLinks(box,nodes);
    const ns=members(box), rows=ns.every(n=>(n.matches('.v8-unit')?n.firstElementChild:n)?.matches('.kl-i, .site-link'));
    if(box.classList.contains('q-rows')!==rows)box.classList.toggle('q-rows',rows);
    if(box.classList.contains('q-tiles')===rows)box.classList.toggle('q-tiles',!rows);
    // numër tek: karta e fundit zë gjithë rreshtin
    ns.forEach((n,i)=>{const solo=!rows&&i===ns.length-1&&ns.length%2===1;if(n.classList.contains('q-solo')!==solo)n.classList.toggle('q-solo',solo);});
  }
  function clearDetached(){for(const pane of activePanes)if(!pane.isConnected)activePanes.delete(pane);}
  // Kartat me simbol (dyert, hyrjet, grupet, gazetat, listat, thirrjet) marrin të njëjtën logjikë kudo.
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
  let serial=0;
  function contextLinks(box,nodes){
    const es=nodes.map(n=>n.matches('.v8-unit')?{node:n,unit:true}:descriptor(n));
    let pane=panels.get(box);
    if(!pane&&es.some(e=>!e.unit&&e.relationships.length)){pane=document.createElement('div');pane.className='v8-context';pane.dataset.fluidDecoration='';pane.hidden=true;
      box.after(pane);panels.set(box,pane);}
    for(const e of es){
      if(e.unit){const n=e.node.firstElementChild;if(n?.matches(BUD_SEL)&&!e.node._bud)tone(e.node,n);continue;}
      const rel=e.relationships.length>0;
      if(e.node.parentElement!==box||!(rel?e.node.matches('a'):e.node.matches(BUD_SEL)))continue;
      if(!rel&&!symOf(e.node))continue;
      // një kuti rreth kartës: elementi origjinal mban dëgjuesit dhe rrugën e vet
      const cell=document.createElement('div');cell.className='v8-unit';box.insertBefore(cell,e.node);cell.append(e.node);
      if(rel){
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
      if(e.node.matches(BUD_SEL))tone(cell,e.node);
    }
  }
  const seeded=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296;};
  // ngjyra të ngopura dhe të forta: mesi i ndritshëm, buza e thellë
  const TONES=[['#9c1f38','#5a0f20','#2a0610','255,170,130'],['#1f56b8','#133276','#081738','150,200,255'],['#178a5e','#0c5236','#04261a','150,240,180'],
    ['#b07a10','#6a4606','#2e1d02','255,214,110'],['#7a2cb8','#46156e','#200836','220,170,255'],['#0f8a92','#085257','#03272a','130,235,235'],
    ['#b84a16','#6c260a','#2e0f03','255,180,120'],['#3f46c8','#252a7c','#0e1040','180,185,255'],['#a3247e','#5e1048','#2a0620','255,160,220'],
    ['#5f8a1c','#37520e','#172405','215,240,130']];
  // çdo kartë merr ngjyrën e vet nga gama (fqinjët kurrë të njëjtë); qelqin, dritën dhe hijen i vizaton css/qelq.css mbi --t0/--t1/--t2
  function tone(cell,node){
    if(cell._bud||!symOf(node))return;
    cell._bud=true;node.classList.add('v8-bud','v8-toned');cell.classList.add('v8-budded');
    const box=cell.parentNode,idx=Math.max(0,[...box.children].indexOf(cell)),base=Math.floor(seeded('tone:'+(location.hash.split('/')[1]||'')+':'+(box.className||'').replace(/\s*\bq-(rows|tiles)\b/g,''))*TONES.length);
    const t=node.getAttribute('data-tone')==='gold'?['#c8952c','#8a5a12','#3d2606','255,214,120']:TONES[(base+idx)%TONES.length];
    node.style.setProperty('--t0',t[0]);node.style.setProperty('--t1',t[1]);node.style.setProperty('--t2',t[2]);node.style.setProperty('--t3','rgb('+t[3]+')');
  }
  // Atlas IX: nënkategoritë dalin si shtresë mbi faqen (me ngjyrën e kartës), jo brenda rreshtit
  const toneOf=n=>{const cs=getComputedStyle(n),v=k=>cs.getPropertyValue(k).trim();return {'--t0':v('--t0')||'#5a1c28','--t1':v('--t1')||'#33101a','--t2':v('--t2')||'#1d0a0f','--t3':v('--t3')||'rgb(236,170,120)'};};
  const specOf=(node,rels)=>({title:((node.querySelector(':scope > b, .gzc-t, .mtf-t, b')||node).textContent||'').trim(),sym:node.querySelector('.v8-sym')?.innerHTML||'',
    tone:toneOf(node),items:rels.map(a=>({route:a.route,label:a.label,icon:a.icon,invoke:a.invoke,children:a.children}))});
  function togglePanel(box,pane,button,e){
    const inlineScripture=e.key==='leximet'&&/^(lexo|sot)$/.test(route());
    if(window.AxLayers&&!inlineScripture){window.AxLayers.sheet(specOf(e.node,e.relationships),e.node);return;}
    const was=pane._fluid, open=!(was?.button===button&&was.open);
    if(was&&was.button!==button){was.button.setAttribute('aria-expanded','false');was.node.setAttribute('aria-expanded','false');was.button.parentNode?.classList.remove('v8-open');}
    const cell=button.parentNode;
    if(was?.button!==button){
      activePanes.add(pane);pane.textContent='';
      for(const action of e.relationships){const a=document.createElement('a');a.href=action.route||'#';
        if(action.icon){const i=document.createElement('i');i.className='v8-ci';i.setAttribute('aria-hidden','true');i.innerHTML=action.icon;a.append(i);}
        const s=document.createElement('span');s.textContent=action.label;a.append(s);
        if(action.invoke)a.addEventListener('click',ev=>{ev.preventDefault();action.invoke();});
        pane.append(a);}
      // nënkategoritë hyjnë pas kartës së fundit të rreshtit që shihet, dhe shtyjnë vetëm ato poshtë
      if(pane.parentNode===box)pane.remove();
      const top=cell.getBoundingClientRect().top;let last=cell;
      for(let n=cell.nextElementSibling;n;n=n.nextElementSibling){if(n===pane||n.matches('.v8-context'))continue;
        if(Math.abs(n.getBoundingClientRect().top-top)<10)last=n;else break;}
      last.after(pane);
    }
    pane._fluid={button,node:e.node,open};
    button.setAttribute('aria-expanded',String(open));e.node.setAttribute('aria-expanded',String(open));cell.classList.toggle('v8-open',open);
    if(!open&&pane.contains(document.activeElement))e.node.focus({preventScroll:true});
    pane.hidden=!open;
    if(open){if(!privateRoute(e.key))FX.learn?.pref(scopeOf(),e.key,1);
      if(!FX.reduced()&&pane.animate)pane.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:160,easing:'cubic-bezier(.2,.8,.25,1)'});}
  }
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
      if(el._lg||!el.isConnected||el.closest(LG_SKIP))continue;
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
  function mount(root){
    if(!root||!root.querySelectorAll||privateRoute(route()))return;
    if(root.matches('[data-fluid-group]'))mountGroup(root);
    for(const b of root.querySelectorAll('[data-fluid-group]'))mountGroup(b);
  }
  const panes=()=>[document.getElementById('paneList'),document.getElementById('paneMain')];
  const legibleSoon=()=>RIC0(()=>panes().forEach(legible),{timeout:700});
  function arrive(){refreshFloating();clearDetached();panes().forEach(mount);legibleSoon();}
  document.addEventListener('toggle',ev=>{if(ev.target.open)mount(ev.target);},true);
  {let q=0;const mo=new MutationObserver(()=>{if(q)return;q=1;RIC0(()=>{q=0;panes().forEach(legible);},{timeout:700});});
    for(const el of panes())if(el)mo.observe(el,{childList:true,subtree:true});}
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
  document.addEventListener('fluid:register',ev=>{const n=ev.target;register(n,ev.detail||{});if(n.parentElement?.hasAttribute('data-fluid-group'))schedule(n.parentElement);});
  window.FluidHost={register,registerFloating,mount,arrive,descriptor,profileChanged(){}};
})();
