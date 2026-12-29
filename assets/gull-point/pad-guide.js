import {triggers} from '../trigger-link.js';
import {pad} from '../dualsense.js';
import {usesChinese} from '../language.js';

const key=(name,label)=>'<span class="pad-item"><b class="pad-key">'+name+'</b>'+label+'</span>';
const chinese=usesChinese();
const t=(cn,en)=>chinese?cn:en;
const line=(...items)=>items.map(([name,cn,en])=>key(name,t(cn,en))).join('');
const tag=(el,name)=>{if(el)el.dataset.pad=name;};
const get=s=>document.querySelector(s);
const selected='pad-picked';
export function selectPad(button){
  if(!button)return;
  get('.'+selected)?.classList.remove(selected);
  pad.feel('tick');button.classList.add(selected);button.focus({preventScroll:true});
  button.scrollIntoView({block:'nearest',inline:'nearest'});
}
function menu(dialog){
  const ring=dialog.matches('.ring-menu');
  const grid=dialog.querySelector(ring?'div':'.egg-choices');
  const items=grid&&!grid.hidden?[...grid.children]:[...dialog.querySelectorAll('.egg-thanks:not([hidden])')];
  if(!items.length)return;
  const dir=pad.direction;
  let current=items.indexOf(document.activeElement);
  if(pad.hit('circle')){
    pad.feel('back');if(ring||dialog.matches('.island-picture'))dialog.close();
    else dialog.querySelector('.day-okay,.egg-dismiss')?.click();
    return;
  }
  if(dir){
    const cols=grid&&!grid.hidden?getComputedStyle(grid).gridTemplateColumns.split(' ').length:1;
    const step={up:-cols,down:cols,left:-1,right:1}[dir];
    current=current<0?(step<0?items.length-1:0):(current+step+items.length)%items.length;
    selectPad(items[current]);
  }
  if(pad.hit('cross')){
    if(current<0&&items.length>1)selectPad(items[0]);
    else{pad.feel('confirm');items[Math.max(current,0)].click();}
  }
}

const diagram=`<svg class="pad-diagram" viewBox="0 0 124 64" aria-hidden="true" fill="#fff6e2" stroke="#304b49" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">
  <path fill="#d78a56" d="M17 13 22 4 41 2 45 12M107 13 102 4 83 2 79 12"/>
  <path fill="#385a56" d="M19 11 47 7 77 7 105 11 114 55 89 40 77 46 47 46 35 40 10 55Z"/>
  <path d="M48 8 27 7Q13 7 9 23L3 51Q2 65 15 58L32 39Q34 34 39 32ZM76 8 97 7Q111 7 115 23L121 51Q122 65 109 58L92 39Q90 34 85 32Z"/>
  <path fill="#9bccb4" d="M39 7 85 7 79 26 45 26Z"/>
  <path fill="#304b49" d="M24 15h5v5h5v5h-5v5h-5v-5h-5v-5h5Z"/>
  <g fill="#ffd47f"><circle cx="97" cy="16" r="2.6"/><circle cx="97" cy="29" r="2.6"/><circle cx="90" cy="22.5" r="2.6"/><circle cx="104" cy="22.5" r="2.6"/></g>
  <g fill="#273f40" stroke="#f8e6ba"><circle cx="47" cy="38" r="6"/><circle cx="77" cy="38" r="6"/><path d="M60 35h4"/></g>
</svg>`;
function handbook(){
  const book=document.createElement('dialog');book.className='pad-book';
  const sections=[
    [t('岛上漫步','Exploring'),[['L','行走','Move'],['R','视角','Look'],['L3','切换走 / 跑','Toggle run'],['□','跳跃','Jump'],['×','互动 / 吃喝','Use / eat / drink'],['△','任务','Tasks']]],
    [t('地图与对话','Map & dialogue'),[['R1','总览','Overview'],['✚','选择地点','Pick place'],['×','确认','Select'],['□','切换范围','Change view'],['R','转动星球','Orbit globe'],['○','返回 / 跳过','Back / skip']]],
    [t('迷你高尔夫','Mini golf'),[['L','瞄准 / 力度','Aim / power'],['✚','微调','Fine tune'],['×','击球 / 继续','Putt / next'],['L1 R1','选关','Stage'],['□','重开','Retry']]],
    [t('哑铃与卧推','Strength'),[['L2','左手','Left'],['R2','右手','Right'],['×','继续 / 再来一组','Resume / repeat']]],
    [t('渔港与海湾','Pier & cove'),[['L','瞄准 / 移鱼篓','Aim / move'],['×','按住蓄力，松开投圈','Hold & release'],['△','选关','Levels'],['□','重试','Retry']]],
    [t('免疫巡航','Immune patrol'),[['L','前后 / 横移','Fly / strafe'],['R','转动视角','Look'],['× □','上升 / 下降','Up / down'],['R2','发射抗体','Fire'],['L2','锁定离准星最近的敌人，横移绕飞','Lock nearest to reticle, strafe to orbit'],['R3','切换目标','Next target'],['L1 R1','切换细胞','Change cell'],['L3','加速','Boost'],['×','继续','Next']]],
    [t('灯塔信号','Beacon'),[['L1 L2','左两盏灯','Left lamps'],['R2 R1','右两盏灯','Right lamps'],['△','重播信号','Replay'],['×','再玩一局','Again']]]
  ];
  book.innerHTML='<header><strong>DualSense</strong>'+diagram+'<small></small></header><main>'+
    sections.map(([title,items],i)=>'<section><h3>'+title+'</h3>'+line(...items)+(i===3?'<p>'+t('慢压举起，慢松放下。过快要重做这一次。','Lift and lower slowly. Rushed reps must be repeated.')+'</p>':'')+'</section>').join('')+
    '</main><footer>'+line(['○','返回 / 离场','Back / leave'],['OPTIONS','收起指引','Close guide'])+'</footer>';
  const vibration=document.createElement('button');
  vibration.type='button';vibration.className='pad-vibration';
  function refresh(){
    const label=pad.vibration===1?t('标准','Standard'):pad.vibration?t('轻柔','Soft'):t('关闭','Off');
    vibration.innerHTML=key('□',t('震动 · ','Vibration · ')+label);
  }
  vibration.onclick=e=>{e.stopPropagation();pad.cycleVibration();refresh();};
  book.querySelector('footer').prepend(vibration);refresh();
  if(triggers.supported){
    const link=document.createElement('button');
    link.type='button';link.className='pad-vibration pad-trigger';
    book.querySelector('main section:nth-child(4)').append(link);
    function label(){
      link.textContent=triggers.ready?t('关闭自适应扳机','Disable adaptive triggers'):t('启用自适应扳机','Enable adaptive triggers');
      link.setAttribute('aria-pressed',String(triggers.ready));
      book.querySelector('small').textContent=triggers.ready?triggers.type:pad.link;
    }
    triggers.change=label;
    link.onclick=async event=>{
      event.stopPropagation();
      if(link.disabled)return;
      link.disabled=true;
      const active=triggers.ready;
      link.textContent=t('连接中…','Connecting…');
      try{
        if(active)await triggers.close();
        else await triggers.connect();
        label();
      }catch(err){
        label();
        if(err.name!=='NotFoundError')link.textContent=t('连接失败，点此重试','Could not connect · Retry');
      }finally{link.disabled=false;}
    };
    link.onkeydown=event=>event.stopPropagation();
    label();
  }
  book.onclick=()=>book.close();
  book.setAttribute('aria-label',t('DualSense 按键指引','DualSense controls'));
  document.body.append(book);return book;
}
export function gameControls(scene,map){
  const bar=document.createElement('aside');bar.className='pad-bar';bar.hidden=true;
  const reconnect=document.createElement('dialog');reconnect.className='pad-lost';
  reconnect.innerHTML='<strong>DualSense</strong><p></p>';
  reconnect.oncancel=e=>e.preventDefault();
  document.body.append(bar,reconnect);
  const book=handbook();
  const movement=running=>line(['L','移动','Move'],['R','视角','Look'],
    running?['L3','切回走路','Walk']:['L3','切换奔跑','Run'],['□','跳跃','Jump'],['OPTIONS','按键指引','Controls']);
  const walk=movement(false),run=movement(true);
  let running=false;
  const overview=line(['↕','选择地点','Place'],['×','查看','View'],['R','转动星球','Rotate planet'],['○','返回','Back']);
  let last='',setup=false;
  function show(id){
    if(last===id)return;
    last=id;bar.hidden=!id;
    bar.classList.toggle('running',id==='run');
    bar.innerHTML=id==='walk'?walk:id==='run'?run:id==='map'?overview:'';
  }
  function decorate(){
    for(const prompt of document.querySelectorAll('.egg-talk'))tag(prompt,'×');
    for(const [selector,name] of [
      ['.club-overview','R1'],['.club-scale','□'],['.day-toggle','△'],['.golf-exit','○'],['.golf-retry','□'],
      ['.golf-score button','×'],['.lift-exit','○'],['.lift-again','×'],['.lift-finish','○'],['.lift-resume','×'],
      ['.fair-again','×'],['.ring-menu>button','○']
    ])tag(get(selector),name);
    [...document.querySelectorAll('.fair-hud nav button')].forEach((b,i)=>tag(b,['△','△','□','○'][i]));
    get('.golf-keys').innerHTML=line(['L ↔','瞄准','Aim'],['L ↕','力度','Power'],['✚','微调','Fine tune'],['×','击球','Putt'],['L1 R1','选关','Stage']);
    for(const dialog of document.querySelectorAll('.egg-order,.ring-menu')){
      const foot=document.createElement('section');foot.className='pad-choices';
      foot.innerHTML=line(['✚','选择','Choose'],['×','确认','Confirm'],['○','返回','Back']);
      dialog.append(foot);
      dialog.addEventListener('close',()=>dialog.querySelector('.pad-picked')?.classList.remove(selected));
    }
    setup=true;
  }
  let lastPrompt=null;
  function dispatch(dt,putting,workout,fair){
    pad.walk=false;
    const connected=pad.update(),skip=get('.sam-skip:not([hidden])');
    if(!connected)running=false;
    if(skip){
      show('');tag(skip,'○');
      if(connected&&pad.hit('circle')){pad.quiet();pad.feel('back');skip.click();}
      return true;
    }
    if(!workout)return true;
    if(!setup)decorate();
    if(!pad.foreground()){
      workout.pause();fair.pause();return false;
    }
    if(!connected||reconnect.open||book.open||pad.hit('options')){
      workout.pause();fair.pause();show('');
      if(!connected){
        if(!reconnect.open||reconnect.dataset.valid==='yes'){
          reconnect.dataset.valid='no';
          reconnect.querySelector('p').textContent=t('手柄已断开。重新连接后按 × 继续。','Reconnect the controller and press × to continue.');
          if(!reconnect.open)reconnect.showModal();
        }
      }else if(reconnect.open){
        if(reconnect.dataset.valid!=='yes'){
          reconnect.dataset.valid='yes';
          reconnect.querySelector('p').textContent=t('已连接，按 × 继续。','Connected. Press × to continue.');
        }
        if(pad.hit('cross')){pad.feel('confirm');reconnect.close();}
      }else if(book.open){
        if(pad.hit('circle')||pad.hit('options')||pad.hit('cross')){pad.feel('back');book.close();}
        else if(pad.hit('square'))book.querySelector('.pad-vibration').click();
        else if(pad.direction)book.scrollTop+=['up','left'].includes(pad.direction)?-80:80;
      }else{
        book.querySelector('small').textContent=pad.link;
        pad.quiet();pad.feel('confirm');book.showModal();
      }
      return false;
    }
    const dialog=get('dialog[open]');
    if(dialog){show('');menu(dialog);return true;}
    if(workout.active||putting.active||fair.active){
      show('');
      (workout.active?workout:putting.active?putting:fair).handlePad();
    }else if(map.walking){
      const album=get('.day-postcard:not([hidden])');
      if(album&&get('.day-tasks:not([hidden])')&&pad.hit('square')){album.click();return;}
      const prompt=get('.egg-talk:not([hidden])');
      if(prompt&&prompt!==lastPrompt)pad.feel('tick');
      lastPrompt=prompt;
      if(pad.hit('l3')){running=!running;pad.feel(running?'confirm':'back');}
      show(prompt||get('.fair-discovery:not([hidden])')?'':running?'run':'walk');
      if(pad.hit('r1')||pad.hit('touch')){pad.feel('focus');map.toggle();}
      else if(pad.hit('triangle')||pad.hit('create')){pad.feel('tick');get('.day-toggle').click();}
      else if(pad.hit('cross')&&prompt){pad.feel('confirm');prompt.click();}
      else pad.walk=true;
    }else if(map.open){
      show('map');map.handlePad(dt);
    }else show('');
    return true;
  }
  return (dt,putting,workout,fair)=>{
    const active=dispatch(dt,putting,workout,fair);
    // Pause the selected pace in menus without sending a pair of shift
    // events every frame. Losing the controller resets the walk mode.
    scene.characters.mesh._controls._sprintPressed=pad.walk&&running;
    return active;
  };
}
