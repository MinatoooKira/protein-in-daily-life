const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const ringLane={width:2.55,near:-1.88,depth:3.58};
export const hitDuration=.72;
// Normalized aim, depth, lateral and longitudinal travel, angular speed and phase.
export const ringLevels=[
  [[-.39,.32],[.38,.50]],
  [[-.58,.31],[.04,.57],[.63,.82]],
  [[-.67,.75],[.56,.81],[-.35,.23],[.40,.38]],
  [[0,.54],[-.68,.25],[.68,.25],[-.55,.87],[.55,.87]],
  [[-.6,.32],[.58,.35],[0,.76,.52,0,.70]],
  [[-.60,.54,0,.29,1],[.60,.54,0,-.29,1],[0,.28],[0,.84]],
  [[0,.24,.54,0,.93],[0,.54,-.59,0,.80],[0,.87,.69,0,.92,1.5]],
  [[-.54,.55,.20,.29,1.06],[.54,.55,.20,-.29,1.06],[0,.25],[0,.82]],
  [[-.54,.27,.27,0,1.54],[.54,.27,-.27,0,1.54],[0,.55,.71,0,1.05],
   [-.45,.86,.24,0,-1.5],[.45,.86,.24,0,1.5]],
  Array.from({length:5},(_,i)=>[0,.54,.71,.34,.95,2*Math.PI*i/5])
];
function pegAt([x,z,dx=0,dz=0,rate=0,phase=0],time,peg){
  const angle=rate*time+phase;
  peg.x=x+dx*Math.sin(angle);
  peg.z=z+dz*Math.cos(angle);
}

export function ringToss(level=0){
  const layout=ringLevels[level];
  const pegs=layout.map(def=>{
    const peg={hit:false,moving:def.length>2};
    pegAt(def,0,peg);return peg;
  });
  const g={level,pegs,time:0,remaining:pegs.length,throws:0,aim:0,charge:0,holding:false,flight:null,landing:null,done:false};
  g.point=x=>{if(!g.flight&&!g.done)g.aim=clamp(x,-.92,.92);};
  g.move=(direction,dt)=>g.point(g.aim+1.12*direction*dt);
  g.press=()=>{
    if(g.flight||g.landing||g.done||g.holding)return;
    g.holding=true;g.charge=0;
  };
  g.power=()=>.12+.84*(1-Math.abs(1-g.charge%2));
  g.release=()=>{
    if(!g.holding)return;
    const z=g.power();
    g.holding=false;g.throws++;
    g.flight={x:g.aim,z,time:0,duration:.60+.22*z};
  };
  g.update=dt=>{
    g.time+=dt;
    if(g.holding)g.charge+=dt*.77;
    if(g.landing){
      g.landing.time+=dt;
      if(g.landing.time>=(g.landing.peg?hitDuration:.39))g.landing=null;
    }
    // Judge against the moving post at the exact arrival time, even if the
    // last animation frame ran long. A caught post stops under the ring.
    const ring=g.flight;
    if(ring)ring.time+=dt;
    const arrived=ring&&ring.time>=ring.duration;
    const sample=arrived?g.time-(ring.time-ring.duration):g.time;
    for(const [i,p] of pegs.entries())if(!p.hit)pegAt(layout[i],sample,p);
    if(!arrived)return;
    const radius=level<2?.31:level<8?.265:.235;
    const peg=pegs.find(p=>!p.hit&&Math.hypot((p.x-ring.x)*ringLane.width,(p.z-ring.z)*ringLane.depth)<=radius);
    if(peg){peg.hit=true;g.remaining--;g.done=g.remaining===0;}
    g.landing={x:ring.x,z:ring.z,time:0,peg};g.flight=null;
  };
  return g;
}

export function beaconMemory(random=Math.random){
  const g={round:1,sequence:[],index:0,stage:'watch',time:0,flash:-1,pulse:0,done:false};
  function show(){g.stage='watch';g.index=0;g.time=0;g.flash=-1;g.pulse=0;}
  function next(){
    g.sequence=[];for(let i=0;i<g.round+2;i++)g.sequence.push(Math.floor(random()*4));
    show();
  }
  g.repeat=()=>{if(g.stage==='answer')show();};
  g.tap=index=>{
    if(g.done||g.stage!=='answer')return;
    g.flash=index;g.pulse=.28;
    if(index!==g.sequence[g.index]){g.stage='miss';g.time=0;return;}
    if(++g.index===g.sequence.length){g.stage='correct';g.time=0;}
  };
  g.update=dt=>{
    if(g.done)return;
    g.time+=dt;g.pulse=Math.max(0,g.pulse-dt);
    if(g.stage==='watch'){
      const beat=(g.time-.45)/.72,i=Math.floor(beat);
      g.flash=i>=0&&i<g.sequence.length&&beat-i<.65?g.sequence[i]:-1;
      if(beat>=g.sequence.length){g.stage='answer';g.flash=-1;g.time=0;}
    }else if(g.stage==='miss'&&g.time>.85){show();}
    else if(g.stage==='correct'&&g.time>.72){if(g.round===3){g.done=true;}else{g.round++;next();}}
    else if(g.pulse<=0)g.flash=-1;
  };
  next();return g;
}

export function shellCatch(random=Math.random){
  const g={x:0,target:null,items:[],score:0,remaining:25,until:.24,done:false,feedback:0,delta:0};
  g.point=x=>{g.target=clamp(x,-.93,.93);};
  g.move=(direction,dt)=>{
    if(direction){g.target=null;g.x=clamp(g.x+direction*dt*1.52,-.93,.93);}
    else if(g.target!==null)g.x+=clamp(g.target-g.x,-dt*2,dt*2);
  };
  g.update=dt=>{
    if(g.done)return;
    g.remaining=Math.max(0,g.remaining-dt);g.feedback=Math.max(0,g.feedback-dt);g.until-=dt;
    if(g.until<=0){
      const roll=random();
      g.items.push({x:random()*1.78-.89,y:-.04,speed:.38+(25-g.remaining)*.004+random()*.10,
        kind:roll<.22?'wood':roll>.86?'gold':'shell',spin:random()*Math.PI});
      g.until+=.68+random()*.22;
    }
    for(const it of g.items){
      const old=it.y;it.y+=dt*it.speed;
      if(old<.90&&it.y>=.90&&Math.abs(it.x-g.x)<.17){
        g.delta=it.kind==='wood'?-2:it.kind==='gold'?3:1;
        g.score=Math.max(0,g.score+g.delta);g.feedback=.38;it.caught=true;g.caught=it;
      }
    }
    g.items=g.items.filter(it=>it.y<1.17&&!it.caught);g.done=g.remaining===0;
  };
  return g;
}
