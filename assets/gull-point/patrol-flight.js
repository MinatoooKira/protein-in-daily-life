// +Y is up. The initial heading is -Z. Camera, simulation, reticle, radar
// and the actual swept projectile tests all use these same world coordinates.
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const pi=Math.PI,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const blend=(dt,rate)=>1-Math.exp(-dt*rate);
const vec=(x=0,y=0,z=0)=>({x,y,z});
const diff=(p,q)=>vec(p.x-q.x,p.y-q.y,p.z-q.z);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const norm=a=>Math.hypot(a.x,a.y,a.z);
const add=(p,d,s)=>{p.x+=d.x*s;p.y+=d.y*s;p.z+=d.z*s;return p;};
const unit=v=>add(vec(),v,1/(norm(v)||1));
const distance=(p,q)=>norm(diff(p,q));
const hitRadius=1.22;
export const marks=['round','diamond','fork'];
export const cone=36*pi/180;
export const arena=20;
export const guardStage=3;
// Kind, centre, then the fixed outward bearing of a patch in degrees.
// Looking at the target or turning in place cannot change the approach angle.
export const waves=[
  [[0,0,1.2,-2],[0,6,3,-6],[0,-6,-1.7,-4]],
  [[1,0,1,-2],[2,7,-2,1],[0,-7,3,-2],[2,-3,-3,6],[1,4,3,-7]],
  [[0,0,1,-1,90],[1,4,2.5,-6,-55],[2,-6,-2,1],[2,-4,2,-5,145],[0,6,0,4],[1,-3,-2,6,-105],[2,1,2,-2,28]]
];
function axes(yaw,pitch){
  const x=Math.sin(yaw),z=Math.cos(yaw),s=Math.sin(pitch),c=Math.cos(pitch);
  return {f:vec(x*c,s,-z*c),right:vec(z,0,x),up:vec(-x*s,c,z*s)};
}
// Distance to the first surface along a unit ray, including a shot starting inside.
function entry(start,ray,o,r){
  const d=diff(o,start),a=dot(d,ray),k=r*r-(dot(d,d)-a*a);
  return k<0||a+Math.sqrt(k)<0?Infinity:Math.max(0,a-Math.sqrt(k));
}
export function flight(stage){
  const endless=stage===guardStage,wave=waves[stage],player=vec(0,0,10),eye=vec(),vel=vec();
  const g={stage,player,eye,yaw:0,pitch:0,kind:0,aim:null,lock:null,guide:null,precision:0,speed:0,t:0,
    quota:endless?Infinity:wave.length,count:0,targets:[],shots:[],events:[],ended:false,pulse:0,first:false,bank:0,lift:0};
  if(endless){
    player.x=-4.85;
    g.cell={x:0,y:-1.4,z:0,hp:5,max:5,hurt:0};
    g.wave=1;g.breakTime=0;
  }
  let delay=0,next=0,wait=0,notice=0,lastOpen=false,previous=null;
  let sent=0,perWave=3;
  const push=(name,info)=>g.events.push({name,info});
  function spawn(){
    const [k,x,y,z,degrees]=endless?approach():wave[next];
    const bearing=degrees==null?null:degrees*pi/180;
    const axis=bearing==null?null:vec(Math.sin(bearing),0,Math.cos(bearing));
    const o={k,x,y,z,origin:vec(x,y,z),axis,bearing,hits:0,goal:stage===2?3:2,
      seed:next++*1.8,age:0,clear:0,glow:0,shake:0,attachments:[]};
    g.targets.push(o);
    if(endless){
      o.travel=Math.max(6,13.5-.72*(g.wave-1))+(axis?2.2:0);
      o.remaining=o.travel;
      o.goal=g.wave>=5&&next%3===0?3:2;
      wait=Math.max(1.22,3.7-.29*(g.wave-1));
    }else wait=stage===0?2:stage===1?1.85:3.1;
  }
  // Spread each wave around the cell. The opening pair comes into view
  // ahead of the player. Later flank sites face across the arena, never out.
  function approach(){
    const i=sent++,a=next===0?pi+.59:next===1?pi-.54:next*2.4+.37*g.wave;
    const side=g.wave>=3&&i%3===1;
    const k=(i+g.wave-1+Math.floor(i/3))%3;
    return [k,16*Math.sin(a),1.15+3.6*Math.sin(next*1.78+.74),16*Math.cos(a),
      side?a*180/pi+180+(next%2?72:-72):null];
  }
  function defend(dt){
    const c=g.cell;
    c.hurt=Math.max(0,c.hurt-dt);
    if(!c.hp){
      if(!c.hurt){g.ended=true;push('over');}
      return;
    }
    if(g.breakTime>0){
      g.breakTime=Math.max(0,g.breakTime-dt);
      if(g.breakTime)return;
      g.wave++;sent=0;perWave=Math.min(10,2+g.wave);push('wave',g.wave);
    }
    if(sent===perWave&&!g.targets.length){
      g.breakTime=2.4;push('defended',g.wave);return;
    }
    const live=g.targets.filter(o=>!o.clear).length;
    if(sent<perWave&&live<5&&(!live||wait<=0))spawn();
  }
  function invade(o,dt){
    const c=g.cell;
    if(!c.hp)return;
    o.remaining=Math.max(0,o.travel-o.age);
    // Interpolate to a point on the cell membrane. The last fraction of
    // the path sinks through the surface only after a successful breach.
    const u=o.age/o.travel,d=diff(o.origin,c),r=1-u*(1-2.31/norm(d));
    const drift=.054*Math.sin(u*pi)*Math.sin(o.seed+u*5.3);
    o.x=c.x+d.x*r-d.z*drift;o.z=c.z+d.z*r+d.x*drift;
    o.y=c.y+d.y*r+1.35*Math.sin(u*pi);
    if(o.remaining>2.5&&o.remaining<=2.5+dt)push('danger',o);
    if(o.remaining===0){
      o.clear=.001;o.breached=true;c.hp--;c.hurt=1.12;
      push('breach',c.hp);
    }
  }
  const height=()=>1.28-.16*g.precision+.16*g.speed;
  function camera(aspect){
    const basis=axes(g.yaw,g.pitch);
    Object.assign(eye,player,basis,{aspect});
    add(add(eye,eye.f,-4.45-.59*g.speed),eye.up,height());
    eye.tan=(.49-.061*g.precision+.035*g.speed)*Math.max(1,1.12/aspect);
  }
  spawn();camera(1.6);
  g.project=o=>{
    const d=diff(o,eye),depth=dot(d,eye.f),r=1/(Math.max(.01,depth)*eye.tan);
    return {x:dot(d,eye.right)*r,y:dot(d,eye.up)*r,r,depth};
  };
  g.change=n=>{if(stage>0){g.kind=(g.kind+n+3)%3;push('switch',g.kind);}};
  g.range=o=>distance(player,o);
  g.turn=o=>wrap(o.bearing-Math.atan2(player.x-o.x,player.z-o.z));
  g.open=o=>!o.axis||dot(unit(diff(player,o)),o.axis)>=Math.cos(cone);
  function nearestInView(){
    let best=null,min=Infinity;
    for(const o of g.targets){
      if(o.clear)continue;
      // Both projected axes use half the screen height, just like the HUD.
      // Only the horizontal frustum bound needs the screen aspect ratio.
      const {x,y,depth}=g.project(o);
      if(depth<=.35||Math.abs(x)>eye.aspect||Math.abs(y)>1)continue;
      const d=x*x+y*y;
      if(d<min){best=o;min=d;}
    }
    return best;
  }
  function notify(name,info){
    if(notice>0)return;
    notice=.75;push(name,info);
  }
  function hit(o,s){
    const angleOK=!o.axis||-dot(s.dir,o.axis)>=Math.cos(cone);
    if(o.k!==s.k||!angleOK){
      o.shake=.27;notify(o.k!==s.k?'wrong':'side',o);
      const n=unit(diff(s,o));
      add(s.dir,n,-2*dot(s.dir,n));s.dir.y+=.35;s.bounce=.32;
      return;
    }
    o.glow=.3;
    o.attachments.push({dir:unit(diff(s,o)),i:o.hits});
    if(stage===0&&!g.first){g.first=true;push('first',o);}
    if(++o.hits>=o.goal){
      o.clear=.001;g.count++;push('neutral',o);
    }else push('bind',o);
  }
  function move(dt,input){
    const {dx=0,dz=0,dy=0,boost=false,zoom=false,turn=0,tilt=0,cycle=false,aspect=1.65}=input;
    const k=blend(dt,8);
    if(!zoom)g.lock=null;
    else if(!g.lock||g.lock.clear){
      if(eye.aspect!==aspect)camera(aspect);
      g.lock=nearestInView();
    }
    else if(cycle){
      const list=g.targets.filter(o=>!o.clear);
      g.lock=list[(list.indexOf(g.lock)+1)%list.length];
    }
    const target=g.lock;
    g.precision+=(Number(!!target)-g.precision)*k;
    g.speed+=(Number(boost)-g.speed)*k;
    g.bank+=(dx-g.bank)*k;g.lift+=(dy-g.lift)*k;
    const step=(7.9+g.speed*5.1)/Math.max(1,Math.hypot(dx,dy,dz));
    if(target){
      // An orbit uses the target as the pivot. Exact rotation avoids the
      // outward spiral that incremental tangent steps cause at low FPS.
      const v=diff(player,target),r=Math.hypot(v.x,v.z);
      const angle=Math.atan2(v.x,v.z)+dx*dt*step/Math.max(5.2,r);
      const radius=clamp(r-dz*step*dt-(r>10&&!dz?(r-10)*blend(dt,2.3):0),4.4,32);
      player.x=target.x+Math.sin(angle)*radius;player.z=target.z+Math.cos(angle)*radius;
      player.y+=dy?dy*dt*step:(target.y-height()-player.y)*blend(dt,1.45);
      Object.assign(vel,vec());
    }else{
      g.yaw=wrap(g.yaw+turn);g.pitch=clamp(g.pitch+tilt,-1.35,1.35);
      const {f,right}=axes(g.yaw,g.pitch),desired=add(add(vec(0,dy*step),f,dz*step),right,dx*step);
      add(vel,diff(desired,vel),k);add(player,vel,dt);
    }
    for(const o of g.targets)if(!o.clear&&g.range(o)<3.9){
      const v=diff(player,o);
      add(player,unit(v),3.9-norm(v));
    }
    const scale=Math.max(1,Math.hypot(player.x,player.z)/arena);
    player.x/=scale;player.z/=scale;player.y=clamp(player.y,-8,8);
    if(target){
      const d=diff(target,player),turnTo=Math.atan2(d.x,-d.z),flat=Math.hypot(d.x,d.z);
      const tiltTo=Math.atan2(d.y,flat)-Math.asin(height()/norm(d)),smooth=blend(dt,13);
      g.yaw=wrap(g.yaw+wrap(turnTo-g.yaw)*smooth);g.pitch+=(tiltTo-g.pitch)*smooth;
    }
    camera(aspect);
  }
  function shoot(dt,input){
    g.aim=null;
    // Overlapping assist radii must not pull a locked shot to a neighbour.
    // Trace the real path from the ship so solid obstacles still count.
    const assist=1.36+(input.pad?.57:0)+.18*g.precision;
    const aligned=g.lock&&entry(eye,eye.f,g.lock,assist)<Infinity;
    const from=aligned?player:eye,ray=aligned?unit(diff(g.lock,player)):eye.f;
    let closest=Infinity;
    for(const o of g.targets){
      if(o.clear)continue;
      const hitAt=entry(from,ray,o,aligned?hitRadius:assist);
      if(hitAt<closest){closest=hitAt;g.aim=o;}
    }
    if(input.fire&&delay<=0&&g.count<g.quota){
      const start={...player};
      const target=g.aim??add(vec(eye.x,eye.y,eye.z),eye.f,24);
      const dir=unit(diff(target,start));
      g.shots.push({...start,dir,k:g.kind,age:0});
      delay=.237;g.pulse=1;push('shot');
    }
    for(const s of g.shots){
      s.age+=dt;
      if(s.bounce){s.bounce-=dt;add(s,s.dir,dt*7);if(s.bounce<=0)s.dead=true;continue;}
      let length=dt*37,contact=null;
      for(const o of g.targets){
        if(o.clear)continue;
        const d=entry(s,s.dir,o,hitRadius);
        if(d<=length){length=d;contact=o;}
      }
      add(s,s.dir,length);
      if(contact){hit(contact,s);if(!s.bounce)s.dead=true;}
      if(s.age>1.25)s.dead=true;
    }
    g.shots=g.shots.filter(s=>!s.dead);
  }
  g.step=(dt,input={})=>{
    if(g.ended)return;
    g.t+=dt;wait-=dt;delay-=dt;notice-=dt;g.pulse=Math.max(0,g.pulse-dt*5);
    if(endless)defend(dt);
    else{
      const live=g.targets.filter(v=>!v.clear);
      const tutorial=stage===2&&g.count===0;
      if(next<wave.length&&!tutorial&&live.length<(stage===2?2:3)&&(wait<=0||!live.length))spawn();
    }
    for(const o of g.targets){
      o.age+=dt;o.glow=Math.max(0,o.glow-dt);o.shake=Math.max(0,o.shake-dt);
      if(o.clear){o.clear+=dt;continue;}
      if(endless){invade(o,dt);continue;}
      const a=o.age*(.44+.16*stage),r=stage===0?.51:stage===1?1.21:.47;
      o.x=o.origin.x+Math.sin(a+o.seed)*r;
      o.y=o.origin.y+Math.sin(a*.91+o.seed)*r*.66;
      o.z=o.origin.z+Math.sin(a*.71-o.seed)*r*1.27;
    }
    g.targets=g.targets.filter(o=>o.clear<1.48);
    if(endless&&!g.cell.hp)return;
    move(dt,input);shoot(dt,input);
    if(g.lock?.clear)g.lock=null;
    g.guide=g.lock||nearestInView();
    const o=g.guide,ready=o&&g.open(o);
    if(o?.axis&&o===previous&&ready&&!lastOpen)push('exposed');
    previous=o;lastOpen=ready;
    if(g.count===g.quota&&!g.targets.length){g.ended=true;push('clear');}
  };
  return g;
}

export function islandPass(){
  const earned=new Set();
  return {
    get size(){return earned.size;},
    get ready(){return earned.size===3;},
    has:id=>earned.has(id),
    collect(id){
      if(!['lights','rings','shells'].includes(id)||earned.has(id))return false;
      earned.add(id);return true;
    }
  };
}
