// One step is a pair of target depths, in screen order. Only the last,
// unloaded step of a repetition can award credit.
const retryDelay=1.42;
const down=[0,0],both=[1,1],left=[1,0],right=[0,1];
const pair=[both,down];
const standing=[[left,down],[right,down],pair,pair,pair];
const bench=[pair,pair,[left,both,left,down],[right,both,right,down]];

export function triggerSet(isBench){
  return {bench:isBench,reps:0,step:0,phase:'ready',exercise:isBench?'bench':'curl',
    h:[0,0],out:[0,0],extension:[0,0],held:0,history:[],reason:'',side:0,warning:false,failedFor:0};
}
function sequence(s){return (s.bench?bench:standing)[s.reps];}
export function goal(s){return s.phase==='lift'?sequence(s)[s.step]:down;}
export function pauseLift(s){
  if(s.phase==='done')return;
  s.step=s.held=0;s.phase='ready';s.history.length=0;s.warning=false;s.failedFor=0;s.reason='';
}
function pose(s,d,dt){
  for(let i=0;i<2;i++){
    const v=Math.max(0,Math.min(1,(d[i]-.033)/.91));
    const lateral=s.exercise==='raise'&&i!==s.reps%2;
    const overhead=s.exercise==='press';
    // The full stroke takes the bells past the shoulders to overhead.
    const blend=1-Math.exp(-dt*22);
    s.h[i]+=((lateral?0:overhead?Math.min(1,v*2):v)-s.h[i])*blend;
    s.out[i]+=((lateral?v:0)-s.out[i])*blend;
    s.extension[i]+=((overhead?Math.max(0,v*2-1):0)-s.extension[i])*blend;
  }
}
function checkSpeed(s,d,time){
  // Use raw depth before smoothing. A rolling window tolerates sensor noise
  // and the small jump as the fingers engage the resistance.
  while(s.history.length&&time-s.history[0].time>.48)s.history.shift();
  for(const sample of s.history){
    const span=time-sample.time;
    for(let i=0;i<2;i++){
      const delta=d[i]-sample.depth[i],distance=Math.abs(delta);
      if(distance>.16+span*1.10)s.warning=true;
      if(distance>.225+span*1.34){
        pauseLift(s);s.phase='failed';s.failedAt=time;s.reason=delta>0?'fastUp':'fastDown';s.side=i;
        return false;
      }
    }
  }
  return true;
}
export function trainTriggers(s,depth,dt,time,samples=[]){
  if(s.phase==='done')return;
  pose(s,depth,dt);
  const rest=Math.max(...depth)<.075;
  if(s.phase==='failed'||s.phase==='ready'){
    if(s.phase==='failed')s.failedFor=time-s.failedAt;
    s.held=rest?s.held+dt:0;
    if(s.held>=.15&&(s.phase!=='failed'||s.failedFor>=retryDelay)){
      s.phase='lift';s.held=0;s.reason='';s.history.push({time,depth});
    }
    return;
  }
  s.warning=false;
  // Include short squeezes and releases that occurred between browser frames.
  for(const sample of samples)if(!checkSpeed(s,sample,time))return;
  if(!checkSpeed(s,depth,time))return;
  s.history.push({time,depth});
  // During a supported press the anchor weight stays high until the
  // working hand has returned. Dropping it early resets the sequence.
  if(s.bench&&s.reps>=2&&s.step>0&&s.step<3&&depth[s.reps%2]<.72){
    s.held=0;s.step=0;
  }
  const target=goal(s);
  const aligned=target.every((high,i)=>high?depth[i]>=.90:depth[i]<.075);
  s.held=aligned?s.held+dt:0;
  if(s.held<(s.exercise==='raise'&&s.step===0?.45:.16))return;
  s.held=0;
  if(++s.step<sequence(s).length)return;
  s.reps++;s.step=0;
  if(!sequence(s)){s.phase='done';return;}
  if(!s.bench)s.exercise=s.reps<2?'curl':s.reps<4?'raise':'press';
}
