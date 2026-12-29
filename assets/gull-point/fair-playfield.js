import {ringToss,ringLane} from './fair-games.js';
import {ringField} from './ring-field.js';
import {coastRadius} from './model.js';
import {lamps,shellAt,buoyTopRadius,pierHeight} from './fair-venues.js';

const clamp=v=>Math.max(0,Math.min(1,v));
const views={
  rings:{portrait:[0,8.6,2.9],eye:[.06,7.68,3.42],look:[0,-.45,-1.88],halfHeight:3.21,halfWidth:3.60},
  lights:{portrait:[.14,3.18,6.20],eye:[.34,2.80,6.32],look:[0,1.99,-1.17],halfHeight:2.59,halfWidth:3.65},
  shells:{portrait:[0,7.86,2.79],eye:[0,4.1,3.1],look:[0,.03,-1.78],halfHeight:4.10,halfWidth:6.38}
};
export function playfields(E,club,camera,guide){
  const props=club.fair.models;
  function instance(parent,key){
    const obj=props[key].clone();parent.add(obj);return obj;
  }
  const fields={};
  for(const s of club.fair.stations){
    const root=new E.Group();s.matrix.decompose(root.position,root.quaternion,root.scale);club.district.add(root);
    fields[s.id]={station:s,root};
  }
  const rings=fields.rings,lights=fields.lights,shells=fields.shells;
  const paintRings=ringField(E,rings.root,props,camera,guide);
  lights.flares=lamps.map(pos=>{const m=instance(lights.root,'signal');m.position.fromArray(pos);return m;});
  lights.flags=lamps.map(([x,y,z])=>{const m=instance(lights.root,'semaphore');m.position.set(x+.25,y+.19,z+.12);return m;});
  shells.basket=instance(shells.root,'basket');shells.pool={};
  for(const key of ['shell','gold','wood'])shells.pool[key]=[];
  function placeBasket(x,feedback=0){
    const basket=shells.basket;
    basket.position.fromArray(shellAt(x,.9));
    // The rim, not the bottom of the basket, sits on the catch line.
    basket.position.y+=.20;basket.position.z+=.24;
    basket.rotation.x=-.76+.25*Math.sin(feedback/.38*Math.PI);
  }
  function idle(id){
    if(id==='rings'){
      paintRings(ringToss(),false);
    }else if(id==='lights'){for(const m of lights.flares)m.visible=false;for(const m of lights.flags)m.rotation.z=-1.42;}
    else{
      placeBasket(0);
      for(const meshes of Object.values(shells.pool))for(const m of meshes)m.visible=false;
    }
  }
  Object.keys(fields).forEach(idle);
  function paint(id,g,t,playing){
    if(id==='rings'){
      paintRings(g,playing);
    }else if(id==='lights'){
      lights.flares.forEach((m,i)=>{
        // Sweep all four flags up on a completed sequence, never during the prompt.
        const salute=g.stage==='correct'&&g.time>=.18+.095*i;
        m.visible=salute||i===g.flash;m.scale.setScalar(1+.12*Math.sin(10*t)**2);
        lights.flags[i].rotation.z=m.visible?.48:-1.42;
      });
    }else{
      placeBasket(g.x,g.feedback);
      const used={shell:0,gold:0,wood:0};
      function itemMesh(it){
        const pool=shells.pool[it.kind],i=used[it.kind]++;
        const m=pool[i]??(pool[i]=instance(shells.root,it.kind));
        m.visible=true;return m;
      }
      for(const it of g.items){
        const m=itemMesh(it);
        const close=clamp((.176-Math.abs(it.x-g.x))/.018);
        const pull=it.y<.90?clamp((it.y-.72)/.18)*close:0;
        const x=it.x+(g.x-it.x)*pull*.83;
        m.position.fromArray(shellAt(x,it.y,club.fair.tide?.value));
        m.position.y+=.01+.022*Math.sin(t*5+it.spin)+.43*Math.sin(pull*1.9);
        m.scale.setScalar(1-.33*pull);
        m.rotation.set(.16*Math.sin(it.y*8)-.63*pull,it.spin+it.y*.9,.12*Math.sin(t*3));
      }
      if(g.caught&&g.feedback>0){
        const it=g.caught,m=itemMesh(it),u=1-g.feedback/.38,basket=shells.basket;
        m.position.set(0,.36-.26*u,0).applyQuaternion(basket.quaternion).add(basket.position);
        m.rotation.set(basket.rotation.x+.38*(1-u),it.spin+.81,0);
        m.scale.setScalar(.67*(1-u*u));
      }
      for(const [key,pool] of Object.entries(shells.pool))for(let i=used[key];i<pool.length;i++)pool[i].visible=false;

    }
    fields[id].root.updateWorldMatrix(true,true);
  }
  const entryEye=new E.Vector3(),entryUp=new E.Vector3(),entryRot=new E.Quaternion();
  const eye=new E.Vector3(),target=new E.Vector3(),up=new E.Vector3(),basis=new E.Matrix4(),rotation=new E.Quaternion();
  const v=new E.Vector3(),ray=new E.Vector3();let entryZoom=1;
  function capture(){entryEye.copy(camera.position);entryUp.copy(camera.up);entryRot.copy(camera.quaternion);entryZoom=camera.zoom;}
  function frame(id,f,leaving,walkZoom){
    const s=fields[id].station,view=views[id];let zoom;
    if(leaving){eye.copy(camera.basePosition);target.copy(camera.baseTarget);up.copy(camera.baseUp);zoom=walkZoom;}
    else{
      const portrait=camera.aspect<(id==='shells'?1.12:.82);
      eye.fromArray(portrait?view.portrait:view.eye).applyMatrix4(s.matrix);target.fromArray(view.look).applyMatrix4(s.matrix);up.set(0,1,0).transformDirection(s.matrix);
      const halfWidth=id==='shells'&&portrait?4.62:view.halfWidth;
      const half=Math.max(view.halfHeight,halfWidth/camera.aspect);
      zoom=eye.distanceTo(target)*Math.tan(camera.fov*Math.PI/360)/half;
    }
    rotation.setFromRotationMatrix(basis.lookAt(eye,target,up));
    const k=clamp(f);f=k*k*(3-2*k);
    camera.position.lerpVectors(entryEye,eye,f);camera.quaternion.slerpQuaternions(entryRot,rotation,f);
    camera.up.lerpVectors(entryUp,up,f).normalize();camera.zoom=entryZoom+(zoom-entryZoom)*f;
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  function pointAt(id,nx,ny){
    const station=fields[id].station;
    if(id==='shells'){
      const mouthX=x=>{
        v.fromArray(shellAt(x,.9));v.y+=.45;
        return v.applyMatrix4(station.matrix).project(camera).x;
      };
      const left=mouthX(-1),right=mouthX(1);
      return 2*(nx-left)/(right-left)-1;
    }
    v.copy(camera.position).applyMatrix4(station.inverse);
    ray.set(nx,ny,.5).unproject(camera).applyMatrix4(station.inverse).sub(v).normalize();
    // Intersect the actual curved buoy-top surface, including its fall away from the pier.
    v.y+=coastRadius+pierHeight;
    const b=v.dot(ray),d=b*b-v.lengthSq()+buoyTopRadius*buoyTopRadius;
    const distance=d>=0?-b-Math.sqrt(d):-b;
    return (v.x+ray.x*Math.max(0,distance))/ringLane.width;
  }
  function lampPosition(i){
    v.fromArray(lamps[i]);v.y-=.50;return v.applyMatrix4(lights.station.matrix).project(camera);
  }
  function lampHit(nx,ny){
    let best=-1,dist=Infinity;
    for(const [i,p] of lamps.entries()){
      v.fromArray(p).applyMatrix4(lights.station.matrix).project(camera);
      const d=Math.hypot((v.x-nx)*camera.aspect,v.y-ny);
      if(d<dist&&d<.21){best=i;dist=d;}
    }
    return best;
  }
  return {idle,paint,capture,frame,pointAt,lampPosition,lampHit};
}
