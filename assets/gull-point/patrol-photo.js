import {elevation} from './fair-coast.js';
import {ease} from '../muscle-model.js';

export function photoSpot(K){
  const x=30.18,z=8.36,post=K.frame(x,z,Math.PI-.35,elevation('headland',x,z)+.08);
  post.updateMatrixWorld(true);
  const matrix=post.matrixWorld.clone(),position=(x,y,z)=>new K.E.Vector3(x,y,z).applyMatrix4(matrix);
  const deck=K.prop('Lookout • postcard station',p=>{
    for(let i=-5;i<=5;i++){
      K.box(p,[i*.26,-.064,0],[.254,.128,1.51-.008*i*i],i%3?'cedar':'clay');
      for(const d of [-1,1])K.cylinder(p,[i*.26,0,d*.52],[i*.26,.005,d*.52],.018,.018,'iron',6);
    }
    for(const z of [-.49,.49])K.box(p,[0,-.18,z],[2.79,.14,.11],'cedar');
    for(const d of [-1,1]){
      for(const f of [-1,1])K.cylinder(p,[d*1.26,-.94,f*.56],[d*1.26,.35,f*.56],.085,.068,'cedar',8);
      for(let i=0;i<16;i++){
        const x=d*(1.47+.28*Math.sin(i*3.1)),z=Math.cos(i*1.76)*.8,y=.21+.35*(.5+.5*Math.sin(i*2.4));
        K.cylinder(p,[x,-.98,z],[x+.1,y,z],.023,.01,'pine',5);
        K.cylinder(p,[x+.09,y-.03,z],[x+.17,y+.2,z],.045,.019,i%2?'honey':'sand',6);
      }
    }
  });
  const tripod=K.prop('Sea glass camera',p=>{
    for(let i=0;i<3;i++){
      const a=2*Math.PI*i/3;
      K.cylinder(p,[.39*Math.sin(a),-.90,.39*Math.cos(a)],[0,1.02,0],.031,.052,'cedar',7);
    }
    K.box(p,[0,1.13,0],[.54,.31,.22],'teal');
    K.box(p,[0,1.30,0],[.54,.058,.22],'ivory');
    K.box(p,[0,1.365,0],[.21,.084,.15],'iron');
    K.box(p,[-.18,1.35,0],[.08,.042,.086],'red');
    K.cylinder(p,[0,1.124,-.106],[0,1.124,-.28],.136,.122,'iron',12);
    K.cylinder(p,[0,1.124,-.281],[0,1.124,-.292],.086,.086,'marine',12);
    K.box(p,[0,1.132,.118],[.33,.223,.023],'iron');
    K.box(p,[0,1.132,.134],[.256,.173,.014],'mint');
  });
  return {matrix,position,deck,tripod,front:position(.71,-.92,2.42)};
}

// Apply the visitor's pose after the NPC idle clip is sampled and before its
// skin matrices are uploaded. Axes below are in the visitor's local frame.
function poseVisitor(E,mesh,clock){
  const mixer=mesh._mixer,animate=mixer.setTime.bind(mixer),bones=mesh.skeleton.bones;
  const joint=i=>mesh.getObjectByName('bone_'+i);
  const q=new E.Quaternion(),parent=new E.Quaternion(),inv=new E.Quaternion();
  const from=new E.Vector3(),to=new E.Vector3(),x=new E.Vector3(1,0,0);
  function parentRotation(b){
    parent.identity();
    for(let p=b.parent;p&&p!==mesh;p=p.parent)parent.premultiply(p.quaternion);
    inv.copy(parent).invert();
  }
  function bend(i,radians){
    const b=joint(i);parentRotation(b);from.copy(x).applyQuaternion(inv);
    b.quaternion.premultiply(q.setFromAxisAngle(from,radians));
  }
  function reach(i,dx,dy,dz,u){
    const b=joint(i);parentRotation(b);
    from.copy(joint(i+1).position).normalize().applyQuaternion(b.quaternion);
    to.set(dx,dy,dz).normalize().applyQuaternion(inv);
    q.setFromUnitVectors(from,to).multiply(b.quaternion);
    b.quaternion.slerp(q,u);
  }
  const idle=bones.map(b=>b.quaternion.clone());
  let posing=false;
  mixer.setTime=time=>{
    if(posing)bones.forEach((b,i)=>b.quaternion.copy(idle[i]));
    // Keep the visitor facing the lens even if the idle cycle was looking away.
    const t=clock(),result=animate(t>0?3.14+.19*Math.sin(t*1.3):time);
    posing=t>2.82&&t<5.36;
    if(!posing)return result;
    bones.forEach((b,i)=>idle[i].copy(b.quaternion));
    const breath=ease(t,2.82,3.46)*(1-ease(t,3.51,3.74));
    const sneeze=ease(t,3.51,3.83)*(1-ease(t,4.04,4.86));
    const hand=ease(t,3.13,3.67)*(1-ease(t,4.37,5.36));
    bend(2,.35*sneeze-.13*breath);
    bend(6,.34*hand+.32*sneeze-.09*breath);
    reach(9,.07,-.27,.33,hand);
    reach(10,-.18,.24,.08,hand);
    reach(11,-.11,.09,-.03,hand);
    return result;
  };
}

export function photographer(scene,E){
  const spot=scene.gullPoint.fair.photo,root=new E.Group(),camera=scene.camera;
  spot.matrix.decompose(root.position,root.quaternion,root.scale);
  root.add(spot.deck,spot.tripod);spot.tripod.position.set(0,-.32,1.8);
  scene.gullPoint.district.add(root);root.updateWorldMatrix(true,true);root.visible=false;
  const eye=new E.Vector3(),up=new E.Vector3(0,1,0),q=new E.Quaternion();
  let visitor,zoom=1,walkZoom=1,unlocked=false,poseTime=0;
  function unlock(){
    if(unlocked)return;unlocked=root.visible=true;
    const base='npcs/present/scout/scout';
    visitor=new E.npc(scene,{id:'portrait-visitor',modelURL:base+'.drc',bonesURL:base+'-bones.drc',
      animations:Array(4).fill(base+'-idle.drc'),animationsOptions:Array.from({length:4},()=>({speed:.81})),
      position:spot.position(.56,.012,0).toArray(),rotation:root.rotation.toArray(),
      talkEnabled:false,icon:false,visibilityThreshold:31,extraData:{name:'Visitor'}});
    visitor.ready.then(()=>poseVisitor(E,visitor.mesh,()=>poseTime));
  }
  function capture(returning=false){
    eye.copy(camera.position);up.copy(camera.up);q.copy(camera.quaternion);zoom=camera.zoom;
    if(!returning)walkZoom=zoom;
  }
  function frame(t,back=false){
    poseTime=back?0:t;
    const f=back?ease(t,0,.62):ease(t,0,.83);
    if(back){
      camera.position.lerpVectors(eye,camera.basePosition,f);camera.up.lerpVectors(up,camera.baseUp,f).normalize();
      camera.lookAt(camera.baseTarget);camera.quaternion.slerpQuaternions(q,camera.quaternion.clone(),f);
      camera.zoom=zoom+(walkZoom-zoom)*f;
    }else{
      const squeeze=ease(t,3.58,3.82)*(1-ease(t,4.3,5.04)),gasp=ease(t,3.66,3.84)*(1-ease(t,4.47,5.13));
      const dist=2.74*Math.max(1,1.18/camera.aspect)/(2*Math.tan(camera.fov*Math.PI/360));
      camera.position.copy(spot.position(0,1.09,dist));
      camera.up.set(0,1,0).applyQuaternion(root.quaternion);
      camera.lookAt(spot.position(0,1.10,0));camera.zoom=1;
      if(f<1){
        camera.position.lerpVectors(eye,camera.position.clone(),f);camera.up.lerpVectors(up,camera.up.clone(),f).normalize();
        camera.quaternion.slerpQuaternions(q,camera.quaternion.clone(),f);
        camera.zoom=zoom+(1-zoom)*f;
      }
      spot.tripod.visible=f<.34;
      scene.tomori?.portrait(spot.position(-.49,0,0),root.quaternion,gasp,t);
      if(visitor?.mesh){
        visitor.mesh.quaternion.copy(root.quaternion);visitor.mesh.rotateX(.046*squeeze-.02*Math.sin(t*2));
        visitor.mesh.rotateZ(.1*squeeze);
      }
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  function end(){
    spot.tripod.visible=true;
    if(visitor?.mesh){visitor.mesh.quaternion.copy(root.quaternion);}
  }
  return {unlock,capture,frame,end,get ready(){return unlocked&&!!visitor?.mesh;},get position(){return spot.front;}};
}
