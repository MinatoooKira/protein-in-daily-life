import {workoutGrip} from './workout-grip.js';

// Pose a private copy of the joint transforms. Only Sam's instance receives
// the result; the walking mixer and other characters keep their own skeletons.
export function workoutPose(scene,E,gym,bench){
  if(scene.tomori)return scene.tomori.startWorkout(gym,bench);
  const avatar=scene.characters.mesh,local=avatar._localObject,rig=local.animationProps.mixer._root.skeleton;
  const V=(x=0,y=0,z=0)=>new E.Vector3(x,y,z),Q=()=>new E.Quaternion(),M=()=>new E.Matrix4();
  const bind=rig.boneInverses.map(m=>m.clone().invert()),joints=bind.map(()=>new E.Group());
  rig.bones.forEach((bone,i)=>{
    const p=rig.bones.indexOf(bone.parent),m=bind[i].clone();
    if(p>=0){joints[p].add(joints[i]);m.premultiply(rig.boneInverses[p]);}
    m.decompose(joints[i].position,joints[i].quaternion,joints[i].scale);
  });
  joints[0].updateMatrixWorld(true);
  const rest=joints.map(j=>j.quaternion.clone()),offsets=bind.map(m=>V().setFromMatrixPosition(m));
  const frame=bench?M().makeBasis(V(0,0,1),V(1,0,0),V(0,1,0)).setPosition(.44,.80,-1.04):
    M().makeRotationY(Math.PI).setPosition(-2.11,.195,-1.61);
  const instance=M().multiplyMatrices(gym.frame,frame),instanceQ=Q().setFromRotationMatrix(instance);
  const worldToWeight=gym.weights.map(m=>m.parent.matrixWorld.clone().invert());
  const homes=gym.weights.map(m=>({pos:m.position.clone(),rot:m.quaternion.clone()}));
  const texture=avatar._boneTexture,offset=local.batchedIndex*texture.image.width*4,skin=M();
  const savedPresentation=local.animationProps.presentation;
  local.animationProps.presentation={holdTime:local.animationProps.mixer.time};
  const grip=[V(),V()];
  const origin=V(),old=V(),toward=V(),ray=V(),pole=V(),elbow=V(),end=V(),fore=V(),barAxis=V();
  const parentQ=Q(),turn=Q(),localQ=Q(),barQ=Q(),barWorld=M(),scale=V(1,1,1),unused=V();
  function aim(i,target){
    const bone=joints[i];
    origin.setFromMatrixPosition(bone.matrixWorld);
    old.setFromMatrixPosition(joints[i+1].matrixWorld).sub(origin).normalize();
    toward.subVectors(target,origin).normalize();
    turn.setFromUnitVectors(old,toward);bone.parent.getWorldQuaternion(parentQ);
    bone.quaternion.premultiply(turn.premultiply(localQ.copy(parentQ).invert()).multiply(parentQ));
    bone.updateMatrixWorld(true);
  }
  function solve(i,goal,bend){
    const root=offsets[i],upper=root.distanceTo(offsets[i+1]),lower=offsets[i+1].distanceTo(offsets[i+2]);
    ray.subVectors(goal,root);
    const d=Math.min(upper+lower-.001,Math.max(.025,ray.length()));
    ray.normalize();end.copy(root).addScaledVector(ray,d);
    bend.addScaledVector(ray,-bend.dot(ray)).normalize();
    const along=(upper*upper-lower*lower+d*d)/(2*d);
    elbow.copy(root).addScaledVector(ray,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
    aim(i,elbow);aim(i+1,end);
  }
  // Feet straddle the pad with the soles on the rubber floor at the bench.
  for(const [i,s] of [[14,1],[18,-1]]){
    if(bench){
      const thigh=offsets[i].distanceTo(offsets[i+1]);
      elbow.set(s*.222,-.322,-.145).setLength(thigh).add(offsets[i]);
      end.copy(elbow);end.z-=offsets[i+1].distanceTo(offsets[i+2]);
      aim(i,elbow);aim(i+1,end);
    }else solve(i,V(s*.15,.077,.01),pole.set(s*.23,0,1));
    joints[i+1].getWorldQuaternion(parentQ);
    turn.setFromRotationMatrix(bind[i+2]);
    if(bench)turn.premultiply(localQ.setFromAxisAngle(V(1,0,0),Math.PI/2));
    joints[i+2].quaternion.copy(parentQ.invert().multiply(turn));joints[i+2].updateMatrixWorld(true);
  }
  const goal=V(),zAxis=V(0,0,1),upperDir=V(),lowerDir=V(),pressDir=V();
  const grasp=workoutGrip(E,avatar,local,rig);
  function standing(i,s,front,out,push,exercise){
    const root=offsets[i],upper=root.distanceTo(offsets[i+1]),lower=offsets[i+1].distanceTo(offsets[i+2]);
    if(exercise==='raise'){
      // Sweep about the shoulder. A small elbow bend stays throughout both arcs.
      const reach=Math.hypot(front,out),tilt=Math.min(1,reach)*1.48;
      const forward=reach?front/reach:0;
      // Keep a small outward angle in the forward arc so the weight clears the chest.
      const lateral=(reach?out/reach:0)+.23*forward;
      upperDir.set(s*(.38*Math.cos(tilt)+lateral*Math.sin(tilt)),-Math.cos(tilt),.06+forward*Math.sin(tilt)).normalize();
      lowerDir.set(s*(.16*Math.cos(tilt)+lateral*Math.sin(tilt)),-Math.cos(tilt+.12),.13+forward*Math.sin(tilt)).normalize();
      // A forward raise carries the thumb up; a lateral raise keeps it forward.
      barAxis.set(s*.16,Math.sin(tilt)*forward,1-forward*(1-Math.cos(tilt))).normalize();
    }else{
      const angle=.12+2.21*front;
      upperDir.set(s*(.45+.90*out),-.91+.58*out,.06+.32*front).normalize();
      lowerDir.set(s*(.12+.75*out),-Math.cos(angle)+.35*out,Math.sin(angle)).normalize();
      barAxis.set(s*(.15+.55*front),Math.sin(angle)*.86,Math.cos(angle)).normalize();
      if(push>0){
        upperDir.lerp(pressDir.set(s*.40,.90,.13).normalize(),push).normalize();
        lowerDir.lerp(pressDir.set(s*.045,.99,.04).normalize(),push).normalize();
        barAxis.lerp(pressDir.set(s*.79,.02,.60).normalize(),push).normalize();
      }
    }
    elbow.copy(root).addScaledVector(upperDir,upper);end.copy(elbow).addScaledVector(lowerDir,lower);
    aim(i,elbow);aim(i+1,end);
  }
  function arm(slot,i,s,set){
    const t=set.h[slot];
    const root=offsets[i];
    joints[i].quaternion.copy(rest[i]);joints[i+1].quaternion.copy(rest[i+1]);joints[i+2].quaternion.copy(rest[i+2]);joints[i].updateMatrixWorld(true);
    if(bench){
      goal.copy(root);goal.x+=s*(.28-.20*t);goal.y-=.16-.10*t;goal.z+=.15+.323*t;
      solve(i,goal,pole.set(s*.9,-.76,-.34));
      barAxis.set(s*.16,1,0).normalize();
    }else standing(i,s,t,set.out[slot],set.extension[slot],set.exercise);
    fore.subVectors(end,elbow).normalize();
    grasp.place(slot,joints,fore,barAxis,end,grip[slot]);
    grip[slot].applyMatrix4(instance);
    barQ.setFromUnitVectors(zAxis,barAxis).premultiply(instanceQ);
    barWorld.compose(grip[slot],barQ,scale).premultiply(worldToWeight[slot]);
    const mesh=gym.weights[slot];barWorld.decompose(mesh.position,mesh.quaternion,unused);
  }
  return {grip,draw(set){
    // The foot-end camera sees Sam's anatomical right on screen left.
    arm(0,11,-1,set);arm(1,7,1,set);
    avatar.setMatrixAt(local.batchedIndex,instance);
    joints.forEach((b,i)=>skin.multiplyMatrices(b.matrixWorld,rig.boneInverses[i]).toArray(texture.image.data,offset+i*16));
    texture.needsUpdate=true;
  },finish(){
    grasp.restore();
    if(savedPresentation)local.animationProps.presentation=savedPresentation;else delete local.animationProps.presentation;
    avatar.setMatrixAt(local.batchedIndex,local.matrixWorld);
    rig.bones.forEach((b,i)=>skin.multiplyMatrices(b.matrixWorld,rig.boneInverses[i]).toArray(texture.image.data,offset+i*16));
    texture.needsUpdate=true;
    gym.weights.forEach((m,i)=>{m.position.copy(homes[i].pos);m.quaternion.copy(homes[i].rot);});
  }};
}
