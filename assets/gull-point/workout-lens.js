import {pad} from '../dualsense.js';
import {playerName} from '../language.js';
import {muscleLens} from '../muscle-lens.js';

const liftTouch=[[1.34,'focus'],[5.55,'pull'],[6.59,'pull'],[9.68,'focus']];
const stops=[[0,4.7],[3.2,6.95],[4.6,8.88],[8.5,20.9],[9.9,24.3],[13,29.2]];
export const liftLensDuration=stops.at(-1)[0];
export function liftMuscleTime(elapsed){
  const i=stops.findIndex(([end])=>elapsed<=end);
  if(i===0)return stops[0][1];
  if(i<0)return stops.at(-1)[1];
  const [start,a]=stops[i-1],[end,b]=stops[i];
  return a+(b-a)*(elapsed-start)/(end-start);
}
export function liftCaption(time,muscle,tr){
  if(time<3.6){
    if(muscle==='chest')return tr('卧推时，胸前的胸大肌参与发力。',`As ${playerName} presses, the chest muscles help lift the weights.`);
    if(muscle==='shoulder')return tr('手臂向侧面抬起，肩头的三角肌在发力。',`The deltoid in ${playerName}’s shoulder lifts the arm out to the side.`);
    return tr('弯起手肘时，上臂前侧的肱二头肌在发力。',`The biceps at the front of ${playerName}’s upper arm bends the elbow.`);
  }
  if(time<6.95)return tr('在肌纤维里，绿色的小钩扣住橙色细丝，把它拉向中间。','Inside the muscle fibre, the green heads grip the orange filaments and pull them inward.');
  if(time<9.9)return tr('许多小节一起缩短，肌肉通过肌腱牵动骨骼，举起哑铃。','Many tiny sections shorten together. The muscle pulls on a tendon, moving the bone and lifting the weight.');
  return tr('绿色的是肌球蛋白，橙色的是肌动蛋白。','The green protein is myosin. The orange filament is made of actin.');
}

export function firstLiftLens(E,panel,translate,muscle,side){
  const frame=panel.querySelector('.lift-lens'),anatomy=muscleLens(E,frame,muscle,side);
  const note=panel.querySelector('.lift-explanation');
  anatomy.ready.catch(()=>{});
  let time=0;
  return {draw(dt){
    pad.cues(liftTouch,time,time+dt);
    time+=dt;anatomy.draw(frame.clientWidth,liftMuscleTime(time));
    const caption=liftCaption(time,muscle,translate);
    if(note.textContent!==caption)note.textContent=caption;
    return time>=liftLensDuration;
  },dispose:anatomy.dispose};
}
