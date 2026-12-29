import {ease} from '../muscle-model.js';
import {coast,ink,oval,paper,shape,writing} from '../science-art.js';

const mix=(a,b,f)=>a+(b-a)*f;
const grain=i=>((Math.imul(i+1,17431)^Math.imul(i+13,379517))>>>0)%997/997;
export function glassLayout(w,h,age){
  const compact=h<510;
  const gw=Math.min(w*.389,h*(compact?.376:.414)),cy=h*(compact?.397:.432);
  const shift=ease(age,.46,1.58),offset=gw*.646;
  return {gw,gh:gw*1.065,cy,age,centers:[w*.5-offset*shift,w*.5+offset+gw*.26*(1-shift)]};
}
export function shore(c,w,h,t){
  c.save();c.lineCap='round';c.lineJoin='round';
  // On pulling out of the shake, match the horizon to the glass shoulder.
  const table=h*.504;
  coast(c,w,h,h*(w/h<.82?.294:.348),t);
  c.translate(w*.5,table);c.scale(w/1200,h/710);
  shape(c,'M-606 4L602 -3V370H-606Z','#d4a36f',ink,3);
  shape(c,'M-607 7L602 1V52L-605 57Z M-605 134L600 126V218L-605 229Z','#e7ba7e');
  shape(c,'M-602 6L598 -1V6L-602 13Z','#ffde9e');
  for(const [i,y] of [58,135,229,346].entries()){
    const slope=7+i*2;
    shape(c,`M-614 ${y} L-308 ${y-1} 106 ${y-6} 606 ${y-slope}`,null,'#644e42',2.4);
    shape(c,`M-614 ${y+4} L-290 ${y+3} 26 ${y-1} 606 ${y-slope+4}`,null,'#ffdb98',3);
  }
  for(let i=0;i<58;i++){
    const x=grain(i*7)*1230-645,y=grain(i*11)*359,len=grain(i*31)*83+13;
    c.save();c.translate(x,y);c.scale(len/90,(i%3)*.33+.3);
    shape(c,'M0 0L45 -3 90 -2 58 0 36 0 15 2Z',i%3?'#ac755273':'#ffe6a9aa');c.restore();
  }
  for(const [x,y] of [[-507,92],[428,196],[19,27],[-377,278]]){
    c.save();c.translate(x,y);
    shape(c,'M-58 1Q-20 1 -12 -5 Q-2 -10 15 -6L31 -2 74 -1M-29 5Q-10 2 3 6T39 4',null,'#ab7353',1.45);
    oval(c,4,-1,12,2.4,'#a87554');c.restore();
  }
  c.restore();
}
const body='M-137 -143L-111 121C-110 156 108 156 111 121L137 -143';
const drink='M-123 -78L-103 108 C-101 137 101 137 103 108 L123 -78Z';
function vessel(c,sand){
  shape(c,body,'#c4f1df72',ink,3.8);
  shape(c,'M-133 -141L-111 112Q-92 132 -57 130L-71 -125Z','#edffeda3');
  shape(c,'M96 -121L79 131 107 124 133 -144Z','#377476a6');
  oval(c,0,119,108,23,'#afd6c3',ink,2.2);
  oval(c,0,116,100,18,'#5b9290','#538587',1.35);
  oval(c,0,-143,137,25,'#c2f0de96',ink,3.6);
  oval(c,0,-143,130,19,'#63aba687','#4e7778',1.65);
  shape(c,'M-126 -145Q-106 -162 -25 -162 M65 -159Q111 -155 124 -148',null,'#fffada',3.3);
  c.save();c.clip(new Path2D(drink));
  c.fillStyle=sand?'#75cec8':'#ffe7aa';c.fillRect(-130,-80,260,220);
  if(sand){
    shape(c,'M-125 -74L-53 -73 -70 109 -98 113Z','#9edfd1');
    shape(c,'M-122 -9L122 -25 110 0 -115 15Z M-114 29L112 10 112 18 -110 39Z','#c6efe06b');
    shape(c,'M-116 88L64 47 116 19 105 130 -116 133Z','#66bbb8');
    shape(c,'M-10 127L87 41 117 35 108 123Z','#4c999e');
  }else{
    shape(c,'M-126 -79L-68 -72 -75 96 -104 114Z','#fff2c4');
    shape(c,'M-113 96L-71 111 38 111 73 84 78 -84 132 -80 105 133 -109 141Z','#e4bc7c');
    shape(c,'M76 84L94 -21 123 -73 108 112 33 120Z','#cda76d');
    for(let i=0;i<25;i++){
      const x=grain(i*17)*175-90,y=grain(i*13)*142-46;
      oval(c,x,y,1+i%3,.9+i%3,i%4?'#dfb376':'#fffad3');
    }
  }
  shape(c,'M91 -78L81 117 100 109 121 -79Z',sand?'#488c9e87':'#a778504d');
  c.restore();
  shape(c,drink,null,'#35595c',2.1);
  oval(c,0,-78,123,22,sand?'#a1ebdc':'#fff3c9',ink,2.5);
  shape(c,'M-117 -79Q-95 -98 -7 -97Q87 -99 114 -82Q-42 -104 -117 -74Z',sand?'#58a7aa':'#dab47c');
  shape(c,'M-101 -75Q-90 -64 -46 -63M35 -62L66 -65',null,'#fff9de',3.6);
  if(!sand)for(let i=0;i<26;i++){
    const a=grain(5*i)*6.28,r=i%4?.86:grain(33*i);
    oval(c,112*r*Math.cos(a),-78+17*r*Math.sin(a),1.2+i%4,1+i%3,'#fff6d2','#cca472',.9);
  }
}
function glints(c){
  shape(c,body,null,ink,3.8);
  shape(c,'M-137 -143C-134 -110 130 -110 137 -143Q135 -105 -1 -110Q-137 -110 -137 -143Z','#e5f8df',ink,2.5);
  shape(c,'M-126 -136Q-113 -122 -36 -121M44 -121L79 -126M-109 124Q-90 143 -5 141M36 139L74 136',null,'#fffbe0',3.6);
  shape(c,'M-117 -121L-109 -117 -98 4 -104 22Z M-103 33L-98 16 -96 54 -101 65Z M-98 73L-96 67 -93 89 -96 86Z M115 -107L120 -114 111 -18 105 -4Z M91 93L94 51 98 48 94 98Z','#fffde3cf');
  shape(c,'M-89 -94L-80 -13M-79 -6L-78 3 M124 -129L120 -84M-122 -51L-118 6',null,'#fffce7',2);
  shape(c,'M-105 113Q-84 131 -22 130M32 130Q89 126 102 113 M115 -52L109 4',null,'#36545b',1.4);
}
const tones=['#e59e47','#ffd467','#ab683b','#ffea9d','#cf8c40','#edb555'];
function pebble(c,x,y,r,i){
  c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r*.48,y-r*.86);c.lineTo(x+r*.51,y-r*.71);
  c.lineTo(x+r,y+r*.48);c.lineTo(x-r*.22,y+r*.84);c.closePath();
  c.fillStyle=tones[i%6];c.fill();
  if(r>2.45){c.strokeStyle='#795039';c.lineWidth=.85;c.stroke();}
}
function bed(c,amount){
  if(!amount)return;
  c.save();c.clip(new Path2D(drink));c.translate(0,66*(1-amount));
  shape(c,'M-111 107L-94 95 -78 98 -63 91 -49 90 -33 81 -17 82 1 74 9 76 24 72 49 83 63 84 80 96 108 98 110 139 -114 139Z','#f4bd65','#674739',2.5);
  shape(c,'M-109 109L-89 105 -68 104 -51 99 -35 102 4 94 20 85 25 75 58 89 89 100 108 100 106 133 -109 132Z','#cf8648');
  shape(c,'M-84 105L-56 94 -31 87 -16 86 -4 79 21 75 -5 91 -39 93Z','#ffdf8a');
  shape(c,'M-79 121L-16 114 14 116 47 106 56 109 91 103 102 100 108 133 -101 139Z','#9f643c');
  for(let i=0;i<205;i++){
    const x=grain(i*3)*202-101,y=79+Math.abs(x-12)*.195+grain(i*17+2)*43;
    pebble(c,x,y,1+grain(i*11)*2.65,i);
  }
  c.restore();
}
// The handle pivots about the bowl, which passes through the open lip. Draw
// underwater portions first, then the front rim, so it never pierces the wall.
export function spoonPose(t){
  const enter=ease(t,.83,1.69),tip=ease(t,1.74,2.59),dip=ease(t,2.74,3.36),lift=ease(t,4.2,4.95);
  if(!enter||lift===1)return null;
  const stir=dip*(1-lift),spin=(t-3.1)*9.4;
  const x=18+264*(1-enter)+36*lift+stir*58*Math.sin(spin);
  const y=-204-113*(1-enter)-152*lift+dip*(235-100*lift)+stir*18*Math.cos(spin);
  return {x,y,tip,angle:-.16-.99*tip-.26*stir-.12*lift};
}
function spoon(c,t){
  const pose=spoonPose(t);if(!pose)return;
  const {x,y,angle,tip}=pose;
  c.save();c.translate(x,y);c.rotate(angle);
  shape(c,'M27 -4L206 -24Q234 -29 232 -12Q231 -4 206 -5L29 7Z','#f4b655',ink,3.1);
  shape(c,'M102 -6L218 -16 224 -19 217 -9 95 1Z','#cd7443');
  shape(c,'M125 -12L149 -15M156 -16L207 -21',null,'#fff2bd',2.9);
  shape(c,'M-55 -4Q-46 29 -15 29Q23 31 37 7L80 2 79 -9 32 -6Q-5 -14 -55 -4Z','#a0beb8',ink,3);
  shape(c,'M-46 6Q-25 16 24 7L14 18Q-29 38 -46 6Z','#719795');
  shape(c,'M-40 7L-29 18 -21 18 -33 9Z M30 0L76 -6 76 -3Z','#fffae2');
  oval(c,-10,-4,45,7,'#6e9593',ink,2.2);
  if(tip<.94){
    c.save();c.translate(-8-27*tip,-3);c.scale(1-tip*.68,1-tip);
    shape(c,'M-44 0L-38 -8 -27 -11 -21 -16 -12 -15 -3 -20 11 -16 16 -11 31 -8 42 -1Q20 5 -44 0Z','#f9c867','#65483d',2.2);
    for(let j=0;j<20;j++)pebble(c,grain(j*13)*56-28,-grain(j*31)*8-2,1.2+j%2,j);
    c.restore();
  }
  c.restore();
}
// Release each grain from the moving spoon lip. Sampling at its exact release
// time keeps the arc identical on slow displays and when seeking in review.
const grains=Array.from({length:260},(_,i)=>{
  const a=grain(i*13),b=grain(i*23+1),f=grain(i*29+7);
  const release=1.88+.70*a,{x,y,angle}=spoonPose(release);
  return {a,b,f,release,x0:x-51*Math.cos(angle),y0:y-51*Math.sin(angle)};
});
function sediment(c,t){
  const swish=ease(t,2.9,3.7)*(1-ease(t,4.5,5.6));
  const settled=ease(t,4.38,7.36);
  bed(c,settled);
  if(t<1.88||t>7.5)return;
  for(let i=0;i<grains.length;i++){
    const {release,x0,y0,a,b,f}=grains[i];
    const age=t-release;
    if(age<=0)continue;
    const fall=Math.min(1,age/.34),spread=ease(age,.34,1.44),sink=ease(t,4.08+.78*a,5.42+1.12*grain(i*47+3)+.90*(1-f));
    const poolX=(b-.5)*158+swish*17*Math.sin(i+6*t);
    const poolY=-44+123*f+swish*15*Math.cos(i+5*t);
    const x=mix(x0+(b-.5)*(8+12*fall),poolX,spread)+sink*10*(a-.5);
    const rest=112-23*settled+Math.abs(x)*.135+7*(b-a);
    const y=mix(mix(y0,-76,fall*fall),poolY,spread)+sink*(rest-poolY);
    if(sink<1)pebble(c,x,y,(1.24+2.25*grain(i*5))*(1-sink**5),i);
  }
  const action=ease(t,2.11,2.35)*(1-ease(t,4.81,5.46));
  if(!action)return;
  c.save();c.globalAlpha*=action;
  for(let i=0;i<3;i++){
    const phase=(t*1.44+i/3)%1;
    c.beginPath();c.ellipse(-4,-77,23+67*phase,4+12*phase,0,t*3+i*2,t*3+i*2+3.45);
    c.lineWidth=2.6;c.strokeStyle='#fff8d8';c.stroke();
  }
  for(let i=0;i<6;i++){
    const v=(t*1.64+i*.23)%1;
    oval(c,-12+(i%2?1:-1)*v*(20+i*9),-79-Math.sin(v*Math.PI)*(19+i*4),1.9,3.5,'#c6f4de','#35575a',1,i%2?.54:-.5);
  }
  c.restore();
}
function placeCard(c,text,scale,sand){
  c.save();c.translate(0,192);c.rotate(sand?.031:-.031);
  const size=Math.max(24,Math.min(39,16/scale));writing(c,size);
  const a=Math.max(75,c.measureText(text).width*.5+23),b=.82*size;
  shape(c,`M${-a} ${b}l14 -24H${a}l41 27 -40 3Z`,'#74534177');
  shape(c,`M${a-10} ${-b}l27 ${b*1.74}h-41Z`,'#af7644',ink,2.5);
  shape(c,`M${-a+11} ${-b}H${a-9}L${a} ${b}H${-a}Z`,paper,ink,2.5);
  shape(c,`M${-a+11} ${-b+2}H${a-11}`,null,sand?'#f6ba50':'#76b399',4.3);
  c.fillStyle=ink;c.fillText(text,1,size*.08);c.restore();
}
export function drawGlass(c,layout,zh){
  const {age,cy,gw,centers}=layout;
  for(const [i,x] of centers.entries()){
    const a=i?ease(age,.65,1.56):1;
    if(!a)continue;
    c.save();c.lineJoin='round';c.lineCap='round';c.globalAlpha=a;
    const s=gw/280;c.translate(x,cy);c.scale(s,s);
    shape(c,'M-104 121L78 108 198 127 224 147 184 161 77 163 -81 145Z','#674c4073');
    oval(c,3,132,119,26,'#594e4487');
    vessel(c,i);
    if(i){
      spoon(c,age);
      const tint=ease(age,2.85,3.35)*(1-ease(age,4.52,5.02));
      if(tint){
        c.save();c.globalAlpha*=tint;c.clip(new Path2D(drink));
        c.fillStyle='#73cec956';c.fillRect(-120,-78,240,211);c.restore();
      }
      sediment(c,age);
    }
    glints(c);
    placeCard(c,i?(zh?'沙子':'Sand'):(zh?'乳清蛋白':'Whey protein'),s,i);
    c.restore();
  }
}
