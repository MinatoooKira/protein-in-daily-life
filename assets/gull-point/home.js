import {shoreline,pine,shrub} from './landscape.js';

const bluff=[[-13,-17],[-11.5,-20.1],[-8.3,-21.8],[-5.5,-22.4],[-2,-21.3],[.8,-19.6],
  [3.2,-16.5],[4.3,-13.5],[4.6,-11.3],[4,-9.35],[3.1,-7.4],[2.37,-6.13],[.60,-6.10],
  [-1.05,-7.28],[-3.4,-8.07],[-6.6,-8.1],[-9.7,-9.55],[-12.7,-12.2],[-13.9,-14.7]];

// A shallow rise under the lane gives way to exposed piles on the seaward side.
export function lawn(x,z){
  return 1.02-.75*Math.exp(-((x+8.4)**2/13+(z+15)**2/25))
    -.25*Math.exp(-((x+11)**2/20+(z+19)**2/16));
}

// Cut the sand marking against each actual lawn triangle. Chart lines project
// to planes through the planet's centre, so the cut edges also meet in 3D.
function groundTrail(K,ground,sections){
  const strip=[],positions=[],indices=[];
  for(let i=1;i<sections.length;i++){
    const [left,right]=sections[i-1],[nextLeft,nextRight]=sections[i];
    strip.push([left,right,nextRight,nextLeft]);
  }
  const attribute=ground.attributes.position,verts=[];
  for(let i=0;i<attribute.count;i++)verts.push(new K.E.Vector3().fromBufferAttribute(attribute,i));
  const uv=verts.map(v=>K.chart(v));
  const side=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  function clip(poly,a,b,winding){
    const out=[];
    for(let j=0;j<poly.length;j++){
      const p=poly[j],q=poly[(j+1)%poly.length],d=side(a,b,p)*winding,e=side(a,b,q)*winding;
      if(d>=0)out.push(p);
      if((d>0&&e<0)||(d<0&&e>0)){
        const t=d/(d-e);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);
      }
    }
    return out;
  }
  const faces=ground.index.array;
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2],winding=Math.sign(side(uv[a],uv[b],uv[c]));
    if(!winding)continue;
    const normal=verts[b].clone().sub(verts[a]).cross(verts[c].clone().sub(verts[a]));
    const plane=normal.dot(verts[a]);
    for(const quad of strip){
      let poly=clip(quad,uv[a],uv[b],winding);
      poly=clip(poly,uv[b],uv[c],winding);poly=clip(poly,uv[c],uv[a],winding);
      if(poly.length<3)continue;
      const start=positions.length;
      for(const [x,z] of poly){
        const ray=K.point(x,z).normalize();
        positions.push(ray.multiplyScalar(plane/ray.dot(normal)*1.00016).toArray());
      }
      // The coast chart has east × north pointing into the planet.
      for(let j=2;j<poly.length;j++)indices.push(start,start+j,start+j-1);
    }
  }
  K.surface(K.root,positions,indices,'sand');
}

export function buildHome(K,geometry){
  const ground=shoreline(K,bluff,[-4.0,-14],lawn);
  const cottage=K.frame(-4.55,-14.25,1.43,1.27);
  const shell=K.part(cottage,geometry,'ivory',true);shell.userData.nativeAtlas=true;
  // The cottage file is centred on its original door sill. The stone landing
  // meets the front of its original timber porch and gives the door a level exit.
  K.slab(cottage,0,.88,1.53,.79,.012,-.14,'stone','shade',.07,true);
  const lip=1.275,tread=.31,width=1.39;
  for(const [i,y] of [-.12,-.25].entries()){
    K.slab(cottage,0,lip+(i+.5)*tread,width,tread,y,-.49,'stone','shade',.032,true);
  }
  cottage.updateWorldMatrix(true,false);
  const landing=(x,y,z)=>cottage.localToWorld(new K.E.Vector3(x,y,z));
  const spawn=landing(0,.012,.91),foot=lip+2*tread-.025;
  const left=K.chart(landing(-width/2,-.39,foot)),right=K.chart(landing(width/2,-.39,foot));
  const route=[[(left[0]+right[0])/2,(left[1]+right[1])/2],
    [-1.55,-13.05],[-.68,-12.64],[.54,-11.55],[1.38,-10.25],[1.66,-8.55],[1.3,-6.35]];
  const sections=route.map(([x,z],i)=>{
    if(i===0)return [left,right];
    if(i===route.length-1)return [[x-.715,z],[x+.715,z]];
    const [ax,az]=route[i-1],[bx,bz]=route[i+1],s=.715/Math.hypot(bx-ax,bz-az);
    const dx=(az-bz)*s,dz=(bx-ax)*s;
    return [[x+dx,z+dz],[x-dx,z-dz]];
  });
  groundTrail(K,ground,sections);
  const post=K.frame(-.58,-13.39,1.14,lawn(-.58,-13.39));
  K.box(post,[0,.54,0],[.095,1.08,.10],'cedar',true);
  K.sign(post,[0,1.02,-.055],1.06,.26,'parkTrail');
  K.sign(post,[0,.691,-.055],1.04,.23,'breakfastTrail');

  for(const [i,[x,z,size]] of [[-8.6,-11.45,.52],[-9.3,-11.75,.35],[-7,-17.65,.55],
    [-6.35,-17.85,.34],[-2.90,-15.85,.24],[2.75,-11.5,.39],[2.9,-12.35,.28],[-2.9,-8.6,.35]].entries()){
    const bed=K.frame(x,z,i,lawn(x,z)-.05);
    shrub(K,bed,0,0,0,size,size*.93,i%3?'leaf':'sage',23+i);
    if(i%2===0)for(const [u,v] of [[-.11,.12],[.14,-.05],[.07,.16]]){
      K.cylinder(bed,[u,size*.66,v],[u+.015,size*.91,v],.015,.042,'ivory',6);
    }
  }

  // Plant the outer shoulders and leave the door, lane and bridge sightline clear.
  for(const [x,z,h,seed] of [[-9.8,-17.7,3.7,18],[-7.8,-20.0,2.75,21],[4.25,-13.0,1.95,27],[-9.85,-10.85,2.8,34]]){
    pine(K,x,z,h,seed,lawn(x,z));
  }
  return spawn;
}
