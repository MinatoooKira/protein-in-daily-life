import {islandPassRenderer} from './patrol-print.js';
import {ease} from '../muscle-model.js';
import {specimens,pigment} from './patrol-models.js';
import {hinge} from './patrol-antibody.js';
import {fabCut} from './patrol-script.js';
import {ribbonTrace} from '../protein-cartoon.js';
import {readBackboneA,add,sub,scale,cross,unit,dot} from '../ovalbumin.js';
import {foldedProtein} from './whey-molecule.js';

let flower,source;
// Load the optional molecular set while the lighthouse photo is being taken.
export function loadPollen(){
  return flower??=import('./pollen-film.js').then(m=>m.preparePollen()).catch(e=>{flower=null;throw e;});
}
export function loadFab(){
  return source??=fetch(new URL('../structures/1FDL.pdb',import.meta.url)).then(r=>{
    if(!r.ok)throw Error('Missing 1FDL');return r.text();
  }).then(readFab).catch(e=>{source=null;throw e;});
}
// Keep the relative coordinates of the three deposited chains. The story
// labels this example explicitly: the antigen in 1FDL is egg-white lysozyme.
export function readFab(text){
  const chains=[['L',214],['H',218],['Y',129]].map(([id,count])=>readBackboneA(text,count,'1FDL',id));
  const centres=chains.map(chain=>scale(chain.reduce((a,r)=>add(a,r.CA),[0,0,0]),1/chain.length));
  const mid=scale(add(centres[0],centres[1]),.5),right=unit(sub(centres[2],mid));
  const front=unit(cross(right,sub(centres[0],centres[1]))),up=cross(front,right);
  const origin=add(mid,scale(right,11));
  const rotate=p=>[dot(p,right),dot(p,up),dot(p,front)];
  return chains.map(chain=>{
    for(const r of chain){r.p=rotate(sub(r.CA,origin));r.carbonyl=rotate(r.carbonyl);}
    return {residues:chain,frames:ribbonTrace(chain)};
  });
}
function sky(E){
  const g=new E.BufferGeometry();
  g.setAttribute('position',new E.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const m=new E.ShaderMaterial({depthWrite:false,depthTest:false,
    vertexShader:'varying vec2 st;void main(){st=position.xy;gl_Position=vec4(st,.99999,1.);}',
    fragmentShader:`varying vec2 st;layout(location=1) out vec4 gInfo;
    void main(){
      vec3 sea=mix(vec3(.113,.38,.39),vec3(.32,.769,.706),smoothstep(-1.4,1.35,st.y));
      gl_FragColor=vec4(sea,0.);
      gInfo=vec4(0.);
    }`});
  const o=new E.Mesh(g,m);o.frustumCulled=false;o.renderOrder=-9;return o;
}

export function patrolWorld(E,canvas,atlasTexture){
  const atlas=atlasTexture.clone();atlas.needsUpdate=true;
  const renderer=islandPassRenderer(E,canvas),scene=new E.Scene(),cam=new E.PerspectiveCamera(48,1,.3,100);
  const models=specimens(E,atlas),back=sky(E),live=new E.Group(),sample=new E.Group();
  scene.add(back,live,sample);
  const pool=new Map(),counts=new Map();
  let gone=false,w=0,h=0;
  const ready=loadFab().then(chains=>{
    if(gone)return;
    chains.forEach((data,i)=>{
      const o=foldedProtein(E,data,x=>x),ink=o.geometry.attributes.ink;
      const col=['#ffcf69','#d69555','#6fb29d'][i];
      for(let j=0;j<ink.count;j++)ink.setXYZ(j,...pigment(col,700+i));
      o.geometry.setAttribute('dye',ink);
      o.material.dispose();o.material=models.paint;
      sample.add(o);
    });
  });
  function resize(){
    const factor=Math.min(1.75,Math.max(1.33,devicePixelRatio),1920/innerWidth,1200/innerHeight);
    const width=Math.round(innerWidth*factor),height=Math.round(innerHeight*factor);
    if(w===width&&h===height)return;
    w=width;h=height;renderer.setSize(w,h);cam.aspect=w/h;
  }
  function put(template,x,y,z,r=1,rx=0,ry=0,rz=0){
    const list=pool.get(template)||[];pool.set(template,list);
    const i=counts.get(template)||0;counts.set(template,i+1);
    if(!list[i]){list[i]=template.clone();live.add(list[i]);}
    const m=list[i];m.visible=true;m.position.set(x,y,z);m.scale.setScalar(Math.max(.0001,r));m.rotation.set(rx,ry,rz);
    return m;
  }
  const up=new E.Vector3(0,1,0),dir=new E.Vector3();
  function surround(t){
    // A few loose silhouettes at the margins, like the layered distant
    // hills on the island. Keep the centre clear for the models.
    for(const s of [-1,1]){
      const a=s>0?.7:3.61;
      const d=18;
      const edge=cam.aspect*d*Math.tan(cam.fov*Math.PI/360);
      const bank=put(models.tissue,s*(edge+3.72),s*5.07+Math.sin(t*.17+a)*.46,6-d,5.13,.1,s*.24,a*.236);
      bank.scale.y*=1.3;
      const far=put(models.wall,s*(edge*1.39+.52),s*8.65,6-d*1.41,6.55,.1,s*.4,-a*.37);
      far.scale.y*=1.21;
    }
    for(let i=0;i<35;i++){
      const z=(i*7.351-t*.43%35+35)%35;
      put(models.pearl,Math.cos(i*47.13)*12+Math.sin(t*.5+i),Math.sin(i*5.4)*7,-z,.029+.014*(i%3));
    }
  }
  function chamber(g){
    const t=g.t;
    // Irregular, world-anchored banks with clear water between them.
    for(let i=0;i<22;i++){
      const a=i*2.39996,d=11+22*((i*1.073)%1),x=Math.sin(a)*d,z=Math.cos(a)*d;
      const base=put(i%3?models.tissue:models.wall,x,-20.6,z,5.8+Math.sin(i),.17,i,.16);
      base.scale.x*=1.65;
      if(i%3!==0)put(models.wall,x,22+Math.cos(i),z,6.2,.13,a,-.2).scale.x*=1.9;
    }
    for(let i=0;i<24;i++){
      const a=Math.PI*i/12;
      if(i%6===0||i===11)continue;
      const x=34*Math.sin(a),z=34*Math.cos(a);
      for(let j=-1;j<=1;j++){
        if(j===0)continue;
        const o=put((i+j)%4?models.wall:models.tissue,x,14.1*j+3.6*Math.sin(i),z,5.82+.81*Math.cos(i+j),.2,a,.3*Math.cos(i));
        o.scale.y*=1.46;o.scale.x*=1.86;
      }
    }
    for(let i=0;i<24;i++){
      const a=i*2.4+t*.021,d=8+21*(i*.471%1);
      const y=(i%2?1:-1)*(d<13?8.8+Math.sin(i)*1.2:Math.sin(i*6.3)*8.6)+Math.cos(t*.46+i);
      const x=Math.sin(a)*d,z=Math.cos(a)*d;
      const dist=Math.hypot(x-g.eye.x,y-g.eye.y,z-g.eye.z);
      const p=g.project({x,y,z}),edge=Math.hypot(p.x,p.y);
      const fade=1-(1-ease(edge,.34,.74))*(1-ease(p.depth,12,18));
      if(dist>4.5&&fade>.005)put(models.blood,x,y,z,(.73+.39*(i%3))*ease(dist,4.5,8)*fade,.37*t+i,i*.66,.52*i+t*.2);
    }
    for(let i=0;i<74;i++){
      const x=25*Math.sin(i*12.47)+Math.sin(i+t*.38),y=12*Math.sin(i*1.95+t*.12),z=24*Math.sin(2.41*i);
      if(Math.hypot(x-g.eye.x,y-g.eye.y,z-g.eye.z)>3)put(models.pearl,x,y,z,.021+.018*(i%3));
    }
  }
  function path(g,o){
    const {player:p,t}=g,a=Math.atan2(p.x-o.x,p.z-o.z),delta=g.turn(o);
    const R=Math.max(3.4,Math.min(7,Math.hypot(p.x-o.x,p.z-o.z)*.69));
    const count=Math.max(4,Math.ceil(Math.abs(delta)*3.2));
    for(let i=1;i<count;i++){
      const q=i/(count+1),b=a+q*delta,r=.83+.24*Math.cos(5*t-8*q);
      const x=o.x+R*Math.sin(b),z=o.z+R*Math.cos(b);
      const arrow=put(models.arrow,x,o.y-1.4,z,r);
      const here=g.project({x,y:o.y-1.4,z}),after=g.project({x:o.x+R*Math.sin(b+.02*delta),y:o.y-1.4,z:o.z+R*Math.cos(b+.02*delta)});
      arrow.quaternion.copy(cam.quaternion);arrow.rotateZ(Math.atan2(after.y-here.y,after.x-here.x));
    }
    const x=o.x+R*o.axis.x,z=o.z+R*o.axis.z;
    put(models.beacon,x,o.y-1.24,z,.58+.07*Math.cos(t*4),1.15,0,t*.5);
  }
  // Pooled rigid parts inherit the pose of their parent. This keeps the same
  // little characters available to both the story camera and the chase camera.
  const tmp=new E.Vector3(),sides=[-1,1];
  function joint(actor,part,x,y,z,s=1){
    const m=put(part,0,0,0,1);
    m.position.copy(actor.position).add(tmp.set(x*actor.scale.x,y*actor.scale.y,z*actor.scale.z).applyQuaternion(actor.quaternion));
    m.quaternion.copy(actor.quaternion);
    m.scale.copy(actor.scale).multiplyScalar(s);
    return m;
  }
  function jets(body,t,k,power){
    const flag=joint(body,models.shots[k],0,.825,-.135,.537);
    flag.rotateZ(.061*Math.sin(t*3));
    for(const side of sides){
      const plume=joint(body,models.plumes[0],side*.864,.026,.687);
      plume.scale.z*=.34+.12*Math.sin(23*t+side)+power*1.12;
      const core=joint(body,models.plumes[1],side*.864,.026,.681);
      core.scale.z*=1+power;
      for(let j=0;j<3;j++){
        const f=(t*(1.51+power)+j*.373+side*.122+1)%1;
        joint(body,models.pearl,side*(.864+.064*Math.sin(j*7)*f),.037+.105*Math.cos(7*j)*f,1.016+f*(1.015+.31*power),(.063+.038*power)*(1-f));
      }
    }
  }
  function creature(x,y,z,r,k,t,yaw,tilt,startled=0,patchSide=0){
    const m=put(models.microbes[k],x,y,z,r);
    m.rotation.set(tilt,yaw,patchSide?0:.084*Math.sin(t*1.6+k),'YXZ');
    const hop=.043*Math.sin(t*3.6+k)+.083*startled;
    m.scale.y*=1+hop;m.scale.x*=1-.54*hop;
    const blink=(t+2*k)%3.68<.145;
    for(const s of sides){
      const eye=joint(m,blink||startled>.55?models.wink:models.eye,s*.294,.066,.801,1.07);
      eye.rotateY(s*.29);
      if(patchSide===s)continue;
      const paw=joint(m,models.paws[k],s*.82,-.253,.031);
      paw.rotateZ(s*((k===1?.035:-.23)+.41*Math.sin(t*(k===1?7.1:3.6)+k)+.78*startled));
      paw.scale.x*=s;
    }
    const happy=k===0||(k===2&&Math.sin(t*1.65)>.25);
    const mouth=joint(m,startled||happy?models.gasp:models.grin,0,-.092,.846,startled?.83:happy?.79:1.23);
    if(startled)mouth.scale.y*=1.24;
    return m;
  }
  function sparkle(actor,u){
    if(u<=0||u>=1)return;
    for(let j=0;j<7;j++){
      const a=j*2.4,r=1+u*.71;
      const s=joint(actor,models.star,r*Math.cos(a),r*Math.sin(a),.25,.204*Math.sin(u*Math.PI)*(1+j%2*.42));
      s.rotateZ(.28*Math.sin(6*u+j));
    }
  }
  function rescue(x,y,z,r,u,follow){
    const a=put(models.sealBody,x,y,z,r);
    if(follow)a.quaternion.copy(cam.quaternion);
    const greet=ease(u,0,.375),swing=ease(u,.61,.92);
    const chomp=Math.sin(Math.PI*ease(u,.528,.767));
    const hungry=ease(u,.184,.414)*(1-ease(u,.528,.66));
    const cuddle=ease(u,.205,.47)*(1-ease(u,.569,.82));
    const stroke=6.28*(u*1.64+.13);
    a.rotateY(-1.07+.935*greet-.464*swing);
    a.rotateX(.056-.14*hungry+.166*chomp-.17*swing);
    a.rotateZ(.129*(1-greet)+.07*Math.sin(u*16.4)*swing);
    a.scale.x*=1+.066*chomp;a.scale.y*=1-.073*chomp;
    const squint=u>.49&&u<.822;
    for(const s of sides){
      const eye=joint(a,squint?models.wink:models.sealEye,s*.358,.134+.067*hungry,.738-.035*hungry,squint?.815:1);
      eye.rotateY(.416*s);
      eye.rotateX(-.213);
      const fore=joint(a,models.flipper,s*(.602+.057*cuddle),-.367-.015*cuddle,-.455+.689*cuddle);
      fore.rotateY(-s*((.47+.34*Math.sin(stroke))*(1-cuddle)+1.717*cuddle));
      fore.rotateZ(s*((.31*Math.cos(stroke)-.29)*(1-cuddle)+.412*cuddle));
      fore.rotateX(.48*(1-cuddle));
      fore.scale.x*=s;
      const hind=joint(a,models.rear,.86+s*.032,-.165+s*.048,-2.399);
      hind.rotateY(-.58+.34*Math.sin(stroke+.75));
      hind.rotateX(.24+.24*Math.cos(stroke+.71));
      hind.rotateZ(1.134);
      hind.rotateY(-s*(.308+.079*Math.sin(stroke)));
      hind.scale.x*=s;
    }
    const snout=joint(a,models.whiskers,0,-.044+.118*hungry+.022*chomp,.86-.025*hungry);
    snout.rotateX(-.089-.11*hungry);
    // Two short sniffs as the seal glides past, after the swallow.
    snout.rotateZ(.041*swing*Math.sin(2*Math.PI*5*(u-.81)));
    if(hungry>.014){
      const mouth=joint(a,models.sealMouth,0,-.203-.051*hungry,.798,1);
      mouth.scale.y*=.914*hungry;
      mouth.scale.x*=.58+.42*hungry;
    }
    sparkle(a,(u-.627)/.335);
    // Both the flight and the cutscene pull the marked virus into the
    // same point just in front of the animated jaw.
    return tmp.set(0,-.224*a.scale.y,1.039*a.scale.z).applyQuaternion(a.quaternion).add(a.position);
  }
  function tagged(m,k,side=0){
    const shot=joint(m,models.shots[k],side*1.03,-.754,.38,.69);
    shot.rotateZ(side*.947);
    return shot;
  }
  function ward(x,y,z,r,t,hurt,yaw,tilt){
    const pain=ease(hurt,0,.79),hit=pain*Math.sin(hurt*27);
    const body=put(models.cell,x+.073*hit*r,y+.045*r*Math.sin(t*2),z,r);
    body.rotation.set(tilt,yaw,.064*Math.sin(t*1.9)+.12*hit,'YXZ');
    body.scale.y*=1+.03*Math.sin(t*2.6)-.13*pain;
    body.scale.x*=1+.092*pain;
    const blink=pain>.25||t%3.55<.126;
    for(const s of sides)joint(body,blink?models.wink:models.eye,s*.253,.017,.996,blink?.83:.96).rotateY(.28*s);
    joint(body,pain>.25?models.gasp:models.grin,0,-.077,1.036,pain>.25?.65:.98);
    if(hurt>0)sparkle(body,1-hurt/1.12);
    return body;
  }
  function guardScene(t,lost){
    cam.rotation.set(0,0,0);cam.position.set(0,0,6);
    cam.fov=2*Math.atan(.43/Math.min(1,cam.aspect/1.49))*180/Math.PI;
    surround(t);
    ward(0,.38,0,.997,t,lost?.51+.113*Math.sin(t*2.1):0,.18*Math.sin(.77*t),-.12);
    const body=put(models.pilot,-2.11,.46+.19*Math.sin(t*1.61),-.31,.698,.26,-2.31+.13*Math.cos(.88*t),.28);
    jets(body,t,0,.032);
    creature(2.05,.49+.19*Math.cos(t*1.75),-.36,.739,0,t,-.58,.16);
    for(let i=0;i<6;i++){
      const a=i*2.4+.076*t;
      put(models.blood,Math.sin(a)*(6.75+i%2),.5+Math.cos(a)*4.07,-6-i*.61,
        .47+.17*Math.cos(i),t*.27+i,i*3,.63*Math.sin(t*.62+i));
    }
  }
  function flight(g){
    const {player:p,eye,t,yaw,pitch}=g;
    cam.position.set(eye.x,eye.y,eye.z);cam.fov=2*Math.atan(eye.tan)*180/Math.PI;
    cam.rotation.set(pitch,-yaw,0,'YXZ');
    chamber(g);
    if(g.cell){
      const c=g.cell,d=dir.set(eye.x-c.x,eye.y-c.y,eye.z-c.z);
      // Tuck the cell out of the sightline when the camera passes through
      // it. Its heart stays on the radar while the ship circles the far side.
      const proj=g.project(c),range=d.length();
      const gap=Math.hypot(proj.x,proj.y)/proj.r;
      const crossing=(1-ease(gap,1.2,3.5))*(1-ease(proj.depth,5.8,10));
      const size=1.56*ease(range,1.43,3.4)*(1-crossing);
      if(size>.004)ward(c.x,c.y,c.z,size,t,c.hurt,Math.atan2(d.x,d.z),-Math.atan2(d.y,Math.hypot(d.x,d.z)));
    }
    const body=put(models.pilot,p.x,p.y+.036*Math.cos(4*t),p.z,.479);
    body.quaternion.copy(cam.quaternion);
    body.rotateZ(-.371*g.bank+.034*Math.sin(t*2));
    body.rotateX(.125+.156*g.lift-.085*g.pulse);
    body.rotateY(-.19*g.bank);
    body.position.addScaledVector(eye.f,-.056*g.pulse);
    jets(body,t,g.kind,Math.min(1,.18*g.pulse+g.speed));
    for(const v of g.targets){
      const x=v.x+v.shake*.32*Math.sin(v.shake*37),y=v.y,z=v.z;
      const size=ease(v.age,0,.39)*ease(g.project(v).depth,.35,2);
      if(!size)continue;
      const u=v.clear/1.48;
      const swallow=v.breached?ease(u,0,.48):ease(u,.231,.571);
      const r=(1+.16*v.glow)*size*(1-swallow);
      let xx=x,yy=y,zz=z;
      if(v.breached){
        xx+=(g.cell.x-xx)*swallow;yy+=(g.cell.y-yy)*swallow;zz+=(g.cell.z-zz)*swallow;
      }else if(v.clear){
        const m=ease(u,0,.43),s=1.293*size*ease(u,0,.207)*(1-ease(u,.817,1));
        const pos=tmp.set(2.18*(1-m),-.364*(1-m)+.228,-1.266).applyQuaternion(cam.quaternion);
        const bite=rescue(x+pos.x,y+pos.y,z+pos.z,s,u,true);
        xx+=(bite.x-x)*swallow;yy+=(bite.y-y)*swallow;zz+=(bite.z-z)*swallow;
      }
      if(r<.006)continue;
      const dy=eye.y-y,dx=eye.x-x,dz=eye.z-z;
      if(v.axis&&!v.patchSide)v.patchSide=g.turn(v)<0?-1:1;
      const facing=v.axis?v.bearing-v.patchSide*Math.PI*.5:Math.atan2(dx,dz)+.206*Math.sin(t*1.39+v.seed);
      const tilt=v.axis?0:-Math.atan2(dy,Math.hypot(dx,dz));
      const m=creature(xx,yy,zz,r,v.k,t+v.seed,facing+swallow*1.6,tilt,v.clear?1:Math.min(1,(v.glow+v.shake)*4),v.patchSide);
      if(v.axis){
        const pin=put(models.patch[v.k],xx,yy,zz,r,0,v.bearing);
        pin.position.addScaledVector(v.axis,.964*r);
        if(!v.clear){
          const halo=put(models.beacon,x,y,z,.779*r,0,v.bearing);
          halo.position.addScaledVector(v.axis,1.129*r);halo.rotateZ(t*.75);
          if(g.guide===v&&!g.open(v))path(g,v);
        }
      }
      for(const {i} of v.attachments){
        if(!v.axis){tagged(m,v.k,[1,-1,0][i]);continue;}
        const a=i*2.094+.52,s=put(models.shots[v.k],xx,yy,zz,.645*r,0,v.bearing);
        s.translateZ(1.03*r);s.rotateZ(a);s.translateY(-.811*r);
      }
    }
    for(const b of g.shots){
      const m=put(models.shots[b.k],b.x,b.y,b.z,.49+.19*b.age);
      m.quaternion.setFromUnitVectors(up,dir.set(b.dir.x,b.dir.y,b.dir.z).normalize());
      m.rotateX(b.bounce?b.bounce*15:.6);
    }
  }
  function lineup(t,stage){
    cam.rotation.set(0,0,0);cam.position.set(0,0,6);
    cam.fov=2*Math.atan(.43/Math.min(1,cam.aspect/1.456))*180/Math.PI;surround(t);
    if(!stage){
      for(let k=0;k<3;k++){
        const a=t-.115*k,u=ease(a,0,.52);
        const wave=Math.sin(a*2.21+.53*k);
        const m=creature((k-1)*2.39,.031+.115*wave-3.8*(1-u),k===1?.18:0,.743,k,t+k*.29,
          (1-k)*.28+.093*wave,.0);
        m.rotateZ(.124*Math.sin(k*2.47+t*1.78));
      }
    }else{
      const angle=1.571*(1-ease(.5-.5*Math.cos(t*1.38),.11,.89));
      const m=creature(0,.06,0,1.17,0,t,angle-Math.PI/2,0,0,1);
      const plate=joint(m,models.patch[0],.964,0,0);
      plate.rotateY(Math.PI*.5);
      joint(plate,models.beacon,0,0,.168,.77).rotateZ(t*.75);
    }
  }
  function binding(t){
    const pan=ease(t,1.25,3.36),reach=ease(t,2.78,3.91),touch=ease(t,3.88,4.15);
    const angle=.38-.15*reach;
    const m=creature(7.7-6.15*pan,.19,0,1.32,0,t,angle,0,.83*touch,-1);
    const patch=joint(m,models.patch[0],-.964,0,0,.721);
    patch.rotateY(-Math.PI*.5);
    const scale=2.91-.93*pan,spread=hinge.spread+.084*Math.sin(t*2.1)*(1-reach)-.062*reach;
    const y=hinge.x*Math.cos(spread)-hinge.y*Math.sin(spread)+.056;
    const x=hinge.x*Math.sin(spread)+hinge.y*Math.cos(spread)+.62;
    // Roll the right arm into alignment with the surface normal. Track the
    // moving patch through the creature's recoil so the tip stays in contact.
    const r=x*scale+patch.scale.z*.262;
    const cx=patch.position.x-r*Math.cos(angle),cz=patch.position.z+r*Math.sin(angle);
    const body=put(models.antibody.trunk,(cx-1.57*(1-reach))*pan,
      .19+y*scale*pan+.083*Math.sin(t*2)*(1-pan),cz*pan,scale);
    body.rotation.set(-.26*(1-pan),(-.73+.51*t)*(1-pan)+angle*pan,
      (.16-.19*t)*(1-pan)+(spread-Math.PI*.5)*pan,'YXZ');
    for(const [i,s] of sides.entries()){
      const arm=joint(body,models.antibody.arms[i],s*hinge.x,hinge.y,0);
      arm.rotateZ(s>0?-spread:hinge.spread+.105*Math.sin(t*2.63+.79));
      arm.rotateY(.13*s*Math.sin(t*2.36)*(1-reach));
    }
  }
  let pollen;
  function film(phase,t){
    const k=Math.min(1,cam.aspect/1.32);
    cam.rotation.set(0,0,0);cam.position.set(0,0,6);cam.fov=2*Math.atan(.43/k)*180/Math.PI;
    if(phase==='pollen'){
      pollen?.(t);
      return;
    }
    surround(t);
    if(phase==='birth'){
      const u=ease(t,2.4,5.5),go=ease(t,7.16,11.58);
      const yaw=-2.71+.42*u+2.29*go;
      const body=put(models.pilot,.246-.246*u,.031+.084*Math.sin(t*2.06),-.16-.35*go,1.39+.15*u-.149*go);
      body.rotation.set(.31,yaw,.118*Math.cos(t*1.33)-.26*Math.sin(go*Math.PI),'XYZ');
      jets(body,t,0,go);
      const signal=joint(body,models.granule,1.64-1.353*ease(t,.05,2.16),1.153,-.135,.122*(1-u));
      signal.rotateX(t*1.42);
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3+.59,q=((t-4)*.37+i*.41+8)%1;
        const r=1.87+q*1.36;
        put(models.shots[0],r*Math.cos(a),.094+.87*r*Math.sin(a),.35,.553*u*(1-q*q)*(1-go),0,0,a-1.57);
      }
    }else if(phase==='binding'){
      if(t<fabCut)binding(t);
      else{
        const seconds=t-fabCut;
        sample.visible=true;sample.position.y=.23;sample.scale.setScalar(.058);
        sample.rotation.y=-.21+.43*ease(seconds,0,7.4);
        const gap=1-ease(seconds,.6,3.95);
        for(const [i,m] of sample.children.entries())m.position.x=(i===2?11:-11)*gap;
      }
    }else{
      const q=ease(t,0,2.6),lift=ease(t,2.65,4.38),u=ease(t,4.8,9.05);
      const y=1.018-q*.94+lift*.482;
      const swim=ease(t,3.76,6.726),settle=ease(u,.61,.94);
      const bite=rescue(5.67-5.458*swim-1.072*settle,.43+.106*Math.cos(3.6*t),-1.512+.392*swim,
        1.479+.172*swim,u,false);
      const swallow=ease(u,.242,.591),reach=ease(u,.107,.526);
      if(swallow<.99){
        const m=creature(-.42+(bite.x+.42)*reach,y+(bite.y-y)*reach,
          Math.max(0,bite.z)*reach+.34*Math.sin(reach*Math.PI),.72*(1-swallow),0,t,.18+.47*swallow,.033,u>.29?1:0);
        for(const s of sides)tagged(m,0,s);
        const shot=joint(m,models.shots[0],0,-1.124,.21,.73);
        shot.rotateX(.05);
      }
      put(models.tissue,0,-3.99,0,3.38);
    }
  }
  function draw(phase,t,g){
    resize();counts.clear();sample.visible=false;
    if(phase==='play')flight(g);
    else if(phase==='modes'||phase==='over')guardScene(t,phase==='over');
    else if(phase==='between')lineup(t,g.stage);
    else film(phase,t);
    for(const [obj,list] of pool)for(let i=counts.get(obj)||0;i<list.length;i++)list[i].visible=false;
    cam.updateProjectionMatrix();renderer.render(scene,cam);
  }
  function dispose(){
    gone=true;pollen?.dispose();atlas.dispose();models.dispose();back.material.dispose();back.geometry.dispose();
    for(const m of sample.children){m.geometry.dispose();}
    renderer.dispose();
  }
  return {draw,dispose,ready,withPollen(make){
    pollen??=make(E,atlas,models,put,creature,cam);
  }};
}
