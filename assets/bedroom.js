import { morningRoom } from './bedroom-art.js';
import { createWakeMotion } from './wake-motion.js';

const smooth = (value,lo,hi) => {
  const u=Math.min(1,Math.max(0,(value-lo)/(hi-lo)));
  return u*u*(3-2*u);
};

export async function wakeAtHome(scene, engine, dialogue, wipe) {
  const {Group,Vector3,tween}=engine;
  const camera=scene.camera, avatar=scene.characters.mesh;
  const up=avatar._localObject.position.clone().normalize();
  const room=new Group();room.name='Morning bedroom';
  room.position.copy(avatar._localObject.position).addScaledVector(up,14);
  room.quaternion.setFromUnitVectors(new Vector3(0,1,0),up);
  scene.add(room);
  const art=await morningRoom(room,engine);
  const pose=new Group();room.add(pose);
  const updatePose=createWakeMotion(avatar,pose,engine);
  const state={wake:0,rise:0}, eye=new Vector3(),target=new Vector3();
  const sleep=avatar.material.uniforms.uSleepEye;
  const start=performance.now();
  function draw(){
    const time=(performance.now()-start)/1000;
    updatePose(state.wake,state.rise);
    sleep.value=1-smooth(state.wake,.12,.61);
    art.view.update(camera.aspect,time,.64*state.wake+.36*state.rise);
    const range=Math.max(1,.56/camera.aspect);
    target.set(-.43,.88+.11*state.rise,-.12);
    eye.set(.13+.05*state.wake,1.29+.05*state.rise,2.37*range+.16*state.rise);
    room.localToWorld(target);room.localToWorld(eye);
    camera.position.copy(eye);camera.up.copy(up);camera.lookAt(target);camera.updateMatrixWorld(true);
  }
  const waterVisible=scene.waterScene.visible;
  scene.waterScene.visible=false;
  scene.beforeRenderCbs.push(draw);draw();
  try {
    await engine.wait(.9);
    await tween(state,{to:{wake:1},duration:1.65,ease:'inOut1'});
    await dialogue();
    await tween(state,{to:{rise:1},duration:1.05,ease:'inOut1'});
    await tween(wipe,{to:{value:1},duration:.40});
  } finally {
    sleep.value=0;scene.waterScene.visible=waterVisible;
    scene.beforeRenderCbs.splice(scene.beforeRenderCbs.indexOf(draw),1);
    room.removeFromParent();art.dispose();
  }
}
