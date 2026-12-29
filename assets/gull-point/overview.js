import {selectPad} from './pad-guide.js';
import {pad} from '../dualsense.js';
import {usesChinese,playerName} from '../language.js';
// The index and its pins share the same destinations and world-space landmarks.
export function createOverview(scene,E,fromTitle){
  const club=scene.gullPoint,camera=scene.camera,sky=scene.getObjectByName('sky');
  const zh=usesChinese();
  const text=(en,cn)=>zh?cn:en;
  const area={eye:club.point(7,-9,44),look:club.point(0,-5.5,.4),aspect:1.05};
  const globe={eye:club.point(7,-9,62),look:new E.Vector3(),aspect:.92};
  const chef=new E.Vector3().fromArray(club.breakfast.position);
  const raised=(p,h)=>p.clone().setLength(p.length()+h);
  const places=[
    {label:[text(`${playerName}’s home`,`${playerName} 的家`)],pin:raised(club.doorstep,1.10),color:'#e29d85',
      eye:club.point(5.7,-16.3,7.4),look:club.point(-4.6,-14.5,2.55),aspect:1.02},
    {label:zh?['EGG STOP','早餐车']:['EGG STOP'],pin:raised(chef,1.76),color:'#f6cc73',
      eye:club.point(.4,-11.2,7.8),look:raised(chef,.48),aspect:1.13},
    {label:zh?['运动公园']:['Gull Point','Athletic Club'],pin:club.parkEntrance,color:'#abc5a3',
      eye:club.point(7,-2.7,24),look:club.point(0,5.2,.42),aspect:1.43}
  ];
  const state={overview:fromTitle?0:1,mix:1};
  let current=area,previous=area,open=false,busy=true,dirty=true;
  let width=0,height=0;

  const ui=document.createElement('section');ui.className='club-explore';ui.hidden=true;
  ui.setAttribute('aria-label',text('World camera','视角'));
  ui.innerHTML='<button class="club-scale" type="button" hidden></button> <button class="club-overview" type="button">Overview</button><span role="status"></span>';
  const [scale,overview]=ui.querySelectorAll('button'),hint=ui.querySelector('span');
  overview.setAttribute('aria-expanded','false');overview.setAttribute('aria-controls','place-index');
  const walkHint=matchMedia('(pointer:coarse)').matches?text('Left thumb to walk · Drag to look','左手移动 · 拖动视角'):text('WASD to walk · Drag to look','WASD 移动 · 拖动视角');
  hint.textContent=walkHint;
  const index=document.createElement('nav');index.className='place-index';index.id='place-index';index.hidden=true;
  const heading=text('Places','地点索引');index.setAttribute('aria-label',heading);
  index.innerHTML='<h2></h2><div class="place-list"></div>';index.firstChild.textContent=heading;
  const list=index.lastChild,pins=document.createElement('div');pins.className='place-pins';pins.hidden=true;
  const orbit=document.createElement('div');orbit.className='planet-orbit';orbit.hidden=true;orbit.tabIndex=0;
  orbit.setAttribute('role','group');orbit.setAttribute('aria-label',text('Rotate the planet by dragging or using the arrow keys','拖动或按方向键转动星球'));
  document.body.append(orbit,pins,index,ui);
  function addPlace(place,i){
    const row=document.createElement('button');row.type='button';row.className='place-row';
    row.innerHTML='<span class="place-number" aria-hidden="true"></span><span></span>';
    const name=place.label.join(' ');row.firstChild.textContent=i+1;
    for(const part of place.label){
      const word=document.createElement('span');word.className='place-name-part';word.textContent=part;
      if(row.lastChild.childNodes.length)row.lastChild.append(' ');
      row.lastChild.append(word);
    }
    row.style.setProperty('--place-color',place.color);list.append(row);
    const pin=document.createElement('div');pin.className='place-pin';
    pin.innerHTML='<i aria-hidden="true"></i><button type="button"><span></span></button>';
    const button=pin.lastChild;button.firstChild.textContent=i+1;
    button.setAttribute('aria-label',name);button.title=name;
    pin.style.setProperty('--place-color',place.color);pins.append(pin);
    row.onclick=button.onclick=()=>changeView(place);
    Object.assign(place,{row,marker:pin,stem:pin.firstChild,button});
  }

  places.forEach(addPlace);
  const homeDir=globe.eye.clone().normalize();
  const north=area.look.clone().normalize();north.addScaledVector(homeDir,-north.dot(homeDir)).normalize();
  const east=north.clone().cross(homeDir).normalize(),horizontal=new E.Vector3();
  const globeRadius=globe.eye.length(),globeUp=new E.Vector3();
  const angles={yaw:0,pitch:0};let drag=null,suppressClick=null;
  function rotate(dx,dy){
    const gain=3.5/Math.min(innerWidth,innerHeight);
    const yaw=angles.yaw-dx*gain;
    angles.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    angles.pitch=Math.max(-1.49,Math.min(1.49,angles.pitch+dy*gain));dirty=true;
  }
  function startDrag(e){
    if(current!==globe||busy||drag||e.button!==0)return;
    const element=e.target.closest('button')||orbit;
    suppressClick=null;drag={id:e.pointerId,element,x:e.clientX,y:e.clientY,moved:false};
    element.setPointerCapture(e.pointerId);
    if(element===orbit)e.preventDefault();
  }
  function moveDrag(e){
    if(!drag||e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<4)return;
    drag.moved=true;orbit.classList.add('dragging');
    rotate(dx,dy);drag.x=e.clientX;drag.y=e.clientY;
  }
  function endDrag(e){
    if(!drag||(e&&drag.id!==e.pointerId))return;
    const {id,element,moved}=drag;drag=null;
    if(moved&&element!==orbit)suppressClick=element;
    if(element.hasPointerCapture(id))element.releasePointerCapture(id);
    orbit.classList.remove('dragging');
  }
  for(const layer of [orbit,pins]){
    layer.onpointerdown=startDrag;layer.onpointermove=moveDrag;
    layer.onpointerup=layer.onpointercancel=layer.onlostpointercapture=endDrag;
  }
  pins.addEventListener('click',e=>{
    if(e.detail&&suppressClick?.contains(e.target)){e.preventDefault();e.stopPropagation();}
    suppressClick=null;
  },true);
  orbit.onkeydown=e=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!delta||busy)return;
    e.preventDefault();const step=.052*Math.min(innerWidth,innerHeight);rotate(delta[0]*step,delta[1]*step);
  };

  const pinPoint=new E.Vector3(),toCamera=new E.Vector3();
  // Fan nearby badges apart on the globe. The end of each leader stays on
  // its own landmark even when the player rotates two sites into alignment.
  const offsets=[[-22,-35],[28,24],[-28,20],[24,-38],[-48,-4],[48,0],[0,46],[0,-51]];
  function positionPins(){
    const used=[index.getBoundingClientRect(),ui.getBoundingClientRect()];
    for(const [i,place] of places.entries()){
      const p=pinPoint.copy(place.pin).project(camera),x=(p.x+1)*width/2,y=(1-p.y)*height/2;
      const hidden=p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1||
        (current===globe&&toCamera.subVectors(camera.position,place.pin).dot(place.pin)<=0);
      place.marker.hidden=hidden;if(hidden)continue;
      let bx,by;
      for(let j=0;j<offsets.length;j++){
        const [dx,dy]=offsets[(i+j)%offsets.length];
        bx=Math.max(22,Math.min(width-22,x+dx));by=Math.max(22,Math.min(height-22,y+dy));
        if(!used.some(r=>bx+22>r.left&&bx-22<r.right&&by+22>r.top&&by-22<r.bottom))break;
      }
      used.push({left:bx-22,right:bx+22,top:by-22,bottom:by+22});
      const dx=bx-x,dy=by-y;
      place.marker.style.transform='translate('+x+'px,'+y+'px)';
      place.stem.style.width=Math.hypot(dx,dy)+'px';place.stem.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
      place.button.style.left=dx+'px';place.button.style.top=dy+'px';
    }
  }
  const eye=new E.Vector3(),basis=new E.Matrix4();
  const startRot=new E.Quaternion(),endRot=new E.Quaternion(),mapRot=new E.Quaternion();
  const walkEye=new E.Vector3(),walkRot=new E.Quaternion();let returning=false;
  function rememberWalk(){
    walkEye.copy(camera.position);walkRot.copy(camera.quaternion);returning=false;
  }
  rememberWalk();
  function viewRotation(place,out){
    const up=place===globe?globeUp:(place.up||place.look);
    return out.setFromRotationMatrix(basis.lookAt(place.eye,place.look,up));
  }
  const radialA=new E.Vector3(),radialB=new E.Vector3(),arc=new E.Quaternion(),identity=new E.Quaternion();
  function aboveSurface(out,a,b,t){
    const ra=a.length(),rb=b.length();
    if(ra<15||rb<15||radialA.copy(a).normalize().dot(radialB.copy(b).normalize())>.78)return out.lerpVectors(a,b,t);
    arc.setFromUnitVectors(radialA,radialB).slerp(identity,1-t);
    return out.copy(radialA).applyQuaternion(arc).multiplyScalar(ra+(rb-ra)*t);
  }
  function draw(){
    const t=state.overview,m=state.mix;
    const globeAmount=(previous===globe?1-m:0)+(current===globe?m:0);
    const skyRoom=Math.max(0,(previous.eye.length()*(1-m)+current.eye.length()*m-56)/45);
    sky.scale.setScalar(1+t*Math.max(skyRoom,2*globeAmount));
    const aspect=previous.aspect+(current.aspect-previous.aspect)*m;
    const zoom=1+(Math.min(1,camera.aspect/aspect)-1)*t;
    if(Math.abs(camera.zoom-zoom)>.0001){camera.zoom=zoom;camera.updateProjectionMatrix();}
    if(t<=0)return;
    horizontal.copy(homeDir).multiplyScalar(Math.cos(angles.yaw)).addScaledVector(east,Math.sin(angles.yaw));
    globe.eye.copy(horizontal).multiplyScalar(Math.cos(angles.pitch)).addScaledVector(north,Math.sin(angles.pitch)).multiplyScalar(globeRadius);
    globeUp.copy(north).multiplyScalar(Math.cos(angles.pitch)).addScaledVector(horizontal,-Math.sin(angles.pitch));
    aboveSurface(eye,previous.eye,current.eye,m);
    viewRotation(previous,startRot);viewRotation(current,endRot);
    mapRot.slerpQuaternions(startRot,endRot,m);
    if(returning){
      walkEye.copy(camera.basePosition);
      walkRot.setFromRotationMatrix(basis.lookAt(walkEye,camera.baseTarget,camera.baseUp));
    }
    aboveSurface(camera.position,walkEye,eye,t);
    camera.quaternion.slerpQuaternions(walkRot,mapRot,t);
    camera.up.set(0,1,0).applyQuaternion(camera.quaternion);
    camera.updateMatrixWorld(true);
    if(!pins.hidden&&(dirty||width!==innerWidth||height!==innerHeight)){
      width=innerWidth;height=innerHeight;positionPins();dirty=false;
    }
  }
  function sync(){
    const global=current===globe;
    index.hidden=!open;scale.hidden=!open;pins.classList.toggle('on-globe',global);
    pins.hidden=!open||busy||(!global&&current!==area);
    orbit.hidden=!open||busy||!global;
    overview.disabled=busy;scale.disabled=busy;overview.setAttribute('aria-expanded',String(open));
    overview.textContent=open?text('Back to walk','返回行走'):'Overview';
    scale.textContent=current===area?text('Whole planet','完整星球'):text('Area overview','区域总览');
    if(open){
      hint.hidden=!global;hint.textContent=text('Drag to rotate','拖动星球');
    }else hint.hidden=true;
    for(const place of places){
      place.row.disabled=busy;place.row.setAttribute('aria-pressed',String(current===place));
    }
    dirty=true;
  }
  // Return along the surface before descending from a view of the far side.
  async function faceCoast(){
    endDrag();
    if(current!==globe||Math.abs(angles.yaw)+Math.abs(angles.pitch)<.001)return;
    await E.tween(angles,{to:{yaw:0,pitch:0},duration:.62,ease:'inOut1'});
  }
  async function changeView(next){
    if(busy||!open||next===current)return;
    const focused=document.activeElement,clickedPin=pins.contains(focused),keys=focused?.matches(':focus-visible');
    busy=true;sync();await faceCoast();
    previous=current;current=next;state.mix=0;sync();
    await E.tween(state,{to:{mix:1},duration:next===globe||previous===globe?1.03:.82,ease:'inOut1'});
    previous=current;busy=false;sync();
    if(clickedPin||keys){
      const control=next.row||(next===globe?orbit:scale);control.focus({preventScroll:true});
    }
  }
  scale.onclick=()=>changeView(current===area?globe:area);
  overview.onclick=async()=>{
    if(busy)return;
    const keys=overview.matches(':focus-visible');
    busy=true;const entering=!open;
    if(entering){rememberWalk();scene.characters.disable();}else returning=true;
    open=false;sync();
    await faceCoast();
    await E.tween(state,{to:{overview:entering?1:0},duration:.85,ease:'inOut1'});
    open=entering;busy=false;
    if(!entering){current=previous=area;scene.characters.enable();}
    sync();if(keys)(entering?places[0].row:overview).focus({preventScroll:true});
  };
  let discovering=false;
  async function discoverFair(rise,immediate=false){
    if(discovering||places.length>3)return;
    const fair=club.fair,place={label:[text('Tide Isles','海风群岛')],pin:raised(fair.landing,1.15),color:'#eaa47e',
      eye:fair.eye,look:fair.look,aspect:1.68};
    const names={rings:text('Harbour Pier','渔港码头'),lights:text('Beacon Ridge','灯塔山脊'),shells:text('Shell Cove','贝壳湾')};
    for(const entry of [place,...fair.stations.map(s=>({label:[names[s.id]],pin:raised(s.base,1.3),
      eye:new E.Vector3(2.4,6.1,8.5).applyMatrix4(s.matrix),look:raised(s.base,.4),aspect:1.24,color:'#cdd3aa'})),{...fair.grove,label:[text('Pine Cape','松林岬')],aspect:1.55,color:'#8ecdc2'}]){
      addPlace(entry,places.length);places.push(entry);
    }
    const mid=club.parkEntrance.clone().normalize().add(fair.centre.clone().normalize()).normalize();
    // For a straight-down view, screen north must lie in the tangent plane.
    area.up=club.parkEntrance.clone().addScaledVector(mid,-club.parkEntrance.dot(mid)).normalize();
    area.eye.copy(mid).multiplyScalar(75);area.look.copy(mid).multiplyScalar(18);area.aspect=1.42;
    if(immediate){sync();return;}
    rememberWalk();discovering=true;busy=true;ui.hidden=true;scene.characters.disable();
    previous=current=place;state.mix=1;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    try{
      await E.tween(state,{to:{overview:1},duration:reduced?.18:.85,ease:'inOut1'});
      await rise(reduced);await E.wait(reduced?.65:1.35);
      returning=true;
      await E.tween(state,{to:{overview:0},duration:reduced?.18:.86,ease:'inOut1'});
    }finally{
      state.overview=0;previous=current=area;discovering=false;busy=false;
      scene.characters.enable();ui.hidden=false;sync();
    }
  }
  let cursor=-1;
  function handlePad(dt){
    if(busy)return;
    if(pad.hit('circle')||pad.hit('r1')||pad.hit('touch')){pad.feel('back');overview.click();return;}
    if(pad.hit('square')){pad.feel('focus');scale.click();return;}
    if(pad.direction){
      const step=['left','up'].includes(pad.direction)?-1:1;
      cursor=cursor<0&&step<0?places.length-1:(cursor+step+places.length)%places.length;
      selectPad(places[cursor].row);
    }
    if(pad.hit('cross')){pad.feel('confirm');cursor=Math.max(0,cursor);selectPad(places[cursor].row);changeView(places[cursor]);}
    if(current===globe&&!busy&&(pad.axes[2]||pad.axes[3])){
      const speed=.45*Math.min(innerWidth,innerHeight)*dt;rotate(-pad.axes[2]*speed,pad.axes[3]*speed);
    }
  }
  return {
    toggle:()=>overview.click(),get open(){return open;},handlePad,
    draw,state,discoverFair,get discovering(){return discovering;},
    get walking(){return !busy&&!open&&!ui.hidden;},
    showWalkHud(visible){ui.hidden=!visible;},
    enterWalk(){returning=true;return E.tween(state,{to:{overview:0},duration:2.65,ease:'inOut1'});},
    enable(){
      busy=false;sync();ui.hidden=false;hint.textContent=walkHint;hint.hidden=false;
      setTimeout(()=>{if(!open)hint.hidden=true;},6500);
    }
  };
}
