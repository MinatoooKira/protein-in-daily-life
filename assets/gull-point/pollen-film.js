import {ease} from '../muscle-model.js';
import {readBackboneA,dot} from '../ovalbumin.js';
import {ribbonTrace} from '../protein-cartoon.js';
import {flowerSet} from './pollen-set.js';

// Fedorov et al., Phl p 2, RCSB PDB 1WHP, chain A (94 resolved residues).
// Rigid principal-axis rotation only. Neither the backbone nor the sheet
// assignments are interpolated to make the illustrative antibody contacts.
export async function preparePollen(){
  const file=await fetch(new URL('../structures/1WHP.pdb',import.meta.url));
  if(!file.ok)throw Error('Missing 1WHP');
  const data=readPollen(await file.text());
  return (E,atlas,models,put,creature,cam)=>pollenFilm(E,atlas,models,put,creature,cam,data);
}
export function readPollen(pdb){
  const residues=readBackboneA(pdb,94,'1WHP');
  const axes=[[-.57665384,.28776099,.76463321],[-.49407368,-.86820922,-.04586871],[.65066238,-.40423552,.64283132]];
  for(const r of residues)for(const key of ['p','carbonyl'])r[key]=axes.map(a=>dot(r[key],a));
  return {residues,frames:ribbonTrace(residues)};
}
const {sin,cos,PI}=Math,tau=PI*2;
function pollenFilm(E,atlas,models,put,creature,cam,data){
  const m=flowerSet(E,atlas,models,data);
  const star=(x,y,z,s)=>{if(s>.002)put(m.spark,x,y,z,s,0,0,.17);};
  const point=new E.Vector3();
  function air(t){
    for(let i=0;i<27;i++){
      const x=((i*7.26+t*.33)%15)-7.5;
      put(models.pearl,x,3.94*sin(i*2.67)+.31*sin(.6*t+i),-1.7-i%9,.017+.01*(i%4));
    }
  }
  function meadow(t){
    const lift=ease(t,.56,3.76),push=ease(t,1.7,4.62),gust=sin(PI*ease(t,0,2.4));
    cam.position.x=1.57*lift;cam.position.z=6-.63*push;
    for(let i=0;i<4;i++){
      const x=i*6.5-9;
      put(m.cloud,x+.51*t,2.15+1.47*sin(i*2.76),-8-i,1.73+.5*cos(i*6.93));
      put(m.hill,x,-6.39+1.22*sin(i*3.6),-8-i,5.22+.8*cos(i));
    }
    for(let i=0;i<8;i++){
      const x=(i-3.5)*1.67;
      put(m.distant,x,-1.36+.62*cos(i*2.3),-1.96-(i%3)*1.38,.91+.23*sin(i*4.6),
        .13*sin(i),.1*i,-.21-.17*gust-.08*sin(3*t+.51*i));
    }
    put(m.grass,-1.52+.31*gust,-.07,0,1.36,.12,.25,-.21-.24*gust+.053*sin(t*3));
    put(m.grass,-2.74+.21*gust,-1.44,.71,1.19,-.16,-.31,.17-.13*gust);
    for(let i=0;i<3;i++){
      const f=(.13*t+.31*i)%1;
      put(m.wind,-5.3+11*f,1.98-1.06*i+.32*sin(t+i),-1.37+i*.21,1.32*sin(f*PI),0,0,.24-.18*i);
    }
    for(let i=0;i<15;i++){
      const f=ease(t,.29+(i%6)*.16,3.2+.16*(i%8));
      put(m.dust,-1.11+f*(4.51+2*cos(i)),.32+.71*sin(i*4.5)+f*sin(i*7.6)*1.65,-1-i%3,
        (.038+.041*(i%3))*sin(PI*f),.4*i,t+i);
    }
    const q=ease(t,.45,3.18);
    put(m.seed,-.988+2.59*q,.232+.644*sin(q*PI)+.063*sin(t*3),.43+.81*push,
      .068+.73*push,-.17+.55*(1-lift),-.53+2.72*(1-lift)+.21*sin(t),-.24*t);
  }
  function arrival(t){
    const wet=ease(t,4.63,6.64),grow=ease(t,7.13,11.73),drift=ease(t,10.6,16.25);
    const x=-.61-.73*wet-2.42*grow-4.8*drift,y=1.24-1.16*wet-.22*grow+1.86*drift;
    const r=.745+.23*wet+grow;
    put(m.seed,x,y,-.38,r,-.21,.45+.53*wet+.16*grow,-.31+.26*wet);
    const down=drift*4.9;
    for(let i=-5;i<=5;i++){
      const dx=1.16*i-1.16*grow,dy=-1.761-.135*cos(i*1.31)-down;
      put(m.lining,dx,dy,0,1.12,0,.11*sin(i),.115*sin(i));
      for(let j=0;j<2;j++)put(m.tuft,dx-.31+.6*j,dy+.38,.37+.19*j,.94,.2*sin(t),0,.245*sin(3*t-i*.6-j*.3));
      put(m.glaze,dx,dy+.952,-.52,.91);
      put(m.glaze,dx-.63,dy+.65,.94,.97,0,.04*i);
    }
    for(let i=0;i<2;i++){
      const f=ease(t,6.12+.45*i,7.93+.45*i);
      if(f>0&&f<1)put(m.ripple,-1.33,-.82,.07,.32+1.53*f,1.41,-.04,.65*i).scale.z*=1-f;
    }
    // The ribbon comes through the very same pore we followed from the spike.
    for(let i=0;i<5;i++){
      const u=ease(t,6.71+.51*i,9.8+i*.88);
      if(u>0&&u<1)put(m.ribbon,x+r*.84+u*(3.38+.42*i),y+.08+sin(i*5)*u*1.85,.18-3.92*u,.011*sin(u*PI),i,t*.74,i);
    }
  }
  function antigen(t){
    const emerge=ease(t,6.83,9.84),hero=ease(t,8.03,11.78),drift=ease(t,13.13,18.15);
    const catchLeft=ease(t,24.32,26.17),bind=ease(t,26.18,27.44);
    const s=(.028*emerge+.051*hero-.038*drift);
    const x=-.67+.97*emerge-.3*hero+.17*sin(t*1.27)*(1-catchLeft);
    const y=.202+.06*hero+1.412*drift-.676*catchLeft-.044*bind+.085*cos(t*1.87)*(1-catchLeft);
    const protein=put(m.ribbon,x,y,.54*(1-drift),s);
    protein.rotation.set(.8+.353*cos(.77*t)*(1-catchLeft),
      (.542*(t-12.17)-tau*ease(t,17,27.46))*(1-catchLeft),-.09+.181*(1-catchLeft)*sin(1.09*t),'ZYX');
    for(const side of [-1,1]){
      const tip=side>0?84:1,phase=side>0?bind:catchLeft;
      const v=point.fromArray(data.residues[tip].p).multiplyScalar(s).applyQuaternion(protein.quaternion).add(protein.position);
      const mark=ease(t,22.1,24.56)*(1-ease(t,28.33,29.4));
      if(mark>.005)put(m.signal,v.x,v.y,v.z,.082*mark);
      if(phase>0&&phase<1)star(v.x,v.y,v.z+.13,.183*sin(phase*PI));
    }
  }
  function membrane(x,y){
    return y-3.25+3.175*Math.sqrt(1-(x/3.87)**2);
  }
  function response(t){
    const rise=ease(t,13.5,18.41);
    const y=-.598-4.476*(1-rise);
    put(m.mast,0,y,0,1);
    for(const side of [-1,1]){
      for(let i=0;i<2;i++){
        const inner=i===0,join=ease(t,side<0?24.32:26.18,side<0?26.17:27.44);
        const r=inner?1:.87;
        const x=side*((inner?1.16:2.69)-(inner?.242:0)*join),z=inner?0:-.81;
        const yy=y+(inner?.116:-.43);
        const seat=put(m.receptor,x,yy,z,r,0,0,-side*i*.54);
        const tilt=inner?side*(.143*sin(t*1.81+side)-.075)*(1-join):-side*.55+.077*sin(t*1.71);
        put(models.shots[0],x-.612*r*sin(tilt),yy+.61*r*cos(tilt),z,r,0,.067*cos(t*1.71)*(1-join),tilt);
        if(inner&&t>27.3){
          const f=ease(t,27.3,30.17);
          star(x,seat.position.y+.49-.79*f,.942,.218*sin(f*PI));
        }
      }
    }
    // A side-on section keeps the granules visible inside the cell. Each
    // packet reaches the curved membrane at exactly the source of its plume.
    for(let j=-4;j<4;j++){
      const x=.254+.543*j;
      const release=j<0?0:ease(t,29.48+.43*j,31.69+.43*j);
      const height=membrane(x,y)-.18-(.62+.09*sin(j*13.3+t))*(1-release);
      const r=.203+.022*sin(j*2.63);
      if(release<1)put(m.packet,x,height,.796,r*(1-ease(release,.829,1)),0,0,t*.28);
    }
    if(t<26.6)return;
    // Pull the camera along one pulse from granules to nerve endings.
    const nx=3.99,ny=.123;
    put(m.nerve,nx,ny,.56,1.07);
    for(let i=0;i<25;i++){
      const j=i%4,a=i*2.4;
      const start=31.38+.43*j+.104*Math.floor(i/4);
      const d=ease(t,start,start+3.61+.59*cos(a));
      const hit=ease(t,35.34+.088*i,36.43+.09*i);
      if(d<=0||hit>=1)continue;
      const xx=.254+.543*j,yy=membrane(xx,y)-.115;
      const tx=nx+[0,.51,.39][i%3],ty=ny+[0,.95,-.80][i%3];
      const p=(1-hit)*sin(PI*d*.72);
      put(m.signal,xx+(tx-xx)*d+p*(-.88+.66*sin(a)),yy+(ty-yy)*d+p*(.69+.87*cos(a)),
        .97-.32*d+.43*sin(PI*d)*sin(a),.063*(1-hit)*ease(d,0,.12));
    }
    for(let i=0;i<3;i++){
      const q=ease(t,35.18+.45*i,36.39+.45*i);
      star(nx+[0,.51,.39][i],ny+[0,.95,-.80][i],.913,.38*sin(PI*q));
    }
    for(let j=0;j<3;j++){
      const f=ease(t,36.25+.43*j,38.12+.43*j);
      if(f>0&&f<1){
        const x=f*3.46;
        put(m.signal,nx+x,ny+.173*sin(2.62*x)+.37*ease(x,2.24,3.4),.73,.128);
        star(nx+x,ny+.173*sin(2.62*x)+.37*ease(x,2.24,3.4),.95,.14);
      }
    }
  }
  function draw(t){
    air(t);
    if(t<4.6){meadow(t);return;}
    if(t<39){
      const zoom=ease(t,18.66,24.11),pan=ease(t,29.63,36.42);
      const dip=ease(t,28.73,31.09)*(1-ease(t,31.57,34.6));
      cam.position.set(4.72*pan+.589*dip,.291*zoom-.29*pan-1.171*dip,6-1.17*zoom+.55*sin(pan*PI));
      if(t<17.1)arrival(t);
      if(t>6.83)antigen(t);
      if(t>13.5)response(t);
      return;
    }
    if(t<44){
      for(let i=0;i<4;i++)put(m.grass,(i%2?1:-1)*(2.76+i*.31),-.73-.36*i,-.63,1.16,.04,i,.15*sin(t+i));
      return;
    }
    const u=ease(t,44,46.68),v=ease(t,47.44,49.62);
    creature(-.49+.28*u,.176+.092*sin(t*2.57),0,1.12,0,t,-.36+.88*u,.08,v>.3?1:0);
    for(const s of [-1,1]){
      const q=ease(t,45.56+(s+1)*.38,48.63+(s+1)*.16);
      put(models.shots[0],s*(4.55-2.8*q),1.27-1.38*q,.24,.68,.08,0,s*(1.85-.51*q));
    }
  }
  draw.dispose=m.dispose;
  return draw;
}
