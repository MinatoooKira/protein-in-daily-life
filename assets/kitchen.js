import { breakfastSpatula } from './spatula.js';
import { crackingEgg } from './cracking-egg.js';
import { fryingPan,panSize } from './frying-pan.js';
import { homeProps } from './home-props.js';
import { loadArtwork,framedView,workSurface } from './illustrated-set.js';
import { friedEgg } from './fried-egg.js';
import { cookingHUD } from './cooking-hud.js';

const clamp=x=>Math.min(1,Math.max(0,x));
function ease(value,start,end){const t=clamp((value-start)/(end-start));return t*t*(3-2*t);}
const mix=(a,b,t)=>a+(b-a)*t;

export async function cookBreakfast(scene,engine,say,wipe){
  const {Group,Vector3,tween}=engine;
  const room=new Group();room.name='Breakfast kitchen';
  const avatar=scene.characters.mesh,up=avatar._localObject.position.clone().normalize();
  room.position.copy(avatar._localObject.position).addScaledVector(up,14);
  room.quaternion.setFromUnitVectors(new Vector3(0,1,0),up);
  scene.add(room);scene.waterScene.visible=false;avatar.visible=false;
  const [galley,stove,plate,controls]=await Promise.all([
    ...['galley','stove-top','breakfast-plate'].map(name=>loadArtwork(engine,name)),
    cookingHUD(scene.mainController.uiScene.scene2D,engine)
  ]);
  const establishing=framedView(room,engine,galley);
  const {prop}=homeProps(room,engine);
  const origin=new Vector3(),floorY=panSize.floorHeight;
  const counter=workSurface(room,engine,origin,stove,plate,galley);
  const pan=fryingPan(room,engine,origin),egg=friedEgg(room,engine);
  const shadow=pan.getObjectByName('Skillet body').material.uniforms.contact.value;
  const cracking=crackingEgg(engine,prop,origin,floorY);
  const spatula=breakfastSpatula(room,engine,prop);
  const camera=scene.camera,baseZoom=camera.zoom,eye=new Vector3(),target=new Vector3();
  camera.near=.012;camera.updateProjectionMatrix();
  const state={stage:'arrival',crack:0,flip:0,remove:0,serve:0,inspect:0,push:0,insert:1,side:0,heat:false,time:0,browned:0};
  let finish=null,last=performance.now(),lastCrack=0;
  const play=cue=>engine.play('breakfast-'+cue);
  const stopSizzle=()=>engine.stop('breakfast-sizzle');
  const refresh=()=>controls.refresh(state.stage,egg.uniforms.burn.value>.12);
  function end(result){
    if(!finish)return;
    const resolve=finish;finish=null;state.stage=result;state.heat=false;controls.hide();stopSizzle();resolve(result);
  }
  controls.flip.onclick=async()=>{
    if(state.stage!=='ready')return;
    state.stage='flipping';refresh();play('turner');
    await tween(state,{to:{flip:1},duration:1.2,ease:'linear'});
    state.stage='turned';state.browned=egg.uniforms.burn.value;state.side=1;state.time=0;refresh();
  };
  controls.off.onclick=()=>{
    if(!finish||state.stage==='flipping')return;
    engine.play('click3');end(state.stage==='turned'?'cooked':'early');
  };
  function draw(){
    const now=performance.now(),time=now/1000,dt=Math.min(.1,(now-last)/1000);last=now;
    const wide=state.stage==='arrival',shellShot=state.stage==='crack',plated=state.stage==='plate';
    establishing.mesh.visible=wide;counter.mesh.visible=!wide;pan.visible=!wide&&!plated;
    establishing.update(camera.aspect,time,state.push);
    if(state.heat&&!document.hidden&&state.stage!=='flipping'){
      state.time+=dt;
      if(state.side===0){
        egg.uniforms.set.value=clamp(state.time/6);
        if(state.stage==='raw'&&state.time>=6){state.stage='ready';refresh();}
      }
      const limit=state.side?9:20;
      const oldWarning=egg.uniforms.burn.value>.12;
      egg.uniforms.burn.value=Math.max(state.browned,clamp((state.time-limit)/3));
      if(oldWarning!==(egg.uniforms.burn.value>.12))refresh();
      if(state.time>=limit+3)end('burnt');
    }
    const shell=cracking(state.crack,shellShot);
    if(shellShot){
      for(const [beat,sound] of [[.22,'tap'],[.405,'crack'],[.689,'landing']])
        if(lastCrack<beat&&state.crack>=beat)play(sound);
      lastCrack=state.crack;
    }
    egg.uniforms.time.value=time;egg.group.visible=!wide&&state.crack>0&&state.remove<1;
    egg.white.visible=shell.pool>.001;egg.white.scale.set(shell.pool,1,shell.pool);
    const turn=ease(state.flip,.30,.74),arc=Math.sin(Math.PI*turn);
    const lift=ease(state.flip,.20,.34)*(1-ease(state.flip,.67,.82));
    const clearing=state.stage==='clearing',serving=state.stage==='serving',flipping=state.stage==='flipping';
    const scoop = clearing ? state.remove : state.serve;
    const travel=ease(scoop,.49,.96);
    // The blade clears the rim before travelling sideways. The plate shot
    // picks up the same flat carry, then lowers it and draws the blade out.
    let surface=floorY, x=0, z=0;
    if(serving||clearing){
      surface+=.064*ease(scoop,.26,.55);
      x = (clearing ? .29 : .125) * travel;
      z = (clearing ? -.135 : -.018) * travel;
    }else if(plated){
      const approach=1-ease(state.serve,0,.56);
      surface=counter.mesh.position.y+.0003+.064*(1-ease(state.serve,.12,.67));
      x=-.065*approach;z=.010*approach;
    }
    const press=ease(state.flip,.65,.82);
    egg.uniforms.press.value=press;
    egg.group.position.set(x,surface+mix(.0008,.0079,press)+.009*lift+.083*arc,z);
    egg.group.rotation.z=Math.PI*turn;
    counter.update(plated,state.heat||shellShot,time,egg.group.position);
    const contact=egg.group.visible?1:0;
    const h=egg.group.position.y-floorY;
    shadow.set(egg.group.position.x-.005-h*.11,egg.group.position.z-.005-h*.2,
      contact*shell.pool*(1-Math.min(.64,Math.max(0,h)*6)));
    egg.yolk.visible=shell.yolkOut;egg.yolk.position.set(shellShot?shell.yolkX:-.008,
      shellShot?shell.fallY-floorY-.0008-.004*shell.flatten:mix(.009,.0047,press),-.003);
    egg.yolk.scale.set(.034+.019*shell.flatten,mix(.032-.008*shell.flatten,.006,press),.034+.016*shell.flatten);
    spatula.visible=clearing||serving||flipping||(plated&&state.serve<1);
    if(spatula.visible){
      const t=flipping?state.flip:scoop;
      const outside=plated?ease(t,.65,1):1-ease(t,0,.26)+(flipping?ease(t,.45,.84):0);
      const leaveSurface=plated?ease(outside,.49,.84):ease(outside,.18,.57);
      spatula.position.set(x,surface+.0002+.052*leaveSurface+.008*lift,z+.24*outside);
      spatula.rotation.set(-.18*(plated?leaveSurface:outside),0,-.15*lift);
    }
    const insert=shellShot?1-ease(state.crack,.78,1):state.insert;
    const zoomFit=Math.min(1,camera.aspect/(wide?.85:plated?.90:1.08-.19*insert));
    if(camera.zoom!==baseZoom*zoomFit){camera.zoom=baseZoom*zoomFit;camera.updateProjectionMatrix();}
    if(wide){eye.set(.1,1.4,1.7);target.set(0,.80,0);}
    else if(plated){
      eye.set(mix(.020,.044,state.inspect),mix(.40,.061,state.inspect),mix(-.12,.005,state.inspect));
      target.set(.044*state.inspect,.002,.028*state.inspect);
    }else{
      eye.set(.02*(1-insert),.438-.075*insert,-.095-.080*insert);
      target.set(.037*(1-insert),.002+.059*insert,-.028+.030*insert);
    }
    room.localToWorld(eye);room.localToWorld(target);
    camera.position.copy(eye);camera.up.copy(up);camera.lookAt(target);camera.updateMatrixWorld(true);
  }
  scene.beforeRenderCbs.push(draw);draw();
  await tween(wipe,{to:{value:0},duration:.65});
  await say("I'll fry one egg. The pan's already warm.");
  await tween(state,{to:{push:1},duration:.38,ease:'inOut1'});
  while(true){
    Object.assign(state,{stage:'crack',crack:0,side:0,time:0,flip:0,remove:0,browned:0,insert:1});lastCrack=0;
    egg.uniforms.set.value=0;egg.uniforms.burn.value=0;
    await tween(state,{to:{crack:1},duration:2.9,ease:'linear'});
    state.insert=0;state.stage='raw';state.heat=true;controls.show();refresh();play('sizzle');
    const result=await new Promise(resolve=>{finish=resolve;});
    if(result==='cooked')break;
    await say(result==='burnt'?"That smell! I left it on too long. Let's try a fresh egg.":"Oh, I switched it off before the flip. One more egg. I've got this.");
    state.stage='clearing';play('turner');
    await tween(state,{to:{remove:1},duration:.90,ease:'linear'});
    await tween(state,{to:{insert:1},duration:.4,ease:'inOut1'});
  }
  state.stage='serving';play('turner');await tween(state,{to:{serve:1},duration:1.05,ease:'linear'});
  await tween(wipe,{to:{value:1},duration:.23});
  state.stage='plate';state.serve=0;
  await Promise.all([tween(wipe,{to:{value:0},duration:.28}),tween(state,{to:{serve:1},duration:1.05,ease:'linear'})]);
  await say("A minute ago the white was clear and runny. How did the heat make it hold its shape?");
  await tween(state,{to:{inspect:1},duration:1.85,ease:'inOut1'});
  await tween(wipe,{to:{value:1},duration:.46});
  scene.beforeRenderCbs.splice(scene.beforeRenderCbs.indexOf(draw),1);
  controls.dispose();
  room.removeFromParent();
  const geometries=new Set(),materials=new Set();
  room.traverse(object=>{
    if(!object.isMesh)return;
    geometries.add(object.geometry);
    for(const m of [].concat(object.material))materials.add(m);
  });
  for(const geometry of geometries)geometry.dispose();
  for(const material of materials)material.dispose();
  for(const art of [galley,stove,plate])art.dispose();
}
