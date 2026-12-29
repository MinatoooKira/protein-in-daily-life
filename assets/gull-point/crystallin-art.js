import {ease} from '../muscle-model.js';
import {coast,drift,ink,oval,paper,shape,sun,tab} from '../science-art.js';
import {beam,glint,drawEye,layer,objectX} from './eye-optics.js';

const mix=(a,b,v)=>a+(b-a)*v;
function harbour(c,w,h,t,isRing){
  const hzn=h*(isRing?.31:.29);
  coast(c,w,h,hzn,t);
  const s=Math.min(h/660,w/940);
  // Sunlit shallows and the sandy lip of the cove.
  if(!isRing){
    c.save();c.translate(w*.5,h*.53);c.scale(s,s);
    shape(c,'M-1800 -10L-480 -41 -343 1 -238 -3 -191 15 -35 1 88 25 229 7 271 23 523 -3 1800 20V1400H-1800Z','#72cbb7');
    shape(c,'M-1800 56L-478 79 -327 48 -86 85 120 59 271 90 450 46 1800 51V1400H-1800Z','#e5bd84',ink,2.8);
    shape(c,'M-1800 56L-478 79 -327 48 -86 85 120 59 271 90 450 46 1800 51V96L470 67 274 115 121 76 -86 110 -327 73 -464 107 -1800 102Z','#f9db9d');
    for(let i=1;i<=50;i++){
      const x=(i*171.39)%1300-650,y=128+(i*57.17)%240;
      oval(c,x,y,2+i%5,1+i%2,i%2?'#c48650':'#ffe6b2');
    }
    c.translate(-23*Math.sin(t*.85),-18*Math.cos(t*1.23));
    shape(c,'M-1800 -39L-494 19 -310 -5 -172 36 85 4 315 55 542 4 831 38 1800 9V21L826 56 528 19 314 68 91 29 -142 48 -102 40 -213 46 -303 10 -482 35 -1800 -20Z','#e1f5d8');
    c.restore();
  }
}

function shorelineObject(c,img,x,y,size,shadow,isRing){
  layer(c,shadow,()=>{
    c.translate(x,y);c.scale(size/420,size/420);
    oval(c,4,124,153,27,'#193c4147');
    if(isRing)for(const side of [-1,1]){
      c.save();c.scale(side,1);
      shape(c,'M110 128Q197 113 139 99L158 100Q217 127 110 128M179 140Q232 134 214 113Q242 134 179 140Z','#a4e4c9');
      c.restore();
    }
  });
  c.save();
  if(isRing&&shadow>.99){
    c.beginPath();c.rect(x-size/2,y-size/2,size,size*.85);c.clip();
  }
  c.drawImage(img,x-size/2,y-size/2,size,size);c.restore();
  if(isRing)layer(c,shadow,()=>{
    c.translate(x,y);c.scale(size/420,size/420);
    shape(c,'M-173 115L-81 129 -49 125 -15 139 54 128 79 130 170 114V245H-172Z','#368888');
    shape(c,'M-170 113L-82 124 -43 124 -12 132 51 122 81 127 165 116 79 133 57 130 21 139 -16 136 -75 135Z','#ace3c7');
  });
}

// Coarse-grain the many-molecule view before showing visible light.
// The beams here describe refraction and scatter, never single-protein rays.
const centres=[[-65,-85],[64,0],[-43,85]];
const dots=Array.from({length:137},(_,i)=>{
  const a=i*2.399963,r=Math.sqrt(i)*17.6;
  const x=r*Math.cos(a),y=r*Math.sin(a);
  const d=([cx,cy])=>Math.hypot(cx-x,cy-y);
  const center=centres.reduce((p,q)=>d(p)<d(q)?p:q);
  // Some proteins stay in solution even when a large aggregate forms.
  const f=i%6===0?0:1;
  const b=i*6.99,offset=6.5*Math.sqrt(i%37);
  return {a,x,y,dx:f*(center[0]-x+Math.cos(b)*offset),dy:f*(center[1]-y+Math.sin(b)*offset)};
});
function lightField(c,t,packing,clump,protein){
  for(const [x,y] of centres)layer(c,.56*ease(clump,.51,1),()=>{
    oval(c,x,y,44,43,'#94c6ac');
  });
  for(const {x,y,a,dx,dy} of dots){
    const px=x+dx*clump,py=y+dy*clump;
    const sz=32+3*Math.sin(a)+2*clump;
    c.save();c.translate(px+Math.sin(a+t)*1.4,py+Math.cos(a+t)*1.5);c.rotate(a+.09*t);
    c.globalAlpha*=packing;
    c.drawImage(protein,-sz*.5,-sz*.5,sz,sz);c.restore();
  }
}
function scattering(c,t,clump){
  const deflections=[[198,-209],[234,92],[166,205]];
  centres.forEach(([x,y],i)=>{
    const time=t+i*.1;
    beam(c,[[-232,y],[x,y]],time,1,1.53);
    layer(c,1-.84*clump,()=>beam(c,[[x,y],[231,y]],time,1,1.53));
    layer(c,clump,()=>{
      beam(c,[[x,y],deflections[i]],time,clump,1.33);
      glint(c,x,y,11*clump);
    });
  });
}
function microscope(c,models,t,tr,isRing,wide,packing,cluster,span,font){
  c.save();c.scale(span/200,span/200);
  oval(c,3.5,5,208,208,'#233e43bc');
  oval(c,0,0,206,206,paper,ink,2.6);
  oval(c,0,0,199,199,'#26565f',ink,2.5);
  c.save();c.beginPath();c.arc(0,0,197.9,0,Math.PI*2);c.clip();
  shape(c,'M-225 -210H225V-75L90 -126 34 -109 -54 -132 -139 -80 -226 -60Z','#326d71');
  shape(c,'M-209 38L-168 91 -120 113 -50 116 50 152 189 84 223 190V206H-226Z','#204953');
  for(let i=0;i<58;i++){
    const a=i*2.4,r=23*Math.sqrt(i)+21;
    oval(c,r*Math.cos(a)+Math.sin(i+t*.58)*6,r*Math.sin(a)+5*Math.cos(t*.8-i),1.6+i%3,.88+i%2,'#a6f2d339');
  }
  if(packing<1){
    const protein=models.protein(t-9.4,wide);
    if(protein)layer(c,1-packing,()=>c.drawImage(protein,-200,-200,400,400));
  }
  if(packing>0){
    const tile=models.sample();
    if(tile)lightField(c,t,packing,cluster,tile);
    layer(c,ease(t,17.25,18.73),()=>scattering(c,t,cluster));
  }
  c.restore();
  layer(c,(1-ease(wide,.12,.76))*ease(t,10.45,11.1),()=>{
    tab(c,tr('γD 晶状体蛋白','γD-crystallin')+'  ·  1HK0',0,174,Math.min(19,font*200/span),sun,-.024);
  });
  c.restore();
}

// Return to the same moving shell. The advancing veil mixes light from nearby
// points. The sharp half stays registered with the scattered half throughout.
function hazyShell(c,plate,w,h,t,tr,font){
  const a=ease(t,27.82,30.17),x=w*mix(1.15,-.12,a);
  if(a===0)return;
  c.save();c.beginPath();c.rect(x,0,w-x,h);c.clip();
  c.fillStyle='#fff7dd';c.fillRect(x,0,w-x,h);
  c.globalAlpha*=.81;
  c.filter='blur('+Math.max(4,Math.min(h,w)*.012)+'px)';
  c.drawImage(plate,-3,-3,w+6,h+6);c.restore();
  if(x<w&&x>0)shape(c,`M${x} 0V${h}`,null,paper,2.2);
  layer(c,ease(a,.32,.8),()=>tab(c,tr('散射增多','More scattering'),w*.5,h*.19,font,sun));
}

export function drawCrystallin(c,w,h,t,id,tr,models,field,plate,reduced){
  const isRing=id==='rings',portrait=w/h<1.07;
  const slow=reduced?0:t,u=Math.min(w/834,h/638),s=Math.min(w/528,h/660);
  const cx=w*.5,cy=h*(portrait?.418:.43),font=Math.min(23,Math.max(14,w*.017));
  const eyeIn=ease(t,3.13,4.75),eyeOut=isRing?0:ease(t,25.94,27.49);
  const eye=eyeIn*(1-eyeOut),near=isRing?ease(t,21.24,23.42):0,focus=ease(t,23.28,25.98);
  const toFold=ease(t,isRing?9.06:8.54,isRing?10.92:10.35);
  const micro=toFold*(1-ease(t,isRing?18.22:25.38,isRing?20.19:26.84));
  const wide=ease(t,isRing?13.79:12.95,isRing?16.61:15.25);
  const packing=isRing?0:ease(t,15.35,17.06),cluster=ease(t,21.53,23.89);
  const source=objectX(near);
  const alpha=1-ease(micro,.38,.97);
  models.size(452*s*Math.min(1.5,devicePixelRatio));
  c.lineJoin='round';c.lineCap='round';
  if(eye<1)harbour(c,w,h,slow,isRing);
  layer(c,eye,()=>{
    c.drawImage(field,0,0,w,h);drift(c,w,h,slow);
  });
  const xe=cx+16*u;
  if(alpha>0){
    const size=mix(465*s,(isRing?150:177)*u,eye);
    const x=mix(cx,cx+(source-45*near)*u,eye),y=mix(cy,cy+(isRing?47*(1-near):0)*u,eye);
    if(eye>0)layer(c,eye*alpha,()=>{
      c.translate(cx,cy);c.scale(u,u);
      const progress=ease(t,4.84,6.85);
      drawEye(c,{t:slow,farLabel:t<19,source,near,focus,progress,isRing,labels:1-ease(micro,0,.34),
        font:Math.min(28,font/u)},tr);
    });
    const prop=models.target(isRing,reduced?2:t,near);
    layer(c,alpha,()=>{
      shorelineObject(c,prop,x,y,size,1-eye,isRing);
      const shine=(isRing?ease(t,1.78,2.14):1)*(1-eye);
      if(shine>0)glint(c,x+(isRing?0:42)*s,y-(isRing?139:64)*s,14*s*shine*(.5+.5*Math.sin(t*5)));
    });
  }
  if(micro>0){
    const span=mix(9*u,200*s,micro);
    layer(c,ease(micro,0,.17),()=>{
      c.translate(mix(xe,cx,micro),cy);
      microscope(c,models,t,tr,isRing,wide,packing,cluster,span,font);
    });
  }
  if(!isRing&&eyeOut===1){
    const p=plate.getContext('2d');
    if(plate.width!==c.canvas.width||plate.height!==c.canvas.height){
      plate.width=c.canvas.width;plate.height=c.canvas.height;
    }
    p.drawImage(c.canvas,0,0);
    hazyShell(c,plate,w,h,t,tr,font);
  }
}
