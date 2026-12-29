import {shakeProps} from './shake-props.js';

// The rack cradles the handles between the two chamfered hex heads.
function dumbbell(K,p,x,y,z,size,rotation=0){
  const holder=new K.E.Group();p.add(holder);holder.position.set(x,y,z);holder.rotation.y=rotation;
  const shaft=.079+size*.35,head=size*.76;
  K.cylinder(holder,[0,0,-shaft],[0,0,shaft],.024,.024,'tin',10);
  for(const side of [-1,1]){
    const tip=shaft+head;
    const ring=(a,b,r,t,col)=>K.cylinder(holder,[0,0,side*a],[0,0,side*b],r,t,col,6);
    ring(shaft-.011,shaft+.013,size*.78,size,'black');
    ring(shaft+.013,tip-.017,size,size,'iron');ring(tip-.017,tip,size,size*.84,'black');
    ring(tip,tip+.004,size*.49,size*.48,'steel');
    ring(tip+.004,tip+.006,size*.23,size*.23,'tin');
    K.cylinder(holder,[0,0,side*(shaft-.036)],[0,0,side*(shaft-.016)],.038,.038,'honey',10);
  }
  for(const a of [-.042,-.018,.01,.035])K.cylinder(holder,[0,0,a],[0,0,a+.007],.026,.026,'steel',10);
  return holder;
}
function rack(K,p){
  const base=new K.E.Group();p.add(base);base.position.set(-1.02,0,.88);
  for(const x of [-1.29,1.29]){
    K.box(base,[x,.22,0],[.11,.065,.84],'iron',true);
    K.timber(base,[x,.23,-.22],[x,1.19,.19],.095,.085,'steel',true);
    K.timber(base,[x,.23,.37],[x,1.19,.19],.075,.075,'iron',true);
  }
  for(const [level,z,y] of [[0,-.16,.53],[1,.13,1.01]]){
    for(const dz of [-.102,.10]){
      K.box(base,[0,y,z+dz],[2.74,.085,.06],'iron',true);
      K.box(base,[0,y+.051,z+dz],[2.72,.018,.070],'black');
    }
    for(let j=0;j<6;j++){
      const size=(level?.122:.151)+Math.floor(j/2)*.018;
      dumbbell(K,base,-1.06+j*.424,y+.07+size*.37,z,size);
    }
  }
}
export function gym(K){
  const p=K.frame(-9.05,3.92,-.09,.015);
  K.slab(p,0,0,8.02,5.42,.115,-.64,'stone','shade',.28);
  K.slab(p,0,0,7.86,5.26,.16,.114,'sand','ivory',.21);
  for(let i=0;i<15;i++){
    const x=-3.38+.483*i;
    K.box(p,[x,.165,1.13],[.466,.014,2.34],i%4===0?'shade':'stone');
  }
  // A shallow pitched standing-seam roof leaves the front training deck open.
  const roofY=z=>2.78-.145*(z+.21);
  for(const x of [-3.43,3.43])for(const z of [-.28,2.09]){
    const h=roofY(z);
    K.box(p,[x,.29,z],[.28,.29,.28],'stone',true);
    K.box(p,[x,(h+.24)/2,z],[.145,h-.24,.145],'cedar',true);
    K.box(p,[x,.57,z],[.154,.42,.154],'marine');
    K.timber(p,[x,h-.49,z],[x-Math.sign(x)*.52,h-.05,z],.085,.115,'cedar');
    K.timber(p,[x,h-.46,z],[x,h-.05,z+(z<0?.53:-.53)],.085,.12,'cedar');
  }
  for(const z of [-.28,2.09])K.box(p,[0,roofY(z)-.02,z],[7.05,.21,.17],'shade');
  for(const x of [-3.52,-2.35,-1.17,0,1.17,2.35,3.52])K.timber(p,[x,roofY(-.69),-.69],[x,roofY(2.41),2.41],.086,.12,'cedar');
  for(let i=0;i<15;i++){
    const x=-3.53+i*.505;
    const m=K.box(p,[x,roofY(.853)+.10,.853],[.506,.065,3.20],i%4===1?'marine':'teal',true);m.rotation.x=.144;
    K.timber(p,[x-.25,roofY(-.72)+.15,-.72],[x-.25,roofY(2.44)+.15,2.44],.032,.038,'marine');
  }
  for(const z of [-.73,2.45])K.box(p,[0,roofY(z)+.072,z],[7.57,.16,.082],'ivory');
  // Slatted windscreen; the open top and both sides retain views of the cove.
  for(let i=0;i<7;i++)K.box(p,[0,.37+i*.183,2.08],[6.79,.143,.085],i%3===0?'stone':'sand',true);
  K.box(p,[0,1.62,2.08],[6.95,.092,.14],'marine',true);
  K.sign(p,[-1.02,2.00,1.98],2.78,.58,'gym');
  rack(K,p);
  // Two textured rubber lifting mats, one with a low upholstered utility bench.
  for(const [x,z] of [[-2.10,-1.30],[1.75,-1.04]]){
    K.slab(p,x,z,2.16,1.27,.19,.16,'steel','iron',.08,false);
    for(const side of [-1,1])K.box(p,[x,.194,z+side*.55],[1.88,.006,.021],'tin');
  }
  for(const x of [1.11,2.38]){
    K.box(p,[x,.226,-1.07],[.18,.056,.50],'iron',true);
    K.timber(p,[x,.245,-1.07],[x,.59,-1.04],.085,.085,'tin',true);
  }
  K.box(p,[1.75,.51,-1.04],[1.51,.095,.10],'iron',true);
  K.slab(p,1.75,-1.04,1.71,.45,.66,.54,'marine','ink',.07,true);
  const weights=[-.33,.30].map(offset=>dumbbell(K,p,-2.10+offset,.28,-1.30,.10,.91));
  // A permanent worktop gives the new appliances a solid collision boundary.
  for(const x of [.97,2.74])for(const z of [.87,1.43])
    K.box(p,[x,.52,z],[.09,.71,.09],'marine',true);
  K.slab(p,1.85,1.15,2.03,.87,.94,.865,'ivory','cedar',.055,true);
  K.slab(p,1.85,1.15,1.88,.69,.41,.365,'cedar','shade',.035,true);
  K.box(p,[2.44,.45,1.07],[.46,.08,.35],'white');
  K.box(p,[2.46,.506,1.07],[.43,.045,.31],'sand');
  K.box(p,[2.55,.532,1.07],[.030,.007,.31],'marine');
  const station=shakeProps(K,p);
  // The deck is level and the lawn is spherical. Project the ramp foot onto
  // the lawn and return its approach to the path builder in map coordinates.
  p.updateWorldMatrix(true,false);
  const toe=-4.46,lip=-2.63;
  const world=(x,y,z)=>p.localToWorld(new K.E.Vector3(x,y,z));
  function lawnPoint(x,z){
    const v=world(x,0,z),[u,w]=K.chart(v);
    return K.point(u,w,.034);
  }
  const ramp=[],tri=[];
  for(const t of [0,.5,1]){
    for(const x of [.94,0,-.94]){
      ramp.push(lawnPoint(x,toe).lerp(world(x,.160,lip),t).toArray());
    }
    const k=ramp.length-3;
    if(k)tri.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2);
  }
  K.surface(K.root,ramp,tri,'stone',true);
  for(const x of [-.95,.95]){
    const a=lawnPoint(x,toe),b=world(x,.16,lip);
    const low=v=>v.clone().setLength(v.length()-.19).toArray();
    K.surface(K.root,[a.toArray(),b.toArray(),low(a),low(b)],x<0?[0,2,1,1,2,3]:[0,1,2,1,3,2],'shade');
  }
  return {approach:[K.chart(lawnPoint(0,toe-1.03)),K.chart(lawnPoint(0,toe))],frame:p.matrixWorld.clone(),weights,station};
}
