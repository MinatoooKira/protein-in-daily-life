// The feet and ankle orientations stay planted while the hips move off the stool.
export function createWakeMotion(avatar, pose, {Matrix4,Quaternion,Vector3}) {
  const rig=avatar._localObject.animationProps.mixer._root.skeleton;
  const bones=rig.bones, modified=[2,4,7,8,11,12,14,15,16,18,19,20];
  const saved=modified.map(()=>new Quaternion()), palette=new Matrix4();
  const up=new Vector3(1,0,0),vertical=new Vector3(0,1,0), shift=new Vector3(), turn=new Quaternion(), parent=new Quaternion(), inverse=new Quaternion();
  const a=new Vector3(), b=new Vector3(), from=new Vector3(), to=new Vector3();
  const hip=new Vector3(), knee=new Vector3(), ankle=new Vector3(), goal=new Vector3();
  const ray=new Vector3(), pole=new Vector3(), ankleFacing=new Quaternion();
  pose.rotation.y=-.65;
  function rotateInModel(i,q) {
    bones[i].parent.getWorldQuaternion(parent);
    q.premultiply(inverse.copy(parent).invert()).multiply(parent);
    bones[i].quaternion.premultiply(q);bones[i].updateMatrixWorld(true);
  }
  function aim(i,child,target){
    a.setFromMatrixPosition(bones[i].matrixWorld);b.setFromMatrixPosition(bones[child].matrixWorld);
    from.subVectors(b,a).normalize();to.subVectors(target,a).normalize();
    rotateInModel(i,turn.setFromUnitVectors(from,to));
  }
  function plantLeg(i,seated){
    hip.setFromMatrixPosition(bones[i].matrixWorld);knee.setFromMatrixPosition(bones[i+1].matrixWorld);
    ankle.setFromMatrixPosition(bones[i+2].matrixWorld);bones[i+2].getWorldQuaternion(ankleFacing);
    goal.copy(ankle).sub(shift);
    const thigh=hip.distanceTo(knee),shin=knee.distanceTo(ankle);
    ray.subVectors(goal,hip);const d=Math.min(ray.length(),thigh+shin-.00001);ray.normalize();
    from.subVectors(ankle,hip).normalize();
    pole.subVectors(knee,hip).addScaledVector(from,-pole.dot(from)).normalize();
    pole.lerp(a.set(i===14?.05:-.05,0,1),Math.min(1,seated*6));
    pole.addScaledVector(ray,-pole.dot(ray)).normalize();
    const along=(thigh*thigh-shin*shin+d*d)/(2*d);
    knee.copy(hip).addScaledVector(ray,along).addScaledVector(pole,Math.sqrt(Math.max(0,thigh*thigh-along*along)));
    aim(i,i+1,knee);aim(i+1,i+2,goal);
    bones[i+1].getWorldQuaternion(parent);
    bones[i+2].quaternion.copy(parent.invert().multiply(ankleFacing));bones[i+2].updateMatrixWorld(true);
  }
  return function update(wake,rise){
    modified.forEach((i,j)=>saved[j].copy(bones[i].quaternion));
    const seated=1-rise, lean=.16*seated+.12*Math.sin(Math.PI*rise)+.12*(1-wake);
    shift.set(0,-.386*seated,-.34*seated*seated);
    // A seated knee points forwards, including when the idle clip has nearly straight legs.
    if(seated>.0001){plantLeg(14,seated);plantLeg(18,seated);}
    rotateInModel(2,turn.setFromAxisAngle(up,lean));
    rotateInModel(4,turn.setFromAxisAngle(up,.16*(1-wake)));
    rotateInModel(4,turn.setFromAxisAngle(vertical,.10*wake+.07*rise));
    for(const i of [7,11]){
      rotateInModel(i,turn.setFromAxisAngle(up,-.53*seated));
      rotateInModel(i+1,turn.setFromAxisAngle(up,-.52*seated));
    }
    pose.position.copy(shift).applyQuaternion(pose.quaternion).add(a.set(-.52,.012,.20));
    pose.updateWorldMatrix(true,false);
    bones.forEach((bone,i)=>palette.multiplyMatrices(bone.matrixWorld,rig.boneInverses[i]).toArray(avatar._boneTexture.image.data,i*16));
    modified.forEach((i,j)=>bones[i].quaternion.copy(saved[j]));bones[0].updateMatrixWorld(true);
    pose.matrixWorld.toArray(avatar._matricesTexture.image.data,0);
    avatar._matricesTexture.needsUpdate=true;avatar._boneTexture.needsUpdate=true;
  };
}
