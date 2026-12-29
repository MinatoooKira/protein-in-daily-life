import {immunePatrol} from './immune-patrol.js';
import {islandPass} from './patrol-flight.js';
import {firstLensExit,loadCrystallin,lensChapters} from './crystallin.js';
import {crystallinFilm} from './crystallin-film.js';
import {pad} from '../dualsense.js';
import {usesChinese} from '../language.js';
import {beaconMemory,ringToss,ringLevels,shellCatch} from './fair-games.js';
import {advanceTime,fairAward} from './fair-award.js';
import {playfields} from './fair-playfield.js';

export function createTideFair(scene,E,map,onExplored,onPortrait){
  const zh=usesChinese(),t=(cn,en)=>zh?cn:en;
  const guide=document.createElement('canvas');guide.className='ring-guide';guide.setAttribute('aria-hidden','true');
  const best=Array(ringLevels.length).fill(null);
  const firstExit=firstLensExit();
  let level=0,film=null;
  const club=scene.gullPoint,avatar=scene.characters.mesh,field=playfields(E,club,scene.camera,guide);
  const pass=islandPass(),patrol=immunePatrol(scene,E,map,t,onPortrait);
  const lookout={id:'immune',front:patrol.position};
  const games={
    immune:{name:t('灯塔合影','Lighthouse portrait')},
    rings:{make:()=>ringToss(level),name:t('渔港套圈','Harbour ring toss'),controls:t('红色虚线圈是落点。A / D、← → 或鼠标瞄准，按住空格或鼠标蓄力，松开投圈。','The dashed red ring marks the landing. Aim with A / D, ← → or the mouse. Hold Space or the mouse button and release to throw.')},
    lights:{make:beaconMemory,name:t('灯塔信号','Beacon signals'),controls:t('看清灯亮的顺序，再依次点击信号灯，或按对应的数字键 1–4。','Watch the lamps, then repeat their sequence by tapping them or pressing 1–4.')},
    shells:{make:shellCatch,name:t('赶海接贝','Shell cove'),controls:t('A / D、← → 或拖动鱼篓，接住随潮水漂来的贝壳。粉贝 +1，金贝 +3，漂流木 −2。','Use A / D, ← → or drag the creel to catch shells on the tide. Pink +1, gold +3, driftwood −2.')}
  };
  if(matchMedia('(pointer:coarse)').matches){
    games.rings.controls=t('按住蓄力，左右拖动瞄准，松开投圈。红色虚线圈是落点。','Hold to charge, drag to aim and release. The dashed red ring marks the landing.');
    games.lights.controls=t('记住亮灯顺序，再依次点亮信号灯。','Watch the lights, then tap them in the same order.');
    games.shells.controls=t('左右拖动鱼篓。粉贝 +1，金贝 +3，漂流木 −2。','Drag the creel. Pink +1, gold +3, driftwood −2.');
  }
  if(pad.enabled){
    games.rings.controls=t('左摇杆瞄准 · 按住 × 蓄力，松开投圈 · 红圈是落点','Aim with L · Hold × and release to throw · Red ring marks landing');
    games.shells.controls=t('左摇杆移动鱼篓 · 粉贝 +1，金贝 +3，漂流木 −2','L to move · Pink +1, gold +3, driftwood −2');
    games.lights.controls=t('记住顺序，用 L1、L2、R2、R1 依次点亮对应的灯。','Watch the sequence, then use L1, L2, R2 and R1 to match the lights.');
  }
  const hint=document.createElement('button');hint.type='button';hint.className='egg-talk fair-enter';hint.hidden=true;
  hint.innerHTML=(matchMedia('(pointer:coarse)').matches?'':'<kbd>E</kbd>')+'<span></span>';
  const banner=document.createElement('aside');banner.className='fair-discovery';banner.hidden=true;banner.setAttribute('role','status');
  banner.innerHTML='<strong></strong><span></span>';banner.firstChild.textContent=t('海风群岛','Tide Isles');
  banner.lastChild.textContent=t('沿木桥去渔港，山脊和海湾各有一条岔路。','Cross to the harbour. The trail forks towards the ridge and the cove.');
  const hud=document.createElement('section');hud.className='fair-hud';hud.hidden=true;hud.lang=zh?'zh':'en';hud.setAttribute('aria-labelledby','fair-title');
  hud.innerHTML='<div class="fair-field" tabindex="-1"></div><header><h2 id="fair-title"></h2><p class="fair-score" role="status"></p></header><nav></nav><div class="fair-lamps" hidden></div><footer><p class="fair-help"></p><button class="fair-again" type="button" hidden></button></footer>';
  const find=s=>hud.querySelector(s),fieldInput=find('.fair-field'),score=find('.fair-score'),title=find('h2'),help=find('.fair-help'),again=find('.fair-again'),badges=find('.fair-lamps');
  function button(parent,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b;}
  const repeat=button(find('nav'),t('重播信号','Replay signal'),()=>{game?.repeat();fieldInput.focus();});
  const levels=button(find('nav'),t('选关','Levels'),showLevels);
  const retry=button(find('nav'),t('重试','Retry'),()=>startLevel(level));
  const menu=document.createElement('dialog');menu.className='ring-menu';
  menu.innerHTML='<h2></h2><div></div>';
  menu.firstChild.textContent=t('套圈选关','Ring toss levels');
  menu.setAttribute('aria-label',menu.firstChild.textContent);
  const levelButtons=ringLevels.map((_,i)=>button(menu.querySelector('div'),'',()=>startLevel(i)));
  button(menu,t('返回','Back'),()=>menu.close());
  menu.onclose=()=>fieldInput.focus({preventScroll:true});
  hud.append(guide,menu);
  const award=fairAward(E,hud);
  const victoryTouch=[[.46,'cup',.94],[.74,'check',.78]];
  button(find('nav'),t('离开场地','Leave'),exit);again.textContent=t('再玩一局','Play again');again.onclick=continueGame;
  const lampKeys=Array.from({length:4},(_,i)=>button(badges,pad.enabled?['L1','L2','R2','R1'][i]:String(i+1),()=>{if(mode==='play')game.tap(i);fieldInput.focus();}));
  for(const [i,b] of lampKeys.entries())b.setAttribute('aria-label',t('信号灯 '+(i+1),'Signal lamp '+(i+1)));
  document.body.append(hint,banner,hud);

  let unlocked=false,mode='walk',near=null,id=null,game=null,time=0,age=0,notice=0,walkZoom=1,pointer=null,finished=false;
  const keys=new Set(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function clearInput(){
    keys.clear();if(game?.holding)game.holding=false;
    const captured=pointer;pointer=null;
    if(captured!==null&&fieldInput.hasPointerCapture(captured))fieldInput.releasePointerCapture(captured);
  }
  async function discover(immediate=false){
    if(unlocked)return;unlocked=true;
    await map.discoverFair(async short=>{
      const district=club.district,pop={k:.64};district.scale.setScalar(pop.k);district.visible=true;district.updateMatrixWorld(true);
      if(!immediate)pad.feel('unlock');
      banner.hidden=false;
      await E.tween(pop,{to:{k:1},duration:short?.12:2.1,ease:'inOut1',onUpdate:()=>{district.scale.setScalar(pop.k);district.updateMatrixWorld(true);}});
      district.scale.setScalar(1);district.updateMatrixWorld(true);club.openBoardwalk(avatar._collisionPhysics);
    },immediate);
    if(!immediate)notice=4;
  }
  function nearest(){
    let result=null,limit=1.68**2;
    for(const s of pass.ready?[...club.fair.stations,lookout]:club.fair.stations){const d=s.front.distanceToSquared(avatar._localObject.position);if(d<limit){result=s;limit=d;}}
    return result;
  }
  function bestText(i){
    return t('最少 ','Best ')+(best[i]===null?'—':best[i]+t(' 圈',''));
  }
  function showLevels(){
    clearInput();
    levelButtons.forEach((b,i)=>{
      b.textContent=t('第 '+(i+1)+' 关','Level '+(i+1));
      const record=document.createElement('small');record.textContent=bestText(i);b.append(record);
      b.setAttribute('aria-current',String(i===level));
    });
    menu.showModal();levelButtons[level].focus();
  }
  function startLevel(i){
    dismissAward();pad.feel('confirm');
    if(menu.open)menu.close();
    clearInput();level=i;game=ringToss(i);age=time=0;mode='play';
    fieldInput.focus({preventScroll:true});sync();
  }
  function status(){
    if(id==='rings')return t('用圈 '+game.throws,'Thrown '+game.throws)+'　·　'+
      t('剩余 '+game.remaining+' 靶',game.remaining+' left')+'　·　'+bestText(level);
    if(id==='shells')return Math.ceil(game.remaining)+t(' 秒　·　得分　',' s　·　Score　')+game.score+(game.feedback>0?'　'+(game.delta>0?'+':'')+game.delta:'');
    const signal={watch:t('观察灯光','Watch'),answer:t('轮到你了','Your turn')+' '+game.index+'/'+game.sequence.length,miss:t('再看一遍','Watch again'),correct:t('信号接通！','Signal received!')};
    return game.round+' / 3　·　'+signal[game.stage];
  }
  function celebrate(){
    const advance=id==='rings'&&level<best.length-1;
    mode=advance?'cleared':'result';age=0;clearInput();
    let headline=t('挑战成功！','Victory!'),detail;
    if(id==='rings'){
      headline=t('第 '+(level+1)+' 关通过！','Level '+(level+1)+' clear!');
      if(!advance&&best.every(Number.isFinite))headline=t('十关全通！','All 10 clear!');
      detail=t('用了 '+game.throws+' 圈','Rings '+game.throws)+'  ·  '+bestText(level);
    }else if(id==='lights'){
      detail=t('三轮信号全部接通','All three signals matched');
    }else{
      detail=t('赶海接贝  ·  '+game.score+' 分','Shell cove  ·  Score '+game.score);
    }
    again.textContent=advance?t('下一关','Next level'):id==='rings'?t('重玩本关','Replay level'):t('再玩一局','Play again');
    award.show(headline,detail);
    score.textContent=headline+' '+detail;
    pad.feel('unlock');E.play('quest-complete');
  }
  function dismissAward(leaving=false){
    award.hide(leaving);
    if(mode==='result'||mode==='cleared'){pad.quiet();E.stop('quest-complete');}
  }
  function sync(){
    if(mode==='leave')return;
    const settled=mode==='cleared'||mode==='result';
    if(!settled){const text=status();if(score.textContent!==text)score.textContent=text;}
    hud.classList.toggle('fair-finished',settled);
    repeat.hidden=id!=='lights'||mode!=='play'||game.stage!=='answer';
    again.hidden=!settled;help.hidden=settled;badges.hidden=id!=='lights'||mode!=='play';
    levels.hidden=id!=='rings'||mode==='enter';
    retry.hidden=levels.hidden||mode==='result';
    if(id==='rings'){
      const heading=games.rings.name+' · '+t('第 '+(level+1)+' / '+best.length+' 关','Level '+(level+1)+' / '+best.length);
      if(title.textContent!==heading){
        title.textContent=heading;
        help.textContent=games.rings.controls+ (level>=4?t('移动靶要提前瞄准。',' Lead the moving posts.'):'');
      }
    }
    if(!badges.hidden)for(const [i,b] of lampKeys.entries()){
      const p=field.lampPosition(i);b.style.left=(p.x+1)*50+'%';b.style.top=(1-p.y)*50+'%';
      b.classList.toggle('lit',game.flash===i);b.disabled=mode!=='play'||game.stage!=='answer';
    }
  }
  function collect(id){
    if(!pass.collect(id))return;
    onExplored(id,pass,award.stamp(id));
    if(pass.ready){
      award.hide(true);patrol.unlock();
      banner.firstChild.textContent=t('三枚徽章集齐了！','All three badges!');
      banner.lastChild.textContent=t('去灯塔旁的三脚架前合张影吧。','Find the tripod beside the lighthouse for a photo.');
      banner.hidden=false;notice=6;
    }
  }
  function launch(part,level=0){
    clearInput();hint.hidden=banner.hidden=true;notice=0;
    mode='patrol';patrol.open(part,level);
  }
  function preview(part,level){
    for(const s of club.fair.stations)collect(s.id);
    launch(part,level);
  }
  function open(){
    near=unlocked&&nearest();if(!near||!map.walking||mode!=='walk'||hint.hidden)return;
    if(near===lookout){launch();return;}
    id=near.id;mode='enter';age=time=0;game=games[id].make();finished=false;
    if(Object.hasOwn(lensChapters,id))loadCrystallin().catch(()=>{});
    field.capture();walkZoom=scene.camera.zoom;scene.characters.disable();map.showWalkHud(false);
    hint.hidden=banner.hidden=true;notice=0;avatar.visible=false;
    hud.hidden=false;title.textContent=games[id].name;help.textContent=games[id].controls;fieldInput.setAttribute('aria-label',title.textContent+' · '+help.textContent);
    fieldInput.focus({preventScroll:true});sync();
  }
  function continueGame(){
    if(mode==='cleared'){startLevel(level+1);return;}
    if(mode!=='result')return;
    dismissAward();pad.feel('confirm');clearInput();game=games[id].make();mode='play';age=time=0;fieldInput.focus({preventScroll:true});sync();
  }
  function exit(){
    if(mode==='walk'||mode==='leave'||mode==='film')return;
    dismissAward(!finished||pass.has(id));
    if(id==='rings'&&game.done&&level<best.length-1)level++;
    if(id==='rings')field.paint(id,game,time,false);
    pad.quiet();pad.feel('back');clearInput();field.capture();age=0;hud.hidden=true;
    if(firstExit(id)){
      try{
        film=crystallinFilm(E,id,zh);
        const current=film;
        film.ready.catch(error=>{if(film===current)endFilm(error);});
        mode='film';film.draw(0);return;
      }catch(error){endFilm(error);return;}
    }
    mode='leave';avatar.visible=true;
  }
  function endFilm(error){
    if(error)console.warn('Lens film unavailable',error);
    film?.dispose();film=null;mode='leave';avatar.visible=true;age=0;
  }
  hint.onclick=open;
  const left=['ArrowLeft','KeyA'],right=['ArrowRight','KeyD'];
  function key(e,down){
    if(menu.open||e.ctrlKey||e.altKey||e.metaKey)return;
    if(mode==='patrol')return;
    if(mode==='walk'){if(down&&!e.repeat&&e.code==='KeyE'&&!hint.hidden){e.preventDefault();open();}return;}
    if(mode==='film'){
      if(e.code==='Escape'&&down&&!e.repeat)film.leave();
      if(e.code!=='Tab'&&e.code!=='Enter'&&e.code!=='Space'){e.preventDefault();e.stopImmediatePropagation();}
      return;
    }
    if(e.code==='Escape'&&down){e.preventDefault();e.stopImmediatePropagation();exit();return;}
    if((mode==='cleared'||mode==='result')&&(e.code==='Space'||e.code==='Enter')&&!e.target.closest?.('button')){
      e.preventDefault();e.stopImmediatePropagation();if(down&&!e.repeat)continueGame();return;
    }
    if(mode!=='play')return;
    const digit=/^(?:Digit|Numpad)([1-4])$/.exec(e.code);
    if(id==='rings'&&e.code==='Space'&&pointer===null&&(!down||!e.target.closest?.('button'))){if(!e.repeat){if(down)game.press();else game.release();}}
    else if(id!=='lights'&&(left.includes(e.code)||right.includes(e.code))){if(down)keys.add(e.code);else keys.delete(e.code);}
    else if(id==='lights'&&digit){if(down&&!e.repeat)game.tap(Number(digit[1])-1);}
    else return;
    e.preventDefault();e.stopImmediatePropagation();
  }
  window.addEventListener('keydown',e=>key(e,true),true);window.addEventListener('keyup',e=>key(e,false),true);
  window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
  function aim(e,tap){
    const b=fieldInput.getBoundingClientRect(),nx=2*(e.clientX-b.left)/b.width-1,ny=1-2*(e.clientY-b.top)/b.height;
    if(id!=='lights')game.point(field.pointAt(id,nx,ny));
    else if(tap){const i=field.lampHit(nx,ny);if(i>=0)game.tap(i);}
  }
  fieldInput.onpointerdown=e=>{
    if(mode!=='play'||e.button!==0||pointer!==null||game.holding)return;
    e.preventDefault();fieldInput.focus();pointer=e.pointerId;fieldInput.setPointerCapture(pointer);
    aim(e,true);if(id==='rings')game.press();
  };
  fieldInput.onpointermove=e=>{if(mode==='play'&&(pointer===e.pointerId||e.pointerType==='mouse'&&id==='rings'))aim(e,false);};
  fieldInput.onpointerup=e=>{if(e.pointerId===pointer){pointer=null;if(mode==='play'&&id==='rings')game.release();}};
  fieldInput.onpointercancel=fieldInput.onlostpointercapture=e=>{if(e.pointerId===pointer)clearInput();};
  function draw(dt,available){
    if(document.hidden)return;
    club.fair.updateTide?.(dt);
    if(mode==='patrol'){
      patrol.draw(dt);
      if(!patrol.active){mode='walk';if(patrol.canChoose)games.immune.name=t('免疫巡航','Immune patrol');}
      return;
    }
    if(mode==='walk'){
      if(notice>0){notice=map.walking?notice-dt:0;if(notice<=0)banner.hidden=true;}
      near=available&&map.walking&&unlocked?nearest():null;
      if(near===lookout){banner.hidden=true;notice=0;}
      if(near&&hint.lastChild.textContent!==games[near.id].name)hint.lastChild.textContent=games[near.id].name;
      hint.hidden=!near;return;
    }
    if(!menu.open)age+=dt;const duration=reduced.matches?.12:.64;
    if(mode==='film'){
      // Hold the captured view during the circular cut. The original leave
      // path then blends from exactly this view to the free camera.
      field.frame(id,0,true,walkZoom);
      pad.cues(lensChapters[id].touch,age-dt,age);
      try{if(film.draw(age))endFilm();}catch(error){endFilm(error);}
      return;
    }
    field.frame(id,mode==='enter'||mode==='leave'?age/duration:1,mode==='leave',walkZoom);
    if(mode==='leave'){
      if(age>=duration){
        field.idle(id);mode='walk';scene.characters.enable();map.showWalkHud(true);
        if(finished){collect(id);award.hide(true);}
        finished=false;id=game=near=null;
      }return;
    }
    if(menu.open)return;
    if(mode==='enter'&&age>=duration)mode='play';
    if(mode==='cleared'&&age>=advanceTime)startLevel(level+1);
    if(mode==='play'){
      time+=dt;if(game.move)game.move(pad.enabled?pad.axes[0]:Number(right.some(k=>keys.has(k)))-Number(left.some(k=>keys.has(k))),dt);
      const {flash,caught,landing,charge}=game;
      game.update(dt);
      if(id==='rings'){
        if(game.holding&&Math.floor(game.charge*5)!==Math.floor(charge*5))pad.feel('tick',.44+.56*game.power());
        if(!landing&&game.landing)pad.feel(game.landing.peg?'cup':'bank',game.landing.peg?1:.5);
      }else if(id==='lights'){
        if(game.stage==='watch'&&game.flash>=0&&game.flash!==flash)pad.feel('lamp'+game.flash);
      }else if(caught!==game.caught){
        pad.feel(game.delta<0?'miss':game.delta===3?'check':'catch');
      }
      if(game.done){
        finished=true;
        if(id==='rings')best[level]=Math.min(best[level]??Infinity,game.throws);
        if(!game.landing)celebrate();
      }
    }
    if(mode==='cleared'||mode==='result'){
      pad.cues(victoryTouch,age-dt,age);
      award.draw(id,age,mode==='cleared',reduced.matches);
    }
    field.paint(id,game,time,mode==='play');sync();
  }
  function handlePad(){
    if(mode==='patrol'){patrol.handlePad();return;}
    if(mode==='film')return; // The shared skip button owns Circle.
    if(pad.hit('circle')){exit();return;}
    if(mode==='leave'||mode==='enter')return;
    if(id==='rings'&&pad.hit('triangle')){pad.feel('confirm');showLevels();return;}
    if(mode==='cleared'||mode==='result'){
      if(pad.hit('cross'))continueGame();
      else if(mode==='cleared'&&pad.hit('square'))startLevel(level);
      return;
    }
    if(mode!=='play')return;
    if(id==='rings'){
      if(pad.hit('square')){startLevel(level);return;}
      if(pad.hit('cross')&&!game.holding&&!game.flight&&!game.landing){game.press();pad.feel('tick');}
      if(pad.lifted('cross')&&!pad.held('cross')&&game.holding){game.release();pad.feel('throw',.55+.45*game.power());}
    }else if(id==='lights'){
      if(pad.hit('triangle')&&!repeat.hidden){pad.feel('confirm');repeat.click();return;}
      const index=['l1','l2','r2','r1'].findIndex(pad.hit);
      if(index!==-1&&game.stage==='answer'){
        game.tap(index);
        pad.feel(game.stage==='miss'?'miss':game.stage==='correct'?'check':'lamp'+index);
      }
    }
  }
  return {draw,discover,open,preview,handlePad,pause(){clearInput();patrol.pause();},get portraiting(){return mode==='patrol';},get active(){return mode!=='walk';}};
}
