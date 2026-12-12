/* The path describes the skin only. Artwork, controls and text occupy an independent layer. */
(function(root){
  'use strict';
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
  const f=x=>+x.toFixed(2);
  const edges=['top','right','bottom','left'];
  const normals=[[0,-1],[1,0],[0,1],[-1,0]];
  const center=r=>[r.x+r.w/2,r.y+r.h/2];
  function anchor(r,i,t=.5){
    return [[r.x+r.w*t,r.y],[r.x+r.w,r.y+r.h*t],[r.x+r.w*(1-t),r.y+r.h],[r.x,r.y+r.h*(1-t)]][i];
  }
  function clearance(pt,rects){
    return Math.min(60,...rects.map(r=>Math.hypot(Math.max(r.x-pt[0],0,pt[0]-r.x-r.w),Math.max(r.y-pt[1],0,pt[1]-r.y-r.h))));
  }
  function relate(parent,child,options={}){
    if(!options.related)return {type:'independent'};
    const cc=center(child),pc=center(parent), g=options.gesture||[0,0];
    let best;
    for(let i=0;i<4;i++)for(const t of [.32,.5,.68]){
      const a=anchor(parent,i,t),n=normals[i], facing=(cc[0]-pc[0])*n[0]+(cc[1]-pc[1])*n[1];
      const b=anchor(child,(i+2)%4,1-t);
      const dist=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const room=clearance(a,options.protected||[]);
      const score=room*.45-dist+facing*.3+(g[0]*n[0]+g[1]*n[1])*.15;
      if(room>2&&(!best||score>best.score))best={score,a,b,side:edges[i],i,t,room,dist};
    }
    if(!best)return {type:'independent'};
    const contained=child.x>=parent.x&&child.y>=parent.y&&child.x+child.w<=parent.x+parent.w&&child.y+child.h<=parent.y+parent.h;
    best.type=options.stack?'stacked':contained?'nested':options.edge?'edge-connected':options.fused?'merged':options.permanent?'connected':best.dist<12?'attached':'bridged';
    return best;
  }
  // Closed periodic cubic through samples of a superellipse. Deformation uses a C2 compact kernel
  // along a local edge coordinate. It is capped by the distance to protected content.
  function contour(rect,options={}){
    const {x,y,w,h}=rect;const pts=[], side=options.side||'top';
    const n=normals[Math.max(0,edges.indexOf(side))],horizontal=n[1]!==0;
    const exponent=clamp(options.curvature||4,2,10), anchorT=options.anchor??.5;
    const at=anchor(rect,edges.indexOf(side),anchorT);
    const amp=clamp(options.bend||0,-Math.min(w,h)*.34,Math.min(w,h)*.22);
    const spread=Math.max(12,(horizontal?w:h)*.28);
    for(let j=0;j<64;j++){
      const a=2*Math.PI*j/64,co=Math.cos(a),si=Math.sin(a);
      let px=x+w/2+w/2*Math.sign(co)*Math.pow(Math.abs(co),2/exponent);
      let py=y+h/2+h/2*Math.sign(si)*Math.pow(Math.abs(si),2/exponent);
      const k=1-clamp(Math.abs(horizontal?px-at[0]:py-at[1])/spread);
      const align=clamp((co*n[0]+si*n[1]-.15)/.65);
      const displacement=amp*k*k*k*(10-15*k+6*k*k)*align;
      px+=n[0]*displacement;py+=n[1]*displacement;pts.push([px,py]);
    }
    let d='M'+pts[0].map(f).join(' ');
    for(let j=0;j<64;j++){
      const a=pts[(j+63)%64],b=pts[j],c=pts[(j+1)%64],e=pts[(j+2)%64];
      d+='C'+[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,...c].map(f).join(' ');
    }
    if(options.hole>0.001){
      const rx=w*.34*options.hole,ry=h*.34*options.hole,cx=x+w/2,cy=y+h/2;
      d+='ZM'+f(cx-rx)+' '+f(cy)+'a'+f(rx)+' '+f(ry)+' 0 1 0 '+f(rx*2)+' 0a'+f(rx)+' '+f(ry)+' 0 1 0 '+f(-rx*2)+' 0';
    }return d+'Z';
  }
  function bridge(rel,parent,child,p,velocity=0){
    if(!rel.a||rel.type==='independent')return '';
    const [ax,ay]=rel.a,[bx,by]=rel.b;
    const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy);if(d<.5)return '';
    const nx=-dy/d,ny=dx/d;
    const size=Math.min(parent.w,parent.h,child.w,child.h);
    const tension=clamp(1-d/(size*1.3+12));
    const width=Math.min(rel.room*.55, size*.15,12)*tension/(1+Math.abs(velocity)*.08);
    const neck=width*(1-smooth(.60,.91,p))*smooth(.04,.25,p);
    if(neck<.25)return '';
    const pt=(t,s)=>[ax+dx*t+nx*neck*s,ay+dy*t+ny*neck*s].map(f).join(' ');
    // Shoulders flatten into endpoint tangents while the mid-neck loses area.
    return 'M'+pt(0,-1.7)+'C'+pt(0,-.3)+' '+pt(1,-.3)+' '+pt(1,-1.7)+'L'+pt(1,1.7)+'C'+pt(1,.3)+' '+pt(0,.3)+' '+pt(0,1.7)+'Z';
  }
  class Phase{
    constructor(x=0){this.x=x;this.v=0;this.target=x;}
    aim(target){this.target=target;return this;}
    step(ms){const t=Math.min(.08,Math.max(0,ms/1000)),w=12,d=this.x-this.target,b=this.v+w*d,k=Math.exp(-w*t);
      this.x=this.target+(d+b*t)*k;this.v=(this.v-w*b*t)*k;
      if(Math.abs(this.x-this.target)<.0005&&Math.abs(this.v)<.006){this.x=this.target;this.v=0;return false;}return true;}
  }
  function sample(parent,child,p,v,options={}){
    const q=clamp(p),rel=relate(parent,child,options);
    const origin=rel.a||center(parent),dest=center(child),growth=smooth(0,.94,q);
    const scale=.035+.965*growth;
    const w=child.w*scale,h=child.h*(.035+.965*smooth(.025,.89,q));
    const r={x:origin[0]+(dest[0]-origin[0])*growth-w/2,y:origin[1]+(dest[1]-origin[1])*growth-h/2,w,h};
    const pull=Math.sin(Math.PI*q);
    const live=relate(parent,r,options);
    return {rel,r,parent:contour(parent,{side:rel.side,anchor:rel.t,curvature:4.6,bend:-Math.min(rel.room||0,Math.min(parent.h,parent.w)*.18)*pull}),
      child:contour(r,{curvature:2.3+3*growth,side:edges[((rel.i||0)+2)%4],bend:pull*Math.min(w,h)*.11}),
      neck:bridge(live,parent,r,q,v),outline:smooth(.02,.22,q),material:smooth(.18,.88,q),light:smooth(.12,.87,q),
      content:smooth(.73,.99,q),reach:scale};
  }
  const api={contour,bridge,relate,sample,Phase,smooth,clamp};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FluidContour=api;
})(globalThis);
