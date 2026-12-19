/* Fjala e Shenjtë · susta e dosjeve që hapen në vend («Hapësirë mes rreshtave», js/layers.js).
   Lëvizja e faqeve dhe e shtresave është te js/rrjedha.js. */
(function(root){
'use strict';
// Closed-form critical damping. Retargeting leaves both position and velocity intact.
class Spring{
 constructor(value=0){this.x=value;this.v=0;this.goal=value}
 tick(dt,rate=1){const w=6.3, d=this.x-this.goal,b=this.v+w*d,t=Math.min(.1,dt)*rate,k=Math.exp(-w*t);
 this.x=this.goal+(d+b*t)*k;this.v=(this.v-w*b*t)*k;
 if(Math.abs(this.x-this.goal)<.00045&&Math.abs(this.v)<.003){this.x=this.goal;this.v=0}return this.x}
}
root.FjalaMotion={Spring};
})(typeof window==='undefined'?globalThis:window);
