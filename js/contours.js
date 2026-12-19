/* The path describes the skin only. Artwork, controls and text occupy an independent layer. */
(function(root){
  'use strict';
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const f=x=>+x.toFixed(2);
  const edges=['top','right','bottom','left'];
  const normals=[[0,-1],[1,0],[0,1],[-1,0]];
  function anchor(r,i,t=.5){
    return [[r.x+r.w*t,r.y],[r.x+r.w,r.y+r.h*t],[r.x+r.w*(1-t),r.y+r.h],[r.x,r.y+r.h*(1-t)]][i];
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
  const api={contour};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FluidContour=api;
})(globalThis);
