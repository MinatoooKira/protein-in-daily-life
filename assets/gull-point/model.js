import {seaRadius} from './cove-shore.js';
// Paint indices are texels in Messenger's 16 × 16 terrain atlas (top-left origin).
const swatches={ink:[0,1],iron:[1,2],steel:[2,2],tin:[4,3],ivory:[5,7],sand:[4,7],
  stone:[2,7],shade:[3,7],cedar:[1,4],clay:[5,4],red:[0,4],honey:[2,4],marine:[3,0],
  teal:[4,0],mint:[5,0],pine:[2,0],sage:[0,8],leaf:[0,10],rope:[6,4],white:[8,3],black:[0,3],coral:[4,5],peach:[1,6]};
const TAU=2*Math.PI;
export const coastRadius=23.12;
const latitude=17*Math.PI/180,longitude=151*Math.PI/180;

export function modellingKit(E,material){
  const {Vector3:V,Group,Mesh,BufferGeometry,Float32BufferAttribute:F,BufferAttribute}=E;
  const root=new Group();root.name='Gull Point Athletic Club';
  const up=new V(Math.cos(latitude)*Math.cos(longitude),Math.sin(latitude),Math.cos(latitude)*Math.sin(longitude));
  const east=new V(-Math.sin(longitude),0,Math.cos(longitude)),north=east.clone().cross(up);
  const boxGeom=new E.BoxGeometry(), unit=new V(0,1,0);
  const cylinders=new Map(), borrowed=new Set([boxGeom]),decor=new Set();
  // Only the putting surfaces in this material use the turf element id.
  const turfId=2,beachId=3;
  const atlasSample='baseColor = texture2D(tColors, vUv).rgb;';
  material.fragmentShader=material.fragmentShader.replace(atlasSample,atlasSample+`
    if (vElementId == ${beachId}) {
      float h = length(wPos) - ${seaRadius};
      float fringe = .012 * sin(dot(wPos, vec3(4.7,2.8,1.3))) + .004*sin(wPos.z*19.0);
      float wet = 1.0 - smoothstep(.085, .205, h + fringe);
      baseColor *= mix(vec3(1.0), vec3(.71,.63,.57), wet);
    }
    if (vElementId == ${turfId}) {
      float stripe = smoothstep(-0.3, 0.3, sin(dot(wPos, vec3(-0.51, 0.10, -0.85)) * 5.8));
      baseColor *= mix(0.89, 1.01, stripe);
    }`);
  let serial=1;
  function point(x,z,h=0){return up.clone().addScaledVector(east,x/22).addScaledVector(north,z/22).normalize().multiplyScalar(coastRadius+h);}
  function chart(v){
    const d=v.dot(up);
    return [22*v.dot(east)/d,22*v.dot(north)/d,v.length()-coastRadius];
  }
  function frame(x,z,yaw=0,h=0){
    const g=new Group(),p=point(x,z,h),y=p.clone().normalize();
    const right=east.clone().addScaledVector(y,-east.dot(y)).normalize();
    g.position.copy(p);g.quaternion.setFromRotationMatrix(new E.Matrix4().makeBasis(right,y,right.clone().cross(y)));
    g.rotateY(yaw);root.add(g);return g;
  }
  function part(parent,geo,paint,solid=false){
    const m=new Mesh(geo,material);m.userData.paint=paint;m.userData.solid=solid;m.userData.ink=(serial++*219763)%920000+30000;
    parent.add(m);return m;
  }
  function box(p,at,size,paint,solid=false){
    const m=part(p,boxGeom,paint,solid);m.position.fromArray(at);m.scale.fromArray(size);return m;
  }
  function cylinder(p,a,b,ra,rb,paint,sides=8,solid=false){
    const key=[ra,rb,sides].join('/');
    if(!cylinders.has(key)){
      const pts=[],idx=[];
      for(let i=0;i<sides;i++){
        const a=i*TAU/sides,b=(i+1)*TAU/sides,pa=[Math.cos(a),Math.sin(a)],pb=[Math.cos(b),Math.sin(b)];
        const lo=[pa[0]*ra,-.5,pa[1]*ra],hi=[pa[0]*rb,.5,pa[1]*rb],ln=[pb[0]*ra,-.5,pb[1]*ra],hn=[pb[0]*rb,.5,pb[1]*rb];
        const j=pts.length;pts.push(lo,hi,hn,ln,[0,.5,0],hn,hi,[0,-.5,0],lo,ln);
        idx.push(j,j+1,j+2,j,j+2,j+3,j+4,j+5,j+6,j+7,j+8,j+9);
      }
      const geo=new BufferGeometry();geo.setAttribute('position',new F(pts.flat(),3));geo.setIndex(idx);geo.computeVertexNormals();
      cylinders.set(key,geo);borrowed.add(geo);
    }
    const v=new V().fromArray(a),d=new V().fromArray(b).sub(v);
    const m=part(p,cylinders.get(key),paint,solid);m.position.copy(v).addScaledVector(d,.5);
    m.scale.y=d.length();m.quaternion.setFromUnitVectors(unit,d.normalize());return m;
  }
  function timber(p,a,b,width,depth,paint,solid=false){
    const v=new V().fromArray(a),d=new V().fromArray(b).sub(v);
    const m=box(p,v.clone().addScaledVector(d,.5).toArray(),[width,d.length(),depth],paint,solid);
    m.quaternion.setFromUnitVectors(unit,d.normalize());return m;
  }
  function surface(parent,points,indices,paint,solid=false){
    const g=new BufferGeometry();g.setAttribute('position',new F(points.flat(),3));g.setIndex(indices);
    g.computeVertexNormals();return part(parent,g,paint,solid);
  }
  const groundMeshes=[];
  function groundSurface(parent,points,indices,paint){
    const floor=surface(parent,points,indices,paint,true);
    groundMeshes.push(floor);return floor;
  }
  // Sample the finished triangles under the pole and the full width of each sign.
  function seatPost(frame,shaft){
    const ray=new E.Raycaster(),probe=new V(),down=new V(0,-1,0);
    frame.updateWorldMatrix(true,true);
    down.transformDirection(frame.matrixWorld);
    for(const mesh of groundMeshes)mesh.updateWorldMatrix(true,false);
    function floorAt(x,z){
      probe.set(x,8,z);frame.localToWorld(probe);ray.set(probe,down);
      const hit=ray.intersectObjects(groundMeshes,false)[0];
      return hit?frame.worldToLocal(hit.point).y:0;
    }
    const base=floorAt(0,0);
    let lift=base;
    frame.traverse(mesh=>{
      if(!mesh.userData.lettering)return;
      const pos=mesh.geometry.attributes.position;
      const left=frame.worldToLocal(mesh.localToWorld(new V().fromBufferAttribute(pos,0)));
      const right=frame.worldToLocal(mesh.localToWorld(new V().fromBufferAttribute(pos,3)));
      for(const t of [0,.25,.5,.75,1]){
        const point=left.clone().lerp(right,t);
        lift=Math.max(lift,floorAt(point.x,point.z)+.78-point.y);
      }
    });
    for(const child of frame.children)if(child!==shaft)child.position.y+=lift;
    const bottom=base-.16,top=shaft.position.y+shaft.scale.y*.5+lift;
    shaft.position.y=(bottom+top)*.5;shaft.scale.y=top-bottom;
  }
  // Plate tops can have a genuine hole, including the recessed golf cups.
  function plate(p,outline,h,bottom,paint,edge,solid=false,holes=[]){
    const loops=[outline,...holes],points=loops.flat();
    const uvLoop=a=>a.map(([x,z])=>new E.Vector2(x,z));
    const idx=E.ShapeUtils.triangulateShape(uvLoop(outline),holes.map(uvLoop)).flatMap(([a,b,c])=>[a,c,b]);
    const top=surface(p,points.map(([x,z])=>[x,h,z]),idx,paint,solid);
    for(const [ringIndex,loop] of loops.entries()){
      const area=loop.reduce((s,[x,z],i)=>{const q=loop[(i+1)%loop.length];return s+x*q[1]-q[0]*z;},0);
      let vs=[],is=[];
      for(let i=0;i<loop.length;i++){
        const a=loop[i],b=loop[(i+1)%loop.length],k=vs.length;
        vs.push([a[0],bottom,a[1]],[a[0],h,a[1]],[b[0],h,b[1]],[b[0],bottom,b[1]]);
        is.push(...((area>0)!==!!ringIndex?[k,k+1,k+2,k,k+2,k+3]:[k,k+2,k+1,k,k+3,k+2]));
      }
      surface(p,vs,is,edge,solid);
    }
    return top;
  }
  function circle(x,z,r,n=16){return Array.from({length:n},(_,i)=>[x+r*Math.cos(TAU*i/n),z+r*Math.sin(TAU*i/n)]);}
  function slab(p,x,z,w,d,h,bottom,paint,edge,bevel=.12,solid=true){
    const a=w/2,b=d/2,t=Math.min(a,b,bevel);
    plate(p,[[-a+t,-b],[a-t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]].map(([i,j])=>[x+i,z+j]),h,bottom,paint,edge,solid);
  }
  const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=1024;
  const ctx=atlas.getContext('2d');
  const ink='#324a4d',cream='#fff1cf',red='#b75c51',blue='#477e80';
  function gull(x,y,s){
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.beginPath();ctx.moveTo(-43,-6);ctx.quadraticCurveTo(-21,-15,-1,5);
    ctx.quadraticCurveTo(19,-23,48,-19);ctx.quadraticCurveTo(24,-13,4,14);ctx.lineTo(-4,14);ctx.quadraticCurveTo(-18,0,-43,-6);ctx.fill();ctx.restore();
  }
  const signs={};
  function artwork(id,x,y,w,h,bg,draw){
    ctx.save();ctx.translate(x,y);ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);draw(w,h);ctx.restore();
    signs[id]=[(x+.5)/1024,1-(y+h-.5)/1024,(x+w-.5)/1024,1-(y+.5)/1024];
  }
  function text(str,x,y,size,color,align='left'){
    ctx.save();ctx.textAlign=align;ctx.fillStyle=ctx.strokeStyle=color;
    ctx.font='400 '+size+'px "Pelago Prose", sans-serif';
    ctx.lineJoin='round';ctx.lineWidth=size*.034;
    ctx.strokeText(str,x,y);ctx.fillText(str,x,y);ctx.restore();
  }
  artwork('club',0,0,720,196,cream,(w,h)=>{
    ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.strokeRect(9,9,w-18,h-18);ctx.fillStyle=blue;ctx.beginPath();ctx.arc(91,93,60,0,TAU);ctx.fill();
    ctx.fillStyle=cream;gull(91,84,.96);ctx.lineWidth=4;ctx.strokeStyle=cream;for(let j=0;j<2;j++){ctx.beginPath();ctx.moveTo(57,110+j*10);ctx.quadraticCurveTo(72,103+j*10,92,110+j*10);ctx.quadraticCurveTo(111,117+j*10,127,108+j*10);ctx.stroke();}
    text('GULL POINT',171,106,79,ink);text('A T H L E T I C   C L U B',176,154,34,red);
  });
  artwork('gym',0,208,700,150,blue,(w,h)=>{
    ctx.strokeStyle=cream;ctx.lineWidth=3;ctx.strokeRect(9,9,w-18,h-18);
    ctx.fillStyle=cream;ctx.fillRect(35,68,110,11);
    for(const x of [46,56,117,127])ctx.fillRect(x,45+(x%2)*5,8,62-(x%2)*10);
    text('FREE WEIGHTS',162,100,61,cream);
  });
  for(const [i,n] of ['INLET','WINDMILL','BREAKWATER'].entries()){
    artwork('hole'+i,0,377+i*108,452,98,cream,(w,h)=>{
      ctx.fillStyle=[red,blue,ink][i];ctx.fillRect(0,0,101,h);text('0'+(i+1),51,70,55,cream,'center');
      text(n,121,64,i===2?37:44,ink);ctx.fillStyle=red;ctx.fillRect(122,77,w-142,3);
    });
  }
  artwork('route',0,720,650,130,cream,(w,h)=>{
    text('‹  GREENS',18,82,46,red);ctx.fillStyle=ink;ctx.fillRect(314,22,3,82);text('WEIGHTS  ›',335,82,46,blue);
  });
  artwork('parkTrail',0,874,500,110,cream,(w,h)=>{
    ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.strokeRect(7,7,w-14,h-14);
    text('GULL POINT',25,73,51,ink);
    ctx.fillStyle=blue;ctx.beginPath();ctx.moveTo(406,72);ctx.lineTo(435,43);
    ctx.lineTo(419,43);ctx.lineTo(419,33);ctx.lineTo(453,33);ctx.lineTo(453,67);
    ctx.lineTo(443,67);ctx.lineTo(443,51);ctx.lineTo(414,80);ctx.fill();
  });
  const yolk='#edaf49';
  function friedEggMark(x,y,r){
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.rotate(-.18);
    ctx.beginPath();ctx.moveTo(-.94,.08);ctx.bezierCurveTo(-1.02,-.42,-.61,-.48,-.36,-.52);
    ctx.bezierCurveTo(.03,-.62,.18,-.90,.65,-.63);ctx.bezierCurveTo(1.03,-.42,.95,.06,.81,.29);
    ctx.bezierCurveTo(.56,.74,.20,.55,-.07,.66);ctx.bezierCurveTo(-.55,.83,-.88,.53,-.94,.08);
    ctx.fillStyle=cream;ctx.fill();ctx.beginPath();ctx.arc(.14,-.06,.36,0,TAU);ctx.fillStyle=yolk;ctx.fill();ctx.restore();
  }
  artwork('eggStop',472,378,544,128,ink,(w,h)=>{
    ctx.strokeStyle=cream;ctx.lineWidth=3;ctx.strokeRect(7,7,w-14,h-14);
    // The raised egg on the left is part of the roof sign's silhouette.
    text('EGG STOP',336,83,66,cream,'center');
    ctx.fillStyle=yolk;ctx.fillRect(164,102,62,3);ctx.fillRect(442,102,63,3);
    text('B R E A K F A S T',334,112,21,cream,'center');
  });
  artwork('breakfastTrail',510,875,504,108,cream,(w,h)=>{
    ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.strokeRect(7,7,w-14,h-14);
    ctx.strokeStyle=red;ctx.lineWidth=10;ctx.lineJoin='round';ctx.beginPath();
    ctx.moveTo(66,72);ctx.lineTo(44,43);ctx.lineTo(43,61);ctx.moveTo(44,43);ctx.lineTo(64,45);ctx.stroke();
    text('EGG STOP',88,75,54,ink);
    ctx.beginPath();ctx.arc(450,54,37,0,TAU);ctx.fillStyle=red;ctx.fill();friedEggMark(450,54,32);
  });
  artwork('eggTiles',472,528,420,112,cream,(w,h)=>{
    const tile=['#548685',red,'#548685'];
    for(let i=0;i<3;i++){
      ctx.fillStyle=tile[i];ctx.fillRect(5+i*138,5,134,h-10);
    }
    // Shell, soft-boiled half and fried egg, like the painted tiles of a diner.
    function shell(x){
      ctx.beginPath();ctx.moveTo(x,19);ctx.bezierCurveTo(x-18,19,x-34,53,x-34,70);
      ctx.bezierCurveTo(x-34,105,x+34,105,x+34,70);ctx.bezierCurveTo(x+34,53,x+18,19,x,19);
      ctx.fillStyle=cream;ctx.fill();
    }
    shell(72);shell(211);
    ctx.fillStyle=yolk;ctx.beginPath();ctx.ellipse(211,66,21,25,-.1,0,TAU);ctx.fill();
    friedEggMark(349,57,48);
  });
  artwork('whey',724,12,286,166,cream,()=>{
    ctx.fillStyle=blue;gull(143,38,.57);text('WHEY',143,111,66,ink,'center');
    text('G U L L   P O I N T',143,148,20,red,'center');
  });
  for(const [i,[id,caption,bg]] of [['arcade','TIDE FAIR',red],['rings','RING TOSS',blue],['lights','BEACON',red],['shells','SHELL RUN',ink],['grove','PINE CAPE',blue]].entries()){
    const x=i%2*137+730,y=id==='grove'?732:194+Math.floor(i/2)*82;
    artwork(id,x,y,135,76,bg,(w,h)=>{
      ctx.strokeStyle=cream;ctx.lineWidth=2;ctx.strokeRect(4,4,w-8,h-8);
      text(caption,w/2,47,20,cream,'center');
    });
  }
  const tex=new E.Texture(atlas);tex.needsUpdate=true;tex.colorSpace=E.SRGBColorSpace;tex.anisotropy=4;
  const lettering=new material.constructor({vertexShader:material.vertexShader,fragmentShader:material.fragmentShader,
    defines:{...material.defines},lights:true,uniformsGroups:material.uniformsGroups,uniforms:{...material.uniforms,tColors:{value:tex}}});
  function sign(parent,at,w,h,id,yaw=0){
    const g=new Group();parent.add(g);g.position.fromArray(at);g.rotation.y=yaw;
    box(g,[0,0,.045],[w+.09,h+.08,.09],'ink');
    decal(g,w,h,id);
  }
  function decal(g,w,h,id){
    const m=surface(g,[[-w/2,-h/2,-.006],[-w/2,h/2,-.006],[w/2,h/2,-.006],[w/2,-h/2,-.006]],[0,1,2,0,2,3],'ivory');
    const [u,v,r,t]=signs[id];m.geometry.setAttribute('uv',new F([r,v,r,t,u,t,u,v],2));m.userData.lettering=true;
  }
  function batch(nodes,inverse,label,colliders){
    const dst={position:[],normal:[],uv:[],surfaceId:[],elementId:[],index:[]};
    const p=new V(),n=new V();
    for(const m of nodes){
      const g=m.geometry,pa=g.attributes.position,no=g.attributes.normal,uv=g.attributes.uv;
      const mat=new E.Matrix4().multiplyMatrices(inverse,m.matrixWorld),nm=new E.Matrix3().getNormalMatrix(mat);
      const offset=dst.position.length/3,uvCell=swatches[m.userData.paint];
      for(let i=0;i<pa.count;i++){
        p.fromBufferAttribute(pa,i).applyMatrix4(mat);dst.position.push(p.x,p.y,p.z);
        n.fromBufferAttribute(no,i).applyMatrix3(nm).normalize();dst.normal.push(n.x,n.y,n.z);
        if(m.userData.lettering||m.userData.nativeAtlas)dst.uv.push(uv.getX(i),uv.getY(i));
        else dst.uv.push((uvCell[0]+.5)/16,1-(uvCell[1]+.5)/16);
        dst.surfaceId.push(m.userData.nativeAtlas?g.attributes.surfaceId.getX(i):m.userData.ink);dst.elementId.push(m.userData.turf?turfId:m.userData.beach?beachId:m.userData.rock?1:0);
      }
      const count=g.index?g.index.count:pa.count;
      for(let i=0;i<count;i++)dst.index.push(offset+(g.index?g.index.getX(i):i));
      if(m.userData.solid && colliders){
        const base=colliders.positions.length/3;colliders.positions.push(...dst.position.slice(offset*3));
        for(let i=0;i<count;i++)colliders.indices.push(base+(g.index?g.index.getX(i):i));
      }
    }
    const geo=new BufferGeometry();
    geo.setAttribute('position',new F(dst.position,3));geo.setAttribute('normal',new F(dst.normal,3));geo.setAttribute('uv',new F(dst.uv,2));
    for(const key of ['surfaceId','elementId'])geo.setAttribute(key,new BufferAttribute(new Int32Array(dst[key]),1));
    geo.setIndex(dst.index);geo.computeBoundingSphere();
    const m=new Mesh(geo,nodes[0].userData.lettering?lettering:material);m.name=label;m.castShadow=true;m.receiveShadow=true;return m;
  }
  // Bake a reusable prop in its own local frame, with the same atlas and ink as the terrain.
  function prop(name,build){
    const g=new Group(),parts=[];build(g);g.updateMatrixWorld(true);
    g.traverse(o=>{if(o.isMesh)parts.push(o);});
    const mesh=batch(parts,new E.Matrix4(),name,null);
    for(const m of parts)if(!borrowed.has(m.geometry))m.geometry.dispose();
    return mesh;
  }
  // A small, self-contained view of the same model for the title scene.
  // Bake signs separately to preserve the painted atlas. Moving parts are
  // centred on their real local pivots. No physics or terrain is allocated.
  function exhibit(name,build){
    const source=new Group(),group=new Group(),fixed=[],labels=[],pieces=[];
    const moving=build(source)||[];
    source.updateMatrixWorld(true);
    group.name=name;
    for(const node of moving){
      const parts=[],pivot=new Group();
      node.traverse(m=>{if(m.isMesh)parts.push(m);});
      const mesh=batch(parts,node.matrixWorld.clone().invert(),node.name,null);
      node.matrixWorld.decompose(pivot.position,pivot.quaternion,pivot.scale);
      pivot.add(mesh);group.add(pivot);pieces.push(pivot);node.removeFromParent();
    }
    source.traverse(m=>{if(m.isMesh)(m.userData.lettering?labels:fixed).push(m);});
    group.add(batch(fixed,new E.Matrix4(),name,null));
    if(labels.length)group.add(batch(labels,new E.Matrix4(),name+' signs',null));
    return {group,pieces};
  }
  function finish(moving,extension){
    groundMeshes.length=0;
    root.updateMatrixWorld(true);
    const group=new Group();group.name=root.name;
    const solid={positions:[],indices:[]},fixed=[],labels=[],movingParts=new Set();
    for(const item of moving)item.traverse(m=>movingParts.add(m));
    const districtParts=new Set(),districtMeshes=[],districtSigns=[];
    extension.traverse(m=>{if(m.isMesh)districtParts.add(m);});
    root.traverse(m=>{if(districtParts.has(m)){
      decor.add(m.geometry);(m.userData.lettering?districtSigns:districtMeshes).push(m);return;
    }if(m.isMesh){decor.add(m.geometry);if(!movingParts.has(m))(m.userData.lettering?labels:fixed).push(m);}});
    group.add(batch(fixed,new E.Matrix4(),'Coast, greens and training terrace',solid),batch(labels,new E.Matrix4(),'Enamel club signs',null));
    const pivots=moving.map(item=>{
      const parts=[];item.traverse(m=>{if(m.isMesh)parts.push(m);});
      const rotor=batch(parts,item.matrixWorld.clone().invert(),item.name,null),pivot=new Group();
      item.matrixWorld.decompose(pivot.position,pivot.quaternion,pivot.scale);pivot.add(rotor);group.add(pivot);return rotor;
    });
    const district=new Group(),districtSolid={positions:[],indices:[]};
    district.name='Tide Fair';district.visible=false;
    district.add(batch(districtMeshes,new E.Matrix4(),'Fairground and boardwalk',districtSolid),
      batch(districtSigns,new E.Matrix4(),'Fairground signs',null));
    group.add(district);
    for(const geo of new Set([...decor,...borrowed]))geo.dispose();
    const collider=new BufferGeometry();collider.setAttribute('position',new F(solid.positions,3));collider.setIndex(solid.indices);collider.computeVertexNormals();
    collider.setAttribute('skipcollision',new BufferAttribute(new Int32Array(solid.positions.length/3),1));
    function openBoardwalk(physics){
      // Camera rays and capsule collisions must see the same newly walkable surface.
      const extra=new BufferGeometry();
      extra.setAttribute('position',new F(districtSolid.positions,3));extra.setIndex(districtSolid.indices);extra.computeVertexNormals();
      extra.setAttribute('skipcollision',new BufferAttribute(new Int32Array(districtSolid.positions.length/3),1));
      const joined=E.mergeGeometries([collider,extra]);
      joined.boundsTree=new E.MeshBVH(joined);joined.computeBoundingSphere();
      const previous=physics._geometry;
      physics._geometry=joined;physics._collider.geometry=joined;physics._colliderMesh.geometry=joined;
      previous.dispose();extra.dispose();
    }
    return {group,collider,pivots,point,up,east,north,district,openBoardwalk};
  }
  return {E,root,crowns:[],point,chart,frame,part,box,cylinder,timber,surface,groundSurface,seatPost,plate,circle,slab,sign,decal,prop,exhibit,finish};
}
