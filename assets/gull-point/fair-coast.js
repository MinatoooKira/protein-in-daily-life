import {cove,seaRadius,shoreRise} from './cove-shore.js';
import {coastRadius} from './model.js';
import {paintTrail,trailFootprint} from './trail-inlay.js';
import {plantIsland} from './coastal-planting.js';

const tau=Math.PI*2;
const wave=(x,z,cx,cz,w,d)=>Math.exp(-(((x-cx)/w)**2+((z-cz)/d)**2));
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>(v=clamp(v),v*v*(3-2*v));
export const islands=[
  {id:'harbour',x:7,z:0,w:8.9,d:8.7,seed:1},
  {id:'headland',x:25.7,z:9.2,w:11.5,d:9.0,seed:3},
  {id:'strand',x:26.8,z:-10.3,w:13.6,d:8.8,seed:5},
  {id:'grove',x:49.2,z:4.2,w:9.4,d:9.1,seed:8}
];

// Equal longitudinal distances at the equator. The far headland can extend beyond
// the horizon of the original park's tangent chart without squeezing its terrain.
export function coastChart(K){
  const origin=K.point(-22,-8.6).normalize(),east=K.point(-35,-15).normalize();
  east.addScaledVector(origin,-east.dot(origin)).normalize();
  const north=east.clone().cross(origin);
  function point(x,z,h=0){
    const u=x/coastRadius,v=z/coastRadius;
    return origin.clone().multiplyScalar(Math.cos(u)*Math.cos(v)).addScaledVector(east,Math.sin(u)*Math.cos(v))
      .addScaledVector(north,Math.sin(v)).multiplyScalar(coastRadius+h);
  }
  function frame(x,z,yaw=0,h=0){
    const p=point(x,z,h),up=p.clone().normalize(),u=x/coastRadius;
    const right=east.clone().multiplyScalar(Math.cos(u)).addScaledVector(origin,-Math.sin(u));
    const g=new K.E.Group();g.position.copy(p);g.quaternion.setFromRotationMatrix(new K.E.Matrix4().makeBasis(right,up,right.clone().cross(up)));
    g.rotateY(yaw);K.root.add(g);return g;
  }
  function chart(v){
    return [coastRadius*Math.atan2(v.dot(east),v.dot(origin)),coastRadius*Math.asin(v.dot(north)/v.length())];
  }
  return {...K,point,frame,chart};
}

export function elevation(id,x,z){
  if(id==='harbour'){
    const inlet=smooth((-z-5.0)/2.45)*(1-smooth((Math.abs(x-5)-2.9)/2));
    return .04+2.55*wave(x,z,8.5,4.9,3.4,2.7)+1.2*wave(x,z,12,4,3.2,3.9)-.25*wave(x,z,5,-7,7,3)-2.1*inlet;
  }
  if(id==='headland'){
    const hills=.22+3.0*wave(x,z,24.8,9.9,8.1,7.4)+2.75*wave(x,z,29.8,14.4,4.5,3.6)+1.9*wave(x,z,19.5,13.3,3.0,3.8);
    const cape=2.67+(hills-2.67)*smooth((Math.hypot((x-25.3)*.84,z-8.8)-3.4)/2.3);
    // Level the garden just below the doorstep, blending back into the hillside.
    const garden=1-smooth((Math.hypot((x-20.75)*.85,z-12.85)-1.58)/1.24);
    return cape+(3.29-cape)*garden;
  }
  if(id==='grove'){
    return 1.08+4.2*wave(x,z,50.7,9.0,5.1,3.8)+2.8*wave(x,z,54.7,.0,4.0,3.7)+1.4*wave(x,z,46.2,6.8,2.9,3.2);
  }
  const dunes=-.28+2.6*wave(x,z,32,-8,5,3.1)+1.9*wave(x,z,21,-4.2,4,2.3)+1.2*wave(x,z,36,-13,4,3.9);
  const lat=z/coastRadius,origin=cove.z/coastRadius,lon=(x-cove.x)/coastRadius;
  const u=seaRadius*Math.cos(lat)*Math.sin(lon);
  const v=seaRadius*(Math.sin(lat)*Math.cos(origin)-Math.cos(lat)*Math.sin(origin)*Math.cos(lon));
  const beach=(1-smooth((Math.abs(u)-4.55)/2.15))*(1-smooth((v-2.4)/2.6));
  return dunes+(seaRadius-coastRadius+shoreRise(u,v)-dunes)*beach;
}
function rim(a,s){return 1+.067*Math.sin(3*a+s)+.054*Math.sin(5*a-.8*s)+.034*Math.cos(8*a+s);}
function islandMesh(K,isle){
  const {id,x,z,w,d,seed}=isle,n=id==='strand'?112:58,rings=id==='strand'?36:18,vertices=[],materials=new Map();
  const footprints=Object.entries(trailRegions).filter(([,region])=>region===id).flatMap(([name])=>trailFootprint(trails[name],.67));
  function add(u,v){
    const h=elevation(id,u,v),distance=(id==='headland'||id==='grove')?h-4.18:id==='harbour'?-2.8-v+.75*Math.sin(.63*u):
      (.52*((u-x)/w)**2+.68*((v-z)/d)**2+.28)-(v+12.6)*.18;
    vertices.push({x:u,z:v,pos:K.point(u,v,h).toArray(),distance});
  }
  function emit(paint,poly){
    if(poly.length<3)return;
    if(!materials.has(paint))materials.set(paint,{points:[],indices:[]});
    const {points,indices}=materials.get(paint),offset=points.length;
    points.push(...poly);for(let j=2;j<poly.length;j++)indices.push(offset,offset+j-1,offset+j);
  }
  function paintLand(piece,path){
    if(path){emit('sand',piece.map(p=>p.pos));return;}
    for(const side of [-1,1]){
      const poly=[];
      for(let j=0;j<piece.length;j++){
        const p=piece[j],q=piece[(j+1)%piece.length],inside=p.distance*side>=0;
        if(inside)poly.push(p.pos);
        if(p.distance*q.distance<0){
          const t=p.distance/(p.distance-q.distance);poly.push(p.pos.map((v,k)=>v+(q.pos[k]-v)*t));
        }
      }
      emit(side<0?'sage':id==='headland'||id==='grove'?'shade':'sand',poly);
    }
  }
  function triangle(a,b,c){paintTrail([vertices[a],vertices[b],vertices[c]],footprints,paintLand);}
  add(x,z);
  for(let k=1;k<=rings;k++)for(let j=0;j<n;j++){
    const a=tau*j/n,r=k/rings*rim(a,seed);add(x+w*Math.cos(a)*r,z+d*Math.sin(a)*r);
  }
  for(let k=1;k<=rings;k++)for(let j=0;j<n;j++){
    const i=1+(k-1)*n+j,b=1+(k-1)*n+(j+1)%n;
    if(k===1)triangle(0,b,i);else{triangle(i-n,b,i);triangle(i-n,b-n,b);}
  }
  const floors=new Map();
  // Split road and beach polygons share the same slope lighting. Sampling
  // either side of a vertex avoids visible triangle fans at island centres.
  const v=new K.E.Vector3(),at=(x,z)=>K.point(x,z,elevation(id,x,z));
  for(const [color,{points,indices}] of materials){
    const mesh=K.groundSurface(K.root,points,indices,color);
    mesh.userData.beach=id==='strand'&&color==='sand';
    const normals=mesh.geometry.attributes.normal;
    for(let i=0;i<points.length;i++){
      const [u,w]=K.chart(v.fromArray(points[i]));
      const east=at(u+.06,w).sub(at(u-.06,w)),north=at(u,w+.06).sub(at(u,w-.06));
      const n=north.cross(east).normalize();normals.setXYZ(i,n.x,n.y,n.z);
    }
    floors.set(color,mesh);
  }
  // Strata taper at the beach and become exposed ledges on the elevated headland.
  for(let j=0;j<n;j++){
    const at=(index,k)=>{
      const a=tau*index/n,b=rim(a,seed),r=b*[1,1.008,1.045,1.075,1.13][k];
      const u=x+w*Math.cos(a)*r,v=z+d*Math.sin(a)*r;
      const h=elevation(id,x+w*Math.cos(a)*b,z+d*Math.sin(a)*b);
      const heights=[h,h-.17,h*.72-.63,h*.28-1.10,-2.05];
      return K.point(u,v,heights[k]).toArray();
    };
    for(let k=0;k<4;k++){
      const vs=[at(j,k),at(j+1,k),at(j,k+1),at(j+1,k+1)];
      const col=(id==='strand'?['sand','sand','shade','stone']:['leaf','shade','stone','sand'])[k];
      K.surface(K.root,vs,[0,1,2,1,3,2],col,k<3).userData.rock=k>0;
    }
  }
  return floors;
}

export function crag(K,p,x,z,rad,height,seed,paint='stone'){
  const n=7,levels=[[-.28,1],[.18,1.08],[.68,.78],[1,.54]],v=[],idx=[];
  for(const [h,scale] of levels)for(let j=0;j<n;j++){
    const a=tau*j/n+.05*h,r=rad*scale*(1+.16*Math.sin(j*8.6+seed));
    v.push([x+r*Math.cos(a)+rad*.19*h,h*height+rad*.09*Math.cos(j+seed),z+r*.80*Math.sin(a)]);
  }
  for(let k=0;k<3;k++)for(let j=0;j<n;j++){
    const a=k*n+j,b=k*n+(j+1)%n;idx.push(a,b+n,b,a,a+n,b+n);
  }
  for(let j=1;j<n-1;j++)idx.push(3*n,3*n+j+1,3*n+j);
  K.surface(p,v,idx,paint,true).userData.rock=true;
}
function seaArch(K,x,z,size,yaw){
  const p=K.frame(x,z,yaw,-1.15);p.scale.setScalar(size);
  const outer=[[-3.4,-.5],[-3.25,1.1],[-2.65,2.88],[-1.42,3.54],[-.25,3.44],[1.16,3.61],[2.43,2.94],[3.25,1.4],[3.65,-.50]];
  const inner=[[-1.98,-.6],[-1.85,.85],[-1.38,1.73],[-.76,2.05],[-.08,2.18],[.77,2.01],[1.39,1.73],[1.83,.80],[2.07,-.60]];
  for(let i=1;i<outer.length;i++){
    const vs=[];
    for(const j of [i-1,i]){
      const [a,b]=outer[j],[c,d]=inner[j],rough=.14*Math.sin(j*4);
      vs.push([a,b,-.88+rough],[c,d,-.68],[c+.1,d-.1,.76],[a+.15,b-.05,.8+rough]);
    }
    for(let e=0;e<4;e++){
      const f=(e+1)%4;
      K.surface(p,vs,[e,e+4,f,e+4,f+4,f],e===3&&i>=3&&i<=6?'sage':e===1?'shade':'stone',true).userData.rock=e!==3;
    }
  }
  crag(K,p,-3.15,.0,1.05,1.1,4);crag(K,p,3.34,.4,1.25,1.36,9);
}
const fork=[12.45,-1];
export const trails={
  harbour:[[0,0],[2.5,-.35],[5.3,-1.0],[8.8,-1.6],fork],
  capeApproach:[fork,[13.72,.10]],coveApproach:[fork,[13.72,-2.35]],
  pier:[[5.3,-1.0],[5.0,-2.8],[5,-4.65]],
  cape:[[18.2,5.25],[19.1,5.7],[20.7,7.7],[22.8,7.1],[24.6,6.65],[25.3,6.65]],
  ridge:[[25.3,6.65],[27.5,6.1],[30.5,6.5],[32.6,7.5],[34.8,7.65]],
  grove:[[41.4,6.15],[43.0,5.5],[44.5,4.7],[46.3,5.15],[48.5,6.36],[50.8,6.55],[52.4,5.72]],
};
const trailRegions={harbour:'harbour',capeApproach:'harbour',coveApproach:'harbour',pier:'harbour',cape:'headland',ridge:'headland',grove:'grove'};

export function landscape(K){
  const grass=[];
  for(const isle of islands)plantIsland(K,isle,islandMesh(K,isle),grass);
  seaArch(K,29,-25.5,1.36,-.28);
  for(const [x,z,r,h] of [[10.5,-17.4,1.35,2.8],[11.3,-17,1.15,1.63],[1,-17.9,1.1,2.18],[30,-21,1.15,2.45],[33,-20,1.4,1.4],[33,18,2.3,5.1],[36,17,1.8,4.5],[37,13,1.1,2.8],[15,11,1.2,2.4],[12,9,1,1.7],[39,-14,1.5,1.65]]){
    crag(K,K.frame(x,z,x,-1.24),0,0,r,h,z);
  }
  for(const [x,z,r,h] of [[30.5,14.1,1.55,3.3],[28.6,15.2,1.45,2.8],[31.7,13.8,.85,2]]){
    crag(K,K.frame(x,z,.4,elevation('headland',x,z)-.35),0,0,r,h,z,'shade');
  }
  // The keeper's cottage faces the sea. Leave its porch and steps clear,
  // and sink the smaller outcrop into the slope below the garden.
  crag(K,K.frame(21.1,16.25,.4,elevation('headland',21.1,16.25)-.53),0,0,.84,1.68,13.4,'shade');
  for(const [x,z,r,h] of [[51.4,9.9,1.65,3.1],[50.1,10.5,1.28,2.7],[53.6,9.3,.96,2.5],[55.2,-.4,1.6,2.4],[56.6,-.9,1.1,2.9]])crag(K,K.frame(x,z,.72,elevation('grove',x,z)-.48),0,0,r,h,z);
  for(const isle of islands)for(let j=0;j<35;j+=4){
    const a=j*2.4+isle.seed,r=.76+.13*Math.cos(j*2.77),x=isle.x+r*isle.w*Math.cos(a),z=isle.z+r*isle.d*Math.sin(a);
    if(isle.id==='harbour'&&z<1||isle.id==='strand'&&Math.abs(x-26)<6||isle.id==='headland'&&z<9&&x<27)continue;
    if(isle.id==='grove'&&Math.abs(z-6)<1.9)continue;
    crag(K,K.frame(x,z,a,elevation(isle.id,x,z)),0,0,.32,.28,j);
  }
  return grass;
}
