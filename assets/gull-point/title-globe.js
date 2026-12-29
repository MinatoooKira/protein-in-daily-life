// At title distance, each leaf card is smaller than a pixel. Bake the same crown
// centres, sizes and tints into one mesh so the silhouettes survive the orbit.
export function titleCrowns(E,club,material){
  const crowns=[...club.crowns,...club.fair.crowns];
  const unit=new E.SphereGeometry(1,9,6);
  const position=[],normal=[],uv=[],surfaceId=[],elementId=[],index=[];
  const point=new E.Vector3(),crownNormal=new E.Vector3(),up=new E.Vector3(),axis=new E.Vector3(0,1,0);
  const orient=new E.Quaternion(),spin=new E.Quaternion();
  const greens=[[0,10],[0,8],[2,0]];
  for(const [i,crown] of crowns.entries()){
    const {radius,stretch=1,yaw,tint}=crown;
    const swatch=greens[tint??(i%2)];
    up.copy(crown.crown).normalize();
    orient.setFromUnitVectors(axis,up).multiply(spin.setFromAxisAngle(axis,yaw));
    const offset=position.length/3;
    for(let j=0;j<unit.attributes.position.count;j++){
      point.fromBufferAttribute(unit.attributes.position,j);
      const bump=1+.09*Math.sin(point.x*5+i)*Math.cos(point.z*6-point.y*4);
      crownNormal.copy(point);
      crownNormal.y/=stretch;
      crownNormal.normalize().applyQuaternion(orient);
      normal.push(crownNormal.x,crownNormal.y,crownNormal.z);
      point.y*=stretch;
      point.multiplyScalar(radius*bump).applyQuaternion(orient).add(crown.crown);
      position.push(point.x,point.y,point.z);
      uv.push((swatch[0]+.5)/16,1-(swatch[1]+.5)/16);
      surfaceId.push(580000+(i%11)*1600);elementId.push(0);
    }
    for(const j of unit.index.array)index.push(offset+j);
  }
  unit.dispose();
  const geometry=new E.BufferGeometry();
  geometry.setAttribute('position',new E.Float32BufferAttribute(position,3));
  geometry.setAttribute('normal',new E.Float32BufferAttribute(normal,3));
  geometry.setAttribute('uv',new E.Float32BufferAttribute(uv,2));
  geometry.setAttribute('surfaceId',new E.BufferAttribute(new Int32Array(surfaceId),1));
  geometry.setAttribute('elementId',new E.BufferAttribute(new Int32Array(elementId),1));
  geometry.setIndex(index);
  const mesh=new E.Mesh(geometry,material);
  mesh.name='Coastal tree crowns';mesh.castShadow=true;mesh.receiveShadow=true;
  return mesh;
}
