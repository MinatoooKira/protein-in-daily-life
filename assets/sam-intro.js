import {pad} from './dualsense.js';
import {textPrologue,porchReveal,prologueEnd} from './opening-type.js';
import {usesChinese,playerName} from './language.js';
import {firstStepDistance} from './gull-point/tomori.js';
import {muscleLens} from './muscle-lens.js';
import {ease,pullingCycle} from './muscle-model.js';

const mix=(a,b,t)=>a+(b-a)*t;
const stride=.40;

// Keep the support toe on the porch as the heel rises, then bring the rear
// foot through. All targets are in the game's native skeleton coordinates.
function stepPose(E,avatar,forward,run) {
  const local=avatar._localObject, anim=local.animationProps, rig=anim.mixer._root.skeleton;
  const bones=rig.bones;
  const arms=run.getClip().tracks.filter(t=>/^bone_(?:2|4|7|8|11|12)\.quaternion$/.test(t.name)).map(track=>{
    const value=anim.mixer._root.getObjectByName(track.name.split('.')[0]).quaternion;
    return {value,sample:new E.Quaternion(),curve:track.createInterpolant()};
  });
  const saved=bones.map(b=>b.quaternion.clone());
  const matrix=new E.Matrix4(),instance=new E.Matrix4(),offset=new E.Vector3();
  const hip=new E.Vector3(),knee=new E.Vector3(),ankle=new E.Vector3(),goal=new E.Vector3(),toe=new E.Vector3();
  const axis=new E.Vector3(1,0,0),ray=new E.Vector3(),pole=new E.Vector3(),joint=new E.Vector3();
  const from=new E.Vector3(),to=new E.Vector3(),inverse=new E.Quaternion(),parent=new E.Quaternion(),rotation=new E.Quaternion(),foot=new E.Quaternion();
  function aim(i,target){
    const origin=from.setFromMatrixPosition(bones[i].matrixWorld);
    to.copy(target).sub(origin).normalize();
    const child=joint.setFromMatrixPosition(bones[i+1].matrixWorld);
    from.subVectors(child,origin).normalize();
    rotation.setFromUnitVectors(from,to);
    bones[i].parent.getWorldQuaternion(parent);
    rotation.premultiply(inverse.copy(parent).invert()).multiply(parent);
    bones[i].quaternion.premultiply(rotation);bones[i].updateMatrixWorld(true);
  }
  function leg(i,advance,lift,tilt,travel,bob){
    hip.setFromMatrixPosition(bones[i].matrixWorld);knee.setFromMatrixPosition(bones[i+1].matrixWorld);
    ankle.setFromMatrixPosition(bones[i+2].matrixWorld);toe.setFromMatrixPosition(bones[i+3].matrixWorld);
    toe.z+=.075;toe.y=.018;
    goal.copy(ankle).sub(toe).applyAxisAngle(axis,tilt).add(toe);
    goal.y+=lift-bob;goal.z+=advance-travel;
    bones[i+2].getWorldQuaternion(foot);
    foot.premultiply(rotation.setFromAxisAngle(axis,tilt));
    const thigh=hip.distanceTo(knee),shin=knee.distanceTo(ankle);
    ray.subVectors(goal,hip);const d=Math.max(.01,Math.min(ray.length(),thigh+shin-.00001));ray.normalize();
    pole.set(0,0,1).addScaledVector(ray,-ray.z).normalize();
    const along=(thigh*thigh-shin*shin+d*d)/(2*d);
    knee.copy(hip).addScaledVector(ray,along).addScaledVector(pole,Math.sqrt(Math.max(0,thigh*thigh-along*along)));
    aim(i,knee);aim(i+1,goal);
    bones[i+1].getWorldQuaternion(parent);
    bones[i+2].quaternion.copy(parent.invert().multiply(foot));bones[i+2].updateMatrixWorld(true);
  }
  return {
    draw(stroke,front,settle,ready,handoff,release){
      const travel=stride*stroke,bob=-.038*ready*(1-settle)+.02*Math.sin(Math.PI*stroke);
      instance.copy(local.matrixWorld);
      offset.setFromMatrixPosition(instance).addScaledVector(forward,(travel-stride)*(1-release));
      offset.add(from.set(0,bob*(1-release),0).applyQuaternion(local.quaternion));instance.setPosition(offset);
      if((stroke<1||settle<1)&&release<1)avatar.setMatrixAt(local.batchedIndex,instance);
      if(handoff<1){
        bones.forEach((b,i)=>saved[i].copy(b.quaternion));
        for(const tr of arms){
          tr.sample.fromArray(tr.curve.evaluate(mix(8.8,18,stroke)/24));
          tr.value.slerp(tr.sample,.27*ready*(1-settle));
        }
        bones[0].updateMatrixWorld(true);
        leg(14,stride*settle,.09*Math.sin(Math.PI*settle),1.04*stroke*(1-settle),travel,bob);
        leg(18,stride*front,.16*Math.sin(Math.PI*front),-.14*Math.sin(Math.PI*front),travel,bob);
        if(handoff>0){
          bones.forEach((b,i)=>b.quaternion.slerp(saved[i],handoff));bones[0].updateMatrixWorld(true);
        }
        const tex=avatar._boneTexture,base=local.batchedIndex*tex.image.width*4;
        bones.forEach((b,i)=>matrix.multiplyMatrices(b.matrixWorld,rig.boneInverses[i]).toArray(tex.image.data,base+i*16));
        tex.needsUpdate=true;
      }
      if(handoff<1){
        bones.forEach((b,i)=>b.quaternion.copy(saved[i]));bones[0].updateMatrixWorld(true);
      }
    }
  };
}

const porchStart=porchReveal+1.05;
const openingTouch=[[1.45,'tick'],[5.15,'focus'],[10.55,'focus'],[porchReveal+.7,'begin',.7]];
const stepTouch=[[4.9,'focus'],[11.8,'pull'],[15.05,'pull'],[19.05,'land',.65],[21.5,'focus'],[29.95,'focus']];

// Keep each line on screen for its own action. Protein names arrive only
// after the viewer has seen the repeated grip, pull, release and shortening.
export const introBeats=[
  [1.1,4.6,`Join ${playerName} on the way to Egg Stop for breakfast.`,`和 ${playerName} 一起去 EGG STOP 吃早餐吧。`],
  [4.6,8.5,`Inside ${playerName}’s calf, each muscle fibre has tiny repeating sections.`,`${playerName} 的小腿肌纤维里，排着许多这样的小节。`],
  [8.5,13.55,'What does it take to take a step? Watch the little hooks grip and pull.','迈出一步，需要什么？看，小钩扣住了细丝，开始向中间拉。'],
  [13.55,16.4,'The threads slide inward. The hooks let go and grip again.','细丝往中间滑。小钩松开，再扣住下一个位置。'],
  [16.4,20.95,`Many sections shorten together. The muscle pulls on a tendon, lifting ${playerName}’s heel.`,`两端靠近，许多小节一起缩短。肌肉拉动跟腱，${playerName} 的脚跟就抬起来了。`],
  [20.95,24.3,'Let’s look at one head and the thread it grips.','把其中一个小钩和它扣住的细丝再放大。'],
  [24.3,29.75,'The hook is the head of a protein called <em>myosin</em>. The thread is built from a protein called <b>actin</b>.','绿色的小钩是<em>肌球蛋白</em>的头部。橙色的细丝由一个个<b>肌动蛋白</b>组成。'],
  [29.75,34.8,`Proteins helped ${playerName} take that first step. Where else will they turn up today?`,`蛋白质帮 ${playerName} 迈出了第一步。接下来的一天里，还会遇见哪些蛋白质呢？`]
];

const actionLabels=[
  [5.05,6.64,'Calf','小腿'],[7.06,8.48,'One section','放大一个小节'],
  [8.5,11.8,'Grip','扣住细丝'],
  [11.8,14.5,'Pull','向中间拉'],
  [14.5,16.05,'Release and reach','松开，再扣住'],
  [16.05,19.2,'Pull again','再拉一次'],
  [19.2,20.95,'Shorter together','一起缩短']
];

export async function playSamIntro(scene,E,up,forward){
  const chinese=usesChinese();
  const panel=document.createElement('section');panel.className='sam-intro';
  panel.lang=chinese?'zh':'en';panel.setAttribute('aria-label',chinese?`${playerName} 的第一步`:`${playerName}’s first step`);
  panel.innerHTML=`<div class="sam-lens" hidden><canvas class="sam-model" aria-hidden="true"></canvas><canvas class="sam-structure" aria-hidden="true"></canvas><span class="sam-action" aria-hidden="true"></span><div class="sam-names"><span>${chinese?'肌动蛋白':'Actin'}</span><span>${chinese?'肌球蛋白':'Myosin'}</span><small hidden>${chinese?'实测结构':'Experimental structure'} · PDB 5H53</small></div></div><p class="sam-caption" aria-live="polite"></p><button class="sam-skip" type="button">${chinese?'跳过':'Skip'} ›</button>`;
  document.body.append(panel);
  const lens=panel.querySelector('.sam-lens');
  const action=panel.querySelector('.sam-action'),caption=panel.querySelector('.sam-caption');
  const anatomy=muscleLens(E,lens);anatomy.ready.catch(()=>{});
  let prologue=textPrologue(panel,chinese,anatomy,E);
  const camera=scene.camera,avatar=scene.characters.mesh,local=avatar._localObject;
  const eye=new E.Vector3(),target=new E.Vector3(),base=new E.Vector3(),followUp=new E.Vector3();
  const startDir=new E.Vector3(),endDir=new E.Vector3(),cross=new E.Vector3();
  const side=new E.Vector3().crossVectors(up,forward).normalize(),right=new E.Vector3(),vertical=new E.Vector3();
  const presentation={holdTime:null};
  let finish,pose,subscribed=false,elapsed=0,previous=performance.now(),spoken=-1,landed=false;
  const porchFocus=new E.Vector3();
  let skipAt,framedLastTick=false,shoreStarted=false;
  const done=new Promise(resolve=>{finish=resolve;});
  const skip=()=>{
    if(skipAt!==undefined)return;
    skipAt=elapsed;
    if(!subscribed||document.hidden)finish();
  };
  panel.querySelector('button').onclick=skip;
  function key(e){if(e.key==='Escape'){e.preventDefault();skip();}}
  window.addEventListener('keydown',key);
  function captions(t){
    const index=introBeats.findIndex(([start,end])=>t>=start&&t<end);
    if(index!==spoken){
      spoken=index;caption.innerHTML=index<0?'':introBeats[index][chinese?3:2];
    }
    if(index<0){caption.style.opacity=0;return;}
    const [start,end]=introBeats[index];
    caption.style.opacity=ease(t,start,start+.28)*(1-ease(t,end-.25,end));
  }
  function frameCamera(portrait,handoff){
    if(handoff===1){
      // The follow controller caches its rotation while stationary. Restore
      // the last override once, then let it render untouched before input starts.
      if(framedLastTick){camera.lookAt(camera.target);camera.updateMatrixWorld(true);}
      framedLastTick=false;return;
    }
    framedLastTick=true;
    // The live target and up vector include pointer parallax, sway and roll.
    // The base target is the orbit anchor before those offsets are applied.
    base.copy(camera.position);followUp.copy(camera.up);
    const distance=portrait?5.5:3.55;
    target.copy(local.position).addScaledVector(up,.85).addScaledVector(forward,-.18);
    eye.copy(target).addScaledVector(side,distance*.90).addScaledVector(forward,distance*.39).addScaledVector(up,distance*.13);
    camera.position.copy(eye);camera.up.copy(up);camera.lookAt(target);
    right.set(1,0,0).applyQuaternion(camera.quaternion);vertical.set(0,1,0).applyQuaternion(camera.quaternion);
    const half=eye.distanceTo(target)*Math.tan(camera.fov*Math.PI/360)/camera.zoom;
    const dx=portrait?0:.42,dy=portrait?-.29:.035;
    const framing=right.multiplyScalar(-dx*half*camera.aspect).addScaledVector(vertical,-dy*half);
    eye.add(framing);target.add(framing);
    startDir.subVectors(eye,target);endDir.subVectors(base,camera.target);
    const radius=mix(startDir.length(),endDir.length(),handoff);
    const rise=mix(startDir.normalize().dot(up),endDir.normalize().dot(up),handoff);
    startDir.addScaledVector(up,-startDir.dot(up)).normalize();endDir.addScaledVector(up,-endDir.dot(up)).normalize();
    const yaw=Math.atan2(cross.crossVectors(startDir,endDir).dot(up),startDir.dot(endDir));
    startDir.applyAxisAngle(up,yaw*handoff).multiplyScalar(Math.sqrt(Math.max(0,1-rise*rise))).addScaledVector(up,rise);
    target.lerp(camera.target,handoff);camera.position.copy(target).addScaledVector(startDir,radius);
    camera.up.lerpVectors(up,followUp,handoff);camera.lookAt(target);camera.updateMatrixWorld(true);
  }
  function draw(){
    const now=performance.now();
    const before=elapsed;
    if(!document.hidden)elapsed+=Math.min(.16,(now-previous)/1000);
    previous=now;
    const w=panel.clientWidth,h=panel.clientHeight;
    if(!w||!h)return;
    if(skipAt===undefined){
      pad.cues(openingTouch,before,elapsed);
      pad.cues(stepTouch,before-porchStart,elapsed-porchStart);
    }
    const release=skipAt===undefined?0:ease(elapsed,skipAt,skipAt+.55);
    if(skipAt!==undefined)panel.style.opacity=1-release;
    if(prologue){
      const pageTime=skipAt??elapsed;
      if(pageTime<prologueEnd){
        // The follow camera can orbit with the pointer during the story.
        // Include the pose offset before projecting the standing character.
        porchFocus.setFromMatrixPosition(local.matrixWorld).addScaledVector(forward,scene.tomori?-firstStepDistance:-stride)
          .addScaledVector(up,1.31).project(camera);
        prologue.draw(pageTime,.5+.5*porchFocus.x,.5-.5*porchFocus.y);
        if(pageTime<porchReveal){
          if(release===1)finish();
          return;
        }
      }else{
        prologue.dispose();prologue=null;
      }
    }
    // Set up the first pose underneath the opening iris for a continuous reveal.
    if(!shoreStarted){shoreStarted=true;E.play('sam-shore');}
    const t=Math.max(0,elapsed-porchStart);
    const portrait=w/h<.95,cycle=pullingCycle(t),stroke=cycle.shortening;
    const open=ease(t,4.65,6.4),collapse=ease(t,29.2,30.65);
    const settle=ease(t,19.05,20.85),front=ease(t,11.35,19.05);
    if(!scene.tomori && !pose && local.animationProps?.mixer?._root?.skeleton){
      const run=local.animationProps.actions?.find(a=>a.getClip().name.endsWith('/avatar-run.drc'));
      if(run)pose=stepPose(E,avatar,forward,run);
    }
    const ready=ease(t,3.65,5.2),handoff=Math.max(1-ready,ease(t,20.85,21.6),release);
    if(pose && handoff<1)presentation.holdTime??=local.animationProps.mixer.time;
    else presentation.holdTime=null;
    if(scene.tomori)scene.tomori.step({forward,stroke,front,settle,ready,intensity:1-handoff,release:Math.max(release,ease(t,29.4,34))});
    else pose?.draw(stroke,front,settle,ready,handoff,release);
    const follow=1-ease(t,1.25,4.8)+ease(t,29.4,34.0);
    frameCamera(portrait,mix(follow,1,release));
    const diameter=portrait?Math.min(w*.88,h*.375):Math.min(w*.45,h*.66);
    const spread=open*(1-collapse);
    const cx=w*(portrait?.5:.275),cy=h*(portrait?.265:.44);
    const size=Math.max(2,Math.round(diameter));
    lens.hidden=spread<=.002;
    if(!lens.hidden){
      lens.style.width=size+'px';lens.style.height=size+'px';
      lens.style.left=(cx-size/2)+'px';lens.style.top=(cy-size/2)+'px';
      lens.style.transform='scale('+(.93+.07*spread)+')';lens.style.opacity=spread;
      const cue=actionLabels.find(([start,end])=>t>=start&&t<end);
      const label=cue?cue[chinese?3:2]:'';
      if(action.textContent!==label)action.textContent=label;
      action.style.opacity=cue?ease(t,cue[0],cue[0]+.18)*(1-ease(t,cue[1]-.18,cue[1])):0;
      anatomy.draw(size,t);
    }
    if(t>=19.05&&!landed){landed=true;E.play('land');}
    captions(t);if(t>=35||release===1)finish();
  }
  try{
    local.animationProps.presentation=presentation;
    previous=performance.now();scene.beforeRenderCbs.push(draw);subscribed=true;
    await done;
  }finally{
    window.removeEventListener('keydown',key);
    if(subscribed)scene.beforeRenderCbs.splice(scene.beforeRenderCbs.indexOf(draw),1);
    if(shoreStarted)E.stop('sam-shore');
    delete local.animationProps.presentation;
    prologue?.dispose();anatomy.dispose();panel.remove();
  }
}
