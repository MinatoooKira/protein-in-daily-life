export const activityGoal=25;

// A day belongs to one playthrough. Only the separate golf scorecard is saved.
export function newDay({afterExercise=false}={}){
  let phase=afterExercise?'finished':'breakfast',points=afterExercise?activityGoal:0,walkingSeconds=0;
  function credit(amount){
    if(phase!=='exercise')return;
    points=Math.min(activityGoal,points+amount);
    if(points===activityGoal){phase='report';walkingSeconds=0;}
  }
  return {
    get phase(){return phase;},
    get points(){return points;},
    eat(){if(phase==='breakfast')phase='exercise';},
    putt(){credit(1);},
    finishSet(){credit(activityGoal);},
    walk(moving,seconds){
      if(phase!=='exercise'||!moving){walkingSeconds=0;return;}
      walkingSeconds+=seconds;
      const earned=Math.floor(walkingSeconds/10);
      if(earned){walkingSeconds-=earned*10;credit(earned);}
    },
    drink(){if(phase==='finished')phase='drank';},
    explore(){if(phase==='drank')phase='explored';},
    report(){if(phase==='report')phase='finished';}
  };
}
