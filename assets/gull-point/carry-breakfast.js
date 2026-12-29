// Both drinks and dishes use the same native arm pose and mouth target.
export function carryBreakfast(scene,E,plate,egg){
  plate.add(egg.group);egg.group.position.set(0,.016,0);egg.group.quaternion.identity();egg.group.scale.setScalar(1.68);
  const carry=carryVessel(scene,E,plate);
  return {draw(lift=0,remaining=1,release=0){
    carry.draw(lift,release);
    egg.group.visible=remaining>.008;egg.group.scale.setScalar(1.68*remaining);
    egg.group.position.z=-.17*(1-remaining);
  },finish(){
    carry.finish();egg.group.removeFromParent();
    for(const mesh of [egg.white,egg.yolk]){mesh.geometry.dispose();mesh.material.dispose();}
  }};
}
export function carryVessel(scene,E,vessel,cup=false){
  const avatar=scene.characters.mesh,local=avatar._localObject,rig=local.animationProps.mixer._root.skeleton;
  const V=()=>new E.Vector3(),Q=()=>new E.Quaternion(),M=()=>new E.Matrix4(),bones=rig.bones;
  const center=V(),shoulder=V(),elbow=V(),wrist=V(),goal=V(),ray=V(),pole=V(),bend=V();
  const from=V(),to=V(),side=V(),axis=V(),up=V().set(0,1,0);
  const turn=Q(),parent=Q(),inverse=Q(),desired=Q(),basis=M(),skin=M(),instance=M();
  // Sam's lower lip in the base mesh is fully weighted to the head.
  const lip=V().set(0,1.396,.130).applyMatrix4(rig.boneInverses[5]),mouth=V();
  const size=cup?vessel.scale.x:1;
  const rim=cup?V().set(0,.216,-.103).multiplyScalar(size):V().set(0,.034,-.17),rimOffset=V(),pitch=Q(),pitchAxis=V().set(1,0,0);
  const texture=avatar._boneTexture,offset=local.batchedIndex*texture.image.width*4;
  const indices=[7,8,9,11,12,13],saved=indices.map(Q);
  const physics=avatar._collisionPhysics,normalForce=physics._positionForce;
  const afk=avatar._inactiveTime;
  function orientation(along,normal,result){
    side.crossVectors(normal,along).normalize();axis.crossVectors(along,side).normalize();
    return result.setFromRotationMatrix(basis.makeBasis(side,axis,along));
  }
  const hands=[{arm:7,sign:1},{arm:11,sign:-1}].map(({arm,sign})=>{
    const bind=rig.boneInverses[arm+2].clone().invert();
    const native=orientation(V().set(.58*sign,-.78,.23).normalize(),V().set(-.81*sign,-.57,.09),Q());
    return {arm,sign,handBasis:native.invert().multiply(Q().setFromRotationMatrix(bind))};
  });
  function aim(bone,target){
    const o=shoulder.setFromMatrixPosition(bone.matrixWorld);
    from.setFromMatrixPosition(bone.children[0].matrixWorld).sub(o).normalize();to.subVectors(target,o).normalize();
    turn.setFromUnitVectors(from,to);bone.parent.getWorldQuaternion(parent);
    turn.premultiply(inverse.copy(parent).invert()).multiply(parent);
    bone.quaternion.premultiply(turn);bone.updateMatrixWorld(true);
  }
  function writeBones(){
    for(const i of indices)skin.multiplyMatrices(bones[i].matrixWorld,rig.boneInverses[i]).toArray(texture.image.data,offset+i*16);
    texture.needsUpdate=true;
  }
  scene.add(vessel);vessel.visible=true;vessel.scale.setScalar(size);
  physics._positionForce=normalForce*.55;avatar._setActive();avatar._inactiveTime=Infinity;
  // Turn Sam out towards the aisle when handing over the vessel.
  const frame=cup?scene.gullPoint.training.frame:scene.gullPoint.breakfast.truckFrame,camera=scene.camera;
  const towardSteps=(cup?V().set(.65,0,-.76):V().set(-.74,0,.67)).transformDirection(frame);
  towardSteps.addScaledVector(local.up,-towardSteps.dot(local.up)).normalize();
  const across=V().crossVectors(local.up,towardSteps).normalize();
  local.quaternion.setFromRotationMatrix(basis.makeBasis(across,local.up,towardSteps));
  const patioView=(cup?V().set(.84,0,-.54):V().set(-.38,0,.93)).transformDirection(frame);
  patioView.applyAxisAngle(local.up,local.rotationHorizontal-Math.PI).applyQuaternion(inverse.copy(local.quaternion).invert());
  const theta=Math.atan2(patioView.x,patioView.z);
  camera._sphericalTarget.set(3.25,1.17,theta);camera._spherical.copy(camera._sphericalTarget);
  const walkOffset=camera._followedMeshOffset.toArray();
  camera.setOffset([0,-.12,.04]);
  if(scene.tomori)scene.tomori.carry(vessel,cup,size);
  function draw(lift=0,release=0){
    if(scene.tomori){scene.tomori.serve(lift,release);return;}
    indices.forEach((id,j)=>saved[j].copy(bones[id].quaternion));
    center.setFromMatrixPosition(bones[2].matrixWorld);
    center.set(.055+center.x*.32,center.y-.028,.28+center.z*.18);
    pitch.setFromAxisAngle(pitchAxis,(cup?-.79:-.53)*lift);
    if(lift>0){
      mouth.copy(lip).applyMatrix4(bones[5].matrixWorld);
      rimOffset.copy(rim).applyQuaternion(pitch);
      center.lerp(mouth.sub(rimOffset),lift);
    }
    avatar.getMatrixAt(local.batchedIndex,instance);
    vessel.visible=release===0;
    vessel.position.copy(center).applyMatrix4(instance);vessel.quaternion.setFromRotationMatrix(instance).multiply(pitch);
    vessel.updateMatrixWorld(true);
    for(const {arm,sign,handBasis} of hands){
      shoulder.setFromMatrixPosition(bones[arm].matrixWorld);elbow.setFromMatrixPosition(bones[arm+1].matrixWorld);
      wrist.setFromMatrixPosition(bones[arm+2].matrixWorld);
      const upper=shoulder.distanceTo(elbow),lower=elbow.distanceTo(wrist);
      goal.set(sign*(cup?.130*size:.166),cup?.062*size:-.027,cup?-.034*size:-.052).applyQuaternion(pitch).add(center);
      ray.subVectors(goal,shoulder);const d=Math.max(.02,Math.min(ray.length(),upper+lower-.0001));ray.normalize();
      goal.copy(shoulder).addScaledVector(ray,d);pole.set(sign*.66,-1,-.68);
      pole.addScaledVector(ray,-pole.dot(ray)).normalize();
      const h=(upper*upper-lower*lower+d*d)/(2*d);
      bend.copy(shoulder).addScaledVector(ray,h).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-h*h)));
      aim(bones[arm],bend);aim(bones[arm+1],goal);
      orientation(from.set(-sign*.72,.05,.68).normalize(),up,desired).premultiply(pitch).multiply(handBasis);
      bones[arm+1].getWorldQuaternion(parent);bones[arm+2].quaternion.copy(parent.invert().multiply(desired));bones[arm+2].updateMatrixWorld(true);
    }
    if(release>0){
      indices.forEach((id,j)=>bones[id].quaternion.slerp(saved[j],release));
      bones[0].updateMatrixWorld(true);
    }
    writeBones();
    indices.forEach((id,j)=>bones[id].quaternion.copy(saved[j]));bones[0].updateMatrixWorld(true);
  }
  return {draw,finish(){
    if(scene.tomori)scene.tomori.putDown();else writeBones();
    vessel.visible=false;physics._positionForce=normalForce;
    avatar._inactiveTime=afk;avatar._inactiveMilliseconds=0;
    camera.setOffset(walkOffset,false);
  }};
}
