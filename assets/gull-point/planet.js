import {waterReaction,waterLimit} from './water-reaction.js';
import {addTomori} from './tomori.js';
import {gameControls} from './pad-guide.js';
import {pad} from '../dualsense.js';
import {createShakeStation} from './shake-station.js';
import {fairground} from './tide-island.js';
import {createTideFair} from './tide-fair.js';
import {newDay} from './day-progress.js';
import {dayChecklist} from './day-checklist.js';
import {modellingKit} from './model.js';
import {shoreline,paths,furnishings,rocks} from './landscape.js';
import {gym} from './gym.js';
import {createWorkout} from './workout.js';
import {golf} from './greens.js';
import {createGolfGame} from './golf-game.js';
import {breakfastStop,placeCook} from './breakfast-stop.js';
import {playSamIntro} from '../sam-intro.js';
import {buildHome} from './home.js';
import {createOverview} from './overview.js';
import {breakfastPlate} from './breakfast-plate.js';
import {createBreakfastOrder} from './breakfast-order.js';

export function buildGullPoint(E,material,cottage,market){
  const K=modellingKit(E,material);
  const doorstep=buildHome(K,cottage);
  K.part(K.root,new E.SphereGeometry(20.35,80,48),'marine');
  shoreline(K);rocks(K);const parkEntrance=furnishings(K);
  const training=gym(K);paths(K,training.approach);
  const breakfast=breakfastStop(K,market);
  const golfModels=golf(K);
  const {section,...fair}=fairground(K,cottage);
  const island=K.finish([...golfModels.moving,...training.weights,breakfastPlate(K),breakfast.stockEgg,...training.station.moving],section);
  training.weights=island.pivots.slice(golfModels.moving.length,golfModels.moving.length+2);
  const propStart=golfModels.moving.length+training.weights.length;
  breakfast.plate=island.pivots[propStart];breakfast.plate.visible=false;
  breakfast.stockEgg=island.pivots[propStart+1];
  training.station=training.station.bind(island.pivots.slice(propStart+2),island.group,training.frame);
  return {...island,atlas:material.uniforms.tColors.value,fair,greens:golfModels.bind(island),crowns:K.crowns,doorstep,breakfast,parkEntrance,training};
}

export async function enterGullPoint(scene,E,wipe,fromTitle){
  const club=scene.gullPoint,avatar=scene.characters.mesh,local=avatar._localObject,camera=scene.camera;
  scene.add(club.group);
  const player=addTomori(scene,E);
  const cook=placeCook(scene,E.npc,club.breakfast);
  scene.waterScene.visible=true;avatar.visible=true;avatar.interactingElement=null;
  scene.characters.unlockCamera();scene.characters.disable();avatar.setControlMode('manual');
  const params=new URLSearchParams(location.search);
  const fairPreview=params.get('scene')==='fair';
  // Direct fair links skip the title's input picker. Choose before creating
  // the guide and venue prompts, which read the mode at construction time.
  if(fairPreview&&params.get('input')==='dualsense')pad.choose(true);
  const selected=params.get('venue');
  const patrolPreview=fairPreview&&selected==='immune';
  const reviewVenue=patrolPreview?{front:club.fair.photo.front,base:club.fair.photo.position(0,0,0)}:fairPreview&&club.fair.stations.find(s=>s.id===selected),phys=avatar._collisionPhysics;
  if(reviewVenue){club.openBoardwalk(phys);club.district.visible=true;club.district.updateMatrixWorld(true);}
  const spawn=(reviewVenue?reviewVenue.front:fairPreview?club.fair.bridgeStart:club.doorstep).clone(),up=spawn.clone().normalize();
  // Use the porch floor from the same geometry as walking and camera occlusion.
  phys._rayCaster.set(spawn.clone().addScaledVector(up,4),up.clone().negate());
  const ground=phys._rayCaster.intersectObject(phys._collider)[0];
  if(ground)spawn.copy(ground.point);
  spawn.addScaledVector(up,.018);
  // Face the first bend in the signed trail as Sam steps off the porch.
  const forward=(reviewVenue?reviewVenue.base.clone():fairPreview?club.fair.landing.clone():club.point(-2.15,-13.34,1.2)).sub(spawn);forward.addScaledVector(up,-forward.dot(up)).normalize();
  const right=up.clone().cross(forward).normalize(),basis=new E.Matrix4().makeBasis(right,up,forward);
  // The wall is immediately behind Sam. Start the follow camera on the open
  // seaward side of the landing while Sam faces along the path.
  const back=forward.clone().negate(),coastView=club.point(-1.3,-18,1.0).sub(spawn);
  coastView.addScaledVector(up,-coastView.dot(up)).normalize();
  const porchAngle=fairPreview?0:Math.atan2(up.dot(back.clone().cross(coastView)),back.dot(coastView));
  let onPorch=true;
  function frameDoor(){
    camera._sphericalTarget.theta=camera._spherical.theta=local.rotationHorizontal+porchAngle;
    camera._disableAutomaticCentering=true;onPorch=true;
  }
  function returnToDoor(){
    phys._snap(spawn.toArray(),0,up.toArray(),true);
    local.quaternion.setFromRotationMatrix(basis);
    if(camera._followedMesh===avatar)frameDoor();
  }
  returnToDoor();
  avatar._initialPosition.copy(spawn);avatar._initialUp.copy(up);avatar._initialRotation=0;
  camera.near=.12;camera.far=320;camera.zoom=1;camera.overwriteAmount=0;
  camera._cameraCollisions=true;camera.touchAmount=1;camera.updateProjectionMatrix();
  camera.follow({mesh:avatar,relativeCameraPosition:new E.Vector3(0,2.05,4.35),relativeCameraOffset:new E.Vector3(-.37,0,.22)});
  camera.setOffset([-.37,0,.22]);frameDoor();
  try{scene.tomori=await player;}
  catch(error){console.warn('Tomori is unavailable, keeping the base avatar',error);}
  const map=createOverview(scene,E,fromTitle),joystick=avatar._controls._circles;
  let last=performance.now(),introducing=fromTitle,order,putting,workout,checklist,shake,fair;
  const dispatch=pad.enabled?gameControls(scene,map):null;
  const water=waterReaction(scene,E,map,wipe,returnToDoor);
  const day=newDay({afterExercise:fairPreview});
  // The follow camera is recomputed by the engine before every draw, even
  // with movement disabled. Preserve the course view while input is paused.
  const frozen=dispatch?{eye:camera.position.clone(),up:camera.up.clone(),q:camera.quaternion.clone(),zoom:camera.zoom}:null;
  document.addEventListener('visibilitychange',()=>{
    last=performance.now();day.walk(false,0);
  });
  function draw(){
    const now=performance.now(),elapsed=(now-last)/1000,dt=Math.min(.08,elapsed);last=now;
    if(!water.active&&local.position.length()<waterLimit&&!introducing&&map.walking){
      water.begin(now);
    }
    if(water.draw(now)){
      if(dispatch){pad.walk=false;pad.update();avatar._controls._sprintPressed=false;}
      day.walk(false,0);joystick.visible=false;
      return;
    }
    if(dispatch&&!dispatch(dt,putting,workout,fair)){
      day.walk(false,0);
      camera.position.copy(frozen.eye);camera.up.copy(frozen.up);camera.quaternion.copy(frozen.q);
      camera.zoom=frozen.zoom;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      return;
    }
    club.greens[1].rotor.rotateZ(-dt*(putting?.millRate??.36));
    if(onPorch&&local.position.distanceToSquared(spawn)>2.25){onPorch=false;camera._disableAutomaticCentering=false;}
    map.draw();
    if(!workout?.active)putting?.draw(dt);
    workout?.draw(dt);
    const sport=putting?.active||workout?.active;
    if(!sport)order?.draw(dt,putting?.nearby||workout?.nearby);
    shake?.draw(dt);
    fair?.draw(dt,!introducing&&!sport&&!order?.active&&!shake?.occupied);
    checklist?.draw(sport||fair?.active,elapsed);
    if(!fair?.portraiting)scene.tomori?.draw(dt);
    if(frozen){
      frozen.eye.copy(camera.position);frozen.up.copy(camera.up);frozen.q.copy(camera.quaternion);frozen.zoom=camera.zoom;
    }
    joystick.visible=!introducing&&!order?.active&&!sport&&!fair?.active&&map.walking;
  }
  scene.beforeRenderCbs.push(draw);draw();
  if(fairPreview){
    await E.wait(1.75);introducing=false;
  }else if(fromTitle){
    await playSamIntro(scene,E,up,forward);
    introducing=false;
  }else{
    await E.tween(wipe,{to:{value:0},duration:.65});await E.wait(.72);
    await map.enterWalk();
  }
  await cook.ready;
  scene.characters.enable();map.enable();
  order=createBreakfastOrder(scene,E,cook,map,()=>checklist.ate(),fairPreview);
  fair=createTideFair(scene,E,map,(id,pass,mark)=>checklist.explored(id,pass,mark),picture=>checklist.portrait(picture));
  function drank(){if(checklist.drank())return fair.discover(!!reviewVenue);}
  shake=createShakeStation(scene,E,map,drank,fairPreview);
  checklist=dayChecklist(scene,map,day,order,shake);
  putting=createGolfGame(scene,E,map,()=>!fair.active&&!order.active&&!workout.active&&!shake.occupied,checklist.allowSport,day.putt);
  workout=createWorkout(scene,E,map,()=>!fair.active&&!order.active&&!putting.active&&!shake.occupied&&!shake.blocksBench,checklist.allowSport,day.finishSet);
  if(fairPreview)drank();
  if(patrolPreview)fair.preview(params.get('part'),['2','3'].includes(params.get('level'))?Number(params.get('level'))-1:0);
  else if(reviewVenue){fair.draw(0,true);fair.open();}
}
