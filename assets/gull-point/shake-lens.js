import {waterLight,drift,tab,ink as pen,sun} from '../science-art.js';
import {glassLayout,drawGlass,shore} from './shore-comparison.js';
import {ease} from '../muscle-model.js';
import {loadWhey} from './shake-structure.js';
import {molecularView} from './whey-molecule.js';

const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const tau=Math.PI*2;
// Measured from entry into the cup. Let the question lead the second glass.
export const sandExampleAt=33.2;
const font=(px)=>px+'px "Pelago Prose","PingFang SC","Microsoft YaHei",sans-serif';

function sheet(canvas,w,h,ratio){
  const width=Math.round(w*ratio),height=Math.round(h*ratio);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const c=canvas.getContext('2d');c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);return c;
}
function oval(c,x,y,rx,ry,fill){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill();
}
function leader(c,p,x,y,label,size,alpha){
  if(alpha<=0)return;
  c.save();c.globalAlpha=alpha;c.lineCap='round';c.lineJoin='round';
  c.font=font(size);
  const half=c.measureText(label).width*.5+size*.7;
  x=clamp(x,half,c.canvas.clientWidth-half);
  const dir=Math.sign(p[1]-y);
  const base=y+dir*size*.65;
  const foot=clamp(p[0],x-half+size*.65,x+half-size*.65);
  c.beginPath();c.moveTo(foot-6,base);c.lineTo(p[0],lerp(base,p[1],.81));c.lineTo(foot+8,base);
  c.strokeStyle=pen;c.fillStyle='#fff1d2';c.lineWidth=1.6;c.fill();c.stroke();
  tab(c,label,x,y,size);c.restore();
}
function speech(c,p,w,h,zh,alpha){
  if(alpha<=0)return;
  const size=clamp(Math.min(w*.054,h*.041),19,31);
  const bw=size*(zh?5.8:6.85),bh=size*2.46;
  const x=clamp(p[0]-bw*.89,w*.045,w*.955-bw),y=clamp(p[1]-bh-clamp(h*.12,35,76),h*.11,h*.59-bh);
  const a=clamp(p[0]-x,bw*.26,bw*.83),tipY=p[1]-7;
  c.save();c.globalAlpha=alpha;c.strokeStyle='#2d4e4b';c.lineWidth=2.1;c.lineJoin='round';
  function path(d){c.beginPath();c.moveTo(x+11,y+d);c.quadraticCurveTo(x+3,y+d,x+2,y+10+d);c.lineTo(x,y+bh-8+d);
    c.quadraticCurveTo(x,y+bh+d,x+10,y+bh+d);c.lineTo(x+a-12,y+bh+d);c.lineTo(p[0],tipY+d);c.lineTo(x+a+7,y+bh+d);
    c.lineTo(x+bw-13,y+bh+d);c.quadraticCurveTo(x+bw,y+bh+d,x+bw,y+bh-12+d);c.lineTo(x+bw+2,y+10+d);
    c.quadraticCurveTo(x+bw+2,y+d,x+bw-11,y+d);c.closePath();}
  path(3);c.fillStyle='rgba(31,66,62,.45)';c.fill();path(0);c.fillStyle='#fff2d3';c.fill();c.stroke();
  c.textAlign='center';c.font=font(size*.53);c.fillStyle='#746e52';c.fillText(zh?'丝氨酸':'Serine',x+bw*.5,y+bh*.36);
  c.font=font(size);c.fillStyle='#2c4947';c.fillText(zh?'我喜欢水！':'I like water!',x+bw*.5,y+bh*.80);c.restore();
}
export function shakeLens(E,field,zh){
  const [back,world,overlay,credit]=field.children;
  let model,disposed=false,failed=false,paper;
  const ready=loadWhey().then(data=>{if(!disposed)model=molecularView(E,world,data);});
  ready.catch(()=>{failed=true;});
  return {ready,draw(t){
    const w=field.clientWidth,h=field.clientHeight;if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio,1.65,1800/Math.max(w,h)),c=sheet(back,w,h,ratio),ink=sheet(overlay,w,h,ratio);
    if(!paper||paper.width!==w||paper.height!==h)paper=waterLight(w,h);
    // Close the same circular microscope onto the drink. The camera, water
    // and chain share a single centre and aperture throughout the pull-back.
    const compare=ease(t,27.75,29.84),glass=glassLayout(w,h,t-sandExampleAt);
    const dissolve=ease(t,29.61,30.48);
    const cy=lerp(h*.5,glass.cy+glass.gh*.085,compare);
    const radius=lerp(Math.hypot(w,h)*.51,glass.gw*.269,compare)*(1-dissolve*.2);
    if(compare>0){
      shore(c,w,h,t);
      drawGlass(c,glass,zh);
    }
    if(dissolve<1){
      c.save();c.globalAlpha=1-dissolve;
      if(compare>0){c.beginPath();c.arc(w*.5,cy,radius,0,tau);c.clip();}
      c.drawImage(paper,0,0);drift(c,w,h,t);c.restore();
      if(compare>0){
        ink.save();ink.globalAlpha=1-dissolve;
        ink.beginPath();ink.arc(w*.5,cy,radius,0,tau);
        ink.strokeStyle=pen;ink.lineWidth=7;ink.stroke();
        ink.strokeStyle='#fff0ce';ink.lineWidth=3.5;ink.stroke();ink.restore();
      }
    }
    const pose=dissolve<1?model?.draw(t,w,h):null;
    const s=lerp(1,glass.gw*.83/Math.min(w,h),compare);
    world.style.transform='translateY('+(cy-h*.5)+'px) scale('+s+')';
    world.style.clipPath=compare>0?'circle('+(radius/s)+'px at 50% 50%)':'none';
    world.style.opacity=1-dissolve;
    credit.style.opacity=String(ease(t,.6,2)*(1-ease(t,26.5,28.5)));
    if(!pose){if(failed)credit.textContent=zh?'乳清蛋白 · 结构图未能载入':'Whey protein · structure unavailable';return;}
    const size=clamp(Math.min(w*.044,h*.029),15,23);
    const marker=ease(t,4.7,5.8)*(1-ease(t,9.1,10.5));
    if(marker>0){
      const [x,y]=pose.serine,r=lerp(13,20,pose.close);ink.save();ink.globalAlpha=marker;ink.strokeStyle='#ffe3a3';ink.lineWidth=2;
      ink.beginPath();ink.arc(x,y,r,0,tau);ink.stroke();ink.restore();
      leader(ink,[x,y-r],clamp(x+w*.065,w*.18,w*.81),clamp(y-h*.105,h*.15,h*.62),zh?'丝氨酸':'Serine',size,marker);
    }
    const inset=ease(t,8.7,10.4)*(1-ease(t,17.8,20.1));
    if(inset>0){
      const r=clamp(Math.min(h*.098,w*.109),34,78),mx=w-r-w*.038,my=r+h*.055;
      ink.save();ink.globalAlpha=inset;oval(ink,mx+2,my+3,r+3,r+3,pen);oval(ink,mx,my,r+2,r+2,pen);oval(ink,mx,my,r,r,'#3f8180');
      ink.strokeStyle='#fff0ce';ink.lineWidth=3;ink.beginPath();ink.arc(mx,my,r,0,tau);ink.stroke();
      const half=r*.91;ink.drawImage(pose.map,mx-half,my-half,2*half,2*half);
      const px=mx+2*half*(pose.pin[0]-.5),py=my+2*half*(pose.pin[1]-.5);
      oval(ink,px,py,3,3,'#ffcb71');ink.strokeStyle='#ffe2a2';ink.beginPath();ink.arc(px,py,6,0,tau);ink.stroke();
      tab(ink,zh?'整条蛋白链':'Whole chain',mx,my+r+size*.28,clamp(r*.26,12,17),sun);ink.restore();
    }
    speech(ink,pose.serine,w,h,zh,ease(t,10,10.6)*(1-ease(t,14.3,15)));
    const tip=pose.tip;
    leader(ink,[tip[0],tip[1]-size*.49],clamp(tip[0]+w*.055,w*.16,w*.81),clamp(tip[1]-h*.16,h*.21,h*.64),
      zh?'亲水基团':'Water-loving group',size,ease(t,13.35,14.25)*(1-ease(t,17.15,17.85)));
    const water=pose.water;
    leader(ink,[water[0]+size*.32,water[1]+size*.34],clamp(water[0]+w*.052,w*.2,w*.87),clamp(water[1]+h*.13,h*.20,h*.72),
      zh?'水分子':'Water molecule',size,ease(t,11.3,12.25)*(1-ease(t,14.2,14.65)));
  },dispose(){disposed=true;model?.dispose();}};
}
