// Copy complete leaf cards from a crown in the currently loaded planet LOD.
// The original shader uses the world-space centres for wind and billboarding.
export function plantCrowns(E,club,source){
  const g=source.geometry,a=g.attributes,byCentre=new Map();
  for(let i=0;i<a.centr_tree.count;i++){
    const key=[a.centr_tree.getX(i),a.centr_tree.getY(i),a.centr_tree.getZ(i)].map(x=>x.toFixed(2)).join('/');
    if(!byCentre.has(key))byCentre.set(key,[]);
    byCentre.get(key).push(i);
  }
  if(!byCentre.size)return;
  const available=[...byCentre.values()].filter(ids=>ids.length>=90&&ids.length<=750);
  if(!available.length)available.push([...byCentre.values()].reduce((best,ids)=>ids.length>best.length?ids:best,[]));
  const attributes=Object.fromEntries(Object.keys(a).map(key=>[key,[]])),indices=[];
  const variants=available.sort((a,b)=>Math.abs(a.length-320)-Math.abs(b.length-320)).slice(0,5).map(ids=>{
    const first=ids[0],origin=new E.Vector3().fromBufferAttribute(a.centr_tree,first);
    const lookup=new Map(ids.map((id,index)=>[id,index])),tri=[];
    for(let i=0;i<g.index.count;i+=3){
      const j=g.index.getX(i);
      if(lookup.has(j))tri.push(lookup.get(j),lookup.get(g.index.getX(i+1)),lookup.get(g.index.getX(i+2)));
    }
    const extent=Math.max(...ids.map(i=>new E.Vector3().fromBufferAttribute(a.position,i).distanceTo(origin)));
    return {ids,tri,origin,extent};
  });
  const v=new E.Vector3(),axis=new E.Vector3(),orient=new E.Quaternion(),spin=new E.Quaternion();
  const entries=Object.entries(a);
  club.crowns.forEach(({crown,radius,yaw,stretch=1,tint},j)=>{
    const {ids,tri,origin,extent}=variants[j%variants.length],offset=attributes.position.length/3;
    axis.copy(crown).normalize();orient.setFromUnitVectors(origin.clone().normalize(),axis);
    spin.setFromAxisAngle(axis,yaw);orient.premultiply(spin);
    for(const id of ids)for(const [key,attr] of entries){
      const out=attributes[key];
      if(['position','centr','centr_tree','normal'].includes(key)){
        v.fromBufferAttribute(attr,id);
        if(key==='normal')v.applyQuaternion(orient);
        else {
          v.sub(origin).applyQuaternion(orient).multiplyScalar(radius/extent);
          v.addScaledVector(axis,v.dot(axis)*(stretch-1)).add(crown);
        }
        out.push(v.x,v.y,v.z);
      }else if(key==="leavescolor"&&tint!==undefined)out.push(tint);
      else for(let k=0;k<attr.itemSize;k++)out.push(attr.array[id*attr.itemSize+k]);
    }
    for(const i of tri)indices.push(offset+i);
  });
  const geom=new E.BufferGeometry();
  for(const [key,arr] of Object.entries(attributes)){
    const src=a[key];geom.setAttribute(key,new E.BufferAttribute(new src.array.constructor(arr),src.itemSize,src.normalized));
  }
  geom.setIndex(indices);geom.computeBoundingSphere();
  const leaves=new E.Mesh(geom,source.material);leaves.name='Wind-shaped coastal crowns';
  leaves.receiveShadow=true;leaves.castShadow=true;club.group.add(leaves);
}

// Messenger's grass atlas contains twenty blade silhouettes. Its shader builds
// billboards in world space, so apply the island transform during the reveal.
export function plantGrass(E,club,material){
  const sites=club.fair.grass;
  const card=new E.PlaneGeometry().rotateZ(Math.PI).translate(0,-.5,0).rotateX(-Math.PI/2).scale(.52,.48,.48);
  const blades=new E.InstancedMesh(card,material,sites.length);
  const up=new Float32Array(sites.length*3),random=new Float32Array(sites.length*4),matrix=new E.Matrix4();
  sites.forEach(({point,variation},i)=>{
    blades.setMatrixAt(i,matrix.makeTranslation(point.x,point.y,point.z));
    point.clone().normalize().toArray(up,3*i);random.set(variation,4*i);
  });
  card.setAttribute('up',new E.InstancedBufferAttribute(up,3));
  card.setAttribute('randomm',new E.InstancedBufferAttribute(random,4));
  material.vertexShader=material.vertexShader
    .replace('0.1 + 0.2 * randomm.x','0.04 + 0.085 * randomm.x')
    .replace('wNormal = grassUp;', 'worldPosition = modelMatrix * worldPosition; wNormal = grassUp;');
  blades.receiveShadow=true;blades.name='Coastal meadow';club.district.add(blades);
  sites.length=0;
}
