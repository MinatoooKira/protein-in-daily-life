import {pad} from './dualsense.js';
import {usesChinese} from './language.js';
import {makeCover} from './title-model.js';
import {connectStartButton} from './title-key.js';
import {makeTitleTomori} from './title-tomori.js';
import {titleGallery} from './title-gallery.js';

const clamp=(t,lo=0,hi=1)=>Math.max(lo,Math.min(hi,t));
function ease(t){
  t=clamp(t);
  return t*t*(3-2*t);
}

// Unit step of an underdamped spring, starting at rest. Evaluate analytically
// so a skipped frame doesn't change the landing or its overshoot.
function settle(t){
  if(t<=0)return 0;
  if(t>=1.35)return 1;
  return 1-Math.exp(-7.3*t)*(Math.cos(8.7*t)+7.3/8.7*Math.sin(8.7*t));
}

function animateType(group,camera,dt,t,reveal,exit,pointer,still){
  const pos=group.position;
  const span=2*(camera.position.z-pos.z)*Math.tan(camera.fov*Math.PI/360);
  const px=(pointer.x*span*camera.aspect-pos.x)/group.scale.x;
  const py=(-pointer.y*span-pos.y)/group.scale.x;
  const sin=Math.sin(group.rotation.z),cos=Math.cos(group.rotation.z);
  for(const letter of group.children){
    const state=letter.userData;
    const {home,angle,top,scale,u}=state;
    const side=top?1:-1;
    const phase=u*6.2+(top?0:1.55);
    // Each line rolls in from its own side of the baseline. The lead
    // letters catch the light while the trailing ones are still turning.
    const arrival=still?1:settle(t-(top?.78:1.02)-.39*(u+.5));
    const retreat=still?reveal:ease((reveal-.17*Math.abs(u))/.89);
    const launch=still?0:ease((exit-.18*(u+.5))/.57);
    const fold=1-arrival*(1-retreat)*(1-launch);
    letter.visible=fold<.996;
    if(!letter.visible){state.hover=state.velocity=0;continue;}

    const dx=(px*cos+py*sin-home.x)/(scale*64);
    const dy=(py*cos-px*sin-home.y)/(scale*67);
    const target=pointer.active&&!still&&t>2&&exit===0&&reveal===0?
      Math.exp(-1.26*(dx*dx+dy*dy)):0;
    // Keep a little weight as the pointer crosses the edge of a letter.
    const k=state.hover-target,v=state.velocity;
    const decay=Math.exp(-10*dt),wave=Math.sin(14*dt)/14;
    state.hover=target+decay*(k*Math.cos(14*dt)+(v+10*k)*wave);
    state.velocity=decay*(v*Math.cos(14*dt)-(296*k+10*v)*wave);
    const hover=still?0:state.hover;
    const roll=still?0:Math.sin(1.86*t-phase);
    const bob=still?0:Math.sin(1.62*t+phase*.91);
    const tilt=still?0:Math.sin(1.13*t+phase*1.35);
    letter.position.set(home.x+u*3.1*fold,
      home.y+scale*(side*51*fold+2.6*bob+(top?9:-6)*hover),
      home.z+scale*(3.3*tilt+23*hover-18*fold));
    letter.rotation.set(-.128+.056*roll+side*1.24*fold-.21*hover,
      .18*u-.065+.046*tilt+u*.58*fold-.16*hover*clamp(dx,-1,1),
      angle+.017*bob-side*.135*fold+side*.088*hover);
    letter.scale.setScalar(scale*(1-fold+.032*hover));
  }
}

export async function dailyTitle({E,scene,noise,makeButton,play,market,atlas}){
  const bricks=[makeButton(),makeButton()];
  const {clock,aspect,chain,group,clearance}=await makeCover(E,scene,noise);
  const section=document.createElement('section');
  section.className='daily-title';
  section.setAttribute('aria-label','Protein in Daily Life');
  const zh=usesChinese();
  const icons=[
    '<rect x="1" y="5" width="22" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8"/><rect x="26" y="4" width="9" height="16" rx="4.5"/><path d="M30.5 5v4"/>',
    '<path d="M12 5Q6 1 4 9L2 17Q2 24 8 19L12 15H24L28 19Q34 24 34 17L32 9Q30 1 24 5Z"/><path d="M8 10h6m-3-3v6m13-3h.1m3-2h.1m0 4h.1m2-2h.1"/>'
  ];
  section.innerHTML='<h1>Protein in Daily Life</h1>';
  const buttons=icons.map((path,i)=>{
    const b=document.createElement('button');b.type='button';b.disabled=true;b.className='daily-start';b.lang=zh?'zh-CN':'en';
    const name=i?'DualSense':zh?'键鼠':'Keyboard & mouse';
    b.setAttribute('aria-label',(zh?'开始游戏 · ':'Begin · ')+name);
    b.innerHTML='<span class="daily-method"><svg viewBox="0 0 36 24" aria-hidden="true">'+path+'</svg>'+name+'</span>';
    section.append(b);return b;
  });
  const cue=document.createElement('span');cue.className='daily-confirm';cue.setAttribute('aria-hidden','true');
  cue.innerHTML='<b>×</b>'+(zh?'开始':'Begin');
  const status=document.createElement('div');status.className='daily-link';status.setAttribute('role','status');status.hidden=true;section.append(status);
  const [gallery,flock]=await Promise.all([
    titleGallery({E,scene,atlas,noise,market,section,chain}),
    makeTitleTomori(E,scene).catch(error=>console.warn('Title birds unavailable',error))
  ]);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer={x:0,y:0,active:false};
  let last=0,age=0,leaving,locked=false,shown=false;
  let x=0,y=0,drag=null,spin=0,turn=0,reveal=0,speed=0,tilt=0,pitch=0;
  await Promise.all(bricks.map(b=>b.ready));
  const entries=bricks.map((b,i)=>connectStartButton(b,buttons[i],scene.camera,reduced,()=>begin(i),i));
  let choice=1,waiting=false,pending=false,marked=-1;
  function begin(i){
    if(buttons[i].disabled||locked)return;
    if(i&&!pad.connected){waiting=true;status.hidden=false;return;}
    mark(-1);pad.choose(!!i);if(i)pad.feel('begin');locked=true;buttons.forEach(b=>b.disabled=true);status.hidden=true;bricks[i].click();
  }
  function mark(index){
    if(marked===index)return;
    marked=index;
    buttons.forEach((b,i)=>b.classList.toggle('pad-selected',i===index));
    if(index<0)cue.remove();else buttons[index].append(cue);
  }
  function titleInput(){
    if(!shown||locked)return;
    if(!pad.update()){
      pending=false;choice=1;mark(-1);
      if(waiting)status.textContent=zh?'请连接 DualSense，按 × 开始':'Connect DualSense and press ×';
      return;
    }
    if(waiting){waiting=false;status.hidden=true;}
    if(pad.direction==='left'||pad.direction==='right'){
      choice=Number(pad.direction==='right');pad.feel('tick',1,true);
      buttons[choice].focus({preventScroll:true});
    }
    // Keep an early tap through the brick animation. A single tap must
    // enter exactly once, even if the player already released the button.
    if(pad.hit('cross')||pad.hit('options'))pending=true;
    if(pad.hit('circle'))pending=false;
    if(buttons[choice].disabled)return;
    mark(choice);
    if(pending){
      pending=false;
      bricks[choice].touch({action:'touch_start'});
      begin(choice);
    }
  }
  function key(e){
    if(!['Enter','Space'].includes(e.code)||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    if(e.target!==document.body&&!buttons.includes(e.target)&&e.target!==document.documentElement)return;
    e.preventDefault();begin(Number(e.target===buttons[1]));
  }
  section.onpointermove=e=>{
    if(locked)return;
    if(drag?.id===e.pointerId){
      const size=Math.min(innerWidth,innerHeight);
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)>5)drag.active=true;
      const seconds=Math.max(.005,(e.timeStamp-drag.last)/1000);
      const next=drag.start+dx*4.85/size;
      speed+=(clamp((next-spin)/seconds,-6,6)-speed)*(1-Math.exp(-seconds*21));
      spin=next;
      tilt=clamp(drag.pitch+dy*1.72/size,-.46,.46);
      drag.last=e.timeStamp;
      return;
    }
    if(e.pointerType==='touch'||reduced.matches)return;
    pointer.active=true;pointer.x=e.clientX/innerWidth-.5;pointer.y=e.clientY/innerHeight-.5;
  };
  section.onpointerdown=e=>{
    if(locked||e.target.closest('button')||!e.isPrimary||e.button!==0)return;
    section.setPointerCapture(e.pointerId);
    speed=0;pointer.active=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.timeStamp,start:spin,pitch,active:false};
  };
  function release(e){
    if(drag?.id!==e.pointerId)return;
    speed=drag.active&&e.type!=='pointercancel'?speed*Math.exp(-.018*Math.max(0,e.timeStamp-drag.last)):0;
    drag=null;
  }
  section.onpointerup=section.onpointercancel=section.onlostpointercapture=release;
  function reset(){
    pointer.x=pointer.y=0;pointer.active=false;
  }
  function blur(){reset();drag=null;speed=0;last=0;pending=false;mark(-1);}
  section.onpointerleave=reset;

  function update(){
    const now=performance.now();
    const dt=last?Math.min(.1,(now-last)/1000):0;
    last=now;
    if(shown&&!document.hidden)age+=dt;
    const still=reduced.matches;
    const t=still?3:age;
    const exit=leaving===undefined?0:age-leaving;
    const follow=1-Math.exp(-dt*4.6);
    x+=(pointer.x-x)*follow;y+=(pointer.y-y)*follow;
    const orbit=!locked&&!drag&&pad.connected&&(pad.axes[2]||pad.axes[3]);
    if(orbit){
      speed=pad.axes[2]*3.1;spin+=speed*dt;
      tilt=clamp(tilt+pad.axes[3]*dt*1.35,-.46,.46);
    }else if(!drag){
      const friction=Math.exp(-dt*3.85);
      if(!still)spin+=speed*(1-friction)/3.85;
      speed*=friction;
      tilt*=Math.exp(-dt*2.7);
    }
    turn+=(spin-turn)*(still?1:1-Math.exp(-dt*19));
    pitch+=(tilt-pitch)*(still?1:1-Math.exp(-dt*12));
    const inspecting=!!(drag?.active||orbit);
    reveal=still?Number(inspecting):clamp(reveal+dt*(inspecting?2.45:-1.64));

    const ratio=scene.camera.aspect;
    const size=Math.min(.918,ratio*.879);
    const modelSize=Math.min(1,ratio*1.14);
    aspect.value=ratio;clock.value=t;

    const arrival=1-ease((t+.03)/1.96);
    const zoom=still?0:ease((exit-.12)/1.52);
    const lift=still?0:.78*Math.sin(t*.99-.8);
    const yaw=turn-gallery.proteinRotation+x*.43+3.03+.36*Math.sin(t*.41)+1.85*arrival+1.43*zoom;
    chain.rotation.set(.41+pitch+.108*Math.sin(t*.69)+y*.30,yaw,
      .10+.102*Math.sin(.63*t)+.18*arrival-.19*zoom,'ZXY');
    const scale=modelSize*(1.9-.94*arrival-.09*ease(reveal));
    chain.scale.setScalar(scale+.51*zoom*modelSize);
    const floor=clearance(chain,scale,scene.camera.position.z+32,Math.min(.267,ratio*.29));
    const center=5.3+lift-11*arrival;
    const height=.5*(center+floor+Math.hypot(center-floor,1.4));
    chain.position.set(modelSize*(-.6+1.6*Math.cos(.67*t)-4*x),height*(1-zoom),-32);

    gallery.update({dt,t,still,dragging:!!drag||!!orbit,reveal,exit,turn,pitch,x,y,ratio,locked});
    flock?.draw(t,still,x,y,reveal,exit);
    group.position.set(size*(2.5*x+.45*Math.sin(t*.93)),4+size*(.52*Math.sin(1.35*t)-1.4*y),30);
    group.scale.setScalar(size);
    group.rotation.set(-.05+y*.093,-.035+x*.158,.052+.014*Math.sin(t*.84));
    animateType(group,scene.camera,dt,t,reveal,exit,pointer,still);
    group.updateMatrixWorld(true);
    entries.forEach(entry=>entry.update(age,locked));
    titleInput();
  }

  scene.beforeRenderCbs.push(update);
  return {
    show(){
      last=performance.now();shown=true;
      window.addEventListener('blur',blur);
      window.addEventListener('keydown',key);
      document.body.append(section);
      pad.watch();entries.forEach(entry=>entry.show());
    },
    leave(){
      if(leaving!==undefined)return;
      leaving=age;locked=true;buttons.forEach(b=>b.disabled=true);entries.forEach(entry=>entry.leave());play('whoosh');
    },
    dispose(){
      window.removeEventListener('blur',blur);
      window.removeEventListener('keydown',key);
      flock?.dispose();entries.forEach(entry=>entry.dispose());
      section.remove();
    }
  };
}
