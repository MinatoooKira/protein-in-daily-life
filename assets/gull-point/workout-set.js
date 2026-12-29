const clamp=v=>Math.max(0,Math.min(1,v));
const move=(v,target,speed,dt)=>v+Math.sign(target-v)*Math.min(Math.abs(target-v),speed*dt);
const neutral=[0,0];

export function newSet(bench){
  return {bench,h:[0,0],out:[0,0],extension:[0,0],exercise:bench?'bench':'curl',
    phase:bench?'together':'alternate',reps:0,held:0};
}

function standing(set,front,side,dt,pressBoth){
  const {h,out,extension,phase}=set;
  const racked=['releaseRack','push','backToRack','unrack'].includes(phase);
  for(let i=0;i<2;i++){
    const f=clamp(front[i]),s=clamp(side[i]),length=Math.max(1,Math.hypot(f,s));
    const lift=racked?Number(phase!=='unrack'):f/length;
    h[i]=move(h[i],lift,1.07,dt);
    out[i]=move(out[i],racked?0:s/length,1.07,dt);
    const pressing=phase==='push'||phase==='backToRack';
    extension[i]=move(extension[i],pressing?(pressBoth?1:f/length):0,1.06,dt);
  }
  const low=Math.max(...h,...out)<.055;
  const active=set.reps%2,other=1-active;
  switch(phase){
    case 'alternate':
      if(h[active]>.92&&Math.max(h[other],...out)<.18)set.phase='lowerCurl';
      break;
    case 'lowerCurl':
      if(low){set.reps++;set.phase=set.reps===2?'split':'alternate';if(set.reps===2)set.exercise='raise';}
      break;
    case 'split': {
      const aligned=Math.min(h[active],out[other])>.89&&Math.max(out[active],h[other])<.19;
      set.held=aligned?set.held+dt:0;
      if(set.held>=.50){set.phase='lowerSplit';set.held=0;}
      break;
    }
    case 'lowerSplit':
      if(low){set.reps++;set.phase=set.reps===4?'rack':'split';if(set.reps===4)set.exercise='press';}
      break;
    case 'rack':
      if(Math.min(...h)>.94&&Math.max(...out)<.14)set.phase='releaseRack';
      break;
    case 'releaseRack':
      if(!pressBoth&&Math.max(...front,...side)<.12)set.phase='push';
      break;
    case 'push':
      if(Math.min(...extension)>.94)set.phase='backToRack';
      break;
    case 'backToRack':
      if(Math.max(...extension)<.04)set.phase='unrack';
      break;
    case 'unrack':
      if(low){set.reps++;set.phase='done';}
      break;
  }
}

export function train(set,target,dt,side=neutral,pressBoth=false){
  if(set.phase==='done')return;
  if(!set.bench){standing(set,target,side,dt,pressBoth);return;}
  const h=set.h;
  for(let i=0;i<2;i++)h[i]=move(h[i],clamp(target[i]),target[i]>h[i]?1.20:1.04,dt);
  if((set.phase==='together'||set.phase==='return')&&Math.abs(h[0]-h[1])>.62){
    set.phase='regroup';
  }else if(set.phase==='regroup'){
    if(Math.max(...h)<.04)set.phase='together';
  }else if(set.phase==='together'){
    if(Math.min(...h)>.95)set.phase='return';
  }else if(set.phase==='return'){
    if(Math.max(...h)<.04){set.reps++;set.phase=set.reps<2?'together':'support';}
  }else{
    const supporting=set.reps===2?0:1,held=h[supporting],working=h[1-supporting];
    if(set.phase==='support'){
      if(held>.94&&working<.08)set.phase='press';
    }else if(set.phase==='switch'||set.phase==='finishDown'){
      if(Math.max(...h)<.04)set.phase=set.phase==='switch'?'support':'done';
    }else if(held<.76)set.phase='support';
    else if(set.phase==='press'&&working>.95)set.phase='returnOne';
    else if(set.phase==='returnOne'&&working<.04){
      set.reps++;set.phase=set.reps===4?'finishDown':'switch';
    }
  }
}
