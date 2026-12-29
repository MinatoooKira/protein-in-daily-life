import {openingBreakfast} from './opening-breakfast.js';
import {drawSea,releaseSea} from './opening-water.js';
// The three spreads share the same camera as the porch reveal. Times are
// absolute so that seeking, skipping and tab suspension don't desync the cut.
const ink='#263c3c',paper='#fff4da',gold='#ffd16a';
const beats=[
  {start:0,zh:['说起蛋白质，','你也许会想到早餐桌上的','一颗鸡蛋。'],
    en:['When you think of protein,','you might picture','an egg at breakfast.']},
  {start:4.8,zh:['可就在你伸手去拿它时，','肌肉里的蛋白质','也在出力。'],
    en:['But as you reach for that egg,','proteins in your muscles','are already at work.']},
  {start:10.2,zh:['我们每天都和蛋白质打交道。','你见过它们','工作的样子吗？'],
    en:['You meet proteins every day.','Have you ever seen them','at work?']}
];
export const porchReveal=15.72,prologueEnd=porchReveal+2.65;
const clamp=t=>Math.max(0,Math.min(t,1));
function smooth(t,a,b){const u=clamp((t-a)/(b-a));return u*u*(3-2*u);}
function pop(t){
  const u=clamp(t)-1;
  return 1+2.15*u*u*u+1.15*u*u;
}
const font=size=>'400 '+size+'px "Pelago Prose", "PingFang SC", sans-serif';
function fill(g,color,points){
  g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);
  g.closePath();g.fillStyle=color;g.fill();
}

// A calligraphic stroke tapers at both ends. Used for the egg loop, pull
// marks, and the double underline.
function stroke(g,point,width,color,progress=1){
  if(progress<=0)return;
  const outer=[],inner=[];
  for(let i=0;i<=60;i++){
    const u=i/60*progress,[x,y]=point(u),[nx,ny]=point(u+.001);
    const r=width*(.13+.87*Math.sin(Math.PI*i/60)**.54)/Math.max(.00001,Math.hypot(ny-y,nx-x));
    const dx=(ny-y)*r,dy=(x-nx)*r;
    outer.push([x+dx,y+dy]);inner.push([x-dx,y-dy]);
  }
  fill(g,color,outer.concat(inner.reverse()));
}
function ticks(g,x,y,side,t,color){
  const show=smooth(t,0,.24);
  if(!show)return;
  for(let i=-1;i<=1;i++){
    const d=show*(i===0?54:39)*(1+.12*Math.sin(3*t));
    const px=x+side*(1-show)*10,py=y+i*19;
    fill(g,color,[[px,py],[px+side*d,py+i*24-4],[px+side*d*.91,py+i*24+5]]);
  }
}
function letterpress(g,text,size,tint){
  g.font=font(size);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  if(tint!==ink){
    g.strokeStyle=ink;g.fillStyle=ink;g.lineWidth=size*.077;
    g.strokeText(text,.028*size,.047*size);g.fillText(text,.028*size,.047*size);
    g.strokeText(text,0,0);
  }
  g.lineWidth=size*(tint===ink?.012:.018);g.strokeStyle=tint;
  g.strokeText(text,0,0);g.fillStyle=tint;g.fillText(text,0,0);
}

// Composite the dark extrusion and the face once, then fade the finished
// letter as a single piece. Otherwise the three ink passes darken on arrival.
const sheets=new WeakMap();
function stamp(g,text,size,tint){
  let glyphs=sheets.get(g);
  if(!glyphs){glyphs=new Map();sheets.set(g,glyphs);}
  const key=[text,size,tint].join('|');
  let glyph=glyphs.get(key);
  if(!glyph){
    if(!document.fonts.check(font(size),text)){
      letterpress(g,text,size,tint);
      return;
    }
    const ratio=2;
    const width=Math.ceil(g.measureText(text).width+size*.6),height=Math.ceil(size*1.6);
    const image=document.createElement('canvas');
    image.width=width*ratio;image.height=height*ratio;
    const ctx=image.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,image.width/2,image.height/2);
    letterpress(ctx,text,size,tint);
    glyph={image,width,height};glyphs.set(key,glyph);
  }
  g.drawImage(glyph.image,-glyph.width/2,-glyph.height/2,glyph.width,glyph.height);
}

// Measure words together in English, individual handwritten glyphs in Chinese.
// The phrase stays anchored to the same baseline as its letters settle.
function line(g,zh,text,y,size,color,age,mode='rise',limit=876){
  if(age<0)return;
  const letters=zh?Array.from(text):text.split(' ');
  g.font=font(size);
  const widths=letters.map(s=>g.measureText(s).width),gap=zh?size*.047:g.measureText(' ').width;
  const full=widths.reduce((sum,w)=>sum+w,0)+gap*(letters.length-1);
  const hanging=zh&&/[，。]$/.test(text)?size*.47:0;
  const fit=Math.min(1,limit/(full-hanging));
  g.save();g.translate(0,y);g.scale(fit,fit);
  let x=-(full-hanging)/2;
  for(let i=0;i<letters.length;i++){
    const cx=x+widths[i]*.5;
    x+=widths[i]+gap;
    const delay=Math.min(.4,(letters.length-1)*.137)*i/Math.max(1,letters.length-1);
    const u=age-delay;
    if(u<0)continue;
    const spring=pop(u/.51),fly=1-smooth(u,0,.42);
    const bounce=mode==='land'?(1-spring)*-.49:fly*.44;
    const pull=mode==='pull'?(Math.sin(Math.PI*smooth(age,1.05,1.85))+.42*Math.sin(Math.PI*smooth(age,2.4,3.1))):0;
    const reach=mode==='reach'?Math.sin(Math.PI*smooth(age,.55,1.5)):0;
    const tilt=(.023*Math.sin(i*8+2.5)+(1-spring)*.22)*(mode==='rise'?.4:1);
    g.save();g.globalAlpha*=smooth(u,0,.16);
    g.translate(cx*(1+fly*.11-pull*.075+reach*.045),size*(bounce+.014*Math.sin(i*5.2)+.03*pull));
    g.rotate(tilt);
    g.scale(.87+.13*spring-.055*pull+.025*reach,.64+.36*spring+.12*pull);
    stamp(g,letters[i],size,typeof color==='function'?color(i):color);
    g.restore();
  }
  g.restore();
}
function egg(g,zh,words,t){
  line(g,zh,words[0],-165,zh?56:64,ink,t-.08);
  line(g,zh,words[1],-64,zh?75:90,paper,t-.42);
  const progress=smooth(t,1.92,2.7);
  const cx=zh?132:-261,rx=zh?193:165,ry=zh?107:91;
  const loop=u=>{
    const a=4.05+u*6.79;
    return [cx+(rx+9*u)*Math.cos(a),108+(ry+6*u)*Math.sin(a)-10*Math.cos(a)-9*u];
  };
  stroke(g,loop,4.6,paper,progress);
  // Reserve room beside the emphasis so the chalk never crosses a glyph.
  if(zh){
    g.save();g.translate(-205,0);
    line(g,true,words[2].slice(0,2),105,109,paper,t-.95,'land');
    g.translate(340,0);
    line(g,true,words[2].slice(2,4),96,141,gold,t-1.22,'land');
    g.restore();
  }else{
    g.save();g.translate(-261,0);
    line(g,false,'an egg',95,86,gold,t-.99,'land',267);
    g.translate(427,0);
    line(g,false,'at breakfast.',95,76,paper,t-1.19,'land',485);
    g.restore();
  }
  ticks(g,zh?354:-449,65,zh?1:-1,t-2.56,gold);
}
function effort(g,zh,words,t){
  line(g,zh,words[0],-151,zh?55:60,ink,t-.06,'reach');
  line(g,zh,words[1],-31,zh?97:76,i=>(zh?i>3:i===0)?gold:paper,t-.57);
  line(g,zh,words[2],122,zh?130:79,i=>(zh?i===2||i===3:i>=2)?gold:paper,t-1.19,'pull');
  const pull=Math.sin(Math.PI*smooth(t,2.24,3.04));
  const edge=(zh?326:424)-30*pull;
  for(const d of [-1,1])ticks(g,d*edge,114,d,t-2.2,paper);
  stroke(g,u=>[-226+478*u,219-38*u+24*u*u],6.3,ink,smooth(t,2.18,2.71));
  stroke(g,u=>[-131+335*u,234-22*u],3.7,gold,smooth(t,2.63,2.96));
}
function question(g,zh,words,t){
  line(g,zh,words[0],-160,zh?54:60,ink,t-.06,'rise',zh?876:777);
  line(g,zh,words[1],-48,zh?89:76,paper,t-.51);
  g.save();g.translate(zh?-48:-55,0);
  line(g,zh,words[2].slice(0,-1),105,zh?108:143,i=>!zh||i<2?gold:paper,t-1.04,'land');
  g.restore();
}
// The full stop beneath the hook is also the centre of the live camera iris.
function hook(g,x,y,age,still){
  const t=still?3:age;
  if(t<1.6)return;
  const scale=pop((t-1.6)/.48);
  g.save();g.translate(x,y);g.scale(scale,scale);
  g.rotate(-.08+.07*Math.sin(4*t)*(still?0:1-smooth(t,2.2,3.45)));
  const path=new Path2D('M-51 -109 C-57 -175 61 -192 60 -126 C59 -82 7 -85 12 -49 L-16 -46 C-25 -92 24 -96 25 -124 C26 -150 -19 -148 -19 -114 Z');
  g.lineJoin='round';g.lineWidth=7;g.strokeStyle=ink;g.fillStyle=ink;
  g.translate(3,5);g.stroke(path);g.fill(path);g.translate(-3,-5);
  g.stroke(path);g.fillStyle=gold;g.fill(path);
  g.beginPath();g.arc(-2,-4,16,0,Math.PI*2);g.stroke();g.fill();
  ticks(g,64,-155,1,t-2.04,paper);
  g.restore();
}
function reveal(g,w,h,x,y,unit,t){
  const u=smooth(t,porchReveal+.51,prologueEnd-.05);
  if(!u)return;
  const far=Math.hypot(Math.max(x,w-x),Math.max(y,h-y));
  const radius=14*unit+u*(far+20*unit),rim=Math.min(13*unit,radius*.42);
  function circle(r,color){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();
  }
  circle(radius+rim,ink);circle(radius+rim*.73,paper);circle(radius+rim*.22,ink);
  g.globalCompositeOperation='destination-out';circle(radius,ink);g.globalCompositeOperation='source-over';
}

function light(g,x,y,r){
  g.save();g.translate(x,y);g.scale(r,r);
  fill(g,paper,[[-1,0],[-.2,-.18],[0,-1.34],[.23,-.17],[1,0],[.21,.2],[0,1.29],[-.19,.18]]);
  g.restore();
}

// Each beat has its own blocking. In portrait the still life sits above the
// text. The last question brings both objects back to the edges of the frame.
function framing(w,h,index,withModel){
  const stacked=w/h<1.17,side=index===0?-1:1;
  if(index===2||!withModel){
    return {stacked,cx:w*.5,cy:h*(stacked?.572:.505),zoom:Math.min(w/(stacked?1050:1400),h/(stacked?990:732))};
  }
  return stacked?
    {stacked,cx:w*.5,cy:h*.649,zoom:Math.min(w/1024,h/1090)}:
    {stacked,cx:w*(.5+side*.176),cy:h*.49,zoom:Math.min(w/1550,h/732)};
}
function stillLife(g,w,h,index,t,time,exit,stacked,anatomy,breakfast,still){
  const back=index===2,seconds=still?3:time;
  const hero=stacked?Math.min(w*.61,h*.32):Math.min(w*.36,h*.64);
  const small=stacked?Math.min(w*.32,h*.226):Math.min(w*.20,h*.328);
  function show(plate){
    // Leave the chain in the shot as the camera pulls back to include both
    // objects. Keep the 3D render target fixed throughout the dolly.
    const carry=!plate&&!still;
    const appear=still||(!plate&&back)?1:pop((t-(back?.08:plate?.45:.06))/(back?.81:.91));
    const leave=carry&&!back?0:exit;
    if(appear<=.001||leave>=1)return;
    const side=plate?1:-1;
    const shift=carry?smooth(time,beats[2].start-.45,beats[2].start+.67):Number(back);
    const span=hero+(small-hero)*shift;
    let x,y;
    if(stacked){
      x=w*(.5+side*.259*shift);
      y=h*(.265-.03*shift);
    }else{
      x=w*(.5+side*(.289+.078*shift));
      y=h*(.487+(.013-.225*side)*shift);
    }
    const bob=Math.sin(seconds*1.7+side*.8);
    const skillet=plate&&!back;
    x+=span*side*((skillet?.075:.66)*(1-appear)+.16*leave);
    y+=span*(.014*bob-.54*leave);
    const scale=(.68+.32*appear)*(1-.26*leave);
    const size=span*scale;
    g.save();
    g.translate(x,y);
    const swing=skillet?.22:.66;
    g.rotate(-side*(plate?.075:.03)+.029*bob+side*((1-appear)*swing+leave*.33));
    g.globalAlpha*=smooth(appear,.02,.57)*(1-leave);
    if(plate){
      breakfast.draw(g,size,hero,seconds,back);
    }else{
      const angle=.1+(seconds-5)*.24-.12*Math.max(0,seconds-9);
      const buffer=anatomy?.portrait(Math.ceil(Math.min(630,hero*1.27)),angle);
      if(buffer)g.drawImage(buffer,-size*.622,-size*.622,size*1.244,size*1.244);
    }
    g.restore();
    for(let i=0;i<3;i++){
      const angle=skillet?[-.82,1.98,-1.87][i]:side*(i*2.35-.76);
      const r=skillet?[.454,.32,.49][i]:.457+.032*i;
      light(g,x+Math.cos(angle)*r*size,y+Math.sin(angle)*r*size,
        .027*size*(.6+.5*Math.sin(seconds*2.13+i*4))*(1-leave)*smooth(appear,.6,.98));
    }
  }
  if(index!==0&&anatomy?.portrait)show(false);
  if(index!==1&&breakfast)show(true);
}

export function textPrologue(panel,chinese,anatomy,E){
  let breakfast;
  try{breakfast=openingBreakfast(E);}
  catch(error){console.warn('Opening breakfast unavailable',error);}
  const sheet=document.createElement('div');sheet.className='sam-prologue';
  sheet.innerHTML='<canvas aria-hidden="true"></canvas><p aria-live="polite" aria-atomic="true"></p>';
  panel.prepend(sheet);
  const canvas=sheet.querySelector('canvas'),g=canvas.getContext('2d'),copy=sheet.querySelector('p');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  document.fonts.load(font(64),chinese?'说起蛋白质，':'Protein').catch(()=>{});
  let previous=-1;
  function draw(time,focusX=.53,focusY=.52){
    const w=sheet.clientWidth,h=sheet.clientHeight;
    if(!w||!h)return;
    const index=time<beats[1].start?0:time<beats[2].start?1:2;
    const beat=beats[index],words=chinese?beat.zh:beat.en;
    if(previous!==index){copy.textContent=words.join(chinese?'':' ');previous=index;}
    const end=beats[index+1]?.start??porchReveal,age=time-beat.start,still=reduced.matches;
    const t=still?3.5:age,exit=still?0:smooth(time,end-.48,end);
    const cutAt=time<beats[1].start+1?beats[1].start:beats[2].start;
    drawSea(canvas,w,h,still?0:time,still?0:(time-cutAt+.35)/.72);
    const {zoom,cx,cy,stacked}=framing(w,h,index,index===0?breakfast:anatomy?.portrait);
    stillLife(g,w,h,index,t,time,still?smooth(time,end-.25,end):exit,stacked,anatomy,breakfast,still);
    const tilt=[-.047,.031,-.032][index];
    // Land the punctuation over Sam instead of opening the iris on a wall.
    const settle=still?0:smooth(time,porchReveal-.28,porchReveal+.59);
    const dx=(clamp(focusX)*w-cx)/zoom,dy=(clamp(focusY)*h-cy)/zoom;
    const qx=(chinese?356:280)*(1-settle)+settle*(dx*Math.cos(tilt)+dy*Math.sin(tilt)+2);
    const qy=163*(1-settle)+settle*(dy*Math.cos(tilt)-dx*Math.sin(tilt)+4);
    const drift=still?0:Math.sin(age*1.14)*3;
    g.save();g.translate(cx,cy+drift*zoom);g.scale(zoom,zoom);g.rotate(tilt);
    g.save();
    g.globalAlpha=still?1-smooth(time,end-.25,end):1-exit;
    g.translate(0,-exit*(index===2?50:165));g.rotate(-exit*.043);
    [egg,effort,question][index](g,chinese,words,t);
    g.restore();
    if(index===2){
      if(still)g.globalAlpha=1-smooth(time,end-.25,end);
      hook(g,qx,qy,t,still);
    }
    g.restore();
    if(index===2&&!still){
      const x=cx+zoom*((qx-2)*Math.cos(tilt)-(qy-4)*Math.sin(tilt));
      const y=cy+zoom*((qx-2)*Math.sin(tilt)+(qy-4)*Math.cos(tilt)+drift);
      reveal(g,w,h,x,y,zoom,time);
    }
    sheet.style.opacity=still?1-smooth(time,porchReveal,prologueEnd):1;
    sheet.style.background='transparent';
  }
  draw(0);
  return {draw,dispose(){sheet.remove();breakfast?.dispose();releaseSea();}};
}
