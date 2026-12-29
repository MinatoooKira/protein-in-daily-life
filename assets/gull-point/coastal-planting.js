// Clumps follow the lee of the hills and the edges of the coves. Each island
// has its own clearings so the lighthouse, boat and sea arch stay in view.
const woods={
  harbour:[[2.4,2.3],[3,4.3],[4.8,3.2],[5.2,6],[6.4,2.5],[7.1,4.7],[9,4.1],[8,6.4],[10.1,5.8],[11.3,4.5],[13.3,3.1],[2,-3.2]],
  headland:[[19.3,9.7],[17.7,8],[17.5,11.5],[19,14.3],[23.8,14.6],[24.8,13.6],[26.1,15.2],[31,11],[32.1,12.6],[33.5,10.1],[34.1,4.1],[31,2.4],[29.4,2.3],[20.8,3.7]],
  strand:[[20.4,-5.6],[22,-6.1],[22.6,-4.8],[24.2,-5],[31.6,-6.4],[33.1,-5.5],[34.7,-7.2],[36,-11.2],[35.3,-13.6],[18.4,-12.4],[19.1,-15.5]],
  grove:[[42.3,8],[43.6,8.5],[45.7,9.2],[46.4,7.4],[47.6,10.8],[48.6,9.2],[49.1,10.5],[53.9,7.8],[55,6.4],[56.4,4.9],
    [44.7,1.8],[46,2.6],[47.1,-.9],[45.6,-.7],[48.7,-1.7],[48.4,2.5],[50.2,1.5],[51.1,-.8],[53.3,1.6],[54.2,-1.9],[49.2,12],[51.6,11.9]]
};
const meadows={
  harbour:[[1.8,1.1],[3.3,1.8],[5.9,.6],[7.2,.25],[9.3,.4],[10.3,2.4],[2.7,-2],[7.7,-3]],
  headland:[[19,7.6],[20,5],[21.6,5.8],[23.1,5.2],[24.1,5.4],[27.1,4.1],[30.8,8.7],[31.2,5],[33.4,9.1],[23.5,11.7]],
  strand:[[19.8,-7],[21.1,-7.6],[22.5,-8.3],[24.6,-7.7],[27.5,-8],[29,-7.8],[31.7,-9],[32.8,-10.9],[34,-11.5],[18.1,-10.6],[20.4,-14],[20.1,-15.8],[31.5,-13.6],[32.4,-15.4]],
  grove:[[42.8,4],[45.3,6.8],[46.7,3.6],[48,4.2],[49.6,4.8],[51.3,4.2],[52.9,4],[51.8,8],[46.3,.6],[49,-.2],[42.1,1.2],[41.5,2.7]]
};
const tau=2*Math.PI;
function tree(K,p,rand,slender,wind){
  const height=slender?3.7+rand()*2.4:2.55+rand()*1.7;
  const bend=(wind?.26:.09)*height,phase=rand()*tau;
  const at=t=>[bend*t*t+Math.sin(t*5)*.12,t*height,Math.sin(t*4+phase)*.11];
  const tint=slender?2:rand()<.38?1:0;
  const crown=(v,r,stretch,color)=>{
    K.crowns.push({crown:p.localToWorld(new K.E.Vector3(...v)),radius:r,stretch,yaw:rand()*tau,tint:color});
  };
  for(let i=0;i<5;i++){
    const t=i*.16;
    K.cylinder(p,at(i?t-.004:-.1),at(t+.16),.16*(1-t),.16*(.84-t),'shade',11,i<2);
  }
  // Tall, tapering crowns on the ridge, sprawling crooked branches by the sea.
  crown(at(.81),height*(slender?.156:.30),slender?1.65:.94,tint);
  for(let i=0;i<(slender?5:4);i++){
    const t=slender?.28+.084*i:.32+.046*i,angle=phase+i*2.4;
    const reach=(slender?.106:.255)*height*(.84+.24*rand());
    const origin=at(t),tip=at(t+.16);
    tip[0]+=reach*Math.cos(angle);tip[2]+=reach*Math.sin(angle);
    const elbow=[(tip[0]+origin[0])*.5,origin[1]+.10,(tip[2]+origin[2])*.5];
    K.cylinder(p,origin,elbow,.073,.048,'shade',8);
    K.cylinder(p,elbow,tip,.047,.029,'shade',8);
    tip[1]+=.20;
    crown(tip,(slender?.16:.24)*height,slender?1.28:wind?.70:1,tint);
  }
}

// Folded blades with a bowed midrib, narrow at both the sheath and tip.
export function rosette(K,p,rand,reeds){
  for(let i=0;i<9;i++){
    const angle=i*2.4+.28*rand(),dx=Math.cos(angle),dz=Math.sin(angle);
    const height=(reeds?.72:.42)*(.70+.5*rand()),spread=.15+.36*rand();
    const width=reeds?.035:.088,pts=[],idx=[];
    for(let j=0;j<=7;j++){
      const t=j/7,r=.015+spread*t*t,w=width*(.1+.9*Math.sin(Math.PI*t)**.72)*(1-.4*t);
      const h=-.035+height*Math.sin(t*(reeds?1.72:2.32));
      for(const a of [-1,0,1])pts.push([dx*r-dz*a*w,h+(1-Math.abs(a))*.34*w,dz*r+dx*a*w]);
      if(j)for(let b=0;b<2;b++){
        const k=(j-1)*3+b;idx.push(k,k+1,k+3,k+1,k+4,k+3);
      }
    }
    const back=idx.slice().reverse().map(i=>i+pts.length);
    K.surface(p,pts.concat(pts),idx.concat(back),i%3===0?'leaf':reeds?'sage':'pine');
  }
  if(reeds)for(let j=-1;j<=1;j++){
    const x=.16*j,h=.56+.28*rand();
    K.cylinder(p,[0,0,0],[x,h,.13],.013,.009,'leaf',5);
    K.cylinder(p,[x,h,.13],[x+.06,h+.14,.16],.031,.005,'sand',8);
  }
}

function bloom(K,p,rand,paint){
  const h=.16+.24*rand(),r=.069+rand()*.042;
  K.cylinder(p,[0,-.055,0],[.04,h,0],.012,.009,'pine',5);
  const leaves=[],faces=[];
  for(let k=0;k<3;k++){
    const a=k*2.4,start=.14+k*.13,dx=Math.cos(a),dz=Math.sin(a);
    for(let j=0;j<=5;j++){
      const t=j/5,reach=t*(.178-.02*k),w=.041*Math.sin(Math.PI*t);
      const y=h*start+.077*Math.sin(2.3*t);
      for(const side of [-1,1])leaves.push([.04*start+reach*dx-side*dz*w,y,reach*dz+side*dx*w]);
      const n=leaves.length-2;
      if(j)faces.push(n-2,n-1,n,n,n-1,n+1);
    }
  }
  K.surface(p,leaves.concat(leaves),faces.concat(faces.slice().reverse().map(i=>i+leaves.length)),'pine');
  const flower=new K.E.Group();p.add(flower);flower.position.set(.04,h,0);
  flower.rotation.x=.22+rand()*.65;
  const petals=paint==='ivory'?9:5,pts=[[0,0,0]],idx=[],steps=petals*6;
  for(let i=0;i<steps;i++){
    const a=tau*i/steps,f=.5+.5*Math.cos(a*petals),width=r*(.66+.34*Math.sqrt(f));
    pts.push([Math.cos(a)*width,r*(.18+.16*f),Math.sin(a)*width]);idx.push(0,1+(i+1)%steps,i+1);
  }
  K.surface(flower,pts.concat(pts),idx.concat(idx.slice().reverse().map(i=>i+pts.length)),paint);
  K.cylinder(flower,[0,.003,0],[0,.025,0],r*.31,r*.24,'honey',7);
}

// Reserve the playfields, signs and bridge landings, including their edges.
function clear(id,x,z){
  if(id==='strand')return (x>21.4&&x<30.7&&z<-9.5)||Math.hypot(x-18.8,z+8.23)<1.35;
  if(id==='headland')return (x>21.5&&x<31.97&&z>6.45&&z<10.4)||
    Math.hypot(x-28.55,z-12.7)<1.55||Math.hypot(x-21.3,z-12.6)<1.45||Math.hypot(x-28.2,z-5)<.87;
  if(id==='harbour')return x<1||x>12.8&&z<1.5||Math.hypot(x-11.8,z-.22)<.9||
    Math.hypot(x-4.35,z+1.64)<.84||Math.hypot(x-7.31,z+4.09)<.82;
  return false;
}

export function plantIsland(K,isle,floors,grass){
  const {id}=isle,{E}=K;
  let seed=isle.seed;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  // Snap plants to the actual finished surfaces, excluding the trail material.
  const soil=new E.MeshBVH(floors.get('sage').geometry),sand=id==='strand'?new E.MeshBVH(floors.get('sand').geometry):null;
  const ray=new E.Raycaster().ray;
  function ground(x,z,beach=false){
    if(clear(id,x,z))return null;
    ray.origin.copy(K.point(x,z,10));ray.direction.copy(ray.origin).normalize().negate();
    const hit=soil.raycastFirst(ray)??(beach&&sand?sand.raycastFirst(ray):null);
    return hit?.point;
  }
  const rootAt=(x,z,v)=>K.frame(x,z,rand()*tau,v.length()-K.point(x,z).length()-.025);
  for(const [x,z] of woods[id]){
    const root=ground(x,z,true);
    if(!root)continue;
    const p=rootAt(x,z,root),slender=rand()<(id==='grove'?.78:id==='headland'?.49:.10);
    tree(K,p,rand,slender,id==='strand');
    for(let j=0;j<3;j++){
      const a=x+1.15*(rand()*2-1),b=z+1.15*(rand()*2-1),v=ground(a,b,id==='strand');
      if(!v||v.length()<22.32)continue;
      const radius=.40+.46*rand();
      K.crowns.push({crown:v.setLength(v.length()+radius*.31),yaw:rand()*tau,radius,stretch:.74,tint:j===1?1:0});
    }
  }
  // Broad sweeps of short, wind-blown grass with gaps between them.
  for(let i=0;i<isle.w*isle.d*43;i++){
    const x=isle.x+(rand()*2-1)*isle.w,z=isle.z+(rand()*2-1)*isle.d;
    if(rand()>.48+.30*Math.sin(.89*x+1.4*z)+.16*Math.sin(2*x-1.16*z))continue;
    const point=ground(x,z);
    if(point)grass.push({point:point.setLength(point.length()-.025),variation:[rand(),rand(),rand(),rand()]});
  }
  for(const [i,[x,z]] of meadows[id].entries()){
    const color=id==='grove'?'ivory':id==='headland'?'coral':id==='strand'?'peach':'ivory';
    for(let j=0;j<15;j++){
      const angle=j*2.4+rand()*.3,r=Math.sqrt(j/15);
      const a=x+1.18*r*Math.cos(angle),b=z+.58*r*Math.sin(angle),v=ground(a,b,id==='strand');
      if(!v||v.length()<22.48)continue;
      const p=rootAt(a,b,v);
      if(j===0||j===11||(id==='strand'&&z<-12&&j%3===1))rosette(K,p,rand,id==='strand');
      else bloom(K,p,rand,i%3===0||j%5===0?'ivory':color);
    }
  }
}
