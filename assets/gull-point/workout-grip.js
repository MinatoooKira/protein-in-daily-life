// Sam's low-poly hands have wrist bones but no finger bones. Curl the original
// fingertip vertices around the same socket that positions the handle.
export function workoutGrip(E,avatar,local,rig){
  const v=(x=0,y=0,z=0)=>new E.Vector3(x,y,z);
  const palmFrame=new E.Matrix4(),delta=new E.Quaternion(),bindQ=new E.Quaternion();
  const hands=[-1,1].map(s=>{
    const id=s<0?13:9,bind=rig.boneInverses[id].clone().invert();
    const along=v(s*.58,-.78,.23).normalize(),across=v(-s*.81,-.57,.09).cross(along).normalize();
    const palm=v().crossVectors(along,across);
    const frame=new E.Quaternion().setFromRotationMatrix(palmFrame.makeBasis(across,palm,along));
    return {id,s,along,across,palm,twist:0,wrist:v().setFromMatrixPosition(bind),
      bindRotation:new E.Quaternion().setFromRotationMatrix(bind),inverse:frame.invert()};
  });
  const {position,normal,skinIndex,skinWeight}=avatar.geometry.attributes;
  const range=avatar.getGeometryRangeAt(avatar.getGeometryIdAt(local.batchedIndex));
  const changed=[],p=v(),n=v(),relative=v();
  for(let i=range.vertexStart;i<range.vertexStart+range.vertexCount;i++){
    const hand=hands.find(h=>h.id===skinIndex.getX(i));
    if(!hand||skinWeight.getX(i)<.96)continue;
    p.fromBufferAttribute(position,i);relative.subVectors(p,hand.wrist);
    const a=relative.dot(hand.along),d=relative.dot(hand.palm);
    if(a<=.053)continue;
    n.fromBufferAttribute(normal,i);changed.push([i,p.clone(),n.clone()]);
    const angle=Math.min(2.15,(a-.053)/.029),c=Math.cos(angle),s=Math.sin(angle);
    const radius=.042-d;
    p.addScaledVector(hand.along,.053+radius*s-a).addScaledVector(hand.palm,radius*(1-c));
    const na=n.dot(hand.along),nd=n.dot(hand.palm);
    n.addScaledVector(hand.along,na*(c-1)-nd*s).addScaledVector(hand.palm,na*s+nd*(c-1)).normalize();
    position.setXYZ(i,p.x,p.y,p.z);normal.setXYZ(i,n.x,n.y,n.z);
  }
  function upload(){
    position.needsUpdate=true;normal.needsUpdate=true;
  }
  upload();
  const across=v(),palm=v(),oldAcross=v(),cross=v(),parent=new E.Quaternion(),roll=new E.Quaternion();
  return {
    place(slot,joints,fore,shaft,wrist,center){
      const hand=hands[slot],bone=joints[hand.id],lower=bone.parent;
      across.copy(shaft).addScaledVector(fore,-shaft.dot(fore)).normalize().multiplyScalar(hand.s);
      palm.crossVectors(fore,across).normalize();
      delta.setFromRotationMatrix(palmFrame.makeBasis(across,palm,fore)).multiply(hand.inverse);
      // Share axial rotation with the forearm, leaving the wrist in line with it.
      bone.getWorldQuaternion(bindQ).multiply(parent.copy(hand.bindRotation).invert());
      oldAcross.copy(hand.across).applyQuaternion(bindQ);
      oldAcross.addScaledVector(fore,-oldAcross.dot(fore)).normalize();
      const twist=Math.atan2(fore.dot(cross.crossVectors(oldAcross,across)),oldAcross.dot(across));
      // atan2 changes branch at a half-turn during the press. Unwrap before
      // sharing the angle, otherwise a continuous handle makes the forearm pop.
      const step=twist-hand.twist;
      hand.twist+=Math.atan2(Math.sin(step),Math.cos(step));
      lower.parent.getWorldQuaternion(parent);
      roll.setFromAxisAngle(relative.copy(fore).applyQuaternion(parent.invert()),hand.twist*.72);
      lower.quaternion.premultiply(roll);lower.updateMatrixWorld(true);
      lower.getWorldQuaternion(parent);
      bone.quaternion.copy(parent.invert()).multiply(delta).multiply(hand.bindRotation);bone.updateMatrixWorld(true);
      center.copy(wrist).addScaledVector(fore,.053).addScaledVector(palm,.042);
      shaft.copy(across);
    },
    restore(){
      for(const [i,point,norm] of changed){position.setXYZ(i,point.x,point.y,point.z);normal.setXYZ(i,norm.x,norm.y,norm.z);}
      upload();
    }
  };
}
