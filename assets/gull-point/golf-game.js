import {pad} from '../dualsense.js';
import {usesChinese} from '../language.js';
import {designs,rounds,courseLevel} from './golf-courses.js';
import {ballAt,ballRadius,bridgeSurface,gateCenter,greenY,stepSeconds,strike,tickBall} from './putting.js';
import {golfHud} from './golf-hud.js';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const storageKey='pelago.putting.best.v1';
function readCard(current){
  let saved;
  try{saved=JSON.parse(localStorage.getItem(storageKey));}catch{}
  return rounds.map((course,i)=>course.levels.map((_,j)=>{
    const value=saved?.[i]?.[j],best=current?.[i]?.[j]||0;
    return Number.isSafeInteger(value)&&value>0&&(!best||value<best)?value:best;
  }));
}
// Draw covered fragments after the mill has written its depth, then let the
// original mesh draw its exposed fragments with the normal terrain material.
function windmillMarkers(E,green){
  function dashedInk(tint,dashes,contour){
    return new E.ShaderMaterial({
      depthFunc:E.GreaterDepth,depthWrite:false,uniforms:{tint:{value:tint},dashes:{value:dashes}},
      vertexShader:`varying vec2 radial;varying float edge;
        void main(){
          ${contour}
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`layout(location=1) out highp vec4 gInfo;
        varying vec2 radial;varying float edge;
        uniform vec3 tint;uniform float dashes;
        void main(){
          if(edge<=0.)discard;
          float turns=atan(radial.y,radial.x)/6.2831853;
          if(fract(turns*dashes+.28)>.56)discard;
          gl_FragColor=vec4(tint,.5);
          // Mark the ink as foreground for the outline pass. Its faint border
          // leaves the gaps readable even where a sail already has a dark edge.
          gInfo=vec4(1.,0.,0.,.35);
        }`
    });
  }
  function overlay(mesh,material,order){
    const marker=new E.Mesh(mesh.geometry,material);
    marker.renderOrder=order;
    mesh.renderOrder=order+1;
    mesh.add(marker);
    return marker;
  }
  // Only the flat brass band contributes to the hidden checkpoint outline.
  const gold=dashedInk(new E.Vector3(1,.68,.12),10,`
    radial=position.xz;
    edge=normal.y>.99 && position.y<${greenY+.03} ? 1. : -1.;`);
  for(const variant of green.variants){
    for(const ring of variant.rings)overlay(ring,gold,100);
  }
  // Measure the angle around the ball as seen by the camera. Only its rim
  // survives the mask, while its real sphere depth clips each dash at the sails.
  const white=dashedInk(new E.Vector3(.99,.98,.87),4,`
    vec3 face=normalize(normalMatrix*normal);
    vec3 toEye=normalize(-(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz);
    vec3 right=normalize(cross(vec3(0.,1.,0.),toEye));
    radial=vec2(dot(face,right),dot(face,cross(toEye,right)));
    edge=.80-dot(face,toEye);`);
  const ball=overlay(green.ball,white,102);
  ball.visible=false;
  return ball;
}
export function createGolfGame(scene,E,map,available,allowSport,onStrike){
  const zh=usesChinese(),language=zh?0:1,t=(cn,en)=>zh?cn:en;
  const ui=golfHud(zh,selectStage),greens=scene.gullPoint.greens,camera=scene.camera,avatar=scene.characters.mesh;
  const V=()=>new E.Vector3(),local=avatar._localObject,ctx=ui.canvas.getContext('2d');
  let records=readCard();
  const keys=new Set();
  const windmillBallMarker=windmillMarkers(E,greens[1]);
  const toGreen=greens.map(g=>g.frame.matrixWorld.clone().invert());
  const eye=V(),look=V(),up=V(),point=V(),ray=V(),a=V(),b=V(),world=V(),screen=V();
  const inv=new E.Matrix4(),viewBasis=new E.Matrix4(),rotation=new E.Quaternion();
  const entryEye=V(),entryUp=V(),entryRot=new E.Quaternion();
  let mode='walk',near=-1,course,index,g,variant,stage,ball,strokes=0,angle=0,power=.53;
  let clock=0,age=0,accumulator=0,drag=null,lastLie,noticeUntil=0,walkZoom=1,leaveZoom=1,sinkFrom,hitPower,pulled;
  let framedAspect=0,framedZoom=1;
  let pendingPutt=false;
  function message(text,duration=1.5){ui.notice.textContent=text;noticeUntil=clock+duration;}
  function nextSpot(){return stage.marks[ball.marks]||designs[course].cup;}
  function clearInput(){keys.clear();pendingPutt=false;if(drag&&ui.canvas.hasPointerCapture(drag.id))ui.canvas.releasePointerCapture(drag.id);drag=null;}
  function introView(){
    entryEye.copy(camera.position);entryUp.copy(camera.up);entryRot.copy(camera.quaternion);walkZoom=camera.zoom;
  }
  function modelsOff(){
    if(!g)return;
    for(const v of g.variants)for(const m of [v.trim,v.shutter,...v.rings])if(m)m.visible=false;
    g.putter.visible=g.lid.visible=false;
    windmillBallMarker.visible=false;
  }
  function setStage(n,entering=false){
    if(!entering)pad.feel('confirm');
    clearInput();modelsOff();index=n;stage=courseLevel(course,index);variant=g.variants[index];
    for(const m of [variant.trim,variant.shutter])if(m)m.visible=true;
    g.tee.position.set(stage.tee[0],0,stage.tee[1]);
    ball=ballAt(stage.tee);strokes=0;power=.53;angle=nextSpot()[1]<ball.z?Math.PI:0;
    age=clock=accumulator=noticeUntil=0;mode=entering?'enter':'setup';
    g.ball.visible=true;g.ball.scale.setScalar(1);ui.stage(rounds[course].name[language],stage,index,records[course]);
    ui.strokes(strokes);ui.power(power);ui.root.hidden=false;ui.canvas.focus({preventScroll:true});
  }
  function selectStage(n){
    if(n!==index||mode==='score')setStage(n);
    else ui.canvas.focus({preventScroll:true});
  }
  function start(){
    if(mode!=='walk'||near<0||!available()||!map.walking||!allowSport())return;
    course=near;framedAspect=0;g=greens[course];inv.copy(toGreen[course]);
    introView();ui.prompt.hidden=true;map.showWalkHud(false);scene.characters.disable();avatar.visible=false;
    records=readCard(records);
    const pending=records[course].findIndex(v=>v===0);setStage(pending<0?0:pending,true);E.play('click2');
  }
  function exit(){
    if(mode==='walk'||mode==='leave')return;
    entryEye.copy(camera.position);entryUp.copy(camera.up);entryRot.copy(camera.quaternion);leaveZoom=camera.zoom;
    pad.feel('back');clearInput();modelsOff();age=0;mode='leave';ui.root.hidden=true;avatar.visible=true;
    const tee=designs[course].tee;g.tee.position.set(tee[0],0,tee[1]);g.ball.position.set(tee[0],.168+ballRadius,tee[1]);g.ball.scale.setScalar(1);g.ball.visible=true;
  }
  function advance(){
    if(mode!=='score')return;
    if(index+1<rounds[course].levels.length)setStage(index+1);else exit();
  }
  function shoot(fromDrag=false){
    if(mode!=='aim')return;
    keys.clear();lastLie=[ball.x,ball.z,ball.marks];hitPower=power;pulled=fromDrag;
    strokes++;ui.strokes(strokes);mode='swing';age=0;ui.notice.textContent='';
  }
  ui.prompt.onclick=start;ui.exit.onclick=exit;ui.retry.onclick=()=>setStage(index);ui.next.onclick=advance;
  function keydown(e){
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    if(mode==='walk'){
      if(e.code==='KeyE'&&!e.repeat&&!ui.prompt.hidden){e.preventDefault();start();}
      return;
    }
    if(mode==='leave')return;
    if(e.code==='Escape'){e.preventDefault();exit();return;}
    if(e.code==='KeyR'&&!e.repeat){e.preventDefault();setStage(index);return;}
    if(mode==='score')return;
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','Space'].includes(e.code))return;
    // Keep standard keyboard activation when a player has tabbed to a HUD button.
    if(e.code==='Space'&&e.target.closest?.('button'))return;
    e.preventDefault();
    if(e.code==='Space'&&mode==='setup'&&!e.repeat)pendingPutt=true;
    if(mode!=='aim'||drag)return;
    if(e.code==='Space'){if(!e.repeat)shoot();}else keys.add(e.code);
  }
  window.addEventListener('keydown',keydown);
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',clearInput);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
  function onGreen(e,out){
    const rect=ui.canvas.getBoundingClientRect();
    const x=2*(e.clientX-rect.left)/rect.width-1,y=1-2*(e.clientY-rect.top)/rect.height;
    point.copy(camera.position).applyMatrix4(inv);
    ray.set(x,y,.5).unproject(camera).applyMatrix4(inv).sub(point);
    if(Math.abs(ray.y)<.0001)return false;
    out.copy(point).addScaledVector(ray,(greenY-point.y)/ray.y);return true;
  }
  ui.canvas.onpointerdown=e=>{
    if(mode!=='aim'||drag||e.button!==0||!onGreen(e,a))return;
    ui.canvas.focus({preventScroll:true});
    ui.canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:a.x,z:a.z,oldPower:power,oldAngle:angle,length:0};
    keys.clear();e.preventDefault();
  };
  function pull(e){
    if(!drag||e.pointerId!==drag.id||!onGreen(e,b))return;
    const dx=drag.x-b.x,dz=drag.z-b.z;drag.length=Math.hypot(dx,dz);
    if(drag.length>.035){angle=Math.atan2(dx,dz);power=clamp(drag.length/1.42,.015,1);}
    ui.power(power);
  }
  ui.canvas.onpointermove=pull;
  ui.canvas.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    pull(e);const d=drag;drag=null;
    if(ui.canvas.hasPointerCapture(e.pointerId))ui.canvas.releasePointerCapture(e.pointerId);
    if(d.length>.055)shoot(true);else{power=d.oldPower;angle=d.oldAngle;ui.power(power);}
  };
  ui.canvas.onpointercancel=ui.canvas.onlostpointercapture=e=>{
    if(drag&&drag.id===e.pointerId){power=drag.oldPower;angle=drag.oldAngle;drag=null;ui.power(power);}
  };
  function aimKeys(dt){
    const lastPower=power;
    const held=(a,b)=>Number(keys.has(a)||keys.has(b));
    if(pad.enabled){
      const fine=(a,b)=>.22*(Number(pad.held(a))-Number(pad.held(b)));
      angle+=dt*1.05*(-pad.axes[0]+fine('left','right'));
      power+=dt*.45*(-pad.axes[1]+fine('up','down'));
    }
    angle+=dt*1.05*(held('KeyA','ArrowLeft')-held('KeyD','ArrowRight'));
    power=clamp(power+dt*.45*(held('KeyW','ArrowUp')-held('KeyS','ArrowDown')),.015,1);ui.power(power);
    if(Math.floor(power*10)!==Math.floor(lastPower*10))pad.feel('tick',.5+.5*power);
  }
  function restoreLie(){
    [ball.x,ball.z,ball.marks]=lastLie;ball.vx=ball.vz=0;g.ball.visible=true;g.ball.scale.setScalar(1);
    mode='aim';age=0;ball.event='';
  }
  function step(){
    clock+=stepSeconds;
    if(mode!=='roll')return;
    tickBall(ball,designs[course],stage,clock);
    if(ball.event==='mark'){
      pad.feel('check');E.play('rune1');message(ball.marks===stage.marks.length?t('旗杯已开启','Cup open'):t('金环已点亮','Ring collected'));
    }else if(ball.event==='water'){
      pad.feel('splash');strokes++;ui.strokes(strokes);mode='water';age=0;E.play('footsteps-water');
      message(t('落水 +1 · 回到上一杆','Splash +1 · back to your lie'),1.8);return;
    }else if(ball.event==='cup'){
      records=readCard(records);
      records[course][index]=Math.min(records[course][index]||strokes,strokes);
      try{localStorage.setItem(storageKey,JSON.stringify(records));}catch{}
      pad.feel('cup');mode='sink';age=0;sinkFrom=[ball.x,ball.z];E.play('quest-complete');return;
    }else if(ball.event==='bank'&&Math.hypot(ball.vx,ball.vz)>.8){
      pad.feel('bank',Math.min(1,.32+Math.hypot(ball.vx,ball.vz)*.12));E.play('click3');
    }
    if(!ball.rolling){mode='aim';age=0;}
  }
  function cameraView(){
    const mat=g.frame.matrixWorld;
    const mill=course===1;
    eye.set(mill?(camera.aspect<.8?1.28:4.0):.34,mill?7.9:6.42,mill?-2.9:-3.64).applyMatrix4(mat);
    look.set(0,.12,mill?0:-.32).applyMatrix4(mat);up.set(0,1,0).transformDirection(mat);
    rotation.setFromRotationMatrix(viewBasis.lookAt(eye,look,up));
    if(framedAspect!==camera.aspect){
      // Measure the real silhouette in camera space; the diagonal windmill
      // green and the top of its sails both have to fit on a narrow screen.
      const narrow=camera.aspect<.8,layout=designs[course],[x,z]=layout.cup;
      const landmarks=layout.outline.map(([i,j])=>[i,greenY,j]);
      landmarks.push([x+.48,1.48,z],[-.82,.90,-2.62]);
      if(mill)landmarks.push([0,3.14,.99],[-1.29,1.84,.99],[1.29,1.84,.99]);
      camera.position.copy(eye);camera.quaternion.copy(rotation);camera.zoom=1;
      camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
      framedZoom=eye.distanceTo(look)*Math.tan(camera.fov*Math.PI/360)/(mill?3.38:3.20);
      for(const p of landmarks){
        screen.fromArray(p).applyMatrix4(mat).project(camera);
        const vertical=screen.y>0?(narrow?.61:.91):(narrow?.75:.92);
        framedZoom=Math.min(framedZoom,.91/Math.max(.001,Math.abs(screen.x)),vertical/Math.max(.001,Math.abs(screen.y)));
      }
      framedAspect=camera.aspect;
    }
    const zoom=framedZoom;
    if(mode==='leave'){
      const f=smooth(age/.50);
      camera.position.lerpVectors(entryEye,camera.basePosition,f);
      rotation.setFromRotationMatrix(viewBasis.lookAt(camera.basePosition,camera.baseTarget,camera.baseUp));
      camera.quaternion.slerpQuaternions(entryRot,rotation,f);camera.up.lerpVectors(entryUp,camera.baseUp,f).normalize();camera.zoom=leaveZoom+(walkZoom-leaveZoom)*f;
    }else{
      const f=mode==='enter'?smooth(age/.60):1;
      camera.position.lerpVectors(entryEye,eye,f);camera.quaternion.slerpQuaternions(entryRot,rotation,f);
      camera.up.lerpVectors(entryUp,up,f).normalize();camera.zoom=walkZoom+(zoom-walkZoom)*f;
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  function height(x,z){return stage.bridge?bridgeSurface(x,z)[0]:greenY;}
  function project(x,y,z){
    screen.set(x,y,z).applyMatrix4(g.frame.matrixWorld).project(camera);
    return [(screen.x+1)*ui.canvas.clientWidth*.5,(1-screen.y)*ui.canvas.clientHeight*.5];
  }
  function guide(){
    const c=ui.canvas,w=c.clientWidth,h=c.clientHeight,ratio=Math.min(2,devicePixelRatio);
    if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);}
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    if(['enter','leave','sink','water','score'].includes(mode))return;
    const target=stage.marks[ball.marks];
    if(target){
      const [x,z]=target,[cx,cy]=project(x,height(x,z)+.065,z);
      ctx.beginPath();ctx.moveTo(cx-5,cy-12);ctx.lineTo(cx+5,cy-12);ctx.lineTo(cx,cy-6);ctx.closePath();ctx.fillStyle='#ffd072';ctx.fill();ctx.strokeStyle='#526456';ctx.lineWidth=1.4;ctx.stroke();
    }
    if(mode!=='aim')return;
    const dx=Math.sin(angle),dz=Math.cos(angle);
    for(let i=1;i<=7;i++){
      const length=.10+i*(.070+.110*power),x=ball.x+dx*length,z=ball.z+dz*length;
      const [px,py]=project(x,height(x,z)+.04,z);ctx.beginPath();ctx.arc(px,py,i===7?3.5:2.1,0,Math.PI*2);
      ctx.fillStyle=i===7?'#ffd073':'#fbf3d9';ctx.fill();ctx.strokeStyle='#43574a';ctx.lineWidth=1;ctx.stroke();
    }
  }
  function ballView(){
    const y=height(ball.x,ball.z),drop=mode==='sink'?smooth(age/.4):0;
    const cup=designs[course].cup;
    const x=drop?sinkFrom[0]+(cup[0]-sinkFrom[0])*drop:ball.x,z=drop?sinkFrom[1]+(cup[1]-sinkFrom[1])*drop:ball.z;
    g.ball.position.set(x,y+ballRadius+.002-drop*.13,z);
    g.ball.scale.setScalar(mode==='water'?1-smooth(age/.35):1-drop*.45);
    if(stage.mill)windmillBallMarker.visible=g.ball.visible&&g.ball.position.y+ballRadius*g.ball.scale.y>greenY;
    const following=mode==='roll'&&age<.15;
    g.putter.visible=mode==='aim'||mode==='swing'||following;
    if(g.putter.visible){
      let offset=.035;
      if(drag?.length>.035)offset+=power*.20;
      if(mode==='swing'){
        const back=pulled?1:smooth(age/.13),swing=smooth((age-(pulled?0:.13))/.18);
        offset+=hitPower*.20*back-(hitPower*.20+.035)*swing;
      }
      if(following)offset=-.13*smooth(age/.15);
      const [x,z]=following?lastLie:[ball.x,ball.z];
      g.putter.position.set(x-Math.sin(angle)*offset,height(x,z),z-Math.cos(angle)*offset);
      g.putter.rotation.y=angle;
    }
    variant.rings.forEach((m,i)=>m.visible=i===ball.marks);
    g.lid.visible=ball.marks<stage.marks.length;
    if(variant.shutter)variant.shutter.position.x=gateCenter(stage.gate,clock);
    if(variant.trim)variant.trim.position.y=mode==='setup'?-.30*(1-smooth(age/.4)):0;
  }
  function draw(dt){
    if(mode==='walk'){
      let closest=-1,best=2.05**2;
      if(map.walking&&available())toGreen.forEach((matrix,i)=>{
        world.copy(local.position).applyMatrix4(matrix);
        const dz=world.z-clamp(world.z,-2.05,2.05);
        const d=world.x**2+(world.y-greenY)**2+dz**2;
        if(d<best){closest=i;best=d;}
      });
      if(closest!==near){near=closest;ui.prompt.hidden=near<0;if(near>=0)ui.approach(rounds[near].name[language]);}
      return;
    }
    if(document.hidden)return;
    age+=dt;cameraView();
    if(mode==='leave'){
      if(age>=.50){mode='walk';near=-1;scene.characters.enable();map.showWalkHud(true);}return;
    }
    if((mode==='enter'&&age>=.60)||(mode==='setup'&&age>=.42)){
      mode='aim';age=0;
      if(pendingPutt){pendingPutt=false;shoot();}
    }
    if(mode==='aim')aimKeys(dt);
    if(mode==='swing'&&age>=(pulled?.18:.31)){strike(ball,angle,hitPower);pad.feel('putt',.38+.62*hitPower);onStrike();mode='roll';age=0;E.play('click2');}
    accumulator+=dt;
    while(accumulator>=stepSeconds){accumulator-=stepSeconds;step();}
    if(mode==='water'&&age>=.7)restoreLie();
    if(mode==='sink'&&age>=.65){
      mode='score';g.ball.visible=false;ui.score(rounds[course].name[language],stage,index,strokes,records[course]);
    }
    if(noticeUntil&&clock>noticeUntil){ui.notice.textContent='';noticeUntil=0;}
    ballView();guide();
  }
  function handlePad(){
    if(mode==='leave')return;
    if(pad.hit('circle')){exit();return;}
    if(pad.hit('square')){setStage(index);return;}
    if(pad.hit('l1')||pad.hit('r1')){
      const next=index+(pad.hit('r1')?1:-1);
      if(next>=0&&next<records[course].length&&(next===0||records[course][next-1]))selectStage(next);
    }else if(pad.hit('cross')){
      if(mode==='score')advance();
      else if(mode==='setup')pendingPutt=true;
      else if(!drag)shoot();
    }
  }
  return {draw,handlePad,get nearby(){return near>=0;},get active(){return mode!=='walk';},get millRate(){return course===1&&mode!=='walk'&&stage?.gate?stage.gate.rate*.5:.36;}};
}
