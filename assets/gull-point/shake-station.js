import {pad} from '../dualsense.js';
import {usesChinese} from '../language.js';
import {ease} from '../muscle-model.js';
import {carryVessel} from './carry-breakfast.js';
import {shakeLens,sandExampleAt} from './shake-lens.js';
import {loadWhey} from './shake-structure.js';
import {digestionFilm} from './digestion-film.js';
import {cupStart,tap,cupScale,scoopScale,toolMotion} from './shake-motion.js';

const mix=(a,b,t)=>a+(b-a)*t;
const touch={
  reveal:[[1.3,'rack',.7],[1.77,'rack',.85]],
  mix:[[1.38,'tick'],[3.56,'simmer'],[4.22,'pull',.72],[6.02,'simmer'],[6.39,'simmer',.7],
    [8.68,'snap',.8],[8.95,'pour'],[9.47,'pour'],[10.11,'pour',.84],[10.78,'pour',.73],[11.3,'pour',.63],
    [11.77,'tick'],[13.56,'focus'],[18,'focus'],[22.38,'tick'],[27.27,'catch',.63],[28.51,'catch',.52],
    [32.86,'pour',.68],[37.56,'pour',.68],[42.96,'focus'],[55.6,'rack',.65]],
  drink:[[.92,'sip'],[1.42,'sip',.78],[2.43,'focus']],
  digestion:[[1.36,'sip'],[5.35,'tick'],[9.94,'pull'],[18.05,'snap'],[23.35,'snap'],[25.75,'snap'],
    [27.5,'focus'],[34.51,'catch'],[38.5,'pour'],[45.25,'focus'],[50.92,'tick'],[51.36,'tick'],
    [51.78,'tick'],[53.84,'pull'],[56.18,'focus']]
};
const sandQuestionAt=13+sandExampleAt;
export const shakeCaptions=[
  [13,17.6,'搅拌时，水流进粉团的缝隙，接触到里面的蛋白质。','Stirring carries water into the clump, where it can reach the proteins inside.'],
  [17.6,22.1,'眼前这条折起来的长链，就是一个乳清蛋白分子。链上每一节都是一个氨基酸。','This folded chain is one whey protein molecule. Each link is an amino acid.'],
  [22.1,26.2,'金色的这一节是丝氨酸。它和前后两节相连，侧链朝向水中。','Follow the gold link. It’s serine. It joins its neighbours along the chain, with a side group facing the water.'],
  [26.2,31.3,'水分子会在丝氨酸末端的亲水基团旁停一停，再换另一个过来。','Water lingers near the water-loving group at the tip. Then another water molecule takes its place.'],
  [31.3,36.5,'顺着表面看，还有许多亲水氨基酸。水能在这些地方与蛋白质接触。','Look around the fold. Many other amino acids have water-loving groups that water can reach.'],
  [36.5,42.6,'搅拌让粉团散开。水围着一个个蛋白质分子，它们逐渐分散到整杯水里。','Stirring breaks up the clump. Surrounded by water, the proteins spread throughout the cup.'],
  [42.6,sandQuestionAt,'再看看这杯蛋白饮，从杯口到杯底，颜色都很均匀。','Look at the shake again. It has the same colour from top to bottom.'],
  [sandQuestionAt,sandQuestionAt+3.9,'想象一下，如果把一勺沙子搅进另一杯水里，也会这样吗？','Imagine stirring a spoonful of sand into another glass of water. Would it look the same?'],
  [sandQuestionAt+3.9,54.9,'搅拌能把沙粒带起来。停下来以后，就能看见它们慢慢沉到杯底。','Stirring lifts the grains. Once the water is still, you can watch them settle to the bottom.']
];

export function createShakeStation(scene,E,map,onDrank,alreadyDrank=false){
  const zh=usesChinese(),t=(cn,en)=>zh?cn:en,st=scene.gullPoint.training.station;
  const camera=scene.camera,avatar=scene.characters.mesh,local=avatar._localObject;
  const V=(x=0,y=0,z=0)=>new E.Vector3(x,y,z);
  const inverse=scene.gullPoint.training.frame.clone().invert(),point=V(),up=V(0,1,0).transformDirection(st.root.matrixWorld);
  const eye=V(),target=V(),start=V(),rest=V(),baseCamera={near:camera.near,zoom:camera.zoom};
  const prompt=document.createElement('button');prompt.className='egg-talk shake-enter';prompt.hidden=true;prompt.type='button';
  prompt.innerHTML=(matchMedia('(pointer:coarse)').matches?'':'<kbd>E</kbd>')+'<span></span>';
  const film=document.createElement('section');film.className='counter-film shake-film';film.lang=zh?'zh':'en';film.hidden=true;
  film.innerHTML='<div class="shake-field" hidden><canvas></canvas><canvas></canvas><canvas></canvas><small></small></div><p class="sam-caption" aria-live="polite" hidden></p>';
  const lens=film.firstChild,caption=film.lastChild;
  lens.lastChild.textContent=t('β-乳球蛋白','β-lactoglobulin')+' · PDB 2BLG';
  const wipe=document.createElement('div');wipe.className='lift-wipe';wipe.hidden=true;
  document.body.append(prompt,film,wipe);
  let phase=alreadyDrank?'done':'locked',clock=0,returning=false,carried,drawLens,digestion,lastCaption=-1;
  if(alreadyDrank){
    st.left.visible=st.right.visible=st.scoop.visible=true;
    st.scoop.position.set(.33,.031,-.319);st.scoop.scale.setScalar(scoopScale);
    st.root.updateMatrixWorld(true);
  }
  function inAisle(){
    point.copy(local.position).applyMatrix4(inverse);
    return point.x>.67&&point.x<3.14&&point.z>-.015&&point.z<.86&&Math.abs(point.y-.18)<.38;
  }
  function frame(x,y,z,tx,ty,tz,vertical,horizontal){
    eye.set(x,y,z).applyMatrix4(st.root.matrixWorld);target.set(tx,ty,tz).applyMatrix4(st.root.matrixWorld);
    camera.position.copy(eye);camera.up.copy(up);camera.lookAt(target);
    camera.near=.035;camera.zoom=eye.distanceTo(target)*Math.tan(camera.fov*Math.PI/360)/Math.max(vertical,horizontal/camera.aspect);
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  function cover(opacity){wipe.hidden=opacity<=0;wipe.style.opacity=opacity;}
  function restore(){
    camera.near=baseCamera.near;camera.zoom=baseCamera.zoom;camera.updateProjectionMatrix();
    camera.position.copy(camera.basePosition);camera.up.copy(camera.baseUp);camera.lookAt(camera.baseTarget);camera.updateMatrixWorld(true);
  }
  function lock(){scene.characters.disable();map.showWalkHud(false);prompt.hidden=true;}
  function unlock(){scene.characters.enable();map.showWalkHud(true);}
  function reveal(){
    if(phase!=='locked')return;
    baseCamera.near=camera.near;baseCamera.zoom=camera.zoom;phase='reveal';clock=0;lock();
    loadWhey().catch(()=>{});
  }
  function grow(mesh,time,from,to){
    const f=ease(time,from,to);mesh.visible=f>0;
    if(mesh.visible){const settle=Math.sin(f*Math.PI)*.13;mesh.scale.set(1-settle,f+Math.sin(f*Math.PI)*.15,1-settle);}
  }
  function revealFrame(){
    if(clock>.20){
      frame(.50,.91,-2.68,0,.46,.07,1.00,1.25);
      grow(st.left,clock,.35,1.40);grow(st.right,clock,.78,1.80);grow(st.cup,clock,1.03,1.70);
      st.cup.scale.multiplyScalar(cupScale);
      st.scoop.position.set(.33,.031,-.319);grow(st.scoop,clock,1.10,1.68);st.scoop.scale.multiplyScalar(scoopScale);
      st.root.updateMatrixWorld(true);
    }
    cover(clock<.20?ease(clock,0,.18):1-ease(clock,.21,.54));
    if(returning&&clock>=2.0){phase='return';clock=0;}
  }
  function use(){
    if(!map.walking||prompt.hidden)return;
    if(phase==='ready'&&inAisle()){
      phase='mix';clock=0;lock();film.hidden=false;
      drawLens=shakeLens(E,lens,zh);
    }else if(phase==='carrying'){
      chooseSipView();phase='drink';clock=0;lock();
    }
  }
  prompt.onclick=use;
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyE'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!prompt.hidden){e.preventDefault();use();}
  });
  const sipEye=V(),sipTarget=V();
  const aisle=V(0,0,-1).transformDirection(st.root.matrixWorld),orbitAnchor=V();
  let holdOrbit=false;
  function atBench(){
    point.copy(local.position).applyMatrix4(inverse);
    return Math.abs(point.x-1.8)<2.5&&Math.abs(point.z)<2.5;
  }
  function viewClearance(ray,origin,dir,reach){
    ray.set(origin,dir);ray.far=reach+.16;
    let distance=reach;
    // Appliances appear after the fixed world collider is built.
    for(const object of [avatar._collisionPhysics._collider,st.left,st.right]){
      const hit=ray.intersectObject(object,true)[0];
      if(hit)distance=Math.min(distance,Math.max(.12,hit.distance-.16));
    }
    return distance;
  }
  function chooseSipView(){
    const ray=avatar._collisionPhysics._rayCaster,previousFar=ray.far,nearBench=atBench();
    start.copy(ray.ray.origin);rest.copy(ray.ray.direction);
    const world=(x,y,z)=>V(x,y,z).applyQuaternion(local.quaternion).add(local.position);
    sipTarget.copy(world(0,1.14,.06));let best=-Infinity;
    const side=V(),from=V();
    for(const yaw of [.71,-.71,.25,-.25,1.25,-1.25,1.65,-1.65,2.05,-2.05,0]){
      const dir=world(Math.sin(yaw)*1.96,1.64,Math.cos(yaw)*1.96).sub(sipTarget);
      const length=dir.length();dir.normalize();side.crossVectors(dir,local.up).normalize();
      let clear=length;
      // Keep the whole region from the elbows to the rim visible in the shot.
      for(const [across,height] of [[0,0],[-.27,.26],[.27,.26],[-.24,-.37],[.24,-.37]]){
        from.copy(sipTarget).addScaledVector(side,across).addScaledVector(local.up,height);
        clear=Math.min(clear,viewClearance(ray,from,dir,length));
      }
      const score=2.5*clear/length-.16*Math.abs(Math.abs(yaw)-.72)+(nearBench?.78*dir.dot(aisle):0);
      if(score>best){best=score;sipEye.copy(sipTarget).addScaledVector(dir,clear);}
    }
    ray.far=previousFar;ray.set(start,rest);
  }
  function faceOpenAisle(){
    const ray=avatar._collisionPhysics._rayCaster,oldFar=ray.far;
    const origin=ray.ray.origin.clone(),direction=ray.ray.direction.clone(),best=V();
    const axis=V(),view=V().subVectors(sipEye,sipTarget).normalize(),from=V();
    const nearBench=atBench();let bestScore=-Infinity,bestLength=3;
    for(let i=0;i<16;i++){
      const yaw=i*Math.PI/8;
      const d=V(Math.sin(yaw),.27,Math.cos(yaw)).normalize().applyQuaternion(local.quaternion);
      axis.crossVectors(d,local.up).normalize();let span=4;
      for(const side of [-.38,0,.38]){
        from.copy(camera.baseTarget).addScaledVector(axis,side);
        span=Math.min(span,viewClearance(ray,from,d,4));
      }
      const score=span+(nearBench?3.2*d.dot(aisle):.35*d.dot(view));
      if(score>bestScore){bestScore=score;best.copy(d);bestLength=span;}
    }
    ray.far=oldFar;ray.set(origin,direction);
    best.applyAxisAngle(local.up,local.rotationHorizontal-Math.PI).applyQuaternion(local.quaternion.clone().invert());
    camera._sphericalTarget.set(Math.min(3.5,bestLength),Math.acos(best.y),Math.atan2(best.x,best.z));
    camera._spherical.copy(camera._sphericalTarget);
    if(nearBench){
      orbitAnchor.copy(local.position);
      if(!camera._disableAutomaticCentering){camera._disableAutomaticCentering=true;holdOrbit=true;}
    }
  }
  function sipView(){
    camera.position.copy(sipEye);camera.up.copy(local.up);camera.lookAt(sipTarget);camera.near=.025;
    camera.zoom=sipEye.distanceTo(sipTarget)*Math.tan(camera.fov*Math.PI/360)/Math.max(.67,.42/camera.aspect);
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  function setFluid(level){
    st.liquid.visible=level>.001;
    const y=.024+level*.158;
    // Match the sixteen-sided inner lining from the floor to the rim.
    const radius=.071+(y-.020)*(.096-.071)/(.196-.020);
    st.liquid.position.y=y;st.liquid.scale.set(radius,1,radius);
  }
  const motion={scoop:[],lid:[],cup:[]};
  // Each grain starts at the moving low lip where it leaves the tilted bowl.
  const drops=st.grains.map((_,i)=>{
    const time=5.94+i*.035;
    toolMotion(time,motion);
    const [x,y,z,tilt]=motion.scoop,edge=-.057,lip=.005;
    return {time,x:x+scoopScale*(edge*Math.cos(tilt)-lip*Math.sin(tilt)),
      y:y+scoopScale*(edge*Math.sin(tilt)+lip*Math.cos(tilt)),z:z+.010*Math.sin(2.4*i)};
  });
  function scoopFrame(clock){
    toolMotion(clock,motion);
    st.lid.position.fromArray(motion.lid);st.lid.rotation.y=motion.lid[0]*4;
    st.cup.position.fromArray(motion.cup);
    st.scoop.position.fromArray(motion.scoop);st.scoop.rotation.z=motion.scoop[3];
    const lift=ease(clock,4.05,4.40),drop=ease(clock,5.94,6.52);
    st.dose.visible=lift>.015&&drop<1;
    st.dose.scale.setScalar(Math.max(.001,1-drop));
    st.dose.position.y=-.012;
    st.grains.forEach((grain,i)=>{
      const from=drops[i],f=(clock-from.time)/.30;grain.visible=f>=0&&f<=1;
      if(grain.visible)grain.position.set(mix(from.x,cupStart[0]+.015*Math.sin(i*3.8),f),
        mix(from.y,cupStart[1]+.027,f*f),mix(from.z,cupStart[2]+.018*Math.cos(i*2.4),f));
    });
    st.powder.position.y=.29-.022*lift;
    const landing=ease(clock,6.12,6.78),wet=ease(clock,9.0,13.0);
    st.mound.visible=landing>0&&wet<1;
    if(st.mound.visible){
      st.mound.position.y=.023;
      st.mound.scale.setScalar(Math.max(.01,landing*(1-wet)));
    }
  }
  function mixFrame(){
    cover(clock<.24?ease(clock,0,.22):1-ease(clock,.24,.58));
    if(clock<.22)return;
    const exampleHold=Math.min(5,Math.max(0,clock-sandQuestionAt));
    const prep=clock-8*ease(clock,17,39)-exampleHold;
    avatar.visible=false;scoopFrame(prep);
    const fill=ease(prep,8.89,11.78);setFluid(fill);
    const streaks=ease(fill,.08,.24)*(1-ease(prep,13.2,28.0));
    st.swirl.visible=streaks>.001;
    if(st.swirl.visible){
      const radius=st.liquid.scale.x*streaks;
      st.swirl.position.y=st.liquid.position.y+.001;st.swirl.scale.set(radius,1,radius);
      st.swirl.rotation.y=.8*prep+.8*Math.max(0,prep-12);
    }
    const run=ease(prep,8.70,8.94),off=ease(prep,11.65,11.89);
    st.lever.rotation.x=-.30*(ease(prep,8.46,8.71)-ease(prep,11.58,11.79));
    st.water.visible=run>0&&off<1;
    if(st.water.visible){
      // Let the ends meet inside the spout and the liquid, away from their visible faces.
      const top=tap[1]+.003,bottom=st.cup.position.y+cupScale*(st.liquid.position.y-.003);
      const length=top-bottom;
      st.water.position.y=top-length*off;st.water.scale.y=length*(run-off);
    }
    // Messenger updates scene matrices before running this animation. Publish this
    // frame's poses before the renderer or the lens uses a newly visible mesh.
    st.root.updateMatrixWorld(true);
    const micro=ease(prep,12.70,13.8)*(1-ease(prep,41.6,42.7));
    const near=ease(prep,7.6,10.7),portrait=camera.aspect<.90;
    const tx=mix(.04,st.cup.position.x,near);
    const ty=mix(.34,.18,near)-(portrait?.06:0)*micro;
    frame(tx-.12,mix(1.02,.75,near),mix(-1.35,-.91,near),tx,ty,mix(.01,-.19,near),mix(.56,.31,near),mix(.86,.38,near));
    lens.hidden=micro<.01;
    if(!lens.hidden){
      point.set(0,.18,0).applyMatrix4(st.cup.matrixWorld).project(camera);
      const x=(point.x+1)*50,y=(1-point.y)*50;
      lens.style.clipPath=micro>=1?'none':'circle('+(micro*148)+'vmax at '+x+'% '+y+'%)';
      drawLens.draw(clock-13);
    }
    const index=shakeCaptions.findIndex(([a,b])=>clock>=a&&clock<b);
    if(index!==lastCaption){
      lastCaption=index;caption.hidden=index<0;
      if(index>=0)caption.textContent=shakeCaptions[index][zh?2:3];
    }
    if(index>=0)caption.style.opacity=ease(clock,shakeCaptions[index][0],shakeCaptions[index][0]+.17);
    if(prep>43.5)cover(ease(prep,43.5,43.85));
    if(prep>=43.88){
      drawLens.dispose();drawLens=null;film.hidden=true;avatar.visible=true;restore();
      carried=carryVessel(scene,E,st.cup,true);chooseSipView();faceOpenAisle();carried.draw();phase='serve';clock=0;
    }
  }
  return {
    reveal,endReveal(){if(phase!=='reveal')return false;returning=true;return true;},
    get occupied(){return !['locked','ready','done'].includes(phase);},
    get blocksBench(){
      if(phase!=='ready'&&phase!=='done')return false;
      point.copy(local.position).applyMatrix4(inverse);
      return point.x>.48&&point.x<3.37&&point.z>-.24&&Math.abs(point.y-.18)<.52;
    },
    draw(dt){
      if(document.hidden)return;
      if(touch[phase])pad.cues(touch[phase],clock,clock+dt);
      clock+=dt;
      if(holdOrbit&&local.position.distanceToSquared(orbitAnchor)>1.8){
        holdOrbit=false;camera._disableAutomaticCentering=false;
      }
      if(phase==='reveal')revealFrame();
      else if(phase==='return'){
        if(clock<.20)frame(.50,.91,-2.68,0,.46,.07,1.00,1.25);else restore();
        cover(clock<.20?ease(clock,0,.18):1-ease(clock,.20,.47));
        if(clock>=.48){phase='ready';unlock();}
      }else if(phase==='mix')mixFrame();
      else if(phase==='serve'){
        carried.draw();cover(1-ease(clock,.02,.45));
        if(clock>=.46){phase='carrying';unlock();}
      }else if(phase==='drink'){
        const t=clock-.18;
        const lift=ease(t,0,.68)*(1-ease(t,1.53,2.20));
        if(t>=0&&t<2.50)sipView();
        setFluid(1-ease(t,.75,1.52));carried.draw(lift,ease(t,2.20,2.50));
        const enterMask=clock<.18?ease(clock,0,.17):1-ease(t,0,.22);
        cover(Math.max(enterMask,ease(t,2.08,2.50)));
        if(t>=2.50){
          carried.finish();carried=null;faceOpenAisle();restore();
          digestion=digestionFilm(E,zh);digestion.draw(0);phase='digestion';clock=0;
          // Captions and the intestinal illustration also play if WebGL is unavailable.
          digestion.ready.catch(()=>{});
        }
      }else if(phase==='digestion'){
        cover(1-ease(clock,0,.45));
        if(digestion.draw(clock)){
          digestion.dispose();digestion=null;phase='done';unlock();onDrank();
        }
      }else if(phase==='carrying')carried.draw();
      const available=map.walking&&(phase==='carrying'||(phase==='ready'&&inAisle()));
      if(available&&prompt.hidden)prompt.lastChild.textContent=phase==='carrying'?t('喝蛋白饮','Drink the shake'):t('在饮水台冲蛋白粉','Mix a shake at the dispenser');
      prompt.hidden=!available;
    }
  };
}
