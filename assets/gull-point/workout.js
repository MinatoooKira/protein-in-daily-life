import {pad as controller} from '../dualsense.js';
import {triggerSet,trainTriggers,pauseLift} from './trigger-set.js';
import {triggerHud} from './trigger-hud.js';
import {usesChinese} from '../language.js';
import {workoutPose} from './workout-pose.js';
import {workoutPad} from './workout-pad.js';
import {newSet,train} from './workout-set.js';
import {firstLiftLens} from './workout-lens.js';

const clamp=v=>Math.max(0,Math.min(1,v));

export function createWorkout(scene,E,map,available,allowSport,onSetFinished){
  const zh=usesChinese(),t=(cn,en)=>zh?cn:en;
  const gym=scene.gullPoint.training,camera=scene.camera,avatar=scene.characters.mesh;
  const V=(x=0,y=0,z=0)=>new E.Vector3(x,y,z);
  const inverse=gym.frame.clone().invert(),player=V(),eye=V(),look=V(),up=V(0,1,0).transformDirection(gym.frame);
  const prompt=document.createElement('button');prompt.className='egg-talk lift-enter';prompt.hidden=true;
  prompt.innerHTML='<kbd>E</kbd><span></span>';
  const root=document.createElement('section');root.className='workout';root.hidden=true;root.lang=zh?'zh':'en';
  root.innerHTML=`<div class="lift-floor" tabindex="-1" aria-label="${t('训练区','Training area')}"></div>
    <header class="golf-card lift-heading"><h2></h2><p role="status"></p><div class="lift-set-count"></div></header>
    <div class="golf-actions lift-actions"><button type="button" class="lift-exit">${t('离开','Leave')}</button></div>
    <div class="lift-hand-keys"><button type="button" aria-label="${t('控制 A 侧哑铃','Control the A dumbbell')}">A</button><button type="button" aria-label="${t('控制 D 侧哑铃','Control the D dumbbell')}">D</button></div>
    <div class="golf-card lift-controls"><p></p><div class="lift-drives">
      ${[['Q','A'],['E','D']].map((pair,hand)=>`<div class="lift-drive-pair"><span>${hand?t('右手','Right'):t('左手','Left')}</span>
        ${pair.map((key,axis)=>`<button type="button" data-drive="${2*hand+axis}"><kbd>${key}</kbd> ${axis?t('向外','Out'):t('向前','Forward')}</button>`).join('')}</div>`).join('')}
      <button type="button" class="lift-push"><kbd>Space</kbd> ${t('推举','Press')}</button></div></div>
    <div class="lift-science" hidden><div class="sam-lens lift-lens"><canvas class="sam-model"></canvas><canvas class="sam-structure"></canvas>
      <div class="sam-names"><span>${t('肌动蛋白','Actin')}</span><span>${t('肌球蛋白','Myosin')}</span><small hidden>PDB 5H53</small></div></div>
      <div class="golf-card lift-caption"><p class="lift-explanation"></p><button type="button" class="lift-resume">${t('继续训练','Resume set')}</button></div></div>
    <div class="golf-card lift-result" hidden><h2>${t('这组完成！','Set complete!')}</h2><p></p><button class="lift-again">${t('再来一组','Another set')}</button><button class="lift-finish">${t('返回公园','Back to the park')}</button></div>`;
  const wipe=document.createElement('div');wipe.className='lift-wipe';wipe.hidden=true;
  document.body.append(prompt,root,wipe);
  const q=s=>root.querySelector(s),floor=q('.lift-floor'),heading=q('.lift-heading'),hint=heading.querySelector('p');
  const controls=q('.lift-controls'),count=q('.lift-set-count'),drives=[...root.querySelectorAll('[data-drive]')],pushButton=q('.lift-push');
  const science=q('.lift-science'),result=q('.lift-result'),handKeys=[...q('.lift-hand-keys').children];
  const keys=new Set(),latched=[false,false],targets=[0,0],sideTargets=[0,0];
  const mouseFront=[0,0],mouseOut=[0,0],padState=workoutPad();
  let pad=null,padMoving=false,padConfirm=false,padBack=false,usingPad=false,pushLatch=false;
  const names=[t('站姿哑铃组合','Standing dumbbell circuit'),t('哑铃卧推','Dumbbell press')];
  let mode='walk',near=-1,station=0,age=0,pose,set,lens,drag,seen=false,activeArm=0,lastCue='';
  const guided=controller.enabled?triggerHud(root,t):null;
  function syncCue(){
    if(guided){guided(set);return;}
    const id=[set.phase,set.reps,usingPad].join('/');
    if(id===lastCue)return;lastCue=id;
    root.dataset.device=usingPad?'pad':'keys';
    const labels=usingPad?[t('左','L'),t('右','R')]:['A','D'];
    const base=labels[set.reps===2?0:1],other=labels[set.reps===2?1:0];
    if(!station){
      const active=set.reps%2,front=active?'E':'Q',out=active?'A':'D';
      const side=active?t('右','right'):t('左','left');
      const moveNames={curl:t('交替锤式弯举','Alternating hammer curls'),raise:t('前举与侧平举','Front and lateral raises'),press:t('弯举接推举','Curl to overhead press')};
      heading.querySelector('h2').textContent=moveNames[set.exercise];
      const cues={
        alternate:usingPad?t('向前推'+side+'摇杆，另一手留在身侧。','Push the '+side+' stick forward. Keep the other arm low.'):
          t('按住 '+front+'，将画面'+side+'侧的哑铃举到肩前。','Hold '+front+' to curl the '+side+' weight towards the shoulder.'),
        lowerCurl:t('放回身侧，再换手。','Lower the weight before switching hands.'),
        split:usingPad?t((active?'右杆向前，左杆向外':'左杆向前，右杆向外')+'。到肩高后稳住。',active?'Right stick forward, left stick outward. Hold at shoulder height.':'Left stick forward, right stick outward. Hold at shoulder height.'):
          t('按住 '+front+' 和 '+out+'，一手向前，一手向外，到肩高停稳。','Hold '+front+' and '+out+': one arm forward, one out. Pause at shoulder height.'),
        lowerSplit:t('双铃放回身侧。','Bring both weights back to your sides.'),
        rack:usingPad?t('两根摇杆向前，把双铃带到肩前。','Push both sticks forward to bring the weights to the shoulders.'):
          t('同时按住 Q 和 E，把双铃带到肩前。','Hold Q and E to curl both weights to the shoulders.'),
        releaseRack:t('双铃停在肩前。松开控制，准备上推。','The weights are at the shoulders. Release the controls to prepare for the press.'),
        push:usingPad?t('再向前推两根摇杆，把双铃举过头顶。','Push both sticks forward again to press overhead.'):
          t('按住空格，把双铃从肩前举过头顶。','Hold Space to press both weights overhead.'),
        backToRack:t('松开，让双铃先回肩前。','Release to bring the weights back to the shoulders.'),
        unrack:t('双铃回到身侧。','Lowering to the starting position.')
      };
      hint.textContent=cues[set.phase]||'';
      const chapter=set.exercise==='curl'?1:set.exercise==='raise'?2:3;
      count.textContent=t('动作 '+chapter+' / 3 · 本组 '+set.reps+' / 5 次','Move '+chapter+' / 3 · '+set.reps+' / 5 reps');
      controls.querySelector('p').textContent=usingPad?t('左杆控左侧，右杆控右侧 · 回中放下','One stick per hand · centre to lower'):
        t('按住键举起，松开放下。鼠标点击按钮可保持，再点放下。','Hold a key to lift, release to lower. Click a button to hold or release.');
      const wanted={alternate:[active?2:0],split:[active?2:0,active?1:3],rack:[0,2]};
      drives.forEach((b,i)=>b.classList.toggle('lift-cue',!!wanted[set.phase]?.includes(i)));
      pushButton.hidden=!['push','backToRack'].includes(set.phase);
      return;
    }
    const cues={
      together:t('两手同时向上推，到顶停稳。','Press both weights up together.'),
      regroup:t('两侧差得有点远。都放回胸侧，再一起推。','The weights drifted apart. Lower both to the chest and try together.'),
      return:t('两手一起放回胸侧。','Lower both weights beside the chest.'),
      support:t('先举起 '+base+' 侧，另一侧留在胸旁。','Raise '+base+' first. Keep the other weight by the chest.'),
      press:t('稳住 '+base+' 侧，再把 '+other+' 侧推上去。','Hold '+base+' up and press '+other+' to meet it.'),
      returnOne:t('保持 '+base+' 侧在高处，只放下 '+other+' 侧。','Keep '+base+' overhead. Lower only '+other+'.'),
      switch:t('将两手放回胸侧，准备换边。','Bring both weights back to the chest to switch sides.'),
      finishDown:t('最后，把另一只哑铃也放回胸侧。','Bring the other weight back to the chest to finish.')
    };
    hint.textContent=cues[set.phase]||'';
    count.textContent=t('已完成 '+set.reps+' / 4 次',set.reps+' / 4 reps');
    controls.querySelector('p').textContent=usingPad?t('双摇杆各控一侧 · 前推举起，回中放下','One stick per hand · push forward to lift, centre to lower'):
      t('按住 A / D 推起，松开放下。也可点击哑铃旁的字母。','Hold A / D to press, release to lower. Or click the letters beside the weights.');
  }
  function clearInput(){
    keys.clear();latched.fill(false);mouseFront.fill(0);mouseOut.fill(0);pushLatch=false;
    if(drag&&floor.hasPointerCapture(drag.id))floor.releasePointerCapture(drag.id);
    drag=null;
  }
  function reset(){
    clearInput();targets.fill(0);sideTargets.fill(0);cameraAngle=.20;set=(guided?triggerSet:newSet)(station===1);lastCue='';syncCue();
    result.hidden=true;mode='play';floor.focus({preventScroll:true});
  }
  function start(){
    if(mode!=='walk'||near<0||!available()||!map.walking||!allowSport())return;
    station=near;prompt.hidden=true;near=-1;clearInput();
    scene.characters.disable();map.showWalkHud(false);mode='enter';wipe.hidden=false;wipe.style.opacity=0;age=0;
  }
  function setup(){
    pose=workoutPose(scene,E,gym,station===1);
    root.hidden=false;root.dataset.station=station?'bench':'standing';heading.querySelector('h2').textContent=names[station];
    reset();mode='reveal';age=0;
  }
  function endLens(){
    if(!lens)return;
    lens.dispose();lens=null;science.hidden=true;root.classList.remove('in-lens');
    mode='play';floor.focus({preventScroll:true});
  }
  function leave(){
    if(mode==='walk'||mode==='leave'||mode==='uncover')return;
    if(lens)endLens();if(guided)controller.weight(false);clearInput();age=0;mode='leave';wipe.hidden=false;
  }
  function lensStart(){
    seen=true;
    activeArm=Math.max(set.h[1],set.out[1])>Math.max(set.h[0],set.out[0])?1:0;
    if(drag&&floor.hasPointerCapture(drag.id))floor.releasePointerCapture(drag.id);
    drag=null;mode='lens';science.hidden=false;root.classList.add('in-lens');
    lens=firstLiftLens(E,science,t,station?'chest':set.out[activeArm]>set.h[activeArm]?'shoulder':'arm',activeArm?1:-1);
  }
  function project(p){
    player.copy(p).project(camera);return {x:(player.x+1)*innerWidth/2,y:(1-player.y)*innerHeight/2};
  }
  function drawPose(dt){
    const bench=station===1;
    look.set(bench?1.51:-2.11,bench?benchFocus:1.065,bench?-1.04:-1.61);
    // See the forward-reaching arm in profile during each split raise.
    const angle=set.exercise==='raise'?(set.reps%2 ? .50 : -.50):.20;
    if(!bench)cameraAngle+=(angle-cameraAngle)*(1-Math.exp(-4.5*dt));
    standingView.set(3.7*Math.sin(cameraAngle),.94,-3.7*Math.cos(cameraAngle));
    eye.copy(look).add(bench?benchView:standingView);
    eye.applyMatrix4(gym.frame);look.applyMatrix4(gym.frame);
    camera.position.copy(eye);camera.up.copy(up);camera.lookAt(look);
    const half=bench?Math.max(1.11,1.32/camera.aspect):Math.max(1.20,.90/camera.aspect);
    camera.zoom=eye.distanceTo(look)*Math.tan(camera.fov*Math.PI/360)/half;
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);pose.draw(set);
    if(bench){
      handKeys.forEach((btn,i)=>{
        const p=project(pose.grip[i]),offset=Math.min(52,innerWidth*.065);
        btn.style.left=p.x+(i?offset:-offset)+'px';btn.style.top=p.y-12+'px';
        btn.setAttribute('aria-pressed',String(targets[i]>.15));btn.textContent=usingPad?(i?'R':'L'):(i?'D':'A');
      });
    }else{
      drives.forEach((btn,i)=>btn.setAttribute('aria-pressed',String((i%2?sideTargets:targets)[i>>1]>.18)));
      pushButton.setAttribute('aria-pressed',String(keys.has('Space')||pushLatch));
    }
  }
  let cameraAngle=.20;
  // Keep the near weight clear of the penguin's face and both prompts
  // below the daily exercise meter at the top of a press.
  const benchFocus=scene.tomori?.98:.74;
  const standingView=V(),benchView=scene.tomori?V(-2.90,2.4,-.36):V(-2.90,1.92,-1.56);
  function pollPad(){
    pad=padState();
    const moving=!!pad&&Math.max(...pad.front,...pad.side)>.02;
    const confirm=!!pad?.confirm,back=!!pad?.back;
    if((moving&&!padMoving)||(confirm&&!padConfirm)||(back&&!padBack))usingPad=true;
    if(!pad)usingPad=false;
    if(back&&!padBack&&mode!=='walk')leave();
    else if(confirm&&!padConfirm){
      if(mode==='walk')start();else if(mode==='lens')endLens();else if(mode==='done')reset();
    }
    padMoving=moving;padConfirm=confirm;padBack=back;
  }
  const depthBand=[0,0];
  function trainWithFeedback(dt){
    const {step,reps,phase,warning,held}=set;
    const d=controller.depth;
    trainTriggers(set,d,dt,performance.now()/1000,controller.samples.splice(0));
    // Hysteresis prevents noise near a load notch from buzzing at rest.
    let moved=0;
    for(let i=0;i<2;i++){
      const n=depthBand[i],v=d[i];
      if(v>(n+1)*.25+.03||v<n*.25-.03){
        depthBand[i]=Math.floor(v*4);moved|=1<<i;
      }
    }
    if(phase!=='lift')return;
    if(set.phase==='failed')controller.feel('strain');
    else if(set.phase==='done')controller.feel('unlock');
    else if(set.reps>reps)controller.feel('rack');
    else if(set.step<step)controller.feel('miss');
    else if(set.warning&&!warning)controller.feel('bank',.75);
    else if(set.step>step)controller.feel('confirm');
    else if(held===0&&set.held>0)controller.feel('tick');
    else if(moved)controller.feel(['','loadL','loadR','loadBoth'][moved],.56+.44*Math.max(...d));
  }
  function draw(dt){
    if(!guided&&(mode!=='walk'||near>=0))pollPad();
    if(mode==='walk'){
      player.copy(avatar._localObject.position).applyMatrix4(inverse);
      let next=-1;
      if(available()&&map.walking&&Math.abs(player.y-.19)<.95){
        const curl=Math.hypot(player.x+2.10,player.z+1.30),bench=Math.hypot(player.x-1.75,player.z+1.04);
        if(Math.min(curl,bench)<1.63)next=curl<bench?0:1;
      }
      if(!guided&&next>=0)prompt.firstChild.textContent=pad?'E / ×':'E';
      if(near!==next){near=next;prompt.hidden=near<0;if(near>=0)prompt.lastChild.textContent=names[near];}
      return;
    }
    if(document.hidden)return;
    age+=dt;
    if(mode==='enter'||mode==='leave'){
      wipe.style.opacity=clamp(age/.17);
      if(age>=.20){
        if(mode==='enter')setup();
        else{
          pose?.finish();pose=null;root.hidden=true;camera.zoom=1;camera.updateProjectionMatrix();
          mode='uncover';age=0;
        }
      }
    }
    if(mode==='reveal'||mode==='uncover'){
      wipe.style.opacity=1-clamp(age/.27);
      if(age>=.28){
        wipe.hidden=true;
        if(mode==='uncover'){mode='walk';scene.characters.enable();map.showWalkHud(true);return;}
        mode='play';
      }
    }
    if(!pose)return;
    if(mode==='play'){
      const oldReps=set.reps;
      if(guided){
        controller.weight(true);
        trainWithFeedback(dt);
      }else{
        for(let i=0;i<2;i++){
          const front=station?Number(keys.has(i?'KeyD':'KeyA')||latched[i]):
            Math.max(Number(keys.has(i?'KeyE':'KeyQ')),mouseFront[i]);
          targets[i]=usingPad&&pad?pad.front[i]:front;
          sideTargets[i]=usingPad&&pad?pad.side[i]:Math.max(Number(keys.has(i?'KeyD':'KeyA')),mouseOut[i]);
        }
        train(set,targets,dt,sideTargets,!usingPad&&(keys.has('Space')||pushLatch));
      }
      syncCue();
      if(set.reps!==oldReps)E.play('click2');
      // Let the player finish the controlled return before the close-up.
      if(!seen&&(guided?set.reps>0:Math.max(...set.h,...set.out)>.14)){
        if(guided){controller.weight(false);pauseLift(set);}
        lensStart();
      }
      if(set.phase==='done'){
        if(guided)controller.weight(false);
        clearInput();mode='done';result.hidden=false;onSetFinished();
        result.querySelector('p').textContent=station?t('两次同步推举，左右各一次单侧推举。','Two paired presses and one supported press on each side.'):
          t('左右交替弯举、两次前侧平举换边，最后完成双铃过顶。','Two alternating curls, two split raises and a curl to overhead press.');
        result.querySelector('button').focus({preventScroll:true});
      }
    }
    drawPose(dt);
    if(lens&&lens.draw(dt))endLens();
  }
  prompt.onclick=start;q('.lift-exit').onclick=q('.lift-finish').onclick=leave;
  q('.lift-again').onclick=reset;q('.lift-resume').onclick=endLens;
  handKeys.forEach((btn,i)=>btn.onclick=()=>{if(mode==='play'){usingPad=false;latched[i]=!latched[i];floor.focus({preventScroll:true});}});
  drives.forEach((button,index)=>button.onclick=()=>{
    if(mode!=='play')return;
    usingPad=false;const hand=index>>1,axis=index%2?mouseOut:mouseFront,other=index%2?mouseFront:mouseOut;
    axis[hand]=axis[hand]>.2?0:1;other[hand]=0;floor.focus({preventScroll:true});
  });
  pushButton.onclick=()=>{if(mode==='play'){usingPad=false;pushLatch=!pushLatch;floor.focus({preventScroll:true});}};
  window.addEventListener('keydown',e=>{
    if(guided)return;
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(mode==='walk'){if(e.code==='KeyE'&&!e.repeat&&!prompt.hidden){e.preventDefault();usingPad=false;start();}return;}
    if(e.code==='Escape'){e.preventDefault();leave();return;}
    if(mode==='lens'&&e.code==='Space'&&!e.repeat){e.preventDefault();endLens();return;}
    if(mode!=='play'&&mode!=='lens')return;
    if(['KeyQ','KeyE','KeyA','KeyD','Space'].includes(e.code)){
      if(e.code==='Space'&&e.target.closest?.('button'))return;
      e.preventDefault();
      if(e.repeat&&!keys.has(e.code))return;
      usingPad=false;keys.add(e.code);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
  floor.onpointerdown=e=>{
    if(guided||mode!=='play'||station||e.button!==0||drag)return;
    e.preventDefault();usingPad=false;floor.focus({preventScroll:true});floor.setPointerCapture(e.pointerId);
    const middle=(project(pose.grip[0]).x+project(pose.grip[1]).x)/2,hand=e.clientX<middle?0:1;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,hand,moved:false};
  };
  floor.onpointermove=e=>{
    if(drag?.id!==e.pointerId||mode!=='play')return;
    const {x,y,hand}=drag,span=Math.min(innerHeight*.26,165);
    const dx=(e.clientX-x)*(hand?1:-1),dy=y-e.clientY;
    if(Math.hypot(dx,dy)>7)drag.moved=true;
    if(drag.moved){mouseFront[hand]=clamp(dy/span);mouseOut[hand]=clamp(dx/span);}
  };
  floor.onpointerup=floor.onlostpointercapture=floor.onpointercancel=e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved||e.type==='pointercancel'){mouseFront[drag.hand]=mouseOut[drag.hand]=0;}
    drag=null;
    if(floor.hasPointerCapture(e.pointerId))floor.releasePointerCapture(e.pointerId);
  };
  function handlePad(){
    if(controller.hit('circle')){controller.quiet();controller.feel('back');leave();}
    else if(controller.hit('cross')){
      if(mode==='lens'||mode==='done'){controller.quiet();controller.feel('confirm');}
      if(mode==='lens')endLens();else if(mode==='done')reset();
    }
  }
  function pause(){if(mode==='play'&&guided){controller.weight(false);pauseLift(set);}}
  return {draw,handlePad,pause,get nearby(){return near>=0;},get active(){return mode!=='walk';}};
}
