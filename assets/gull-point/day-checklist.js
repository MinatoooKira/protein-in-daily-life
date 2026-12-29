import {pad} from '../dualsense.js';
import {usesChinese,playerName} from '../language.js';
import {activityGoal} from './day-progress.js';

export function dayChecklist(scene,map,day,order,station){
  const zh=usesChinese(),t=(cn,en)=>zh?cn:en;
  const hud=document.createElement('aside');hud.className='day-hud';hud.lang=zh?'zh':'en';
  hud.innerHTML=`<button type="button" class="day-toggle" aria-controls="day-tasks" aria-expanded="false">CheckList</button>
    <ul id="day-tasks" class="day-tasks" hidden></ul>`;
  const toggle=hud.firstElementChild,list=hud.lastElementChild;
  const labels=[t('吃点东西','Eat something'),t('做些运动','Get some exercise'),t('喝一些蛋白粉冲剂','Drink a protein shake'),t('探索世界','Explore the world'),t('去灯塔合影','Lighthouse portrait')];
  for(const label of labels){
    const row=document.createElement('li');
    row.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="3" width="15" height="15" rx="2"/><path pathLength="1" d="m4.5 9.6 4 4.1 9-11"/></svg><span></span>';
    row.lastChild.textContent=label;list.append(row);
  }
  const [breakfast,exercise,shake,explore,portrait]=list.children;portrait.hidden=true;
  const stamps=document.createElement('li');stamps.className='island-stamps';stamps.hidden=true;
  const badges={};
  for(const [id,label] of [['rings',t('套圈','Rings')],['lights',t('灯塔','Beacon')],['shells',t('接贝','Shells')]]){
    const stamp=document.createElement('b');stamp.textContent=label;badges[id]=stamp;stamps.append(stamp);
  }
  explore.after(stamps);
  const album=document.createElement('button');album.type='button';album.hidden=true;album.className='day-postcard';
  album.textContent=t('查看合影','View photo');if(pad.enabled)album.dataset.pad='□';
  portrait.after(album);
  const photo=document.createElement('dialog');photo.className='island-picture';
  photo.innerHTML='<img alt=""><button class="egg-thanks" type="button"></button>';
  photo.firstChild.alt=t('海风群岛的合影','Our Tide Isles snapshot');
  photo.lastChild.textContent=t('收起照片','Close photo');if(pad.enabled)photo.lastChild.dataset.pad='×';
  document.body.append(photo);
  album.onclick=()=>{scene.characters.disable();map.showWalkHud(false);photo.showModal();};
  photo.lastChild.onclick=()=>photo.close();
  photo.onclose=()=>{scene.characters.enable();map.showWalkHud(true);};
  shake.hidden=day.phase!=='finished';explore.hidden=true;
  if(day.phase==='finished')for(const row of [breakfast,exercise]){
    row.classList.add('checked');row.setAttribute('aria-label',row.textContent+t('，已完成',', completed'));
  }
  const meter=document.createElement('div');meter.className='day-meter';meter.hidden=true;
  const meterName=t('今日运动','Daily activity');
  meter.lang=hud.lang;
  meter.innerHTML=`<svg class="day-shoe" aria-hidden="true" viewBox="0 0 44 40">
    <path fill="#467a6e" stroke="#344b49" stroke-width="1.7" d="M4 6 33 3l8 8-2 23-29 3-7-7z"/>
    <g stroke="#2e4644" stroke-width="1.5" stroke-linejoin="round" transform="rotate(-12 22 22)">
      <path fill="#f9ebcc" d="M9 13l4 1q2 5 6 4l3-4 5 8 6 2q3 1 3 5l-1 2-25-1-2-3z"/>
      <path fill="#eab358" d="M9 26q7 1 13 1l14 1-1 4-25-1-2-2z"/>
      <path fill="none" stroke-linecap="round" d="m21 19 4-1m-2 4 4-1"/>
    </g><path class="day-meter-check" pathLength="1" d="m11 20 7 7 15-16"/></svg><div class="day-gauge"><span>${meterName}</span>
    <div role="progressbar" aria-label="${meterName}" aria-valuemin="0" aria-valuemax="${activityGoal}"><i></i></div></div>`;
  const track=meter.querySelector('[role=progressbar]'),fill=track.firstChild;

  const dialog=document.createElement('dialog');dialog.className='egg-order day-dialog';dialog.lang=hud.lang;
  dialog.setAttribute('aria-labelledby','day-speaker');dialog.setAttribute('aria-describedby','day-line');
  dialog.innerHTML='<div class="egg-dialog-head"><span id="day-speaker"></span></div><p id="day-line" tabindex="-1" autofocus></p><button class="egg-thanks day-okay" type="button"></button> <button class="egg-thanks day-eat" type="button" hidden></button>';
  dialog.querySelector('#day-speaker').textContent=playerName;
  const line=dialog.querySelector('p'),okay=dialog.querySelector('.day-okay'),eat=dialog.querySelector('.day-eat');
  okay.textContent=t('好','OK');eat.textContent=t('吃掉煎鸡蛋','Eat the fried egg');
  document.body.append(hud,meter,dialog);

  function expand(open){list.hidden=!open;toggle.setAttribute('aria-expanded',String(open));}
  toggle.onclick=()=>expand(list.hidden);
  function check(row){
    pad.feel('check');
    hud.hidden=false;expand(true);row.classList.add('checked');
    row.setAttribute('aria-label',row.textContent+t('，已完成',', completed'));
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    row.querySelector('path').animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:380,easing:'ease-out'});
    row.querySelector('span').animate([{backgroundSize:'0% 2px'},{backgroundSize:'0% 2px',offset:.4},{backgroundSize:'100% 2px'}],{duration:700,easing:'ease-out'});
  }
  function speak(message,canEat=false){
    scene.characters.disable();map.showWalkHud(false);
    line.textContent=message;eat.hidden=!canEat;dialog.showModal();line.focus({preventScroll:true});
  }
  function close(){
    if(!dialog.open)return;
    dialog.close();if(station.endReveal())return;
    scene.characters.enable();map.showWalkHud(true);
  }
  okay.onclick=close;dialog.oncancel=e=>{e.preventDefault();close();};
  eat.onclick=()=>{close();order.eat();};
  let lastPoints=-1;
  function finishMeter(){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fillTime=reduced?0:320,drawTime=reduced?0:420;
    pad.feel('unlock');
    const goalMet=t('运动达标','Goal met');
    meter.querySelector('.day-gauge span').textContent=goalMet;
    const shoe=meter.querySelector('.day-shoe g').animate([{opacity:1},{opacity:0}],{
      delay:fillTime,duration:reduced?0:110,fill:'forwards'
    });
    const tick=meter.querySelector('.day-meter-check').animate([
      {strokeDashoffset:1,opacity:1},{strokeDashoffset:0,opacity:1}
    ],{delay:fillTime,duration:drawTime,easing:'ease-out',fill:'forwards'});
    const fade=meter.animate([{opacity:1},{opacity:0}],{
      delay:fillTime+drawTime+1000,duration:reduced?0:280,easing:'ease-in',fill:'forwards'
    });
    function syncVisibility(){
      for(const effect of [shoe,tick,fade]){
        if(effect.playState==='finished')continue;
        if(document.hidden)effect.pause();else effect.play();
      }
    }
    document.addEventListener('visibilitychange',syncVisibility);
    if(document.hidden)syncVisibility();
    fade.onfinish=()=>{
      meter.hidden=true;
      document.removeEventListener('visibilitychange',syncVisibility);
    };
  }
  function showMeter(){
    if(day.points===lastPoints)return;
    meter.hidden=false;
    lastPoints=day.points;fill.style.transform='scaleX('+lastPoints/activityGoal+')';
    track.setAttribute('aria-valuenow',String(lastPoints));
    track.setAttribute('aria-valuetext',lastPoints===0?t('刚开始','Just started'):lastPoints===activityGoal?t('已达标','Goal met'):t('进行中','In progress'));
    if(lastPoints===activityGoal)finishMeter();
  }
  return {
    allowSport(){
      if(dialog.open||!map.walking)return false;
      if(day.phase!=='breakfast')return true;
      pad.feel('miss',.6);
      speak(t('肚子好饿……我想先吃点东西，再来运动。','My stomach’s rumbling. I’d like to eat something before I exercise.'),order.carrying);
      return false;
    },
    drank(){
      if(day.phase!=='finished')return false;
      day.drink();check(shake);explore.hidden=stamps.hidden=false;
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        explore.animate([{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{delay:400,duration:350,fill:'backwards'});
      return true;
    },
    explored(id,pass,mark){
      if(day.phase!=='drank')return;
      expand(true);badges[id].classList.add('earned');
      badges[id].prepend(mark);badges[id].setAttribute('aria-label',badges[id].textContent+t('徽章已获得',' badge earned'));
      if(pass.ready){day.explore();check(explore);portrait.hidden=false;}
    },
    portrait(picture){
      if(!album.hidden)return;
      check(portrait);photo.firstChild.src=picture;album.hidden=false;
    },
    ate(){
      day.eat();check(breakfast);showMeter();
    },
    draw(inSport,elapsed){
      const free=map.walking&&!order.active&&!inSport&&!dialog.open;
      const mesh=scene.characters.mesh;
      if(day.phase==='exercise'){
        const moving=free&&!document.hidden&&mesh._controls._enabled&&mesh._collisionPhysics._isMoving&&mesh._localObject.velocityHorizontal>.001;
        day.walk(moving&&elapsed<.5,elapsed);
      }
      // A capped meter may finish filling during play. The story waits for the
      // free camera, including the blend back from golf and the gym exit wipe.
      const meal=order.satisfied;
      hud.hidden=!map.discovering&&!free&&!meal&&!(dialog.open&&day.phase==='finished');
      if(day.phase==='exercise'||day.phase==='report')showMeter();
      if(day.phase==='report'&&meter.hidden&&free&&!document.hidden){
        day.report();check(exercise);shake.hidden=false;
        station.reveal();
        speak(t('今天的运动达标了！卧推椅后面有个饮水台，我想去冲杯蛋白饮。','That’s my exercise for today! I’ll mix a shake at the water dispenser behind the bench.'));
      }
    }
  };
}
