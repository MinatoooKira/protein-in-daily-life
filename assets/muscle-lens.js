import {muscleLocation} from './muscle-location.js';
import {drawActomyosin} from './actomyosin.js';
import {drawMuscleModel,ease,pullingCycle} from './muscle-model.js';

// The porch, both gym stations, and the review player share this camera path
// from the repeating filaments to the measured actin–myosin contact.
export function muscleLens(E,frame,kind='calf',side=1){
  const diagram=frame.querySelector('.sam-model'),structure=frame.querySelector('.sam-structure');
  const names=frame.querySelector('.sam-names'),credit=names.querySelector('small');
  const controller=new AbortController();
  let view,waiting=false,revealAt=24.3;
  async function prepare(){
    try{
      const res=await fetch('./assets/structures/5H53.pdb',{signal:controller.signal});
      if(!res.ok)throw Error(String(res.status));
      const pdb=await res.text();if(!controller.signal.aborted)view=drawActomyosin(E,structure,pdb);
    }catch(error){
      if(!controller.signal.aborted)console.warn('Showing the animated actin–myosin diagram',error);
    }
  }
  let location;
  const model=muscleLocation(E,kind,side).then(rig=>{
    if(controller.signal.aborted)rig.dispose();else location=rig;
  }).catch(error=>console.warn('Muscle location unavailable',error));
  const ready=Promise.all([prepare(),model]);
  return {ready,get portrait(){return view?.portrait;},draw(size,t){
    if(t<24.3){waiting=false;revealAt=24.3;}
    if(!view&&t>=24.3)waiting=true;
    if(view&&waiting){waiting=false;revealAt=t;}
    const reveal=view?ease(t,revealAt,revealAt+1.45):0;
    const locate=view&&location?1-ease(t,6.53,7.36):0;
    if(locate>0)view.location(size,location.pose((t-4.65)/2.54));
    if(locate<1&&reveal<1)drawMuscleModel(diagram,size,t,pullingCycle(t),ease(t,20.9,23.6));
    if(reveal>0)view.draw(size,.15*ease(t,26.1,29.2));
    frame.style.setProperty("--dye",String(.66*reveal));
    diagram.style.opacity=1-reveal-locate;structure.style.opacity=reveal+locate;
    names.style.opacity=ease(t,24.9,26.0);credit.hidden=reveal<.95;
  },dispose(){controller.abort();location?.dispose();view?.dispose();}};
}
