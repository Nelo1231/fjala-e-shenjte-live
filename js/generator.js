/* Fjala e Shenjtë V8. Pure, deterministic planner. Input order is the reading order.
   Host measurements describe live content at a specific usable width. No DOM dependency. */
(function(root) {
  "use strict";
  const clamp = v => Math.max(0, Math.min(1, v));
  const weights = {fit:.25, context:.20, hierarchy:.15, preference:.15, efficiency:.10, balance:.05, harmony:.05, continuity:.05};
  const density = ['minimal','compact','preview','expanded','focused','immersive'];
  const families = {
    action:['capsule','utility-cluster'], calendar:['capsule','nested','asymmetric'],
    gallery:['stack','editorial','budding'], book:['stack','editorial','asymmetric'],
    prayer:['editorial','capsule'], article:['editorial','concave'], media:['editorial','attached','budding'],
    navigation:['asymmetric','capsule','attached'], reader:['editorial'], panel:['edge','bridged'],
    utility:['utility-cluster','capsule'], collection:['stack','asymmetric'], image:['editorial','concave']
  };
  const tracks = 8;
  const spanWidth = (w,g,s) => (w+g)*s/tracks-g;
  function validate(p, entities, width, gap=0) {
    if (!p || p.items.length!==entities.length) return 'entity-count';
    let last=null;
    for (let i=0;i<p.items.length;i++) {
      const a=p.items[i], e=entities[i];
      if (e.id!==a.id || a.scope!==e.scope) return 'scope/order';
      if (![a.x,a.y,a.w,a.h].every(Number.isFinite) || a.w+0.02<Math.max(44,e.minWidth||44) || a.h<44) return 'minimum';
      if (a.x<-.02||a.y<0||a.x+a.w>width+.02||a.y+a.h>p.height+.02) return 'bounds';
      if(last && (last.y>a.y || (last.y===a.y && last.x>=a.x))) return 'reading-order';
      for(let j=i-1;j>=0;j--) {
        const b=p.items[j];
        if(a.x<b.x+b.w+gap-.02 && a.x+a.w+gap-.02>b.x && a.y<b.y+b.h+gap-.02 && a.y+a.h+gap-.02>b.y) return 'collision';
      }
      last=a;
    }
    return null;
  }
  // Ordered partitions of a finite track lattice. Dimensions remain continuous with viewport width.
  function partitions(total,n,min=2) {
    if(n===1)return total>=min?[[total]]:[];
    const out=[];
    for(let s=min;s<=total-(n-1)*min;s++)
      for(const rest of partitions(total-s,n-1,min)) out.push([s,...rest]);
    return out;
  }
  function plan(entities, options={}) {
    const width=options.width, gap=options.gap??10, limit=Math.min(160,options.limit||100);
    if(!Number.isFinite(width)||width<44||!Number.isFinite(gap)||gap<0||!entities.length) return {candidates:[],rejected:{viewport:1}};
    if(new Set(entities.map(e=>e.id)).size!==entities.length)throw Error('Duplicate entity');
    if(new Set(entities.map(e=>e.scope)).size>1)throw Error('Cross-scope composition');
    const tuning={...weights,...options.weights}, rejected={}, measured=new Map();
    const reject=why=>{rejected[why]=(rejected[why]||0)+1;};
    const previous=new Map((options.previous?.items||[]).map(x=>[x.id,x]));
    const intent=options.intent, beam=Math.min(240,Math.max(limit,options.beam||112));
    const states=Array.from({length:entities.length+1},()=>[]);
    states[0].push({items:[],height:0,value:0,key:'',structure:'',sums:{}});
    function prune(rows) {
      rows.sort((a,b)=>b.value-a.value || a.height-b.height || (a.key<b.key?-1:a.key>b.key?1:0));
      const keys=new Set(), shapes=new Set(), out=[], extras=[];
      for(const p of rows) {
        if(keys.has(p.key))continue;
        keys.add(p.key);
        if(!shapes.has(p.structure)){shapes.add(p.structure);out.push(p);}else extras.push(p);
        if(out.length===beam)break;
      }
      return out.concat(extras.slice(0,Math.max(0,beam-out.length)));
    }
    function rowAt(start,spans) {
      const items=[], sums={}, add=(k,v)=>{sums[k]=(sums[k]||0)+clamp(v);};
      let x=0,h=0,area=0,center=0,totalPriority=0;
      for(const [j,span] of spans.entries()){
        const e=entities[start+j], w=spanWidth(width,gap,span);
        if(w+.02<Math.max(44,e.minWidth||44) || e.fullWidth && span!==tracks){reject('minimum-width');return;}
        const key=start+j+':'+span;
        if(!measured.has(key))measured.set(key,e.measure(w));
        const m=measured.get(key);
        if(!m||m.reason||!Number.isFinite(m.h)||m.h<44){reject(m?.reason||'content-fit');return;}
        const ctx=clamp(e.context||0), pref=clamp(e.preference||0);
        const prominence=w/width, preferred=Math.min(width,e.preferredWidth||230);
        const direct=intent===e.id;
        const target=direct?1:clamp((preferred/width)*.64+.31*ctx+.28*pref);
        const fam=e.families||families[e.kind]||families.navigation;
        const family=m.family||fam[(m.h<72 && fam.includes('capsule'))?fam.indexOf('capsule'):0];
        const material=m.material||e.material||(e.artwork?'image-glass':(e.kind==='reader'||e.kind==='prayer'?'paper':'satin'));
        const q=previous.get(e.id), metrics=m.fit??(1-Math.abs(w-preferred)/Math.max(width,preferred));
        add('fit',metrics);add('context',1-Math.abs(prominence-(direct?1:.26+.68*ctx)));
        add('preference',1-Math.abs(prominence-(.26+.62*pref)));add('hierarchy',1-Math.abs(prominence-target));
        add('harmony',e.materials&&!e.materials.includes(material)?0:1);
        add('continuity',q?1-Math.min(1,(Math.abs(q.w-w)+Math.abs(q.h-m.h))/width):1);
        items.push({id:e.id,scope:e.scope,x,w,h:Math.ceil(m.h),span,mode:m.mode||'preview',family,material});
        h=Math.max(h,Math.ceil(m.h));area+=w*Math.ceil(m.h);
        const mass=w*Math.ceil(m.h)*(.7+ctx*.3);center+=(x+w/2)*mass;totalPriority+=mass;
        x+=w+gap;
      }
      const n=items.length;
      sums.efficiency=n*clamp(area/(width*h))*(.45+.55*Math.min(1,Math.max(105,width/2.8)/Math.max(1,h)));
      sums.balance=n*clamp(1-2*Math.abs(center/totalPriority/width-.5));
      return {items,h,sums};
    }
    for(let i=0;i<entities.length;i++){
      if(!states[i].length)continue;
      const bases=prune(states[i]);
      for(let n=1;n<=Math.min(3,entities.length-i);n++){
        const dest=states[i+n];
        for(const spans of partitions(tracks,n)){
          const row=rowAt(i,spans);if(!row)continue;
          for(const base of bases){
            const y=base.height+(i?gap:0), items=row.items.map(a=>({...a,y}));
            const sums={}; let value=0;
            for(const k of Object.keys(weights)){
              sums[k]=(base.sums[k]||0)+row.sums[k];value+=sums[k]*tuning[k];
            }
            let drift=base.drift||0;
            for(const a of items){const q=previous.get(a.id);if(q)drift+=Math.min(1,(Math.abs(q.x-a.x)+Math.abs(q.y-y))/width);}
            // A direct expansion must occupy the widest feasible span.
            const direct=items.find(a=>a.id===intent);
            const intentGain=(base.intentGain||0)+(direct?4*direct.w/width:0);
            dest.push({items:[...base.items,...items],height:y+row.h,key:base.key+'/'+spans.join('.'),structure:base.structure+n,sums,drift,intentGain,value:value+intentGain-.07*drift});
          }
        }
        states[i+n]=prune(dest);
      }
    }
    const valid=[], geo=new Set();
    for(const p of prune(states[entities.length])){
      const fail=validate(p,entities,width,gap);
      if(fail){reject(fail);continue;}
      const signature=p.items.map(a=>[a.x,a.y,a.w,a.h].map(v=>Math.round(v*10)).join(',')).join('|');
      if(geo.has(signature))continue;geo.add(signature);
      p.score=p.value/entities.length;
      p.metrics=Object.fromEntries(Object.entries(p.sums).map(([k,v])=>[k,v/entities.length]));
      valid.push(p);
    }
    valid.sort((a,b)=>b.score-a.score||a.height-b.height||a.key.localeCompare(b.key));
    const candidates=valid.slice(0,limit);
    const best=candidates[0], old=candidates.find(p=>p.key===options.previous?.key);
    const retain=old&&!intent&&(options.cooldown||best.score-old.score<(options.hysteresis??.012));
    return {selected:retain?old:best,candidates,rejected,measured:measured.size,width,gap};
  }
  const api={plan,validate,weights,families,density,tracks,spanWidth};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.FluidGenerator=api;
})(globalThis);
