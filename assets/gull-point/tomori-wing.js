// Solve once in the bind pose. Blend local rotations afterwards so even the
// hairpin bend at the wrist keeps the flipper length and never flips its axis.
export function wingPoses(E,bones,sign,shapes,rolls){
  const first=sign>0?9:13;
  const rest=[first+1,first+2,sign>0?32:33].map(i=>bones[i].position.clone().normalize());
  const poses={};
  for(const [name,links] of Object.entries(shapes)){
    const parent=new E.Quaternion();
    poses[name]=links.map(([x,y,z],i)=>{
      const dir=new E.Vector3(sign*x,y,z).normalize().applyQuaternion(parent.clone().invert());
      const rotation=new E.Quaternion().setFromUnitVectors(rest[i],dir);
      // Roll the outer plumage towards the lens, leaving the bone's aim unchanged.
      if(i===0)rotation.multiply(new E.Quaternion().setFromAxisAngle(rest[i],sign*rolls[name]));
      parent.multiply(rotation);
      return rotation;
    });
  }
  return poses;
}
