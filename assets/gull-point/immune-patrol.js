import {pad} from '../dualsense.js';
import {ease} from '../muscle-model.js';
import {fairAward} from './fair-award.js';
import {flight,guardStage} from './patrol-flight.js';
import {antibody} from './patrol-models.js';
import {patrolWorld,loadPollen,loadFab} from './patrol-world.js';
import {narration,fabCut} from './patrol-script.js';
import {photographer} from './patrol-photo.js';
import {hudPaint} from './patrol-hud.js';

export function immunePatrol(scene,E,map,t,finished){
  const photo=photographer(scene,E),avatar=scene.characters.mesh;
  const hud=document.createElement('section');hud.hidden=true;hud.className='patrol';
  hud.innerHTML=`<canvas class="patrol-sea"></canvas><canvas class="patrol-ink"></canvas>
    <div class="patrol-name"></div><div class="patrol-tip" role="status"></div>
    <figure hidden><canvas></canvas><figcaption></figcaption></figure>
    <p class="patrol-caption"></p><button class="patrol-skip"></button><button class="patrol-next" hidden></button>
    <div class="patrol-modes" hidden><button></button><button></button><small></small></div>`;
  document.body.append(hud);
  let canvas=hud.firstElementChild;
  const [,ink,title,tip,card,caption,leave,next,menu]=hud.children;
  const [defend,replay,help]=menu.children;
  const shot=card.firstChild,paint=hudPaint(ink,t);
  const badge=fairAward(E,hud,()=>antibody(E));
  const durations={photo:13.2,pollen:49.6,birth:11.6,binding:fabCut+9.8,neutral:9.3};
  const stages=[t('发射抗体','First flight'),t('找对目标','Find a match'),t('侧翼拦截','Flank the target')];
  const marks=[t('圆形','round'),t('菱形','diamond'),t('分叉形','forked')];
  const keys=new Set(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cue=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
  const padKey=(el,key)=>{if(pad.enabled)el.dataset.pad=key;};
  padKey(leave,'○');padKey(next,'×');
  card.lastChild.textContent=t('海风群岛  ·  灯塔合影','Tide Isles  ·  At the lighthouse');
  let phase='',age=0,world,game,stage=0,down=false,focus=false,boost=false,music=false,done=false;
  let tipTime=0,exposed=false,picture=null,skipAfterShot=false,quickStart=null,posed=0,busy=false,pressed=false;
  let mouseX=0,mouseY=0,cycle=false,firstLevel=0;
  let choice=0,best=0,pendingPhoto=false,previewModes=false;
  function select(i){
    choice=i;
    defend.setAttribute('aria-pressed',String(i===0));
    replay.setAttribute('aria-pressed',String(i===1));
    if(phase==='over')return;
    cue(caption,i===0?
      t('保护细胞，每次被入侵都会失去一颗心。\n锁定时会选中画面里离准星最近的敌人。','Protect the cell. Each invasion costs one heart.\nLock on to the visible enemy closest to your reticle.'):
      t('从第一关重新出发，练习发射、配对和侧翼拦截。','Replay all three missions, from first flight to flanking.'));
  }
  function choose(i){
    if(menu.hidden)return;
    pad.feel('confirm');startLevel(i===0?guardStage:0);
  }
  for(const [i,b] of [defend,replay].entries()){
    b.onpointermove=()=>{if(choice!==i)select(i);};
    b.onfocus=()=>select(i);
    b.onclick=()=>choose(i);
  }
  function pause(){
    if(locked())document.exitPointerLock();
    cycle=false;mouseX=mouseY=0;
    down=focus=boost=pressed=false;keys.clear();
    if(phase)pad.weight(false);
  }
  function score(on){
    if(on===music)return;
    music=on;E.stop(on?'bgmusic':'patrol-score');E.play(on?'patrol-score':'bgmusic');
  }
  function say(text,duration=2.4){tipTime=duration;cue(tip,text);}
  function instructions(){
    const controls=pad.enabled?[
      ['L',t('移动','Move')],['R',t('转向','Look')],['× / □',t('升降','Up / down')],['L3',t('加速','Boost')],
      ['L2',t('锁定','Lock')],['R2',t('发射','Fire')],['L1 / R1',t('换细胞','Cell')]
    ]:[
      ['WASD',t('移动','Move')],[t('鼠标','Mouse'),t('转向','Look')],[t('空格 / C','Space / C'),t('升降','Up / down')],['Shift',t('加速','Boost')],
      [t('右键','RMB'),t('锁定','Lock')],[t('左键','LMB'),t('发射','Fire')],['Q / E',t('换细胞','Cell')]
    ];
    if(!stage)controls.pop();
    caption.replaceChildren(...controls.map(([key,label])=>{
      const group=document.createElement('span'),cap=document.createElement('kbd');
      cap.textContent=key;group.append(cap,label);return group;
    }));
  }
  function guide(g){
    const o=g.guide;
    const padMode=pad.enabled;
    if(!o||o.clear){
      if(g.cell?.hp===0||!g.targets.some(v=>!v.clear))return '';
      return padMode?t('看雷达，用右摇杆转向敌人','Check the radar and turn with the right stick'):
        t('看雷达，用鼠标转向敌人','Check the radar and turn with the mouse');
    }
    const fire=padMode?'R2':t('左键','LMB'),lock=padMode?'L2':t('右键','RMB'),cycle=padMode?'R3':'F';
    if(g.cell){
      if(!g.cell.hp)return '';
      if(!g.lock&&!g.aim)return t('按住 '+lock+' 锁定离准星最近的敌人','Hold '+lock+' to lock on closest to the reticle');
      if(g.lock&&g.targets.some(v=>!v.clear&&v.remaining<2.5&&v.remaining<o.remaining))
        return t('细胞告急！按 '+cycle+' 切换目标','Cell in danger! Press '+cycle+' to switch target');
    }
    if(!g.lock&&g.stage===0&&!g.count&&g.t<3.6&&!g.shots.length&&Math.abs(g.yaw)<.3){
      return padMode?t('右摇杆转动视角，左摇杆前后飞行','Look around with R and fly forward with L'):t('移动鼠标转向，用 W / S 前后飞行','Move the mouse to turn. Fly forward and back with W / S.');
    }
    if(g.lock&&g.aim&&g.aim!==g.lock)return t('前方有遮挡，按 '+cycle+' 切换目标','Target obscured. Press '+cycle+' to switch');
    if(g.lock&&g.aim!==g.lock)return t('正在对准目标…','Turning to target…');
    if(o.axis&&!g.open(o)){
      const right=g.turn(o)>0,side=right?t('右','right'):t('左','left');
      const key=padMode?(right?'L →':'L ←'):(right?'D':'A');
      if(!g.lock)return t('按住 '+lock+' 锁定目标，再绕到金圈一侧','Hold '+lock+' to lock on before circling to the gold ring');
      return t(padMode?'按住 L2，向'+side+'推左摇杆，绕到金圈正面':'按住右键，用 '+key+' 向'+side+'绕飞，直到正对金圈','Hold '+lock+' and move '+side+' ('+key+') to face the gold ring');
    }
    if(!g.lock&&!g.aim){
      const look=padMode?t('右摇杆','right stick'):t('鼠标','mouse');
      return t('用'+look+'转动视角，或按住 '+lock+' 锁定目标','Turn with the '+look+' or hold '+lock+' to lock on');
    }
    if(g.kind!==o.k){
      const plus=(o.k+3-g.kind)%3===1;
      const key=padMode?(plus?'R1':'L1'):(plus?'E':'Q');
      return t('按 '+key+' 切换到'+marks[o.k]+'，与目标标记配对','Press '+key+' to match the '+marks[o.k]+' symbol');
    }
    if(o.axis)return t('已对准抗原决定簇！按住 '+fire+' 发射抗体','Epitope in sight! Hold '+fire+' to fire antibodies');
    if(!g.lock&&g.stage===0&&g.count===0)return t('按住 '+lock+' 锁定，再按住 '+fire+' 发射抗体','Hold '+lock+' to lock on, then hold '+fire+' to fire antibodies');
    if(g.lock&&g.targets.filter(v=>!v.clear).length>1)return t('按住 '+fire+' 发射  ·  '+cycle+' 换目标','Hold '+fire+' to fire  ·  '+cycle+' to change target');
    return t('按住 '+fire+' 发射抗体','Hold '+fire+' to fire antibodies');
  }
  function enter(state){
    pause();phase=state;age=tipTime=0;
    ink.hidden=state==='album'||state==='win';
    card.hidden=state!=='album';
    canvas.hidden=['photo','album','leave'].includes(state);
    caption.hidden=state==='win'||state==='leave';
    next.hidden=!['win','album','between'].includes(state);
    menu.hidden=state!=='modes'&&state!=='over';
    hud.classList.toggle('choosing',!menu.hidden);
    title.hidden=['win','leave'].includes(state);
    leave.hidden=['leave','album','win','between'].includes(state);
    tip.hidden=true;
    hud.classList.toggle('in-flight',state==='play');
    leave.textContent=state==='play'?t('离开巡航','Leave'):t('跳过','Skip');
    if(!canvas.hidden&&!world){
      world=patrolWorld(E,canvas,scene.gullPoint.atlas);
      world.ready.catch(e=>console.warn('Antibody model unavailable',e));
    }
    if(!menu.hidden){
      score(true);
      const lost=state==='over';
      cue(title,lost?t('守卫结束','Defence over'):t('免疫巡航','Immune patrol'));
      leave.textContent=t('回到灯塔','Lighthouse');
      defend.textContent=lost?t('再守一次','Try again'):t('无尽模式','Endless');
      replay.textContent=t('重玩三关','Replay stages');
      help.textContent=pad.enabled?t('左右选择　× 确认','← → Select    × Confirm'):t('← → 选择　回车确认','← → Select    Enter to confirm');
      if(lost){
        best=Math.max(best,game.count);
        cue(caption,t('守到第 '+game.wave+' 波　拦截 '+game.count+' 个　本次最佳 '+best,
          'Wave '+game.wave+'   ·   Stopped '+game.count+'   ·   Session best '+best));
        pad.feel('miss');
      }
      select(0);
    }
    if(state==='birth'||state==='play')score(true);
    if(state==='play'){instructions();pad.feel('begin');}
    if(state==='between'){
      cue(title,t('免疫巡航','Immune patrol'));
      cue(caption,stage===0?t('看小怪兽额头上的图案，切换细胞，发射形状匹配的抗体。','Switch cells to match the mark on each creature’s forehead.'):
        t('金圈标出的是抗原决定簇，也叫表位。锁定后横移，绕到正对金圈的位置再发射。','The gold ring marks the epitope, the part of the antigen an antibody binds to. Strafe while locked on and fire when the ring faces you.'));
      next.textContent=t('第 '+(stage+2)+' 关  ·  ','Stage '+(stage+2)+'  ·  ')+stages[stage+1];
      if(quickStart==='crew'&&stage===0)say(t('认一认抗原','Match the antigens'),Infinity);
      else{
        say(t('第 '+(stage+1)+' 关通过！','Stage '+(stage+1)+' clear!'),Infinity);
        pad.feel('check');E.play('quest-complete');
      }
    }
    if(state==='win'){
      badge.show(t('巡航成功！','Patrol clear!'),t('免疫巡航  ·  三关全通','Immune patrol  ·  All clear'));
      next.textContent=t('回到灯塔','Back to the lighthouse');pad.feel('unlock');E.play('quest-complete');
      pendingPhoto=!done;done=true;
    }
    if(state==='album'){
      badge.hide(true);score(false);next.textContent=t('收下照片','Keep photo');
    }
    if(state==='leave'){
      photo.capture(true);photo.end();score(false);badge.hide(true);
      // The renderer releases its WebGL context on exit. A canvas keeps that
      // lost context, so a new renderer must have a fresh drawing surface.
      if(world){
        world.dispose();world=null;
        const fresh=canvas.cloneNode(false);
        canvas.replaceWith(fresh);canvas=fresh;
      }
      game=null;E.stop('portrait-sneeze');
    }
  }
  function startLevel(n){
    stage=n;game=flight(n);enter('play');
  }
  // Capture in the render task, before the browser discards the WebGL backbuffer.
  function shutter(){
    if(exposed||busy)return;
    busy=true;
    queueMicrotask(()=>{
      busy=false;
      if(phase!=='photo')return;
      const source=E.canvas;
      if(!source?.width)return;
      const w=Math.min(source.width,source.height*1.31),h=Math.min(source.height,source.width/1.25);
      shot.width=840;shot.height=Math.round(840*h/w);
      const ctx=shot.getContext('2d');
      ctx.drawImage(source,(source.width-w)/2,(source.height-h)/2,w,h,0,0,shot.width,shot.height);
      picture=shot.toDataURL('image/jpeg',.92);exposed=true;
    });
  }
  let filmSet;
  function open(part,level=0){
    firstLevel=level;
    photo.capture();map.showWalkHud(false);scene.characters.disable();avatar.visible=false;
    posed=0;pad.walk=false;hud.hidden=false;stage=0;exposed=!!picture;
    // Keep the preview playable on return to the tripod without granting
    // the story reward. Only a real campaign victory unlocks the photo.
    quickStart=done||previewModes?'modes':part;
    if(part==='endless'||part==='modes')previewModes=true;
    skipAfterShot=['flight','launch','crew','seal','antibody','modes','endless'].includes(quickStart);
    if(!skipAfterShot&&!filmSet)loadPollen().then(make=>filmSet=make).catch(e=>{
      console.warn('Pollen set unavailable',e);filmSet=false;
    });
    loadFab().catch(()=>{});enter('photo');
    if(skipAfterShot)age=3.98;
  }
  function advance(){
    if(phase==='photo'){
      if(!exposed){age=3.98;skipAfterShot=true;return;}
      if(quickStart==='launch')enter('birth');
      else if(quickStart==='modes')enter('modes');
      else if(quickStart==='endless')startLevel(guardStage);
      else if(quickStart==='antibody'){score(true);enter('binding');}
      else if(quickStart==='seal'){score(true);enter('neutral');}
      else if(quickStart==='crew'){game=flight(0);score(true);enter('between');}
      else if(quickStart==='flight')startLevel(firstLevel);
      else if(filmSet){enter('pollen');world.withPollen(filmSet);}
      else if(filmSet===false)enter('birth');
    }else if(phase==='pollen')enter('birth');
    else if(phase==='birth')startLevel(0);
    else if(phase==='binding')enter(quickStart==='antibody'?'leave':'play');
    else if(phase==='between')startLevel(stage+1);
    else if(phase==='neutral')enter(quickStart==='seal'?'leave':'win');
    else if(phase==='win')enter('album');
    else if(phase==='album'||phase==='play'||phase==='modes'||phase==='over')enter('leave');
  }
  leave.onclick=next.onclick=()=>{pad.feel('confirm');advance();};
  function handlePad(){
    if(pad.hit('circle')){advance();return;}
    if(!menu.hidden){
      if(pad.direction==='left'||pad.direction==='right'){select(1-choice);pad.feel('tick');}
      if(pad.hit('cross'))choose(choice);
      return;
    }
    if(phase!=='play'){
      if(pad.hit('cross')&&!next.hidden)advance();
      return;
    }
    if(pad.hit('l3')){
      boost=!boost;pad.feel('tick');
      say(boost?t('加速飞行','Boost on'):t('正常速度','Boost off'),.86);
    }
    if(pad.hit('r3'))cycle=true;
    if(pad.hit('l1'))game.change(-1);
    if(pad.hit('r1'))game.change(1);
    if(pad.hit('r2'))pressed=true;
  }
  function key(e,on){
    if(!phase||e.ctrlKey||e.metaKey||e.altKey||e.code==='Tab')return;
    e.preventDefault();e.stopImmediatePropagation();
    if(on&&e.repeat)return;
    if(on&&!menu.hidden){
      if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){select(1-choice);return;}
      if(['Enter','Space'].includes(e.code)){choose(choice);return;}
    }
    if(on&&locked()&&e.code==='Escape'){pause();return;}
    if(on&&(e.code==='Escape'||(phase!=='play'&&['Enter','Space'].includes(e.code)))){advance();return;}
    if(phase!=='play')return;
    if(on&&e.code==='KeyF')cycle=true;
    if(on&&['KeyQ','KeyE'].includes(e.code))game.change(e.code==='KeyE'?1:-1);
    if(on)keys.add(e.code);else keys.delete(e.code);
  }
  window.addEventListener('keydown',e=>key(e,true),true);
  window.addEventListener('keyup',e=>key(e,false),true);
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  const locked=()=>document.pointerLockElement===ink;
  function grab(){
    if(locked()||pad.enabled||!ink.requestPointerLock)return;
    try{ink.requestPointerLock()?.catch(()=>{});}catch{}
  }
  document.addEventListener('pointerlockchange',()=>{
    if(locked()&&phase!=='play'){document.exitPointerLock();return;}
    if(!locked()){down=focus=pressed=false;mouseX=mouseY=0;}
    leave.hidden=locked()||['leave','album','win','between'].includes(phase);
  });
  ink.oncontextmenu=e=>e.preventDefault();
  ink.onmousedown=e=>{
    if(phase!=='play'||pad.enabled)return;
    e.preventDefault();
    if(e.button===0){down=pressed=true;grab();}
    if(e.button===2)focus=true;
    if(e.button===1)cycle=true;
  };
  window.addEventListener('mouseup',e=>{
    if(e.button===0)down=false;
    if(e.button===2)focus=false;
  });
  ink.onmousemove=e=>{
    if(phase!=='play'||pad.enabled||(focus&&game.lock)||age<.18)return;
    if(!locked()&&Math.hypot(e.movementX,e.movementY)>innerHeight*.45)return;
    mouseX+=e.movementX;mouseY+=e.movementY;
  };
  function play(dt){
    const g=game,stick=pad.enabled;
    const curve=v=>Math.sign(v)*Math.pow(Math.max(0,Math.abs(v)-.05)/.95,1.48);
    if(stick)pad.weight(pad.depth[1]>.08&&g.pulse>.35,'patrol');
    const num=code=>Number(keys.has(code)),sensitivity=2.65/Math.max(570,innerHeight);
    g.step(dt,{
      dx:stick?pad.axes[0]:num('KeyD')-num('KeyA'),dz:stick?-pad.axes[1]:num('KeyW')-num('KeyS'),
      dy:stick?Number(pad.held('cross'))-Number(pad.held('square')):num('Space')-num('KeyC'),
      turn:stick?-curve(pad.axes[2])*dt*2.85:mouseX*sensitivity+(num('ArrowRight')-num('ArrowLeft'))*dt*2.16,
      tilt:stick?curve(pad.axes[3])*dt*1.95:-mouseY*sensitivity+(num('ArrowUp')-num('ArrowDown'))*dt*1.62,
      boost:boost||keys.has('ShiftLeft')||keys.has('ShiftRight'),zoom:focus||(stick&&pad.depth[0]>.22),
      fire:down||pressed||(stick&&pad.depth[1]>.24),cycle,aspect:innerWidth/innerHeight,pad:stick});
    pressed=cycle=false;mouseX=mouseY=0;
    for(const {name} of g.events){
      switch(name){
        case 'shot':pad.feel('throw',.62);E.play('click2');break;
        case 'first':enter('binding');break;
        case 'bind':pad.feel('snap');E.play('rune1');break;
        case 'neutral':pad.feel('cup');E.play('rune1');break;
        case 'switch':pad.feel('tick');E.play('click3');tipTime=0;break;
        case 'wrong':pad.feel('miss');break;
        case 'side':pad.feel('miss');break;
        case 'exposed':pad.feel('snap');E.play('click3');tipTime=0;break;
        case 'danger':pad.feel('tick');break;
        case 'breach':
          pad.feel('miss');E.play('click3');
          say(g.cell.hp?t('敌人入侵！细胞失去一颗心','Invasion! One heart lost'):t('细胞被攻破了','Cell overrun'),1.05);break;
        case 'defended':
          pad.feel('check');E.play('quest-complete');
          say(t('第 '+g.wave+' 波已守住！','Wave '+g.wave+' defended!'),2.17);break;
        case 'wave':
          pad.feel('begin');say(t('第 '+g.wave+' 波来袭','Wave '+g.wave+' incoming'),.93);break;
        case 'over':enter('over');break;
        case 'clear':enter(stage===2?'neutral':'between');break;
      }
    }
    g.events.length=0;
    if(phase==='play')cue(title,g.cell?
      t('第 '+g.wave+' 波　拦截 '+g.count,'Wave '+g.wave+'  ·  Stopped '+g.count):
      (stage+1)+' / 3　'+stages[stage]+'　'+g.count+' / '+g.quota);
  }
  function draw(dt){
    const last=age;age+=dt;tipTime-=dt;
    if(phase==='leave'){
      photo.frame(age,true);
      if(age>=.63){
        hud.hidden=true;phase='';avatar.visible=true;scene.characters.enable();map.showWalkHud(true);
        if(pendingPhoto&&picture){pendingPhoto=false;finished(picture);}
      }
      return;
    }
    if(phase==='photo'){
      if(!photo.ready){age=last;return;}
      if(skipAfterShot&&!exposed)age=3.99;
      photo.frame(age);posed++;
      if(skipAfterShot&&posed<4&&!exposed){paint.begin();paint.cut(1);return;}
      if(!skipAfterShot&&last<3.03&&age>=3.03)E.play('portrait-sneeze');
      if(age>=3.93&&!exposed){shutter();if(!skipAfterShot){pad.feel('snap');E.play('click3');}}
      if((skipAfterShot&&exposed)||age>=durations.photo)advance();
    }else photo.frame(6);
    if(phase==='pollen'){
      card.hidden=age<39||age>=44;
      if(last<27.4&&age>=27.4)pad.feel('snap',.55);
      if(last<36.4&&age>=36.4)pad.feel('spring',.38);
    }
    if(phase==='play')play(dt);
    if(phase==='win'){badge.draw('immune',age,false,reduced.matches);return;}
    paint.begin();
    if(phase==='photo'){
      paint.photo(age);card.hidden=age<4.24||age>9.48;
    }else if(phase!=='album'){
      world.draw(phase,age,game);
      if(phase==='play'){
        paint.game(game);
        if(!reduced.matches)paint.cut(1-ease(age,0,.26));
      }
    }
    if(phase==='play'&&tipTime<=0){
      const hint=guide(game);
      cue(tip,hint);tip.hidden=!hint;
    }else tip.hidden=tipTime<=0;
    if(narration[phase]){
      const row=narration[phase].findLast(r=>r[0]<=age);
      cue(title,t(row[1],row[2]));cue(caption,t(row[3],row[4]));
      if(phase==='binding'&&last<fabCut+3.85&&age>=fabCut+3.85)pad.feel('snap');
      if(phase==='birth'&&last<3.2&&age>=3.2)pad.feel('spring');
      const length=durations[phase];
      if(length&&!reduced.matches){
        const change=phase==='binding'?fabCut:phase==='pollen'?[4.6,39,44].reduce((x,v)=>Math.abs(age-v)<Math.abs(age-x)?v:x,Infinity):Infinity;
        const transition=1-ease(Math.abs(age-change),0,.24);
        paint.cut(Math.max(transition,ease(age,length-.34,length),phase==='photo'?0:1-ease(age,0,.3)));
      }
      if(age>=length)advance();
    }
  }
  return {open,draw,handlePad,pause,unlock:photo.unlock,get position(){return photo.position;},get canChoose(){return done||previewModes;},get active(){return !!phase;}};
}
