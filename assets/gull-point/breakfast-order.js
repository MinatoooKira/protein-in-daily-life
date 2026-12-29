import {pad} from '../dualsense.js';
import {counterBreakfast} from './counter-breakfast.js';
import {loadAlbumen} from './albumen-lens.js';
import {ease} from '../muscle-model.js';
import {usesChinese,playerName} from '../language.js';
// the player's possible answers, in the order they appear at the serving window.
const dishes=[
  ['toast','黄油吐司','Buttered toast'],['bao','小笼包','Soup dumplings'],['pancakes','蓝莓松饼','Blueberry pancakes'],
  ['congee','南瓜粥','Pumpkin congee'],['croissant','可颂','A croissant'],['noodles','葱油拌面','Scallion noodles'],
  ['rice','烤饭团','Grilled rice balls'],['fried-egg','煎鸡蛋','A fried egg'],['waffle','华夫饼','A waffle'],
  ['wontons','鲜肉馄饨','Pork wontons'],['roll','肉桂卷','A cinnamon roll'],['yogurt','酸奶麦片','Yogurt and granola']
];

export function createBreakfastOrder(scene,E,cook,map,onAte,served=false){
  const zh=usesChinese();
  const text=(cn,en)=>zh?cn:en;
  const touch=matchMedia('(pointer:coarse)').matches;
  const prompt=document.createElement('button');prompt.type='button';prompt.className='egg-talk';prompt.hidden=true;
  if(!touch){
    const key=document.createElement('kbd');key.textContent='E';prompt.append(key);
    prompt.setAttribute('aria-keyshortcuts','E');
  }
  const promptLabel=document.createTextNode(text('和老板说话','Talk to the cook'));prompt.append(promptLabel);
  const dialog=document.createElement('dialog');dialog.className='egg-order';dialog.lang=zh?'zh':'en';
  dialog.setAttribute('aria-labelledby','egg-speaker');dialog.setAttribute('aria-describedby','egg-line');
  dialog.innerHTML='<div class="egg-dialog-head"><span id="egg-speaker"></span><button class="egg-dismiss" type="button">×</button></div><p id="egg-line" tabindex="-1" autofocus aria-live="polite" aria-atomic="true"></p><div class="egg-choices"></div><button class="egg-thanks" type="button" hidden></button>';
  const speaker=dialog.querySelector('#egg-speaker'),line=dialog.querySelector('p');
  const choices=dialog.querySelector('.egg-choices'),thanks=dialog.querySelector('.egg-thanks'),dismiss=dialog.querySelector('.egg-dismiss');
  speaker.textContent=text('EGG STOP 老板','EGG STOP cook');
  dismiss.setAttribute('aria-label',text('结束对话','Leave conversation'));
  thanks.textContent=text('出发','Let’s go');
  for(const [id,cn,en] of dishes){
    const button=document.createElement('button');button.type='button';button.value=id;
    button.textContent=text(cn,en);choices.append(button);
  }
  document.body.append(prompt,dialog);

  const truck=scene.gullPoint.breakfast.truckFrame,inverse=truck.clone().invert();
  const avatar=scene.characters.mesh._localObject,camera=scene.camera,customer=new E.Vector3();
  const world=(x,y,z)=>new E.Vector3(x,y,z).applyMatrix4(truck);
  const up=new E.Vector3(0,1,0).transformDirection(truck),eye=new E.Vector3(),look=new E.Vector3();
  // The original chef leans over the board, forward of his standing position.
  const focus=world(1.13,1.43,1.06);
  const head=cook.mesh.getObjectByName('bone_7'),headPosition=new E.Vector3(),across=new E.Vector3(),counterLook=new E.Vector3();
  let phase=served?'done':'walk',misses=0,blend=0,speaking=0,pan=0,elapsed=0,film,carry;
  function atWindow(){
    customer.copy(avatar.position).applyMatrix4(inverse);
    return Math.abs(customer.x-.74)<1.52&&customer.z>1.30&&customer.z<3.30&&Math.abs(customer.y)<.53;
  }
  function say(message){
    line.textContent=message;
    cook.talkUpdate({id:cook.options.id,talking:true});
    speaking=Math.min(2.8,.55+message.length*(zh?.084:.038));
  }
  function open(){
    if(phase!=='walk'||!map.walking||!atWindow())return;
    phase='talk';misses=0;showPrompt(false);map.showWalkHud(false);scene.characters.disable();
    // Keep the view across the empty side of the counter, clear of the player's head.
    eye.copy(world(customer.x<.74?2.70:-.72,1.80,3.58));
    across.subVectors(focus,eye).cross(up).normalize();
    pan=head?head.getWorldPosition(headPosition).sub(focus).dot(across):0;
    choices.hidden=false;thanks.hidden=true;
    say(text(`早啊，${playerName}！今天想吃点什么？`,`Morning, ${playerName}! What can I get you?`));
    loadAlbumen().catch(()=>{}); // Retry at the stove if preloading fails.
    highlight(null);
    dialog.showModal();line.focus({preventScroll:true});
    E.play('click2');
  }
  function leave(){
    if(phase==='satisfied'){
      dialog.close();phase='done';scene.characters.enable();map.showWalkHud(true);return;
    }
    if(phase!=='talk')return;
    phase='leaving';dialog.classList.add('leaving');
    speaking=0;cook.talkUpdate({id:cook.options.id,talking:false});
  }
  function interact(event){
    if(event.code==='KeyE'&&!event.repeat&&!event.altKey&&!event.metaKey&&!event.ctrlKey&&!prompt.hidden){
      event.preventDefault();usePrompt();
    }
  }
  function showPrompt(visible){
    if(visible===!prompt.hidden)return;
    prompt.hidden=!visible;
    if(visible)window.addEventListener('keydown',interact);
    else window.removeEventListener('keydown',interact);
  }
  function eat(){
    if(phase!=='carrying'||!map.walking)return;
    phase='eating';elapsed=0;showPrompt(false);map.showWalkHud(false);scene.characters.disable();
  }
  function usePrompt(){
    if(phase==='carrying')eat();else open();
  }
  prompt.onclick=usePrompt;
  dialog.oncancel=e=>{e.preventDefault();leave();};
  dismiss.onclick=thanks.onclick=leave;
  const replies=[
    text('我们不卖这个。咱们叫 EGG STOP 嘛！换一样？','We don’t serve that here. See the sign? It’s EGG STOP! What else sounds good?'),
    text('这个也没有。EGG STOP 就这一口锅，专门留给鸡蛋。','Nope. Here at EGG STOP I’ve got one pan, and it’s reserved for eggs.'),
    text('这我可做不了。EGG STOP 的拿手菜？给你个提示，得先敲一下蛋壳。','Can’t make that at EGG STOP. Want a hint? My specialty starts with cracking a shell.')
  ];
  // Keep one cursor across mouse, keyboard, touch and DualSense. A click
  // can suppress :focus-visible, and the cook's reply can move the menu.
  let highlighted=null;
  function highlight(button){
    if(button===highlighted)return;
    highlighted?.classList.remove('dish-highlight','pad-picked');
    highlighted=button;
    button?.classList.add('dish-highlight');
  }
  function pointAtDish(e){
    const button=e.target.closest('button');
    if(!button||phase!=='talk')return;
    highlight(button);
    if(document.activeElement!==button)button.focus({preventScroll:true});
  }
  choices.addEventListener('focusin',e=>highlight(e.target.closest('button')));
  choices.onpointermove=e=>{if(e.pointerType!=='touch')pointAtDish(e);};
  choices.onpointerdown=pointAtDish;
  dialog.addEventListener('close',()=>highlight(null));
  dialog.onkeydown=e=>{
    if(choices.hidden||!e.key.startsWith('Arrow'))return;
    const current=[...choices.children].indexOf(e.target);
    if(current<0&&e.target!==line)return;
    const columns=getComputedStyle(choices).gridTemplateColumns.split(' ').length;
    const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];
    if(step===undefined)return;
    e.preventDefault();
    const next=current<0?(step>0?0:dishes.length-1):(current+step+dishes.length)%dishes.length;
    choices.children[next].focus();
  };
  choices.onclick=e=>{
    const choice=e.target.closest('button');
    if(phase!=='talk'||!choice)return;
    pointAtDish(e);
    E.play('click2');
    if(choice.value==='fried-egg'){
      pad.feel('check');phase='accepted';elapsed=0;choices.hidden=true;dismiss.hidden=true;
      say(text(`好嘞！一个煎鸡蛋，给 ${playerName} 的。`,`One fried egg for ${playerName}, coming right up!`));
      line.focus({preventScroll:true});
    }else{
      pad.feel('miss',.75);const name=choice.textContent;
      say(name+text('？','? ')+replies[misses%replies.length]);misses++;
    }
  };

  function draw(dt,atSport){
    if(phase==='walk'){showPrompt(map.walking&&atWindow());return;}
    if(phase==='done'||phase==='satisfied')return;
    if(phase==='film'){
      carry=film.draw(dt);
      if(carry){
        film=null;phase='carrying';promptLabel.textContent=text('吃掉煎鸡蛋','Eat the fried egg');
        scene.characters.enable();map.showWalkHud(true);showPrompt(true);
      }
      return;
    }
    if(phase==='carrying'){carry.draw();showPrompt(map.walking&&!atSport);return;}
    if(phase==='eating'){
      elapsed+=dt;
      if(elapsed>=.6&&elapsed-dt<.6)pad.feel('sip');
      const lift=ease(elapsed,0,.53)*(1-ease(elapsed,.86,1.40));
      carry.draw(lift,1-ease(elapsed,.60,.77),ease(elapsed,1.40,1.62));
      if(elapsed>=1.62){
        carry.finish();carry=null;phase='satisfied';speaker.textContent=playerName;
        line.textContent=text('吃饱啦！去运动公园活动一下吧。','I’m full! Time to head to the park for some exercise.');
        thanks.hidden=false;dismiss.hidden=false;dialog.showModal();line.focus({preventScroll:true});onAte();
      }
      return;
    }
    if(speaking>0){
      speaking=Math.max(0,speaking-dt);
      if(!speaking)cook.talkUpdate({id:cook.options.id,talking:false});
    }
    const step=dt/.46;
    blend=phase==='leaving'?Math.max(0,blend-step):Math.min(1,blend+step);
    const mix=blend*blend*(3-2*blend);
    // On a narrow screen, gently follow the chef as he leans across the board.
    counterLook.copy(focus);
    if(head&&camera.aspect<1){
      const offset=head.getWorldPosition(headPosition).sub(focus).dot(across);
      pan+=(offset-pan)*(1-Math.exp(-5*dt));
      counterLook.addScaledVector(across,.85*pan);
    }
    look.lerpVectors(camera.target,counterLook,mix);camera.position.lerp(eye,mix);
    camera.up.lerp(up,mix).normalize();camera.lookAt(look);camera.updateMatrixWorld(true);
    if(phase==='accepted'){
      elapsed+=dt;
      if(elapsed>=1.20){
        cook.talkUpdate({id:cook.options.id,talking:false});dialog.close();
        film=counterBreakfast(scene,E,cook,zh);phase='film';
      }
    }else if(phase==='leaving'&&blend===0){
      dialog.close();dialog.classList.remove('leaving');
      phase='walk';scene.characters.enable();map.showWalkHud(true);
    }
  }
  return {draw,eat,get carrying(){return phase==='carrying';},get satisfied(){return phase==='satisfied';},get active(){return phase!=='walk'&&phase!=='carrying'&&phase!=='done';}};
}
