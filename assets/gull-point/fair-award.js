import {ink,paper,sun,shape,oval,writing} from '../science-art.js';
import {scienceRenderer} from '../science-renderer.js';
import {ease} from '../muscle-model.js';
import {fairMiniatures} from './fair-miniatures.js';

const tau=Math.PI*2;
export const advanceTime=2.35;

// A miniature of the actual playfield prop sits inside the enamel rim.
// Render it only during the arrival, then keep the final composite.
function prize(E,extra){
  const canvas=document.createElement('canvas'),renderer=scienceRenderer(E,canvas,{nib:2});
  const scene=new E.Scene(),camera=new E.OrthographicCamera(-1,1,1,-1,.1,32);
  const {float,ring,shell,light}=fairMiniatures(E,true),buoy=new E.Group();
  buoy.add(float,ring);scene.add(buoy,shell,light);camera.position.z=12;
  if(extra)scene.add(extra);
  renderer.setSize(400,400);
  function paint(c,id,t){
    const arrive=ease(t,0,.73),settle=Math.sin(arrive*Math.PI);
    buoy.visible=id==='rings';shell.visible=id==='shells';light.visible=id==='lights';
    if(extra){extra.scale.setScalar(1.04);extra.position.y=-.03;extra.rotation.set(-.05,-1.5+1.46*arrive,-.18+.19*settle);}
    else if(buoy.visible){
      buoy.scale.setScalar(1.66);
      buoy.rotation.set(.34+.11*settle,-.2,-.12+.19*settle);
      ring.position.y=.064+.43*(1-arrive);
      ring.rotation.set(-.08,.4+3*arrive,.32*settle);
    }else if(light.visible){
      light.scale.setScalar(.292);light.position.y=-.81;
      light.rotation.set(.10,-1.1+.82*arrive,0);
    }else{
      shell.scale.set(1.96,2.15,2.78);shell.position.y=-.06;
      shell.rotation.set(1.29+.24*settle,-1.1+1.12*arrive,-.15+.33*settle);
    }
    renderer.render(scene,camera);c.drawImage(canvas,-100,-100,200,200);
  }
  function dispose(){
    scene.traverse(m=>{if(m.isMesh){m.material.dispose();m.geometry.dispose();}});
    renderer.dispose();
  }
  return {paint,dispose};
}

function sparkle(c,x,y,r){
  if(r<.1)return;
  c.save();c.translate(x,y);c.scale(r,r);
  shape(c,'M0 -1.28 Q.15 -.2 .87 0 Q.16 .17 0 1.28 Q-.15 .18 -.87 0 Q-.16 -.18 0 -1.28Z','#fff8cf',ink,1.9/r);
  c.restore();
}

function medal(c,id,t,model){
  const k=ease(t,0,.34),pulse=Math.sin(k*Math.PI);
  if(k===0)return;
  c.save();c.translate(0,-58+25*(1-k));c.rotate(-.25*(1-k));
  const size=k+.28*pulse;c.scale(size,size);
  // Paired sprays of gold leaves fan out from the bottom of the medal.
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.rotate((1-ease(t,.10,.52))*.52);
    shape(c,'M79 85 A106 102 0 0 0 140.6 -42',null,ink,6);
    shape(c,'M79 85 A106 102 0 0 0 140.6 -42',null,sun,2);
    for(let i=0;i<5;i++){
      const a=i*.275-.78,bud=ease(t,.09+i*.05,.28+i*.05);
      c.save();c.translate(Math.cos(a)*106+40,-Math.sin(a)*102-10);
      c.rotate(-a-.18);c.scale(bud,bud);
      shape(c,'M0 0 Q1 -21 36 -27 Q30 1 0 0Z',sun,ink,2.7);
      shape(c,'M1 -1 L28 -21 Q18 -1 1 -1Z','#ee9d40');
      if(i!==4)shape(c,'M0 0 Q-20 -8 -15 -32 Q2 -19 0 0Z','#ffe897',ink,2.5);
      c.restore();
    }
    c.restore();
  }
  oval(c,1,4,106,106,ink,ink,3);
  oval(c,0,0,106,106,'#e69a3f',ink,3.5);
  oval(c,0,-2,103,102,sun,'#fff0ae',3);
  oval(c,0,0,94,94,'#e99141',ink,2.4);
  oval(c,0,1,91,91,'#7ad3c4',ink,2);
  c.save();c.beginPath();c.arc(0,1,90,0,tau);c.clip();
  const sky=c.createLinearGradient(0,-92,0,64);
  sky.addColorStop(0,'#328997');sky.addColorStop(1,'#a0e3c4');c.fillStyle=sky;c.fillRect(-92,-92,184,185);
  c.save();c.rotate(t*.21);
  for(let j=0;j<14;j++){c.rotate(tau/14);shape(c,'M0 0 L-9 -94 L9 -94Z','#fffdd135');}
  c.restore();
  if(id==='lights'){
    c.save();c.translate(0,-38);c.rotate(-.42+.5*ease(t,.12,.9));
    shape(c,'M0 0L-109 -24V24Z M0 0L109 -24V24Z','#fff8b8d9');c.restore();
  }
  shape(c,'M-94 43 Q-66 38 -36 45 T23 45 T94 41 V96 H-94Z','#418d90','#fff4bf',3);
  model.paint(c,id,t);c.restore();
  for(const side of [-1,1]){
    sparkle(c,side*74,side*18-18,8+4*Math.sin(t*7+side));
    sparkle(c,side*106,-94+side*9,15*ease(t,.29,.50)+6*Math.sin(t*8)*ease(t,.50,.8));
    sparkle(c,side*142,-83+side*8,8*ease(t,.40,.63));
  }
  c.restore();
}

function ribbon(c,headline,detail,t){
  const open=ease(t,.14,.42);
  if(!open)return;
  const bounce=Math.sin(open*Math.PI);
  c.save();c.translate(0,57);c.rotate(-.038);
  c.scale(open+.19*bounce,.76+.24*open+.22*bounce);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'M136 -22 L239 -6 L208 23 L226 65 L134 47Z','#c7553b',ink,3.6);
    shape(c,'M145 -15 L225 -3 M154 43 L216 57',null,'#ffb370',3);
    shape(c,'M183 37 L134 47 L148 11Z','#803f34',ink,3);
    c.restore();
  }
  const band='M-182 -35 Q-6 -60 182 -34 L176 4 L183 38 Q-8 15 -183 38 L-175 5Z';
  c.save();c.translate(0,5);shape(c,band,ink,ink,3);c.restore();
  shape(c,band,sun,ink,4);
  shape(c,'M-177 -31 Q-2 -55 177 -30 L176 -24 Q0 -49 -176 -25Z','#fff0a8');
  shape(c,'M-175 28 Q-5 7 177 28 L179 35 Q0 13 -179 35Z','#ee9744');
  c.setLineDash([5,6]);shape(c,'M-166 -24 Q0 -46 166 -24 M-169 24 Q0 4 169 24',null,'#b66232',1.6);c.setLineDash([]);
  // Set each letter on the curve midway between the two stitched seams.
  writing(c,43);c.lineWidth=1.85;c.strokeStyle=ink;c.fillStyle=ink;
  const letters=Array.from(headline),widths=letters.map(ch=>c.measureText(ch).width);
  const width=widths.reduce((a,b)=>a+b,0),fit=Math.min(1,305/width);
  let x=-width/2+(headline.endsWith('！')?8:0);
  letters.forEach((ch,i)=>{
    const mid=(x+widths[i]/2)*fit;x+=widths[i];
    c.save();c.translate(mid,-10+.00037*mid*mid);c.rotate(.00074*mid);c.scale(fit,1);
    c.strokeText(ch,0,0);c.fillText(ch,0,0);c.restore();
  });
  c.restore();
  const rise=ease(t,.39,.64);
  if(!rise)return;
  c.save();c.globalAlpha*=rise;c.translate(0,136+14*(1-rise));c.rotate(.015);
  writing(c,23);
  const w=Math.min(179,c.measureText(detail).width/2+30);
  const tag=new Path2D(`M${-w} -22 L${w} -21 L${w-2} 21 L${-w+2} 22Z`);
  c.translate(2,3);shape(c,tag,ink);c.translate(-2,-3);shape(c,tag,paper,ink,2.7);
  for(const x of [14-w,w-14])oval(c,x,0,3,3,'#dd7750',ink,1.3);
  c.fillStyle=ink;c.fillText(detail,0,1,w*2-47);c.restore();
}

const colours=[sun,'#ff8263','#75e0c6',paper];
function confetti(c,t,span){
  if(t<=0||t>2.1)return;
  c.save();c.globalAlpha*=1-ease(t,1.44,2.1);
  for(let i=0;i<72;i++){
    const u=t-(i%5)*.042,side=i%2?1:-1;
    if(u<=0)continue;
    const phase=i*2.39996,spin=phase+u*(4+i%8);
    const x=side*(124+span*(.49+.4*Math.cos(phase))*(1-Math.exp(-u*3)))+13*Math.sin(spin);
    const y=52-(534+202*Math.sin(phase))*u+441*u*u;
    c.save();c.translate(x,y);c.rotate(spin);c.scale(1,.18+.82*Math.abs(Math.cos(spin*1.15)));
    shape(c,'M-5 -8 L5 -6 L4 9 L-4 7Z',colours[(i+(i>>2))%4],ink,1.6);c.restore();
  }
  c.restore();
}

export function fairAward(E,hud,extra){
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  canvas.className='fair-award';canvas.hidden=true;canvas.setAttribute('role','img');hud.append(canvas);
  let model,frame=-1,headline,detail;
  function show(title,line){
    headline=title;detail=line;frame=-1;
    canvas.setAttribute('aria-label',title+' '+line);canvas.hidden=false;
    model??=prize(E,extra?.());
  }
  function hide(dispose=false){
    canvas.hidden=true;
    if(dispose&&model){model.dispose();model=null;canvas.width=canvas.height=1;}
  }
  function draw(id,age,auto,reduced){
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,2,2160/Math.max(w,h));
    const width=Math.round(w*dpr),height=Math.round(h*dpr);
    const t=reduced?2.2:Math.min(2.2,age),fade=auto&&!reduced?ease(age,advanceTime-.19,advanceTime):0;
    const tick=Math.round((t+fade)*60);
    if(width===canvas.width&&height===canvas.height&&tick===frame)return;
    if(width!==canvas.width||height!==canvas.height){canvas.width=width;canvas.height=height;}
    frame=tick;
    const scale=Math.min(w/522,h/535,1.68);
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);c.save();
    c.lineJoin=c.lineCap='round';c.globalAlpha=1-fade;
    c.fillStyle='rgba(18,48,51,'+(.43*ease(t,0,.27))+')';c.fillRect(0,0,w,h);
    c.translate(w*.5,h*.49);c.scale(scale,scale);
    confetti(c,t-.12,Math.min(440,w/scale*.45));
    medal(c,id,t,model);ribbon(c,headline,detail,t);
    c.restore();
  }
  // Capture the three little models for the journal without keeping a
  // renderer alive for each stamp. Preview links can earn all three at once.
  function stamp(id){
    const tile=document.createElement('canvas');tile.width=tile.height=136;
    const pen=tile.getContext('2d');pen.translate(68,68);pen.scale(.67,.67);
    pen.beginPath();pen.arc(0,0,99,0,Math.PI*2);pen.clip();
    oval(pen,0,0,100,100,'#79cabb');
    model??=prize(E);model.paint(pen,id,1);
    return tile;
  }
  return {show,hide,draw,stamp};
}
