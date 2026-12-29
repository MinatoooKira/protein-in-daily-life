import {cove,seaRadius,shoreRadius} from './cove-shore.js';
import {ringLane} from './fair-games.js';
import {crag,elevation} from './fair-coast.js';
import {coastRadius} from './model.js';

const tau=Math.PI*2,throwRadius=.315;
const palette=['red','honey','teal','peach'];
export const shellLane={width:2.95,back:-3.35,length:4.85};
export const lamps=[[-2.25,1.31,-.27],[-.80,1.61,-.77],[.78,1.43,-.60],[2.25,1.24,-.12]];
export const buoyTopRadius=22.27;
export const pierHeight=.05;
const coveHeight=cove.height;
const radialY=(radius,x,z,base)=>Math.sqrt(radius*radius-x*x-z*z)-(coastRadius+base);
export function ringAt(aim,power){
  const x=aim*ringLane.width,z=ringLane.near-power*ringLane.depth;
  return [x,radialY(buoyTopRadius,x,z,pierHeight),z];
}
function bed(x,z){
  return radialY(shoreRadius(x,z),x,z,coveHeight);
}
export function shellAt(side,t,tide=0){
  const x=side*shellLane.width,z=shellLane.back+t*shellLane.length;
  return [x,Math.max(bed(x,z),radialY(seaRadius+tide,x,z,coveHeight))+.035,z];
}

function hoop(K,p,x,y,z,rx,rz,r,paint,braid=false){
  const n=24,m=6,pts=[],tris=[[],[]];
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=tau*i/n,b=tau*j/m;
    pts.push([x+(rx+r*Math.cos(b))*Math.cos(a),y+r*Math.sin(b),z+(rz+r*Math.cos(b))*Math.sin(a)]);
    const k=i*m+j,h=(i+1)%n*m+j,l=i*m+(j+1)%m,o=(i+1)%n*m+(j+1)%m;
    tris[braid&&i%6===0?1:0].push(k,l,h,h,l,o);
  }
  K.surface(p,pts,tris[0],paint);if(tris[1].length)K.surface(p,pts,tris[1],'ivory');
}
// Eight separate rope arcs with bevelled ends and cream bindings.
function landingRing(K,p){
  const sides=8,sections=[0,.12,.32,.56,.78,.88,1];
  const points=[],body=[],binding=[];
  for(let dash=0;dash<8;dash++){
    const start=points.length;
    for(const [i,t] of sections.entries()){
      const a=tau*(dash+.165+.67*t)/8;
      const r=t===0||t===1?.026:.039;
      for(let j=0;j<sides;j++){
        const b=tau*j/sides,d=throwRadius+r*Math.cos(b);
        points.push([d*Math.cos(a),r*Math.sin(b),d*Math.sin(a)]);
        if(!i)continue;
        const u=start+(i-1)*sides+j,v=start+(i-1)*sides+(j+1)%sides;
        const faces=i===2&&dash%2===0?binding:body;
        faces.push(u,v,u+sides,u+sides,v,v+sides);
      }
    }
    const end=points.length-sides;
    for(let j=1;j<sides-1;j++)body.push(start,start+j+1,start+j,end,end+j,end+j+1);
  }
  K.surface(p,points,body,'red');K.surface(p,points,binding,'ivory');
}
export function skiff(K,p){
  const pts=[],n=9;
  for(let i=0;i<n;i++){
    const t=i/(n-1),w=.06+.64*Math.sin(t*Math.PI)**.82,z=3.22*(t-.5),lift=.19*(2*t-1)**2;
    pts.push([-w,.43+lift,z],[-.72*w,.05+lift,z],[.72*w,.05+lift,z],[w,.43+lift,z]);
    if(i){
      const k=i*4;
      for(let j=0;j<3;j++)K.surface(p,pts.slice(k-4,k+4),[j,j+4,j+1,j+1,j+4,j+5,j+1,j+4,j,j+5,j+4,j+1],j===1?'shade':'teal');
      K.timber(p,pts[k-4],pts[k],.06,.07,'ivory');K.timber(p,pts[k-1],pts[k+3],.06,.07,'ivory');
    }
    if(i===2||i===5)K.box(p,[0,.32,z],[w*1.95,.06,.22],'cedar');
  }
  K.cylinder(p,[0,.12,-.23],[0,2.77,-.23],.044,.03,'cedar',8);
  K.surface(p,[[0,2.7,-.23],[.025,.83,-.23],[.34,1.02,1.25],[.20,1.72,.69]],[0,1,3,1,2,3,3,1,0,3,2,1],'ivory');
  K.surface(p,[[0,2.53,-.28],[0,.91,-1.33],[.14,.91,-.35]],[0,1,2,2,1,0],'honey');
}
export function tower(K,p){
  const col=(lo,hi,r,s,paint)=>K.cylinder(p,[0,lo,0],[0,hi,0],r,s,paint,12);
  col(-.46,.32,1.14,1.06,'stone');col(.32,1.65,.91,.77,'ivory');col(1.65,2.45,.77,.69,'red');
  col(2.45,3.54,.69,.58,'ivory');col(3.54,3.76,.83,.83,'marine');
  col(3.76,4.43,.48,.48,'honey');col(4.44,4.59,.78,.78,'marine');col(4.59,5.12,.8,.07,'red');col(5.12,5.45,.04,.027,'iron');
  for(let i=0;i<8;i++){const a=i*tau/8,x=Math.cos(a),z=Math.sin(a);
    K.cylinder(p,[x*.56,3.76,z*.56],[x*.56,4.47,z*.56],.03,.03,'iron',6);
    K.cylinder(p,[x*.81,3.68,z*.81],[x*.81,4.02,z*.81],.024,.024,'iron',6);}
  hoop(K,p,0,4.0,0,.81,.81,.026,'iron');
  K.box(p,[0,.85,.85],[.46,1.00,.083],'marine');
  for(const [x,y,z] of [[.68,1.86,.24],[-.03,2.87,.64]])K.box(p,[x,y,z],[.22,.28,.09],'teal');
}
function plank(K,p,x,z,width,length,y,paint='cedar'){
  const n=Math.ceil(length/.32);
  K.slab(p,x,z,width,length,y-.045,y-.22,'cedar','shade',.14);
  for(let i=0;i<n;i++)K.box(p,[x,y-.025,z+length*((i+.5)/n-.5)],[width,.05,length/n-.014],i%6===0?'honey':paint);
}
function handrail(K,p,x,z,xx,zz,h=.75){
  for(const [u,v] of [[x,z],[xx,zz]])K.cylinder(p,[u,-.12,v],[u,h+.08,v],.064,.052,'cedar',8,true);
  const mid=[(x+xx)/2,h-.15,(z+zz)/2];
  K.cylinder(p,[x,h,z],mid,.019,.019,'rope');K.cylinder(p,mid,[xx,h,zz],.019,.019,'rope');
}
function sign(K,p,x,z,id){
  const post=new K.E.Group();p.add(post);post.position.set(x,0,z);
  const shaft=K.cylinder(post,[0,-.15,0],[0,1.23,0],.085,.06,'cedar',7,true);
  K.sign(post,[0,1.17,.06],1.28,.44,id,Math.PI);K.seatPost(post,shaft);
}
export function buoy(K,p,moving){
  const band=moving?'teal':'red';
  K.cylinder(p,[0,-.46,0],[0,-.12,0],.31,.39,band,16);
  K.cylinder(p,[0,-.12,0],[0,0,0],.39,.34,'ivory',16);
  K.cylinder(p,[0,0,0],[0,.43,0],.075,.052,'cedar',10);
  K.cylinder(p,[0,.29,0],[0,.36,0],.064,.061,band,10);
  K.cylinder(p,[0,.40,0],[0,.45,0],.059,.052,'honey',10);
}
function harbour(K,p){
  plank(K,p,0,.80,3.35,2.52,.04);
  for(const x of [-1.52,1.52])for(const z of [-.32,1.90])K.cylinder(p,[x,-1.48,z],[x,.09,z],.11,.102,'cedar',8);
  handrail(K,p,-1.63,.02,-1.63,1.85);sign(K,p,2.31,2.46,'rings');
  const ramp=K.box(p,[0,-.02,2.17],[2.12,.10,.95],'cedar',true);ramp.rotation.x=.15;
  for(let j=0;j<3;j++)hoop(K,p,-1.32,.08+j*.06,1.43,.22,.21,.035,'rope',true);
  const hull=K.frame(.6,-10.7,.76,-1.16);skiff(K,hull);
}
function lighthouse(K,p){
  const beacon=K.frame(28.55,12.7,2.4,elevation('headland',28.55,12.7));beacon.scale.setScalar(.85);tower(K,beacon);
  K.slab(p,0,-.55,6.35,1.58,.12,-.24,'stone','shade',.4);
  for(const [i,[x,y,z]] of lamps.entries()){
    K.cylinder(p,[x,.07,z],[x,y-.32,z],.18,.13,'stone',8,true);
    K.cylinder(p,[x,y-.38,z],[x,y-.29,z],.28,.27,'marine',8);
    K.cylinder(p,[x,y-.29,z],[x,y+.16,z],.22,.20,palette[i],8);
    for(const s of [-1,1])K.box(p,[x+s*.21,y-.07,z],[.035,.42,.045],'ink');
    K.cylinder(p,[x,y+.16,z],[x,y+.23,z],.30,.30,'marine',8);
    K.cylinder(p,[x,y+.23,z],[x,y+.41,z],.31,.044,palette[i],8);
  }
  sign(K,p,-3.35,1.40,'lights');
}
export function shellMesh(K,p,rare){
  const width=32,rings=6,pts=[],top=[],rim=[],bottom=[];
  for(let k=0;k<=rings;k++)for(let j=0;j<=width;j++){
    const u=j/width*2-1,t=k/rings,a=1.35*u,ridge=.5+.5*Math.cos(u*7*Math.PI);
    const r=(.475+.026*ridge-.047*u*u)*t,bulge=.144*Math.sin(t*Math.PI)*(1-.65*u*u);
    const x=r*Math.sin(a)+u*.071*(1-t),z=.20-r*Math.cos(a);
    pts.push([x,.07+bulge+.035*t*ridge,z]);
    if(j&&k){const n=k*(width+1)+j;top.push(n-width-2,n-width-1,n,n-width-2,n,n-1);}
  }
  const boundary=[...Array.from({length:width+1},(_,j)=>j),
    ...Array.from({length:rings},(_,j)=>(j+1)*(width+1)+width),
    ...Array.from({length:width},(_,j)=>rings*(width+1)+width-1-j),
    ...Array.from({length:rings-1},(_,j)=>(rings-j-1)*(width+1))];
  const base=pts.length;
  for(const i of boundary){const [x,,z]=pts[i];pts.push([x*.98,.032,z]);}
  pts.push([0,-.015,-.004]);const center=pts.length-1;
  for(const [k,i] of boundary.entries()){
    const n=(k+1)%boundary.length,j=boundary[n];rim.push(i,base+k,j,j,base+k,base+n);bottom.push(base+n,base+k,center);
  }
  K.surface(p,pts,top,rare?'honey':'peach');K.surface(p,pts,rim,rare?'ivory':'coral');K.surface(p,pts,bottom,'ivory');
  K.box(p,[0,.044,.194],[.19,.065,.09],rare?'honey':'peach');
}
function basketMesh(K,p){
  K.slab(p,0,0,.82,.49,.08,-.035,'cedar','shade',.12);
  for(const y of [.10,.19,.28])hoop(K,p,0,y,0,.44+y*.50,.24+y*.34,.044,'honey');
  for(let i=0;i<12;i++){
    const a=tau*i/12;K.cylinder(p,[.41*Math.cos(a),.04,.23*Math.sin(a)],[.59*Math.cos(a),.34,.34*Math.sin(a)],.029,.025,'cedar',6);
  }
  hoop(K,p,0,.35,0,.59,.35,.045,'rope',true);
  // Low side handles leave the seaward opening and the catch visible.
  for(const side of [-1,1]){
    const at=t=>[side*(.53+.133*Math.sin(t)),.30+.058*Math.sin(t),.14*Math.cos(t)];
    for(let j=0;j<8;j++)K.cylinder(p,at(Math.PI*j/8),at(Math.PI*(j+1)/8),.029,.029,'cedar',7);
  }
}
function strand(K,p){
  // Broken outcrops flank the tidal shelf. Keep the middle clear for the basket.
  const rocks=[
    [-4.16,-2.84,.67,.86],[-3.65,-2.14,.37,.40],[-4.31,-1.76,.31,.32],
    [-3.46,-1.40,.14,.13],[-3.75,-1.22,.09,.09],[-4.03,-3.94,.33,.55],
    [4.22,-3.90,.55,.80],[3.59,-3.51,.33,.51],[4.32,-3.14,.26,.38],
    [4.17,-1.30,.41,.32],[3.70,-1.03,.20,.16],[3.47,-.74,.11,.09]
  ];
  rocks.forEach(([x,z,r,h],i)=>{
    const rock=new K.E.Group();rock.position.set(x,bed(x,z)-.13*r,z);p.add(rock);
    rock.rotation.y=i*2.4;
    crag(K,rock,0,0,r,h,i,i%3===2?'shade':'stone');
  });
  sign(K,p,3.42,2.44,'shells');
}

export function throwingRing(K,p){
  hoop(K,p,0,0,0,throwRadius,throwRadius,.042,'honey',true);
}
export function fairVenues(K){
  const defs=[
    ['rings','harbour',5,-6.55,0,pierHeight,harbour],
    ['lights','headland',25.3,8.8,Math.PI,2.69,lighthouse],
    ['shells','strand',cove.x,cove.z,0,coveHeight,strand]
  ];
  const stations=defs.map(([id,island,x,z,yaw,height,build])=>{
    const p=K.frame(x,z,yaw,height);build(K,p);p.updateMatrixWorld(true);
    const mat=p.matrixWorld.clone(),foot=p.localToWorld(new K.E.Vector3(0,0,id==='shells'?2.35:1.88));
    foot.setLength(coastRadius+elevation(island,x,z+(id==='lights'?-1:1)*2)+.04);
    return {id,front:foot,base:p.position.clone(),matrix:mat,inverse:mat.clone().invert()};
  });
  const models={
    ring:K.prop('Braided throwing ring',p=>throwingRing(K,p)),
    landingRing:K.prop('Landing ring',p=>landingRing(K,p)),
    stitch:K.prop('Rope stitch',p=>K.surface(p,
      [[0,0,-.5],[-.024,0,-.44],[-.021,0,.41],[0,0,.5],[.023,0,.43],[.024,0,-.43]],
      [0,1,2,0,2,3,0,3,4,0,4,5],'ivory')),
    knot:K.prop('Centre knot',p=>K.cylinder(p,[0,-.022,0],[0,.022,0],.036,.032,'honey',8)),
    pennant:K.prop('Flight pennant',p=>{
      const nose=[0,0,.15],fold=[0,.037,-.038];
      K.surface(p,[nose,fold,[-.09,0,-.10]],[0,1,2],'honey');
      K.surface(p,[nose,[.09,0,-.10],fold],[0,1,2],'rope');
    }),
    buoy:K.prop('Anchored buoy',p=>buoy(K,p,false)),
    drifter:K.prop('Drifting buoy',p=>buoy(K,p,true)),
    semaphore:K.prop('Striped semaphore',p=>{
      K.cylinder(p,[0,0,-.04],[0,0,.06],.077,.077,'iron',8);
      K.box(p,[.23,0,0],[.47,.081,.047],'red');
      K.box(p,[.39,0,0],[.085,.087,.052],'ivory');
    }),
    signal:K.prop('Signal flare',p=>{
      K.cylinder(p,[0,-.24,0],[0,.12,0],.27,.25,'white',8);
      for(let i=0;i<8;i++){const a=i*tau/8,x=Math.cos(a),z=Math.sin(a);K.cylinder(p,[x*.34,.06,z*.34],[x*.46,.17,z*.46],.036,.016,'honey',5);}
    }),
    basket:K.prop('Woven shell creel',p=>basketMesh(K,p)),
    shell:K.prop('Scallop',p=>shellMesh(K,p,false)),gold:K.prop('Golden scallop',p=>shellMesh(K,p,true)),
    wood:K.prop('Driftwood',p=>{K.cylinder(p,[-.42,.09,.10],[.4,.15,-.08],.107,.066,'cedar',7);
      K.cylinder(p,[.08,.12,.02],[.26,.24,.21],.039,.016,'shade',6);})
  };
  return {stations,models};
}
