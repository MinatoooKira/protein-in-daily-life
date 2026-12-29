import {pad} from '../dualsense.js';
import {homeProps} from '../home-props.js';
import {crackingEgg} from '../cracking-egg.js';
import {friedEgg} from '../fried-egg.js';
import {breakfastSpatula} from '../spatula.js';
import {ease} from '../muscle-model.js';
import {albumenLens,loadAlbumen} from './albumen-lens.js';
import {carryBreakfast} from './carry-breakfast.js';

const mix=(a,b,t)=>a+(b-a)*t;
const kitchenTouch=[[2.72,'bank',.72],[3.28,'snap'],[4.13,'splash',.68],[4.63,'simmer'],[5.32,'simmer',.78],
  [6.19,'simmer',.65],[7.25,'focus'],[14.4,'pull',.65],[19.9,'catch'],[21.25,'catch',.72],[23.25,'focus'],
  [28.56,'bank',.65],[30.91,'rack',.68]];
const kitchenCues=[[2.72,'tap'],[3.28,'crack'],[4.13,'landing'],[28.56,'turner']];
export const eggCaptions=[
  [3.8,8.5,'刚落进锅里的蛋清能流动，还能透过它看见锅底。','The raw egg white spreads. You can still see the pan through it.'],
  [8.5,13.3,'蛋清里大多是水。放大看看，水里有折叠成团的蛋白质，比如卵清蛋白。','Egg white is mostly water. Folded proteins float in it. This one is ovalbumin.'],
  [13.3,18.3,'加热让维持折叠的一些作用减弱。蛋白链局部展开，露出原本藏在里面的部分。','Heat loosens some of the contacts that hold the fold together. Parts of the chain open up.'],
  [18.3,23.1,'不同的链在露出的部位黏在一起，逐渐连成一张网，把水留在网里。','Exposed patches on different chains stick together. A network forms and holds water in its spaces.'],
  [23.1,28.1,'这张网让蛋清定了形。聚在一起的蛋白质散射光，所以透明的蛋清看起来变白了。','The network gives the white its shape. Clusters of proteins scatter light, making it look white.']
];

export function drawAlbumen(view,credit,size,t,zh){
  const label=t<13.3?(zh?'卵清蛋白 · PDB 1OVA':'Ovalbumin · PDB 1OVA'):
    t<18.3?(zh?'热变性 · 示意':'Heat denaturation · illustration'):(zh?'蛋白质网络 · 蓝点代表水（示意）':'Protein network · blue dots represent water');
  if(credit.textContent!==label)credit.textContent=label;
  view.draw(size,t,ease(t,13.2,18.05),ease(t,17.9,23.65));
}

export function counterBreakfast(scene,E,cook,zh){
  const {plate,stockEgg,truckFrame,panFloor}=scene.gullPoint.breakfast,camera=scene.camera;
  const V=(x=0,y=0,z=0)=>new E.Vector3(x,y,z);
  const room=new E.Group();room.name='EGG STOP cooking';truckFrame.decompose(room.position,room.quaternion,room.scale);scene.add(room);
  const pan=panFloor.clone().applyMatrix4(truckFrame.clone().invert());
  const carton=stockEgg.getWorldPosition(V()).applyMatrix4(truckFrame.clone().invert());
  const plateAt=V(.47,1.185,1.30);
  room.add(plate);plate.visible=true;plate.position.copy(plateAt);plate.quaternion.identity();plate.scale.setScalar(1);
  const shellRig=new E.Group(),toolRig=new E.Group();room.add(shellRig,toolRig);
  const shellProps=homeProps(shellRig,E),toolProps=homeProps(toolRig,E);
  const crack=crackingEgg(E,shellProps.prop,V(),0),egg=friedEgg(room,E,{clearAlbumen:true});
  const turner=breakfastSpatula(toolRig,E,toolProps.prop);toolRig.scale.setScalar(1.75);
  shellRig.scale.setScalar(1.78);egg.group.scale.setScalar(1.68);
  egg.group.visible=toolRig.visible=shellRig.visible=false;
  const ui=document.createElement('section');ui.className='counter-film';ui.lang=zh?'zh':'en';
  ui.innerHTML='<div class="albumen-lens sam-lens" hidden><canvas></canvas><small></small></div><p class="sam-caption" aria-live="polite" hidden></p><div class="counter-cut"></div>';
  document.body.append(ui);
  const lensNode=ui.querySelector('.albumen-lens'),credit=lensNode.lastChild,caption=ui.querySelector('p');
  const cut=ui.lastChild;
  let lens=null,ended=false;
  loadAlbumen().then(residues=>{if(!ended)lens=albumenLens(E,lensNode.firstChild,residues);})
    .catch(error=>console.warn('Egg white structural view unavailable',error));
  const initialEye=camera.position.clone(),initialRotation=camera.quaternion.clone(),initialUp=camera.up.clone();
  const initialNear=camera.near,initialZoom=camera.zoom,up=V(0,1,0).transformDirection(truckFrame);
  const shotEye=V(),target=V(),right=V(),vertical=V(),panToPlate=V(),rotation=new E.Quaternion(),matrix=new E.Matrix4();
  let time=0,lastCaption=-1,carried=null,sizzle=false;
  function frameView(t,zoomIn,serve){
    const portrait=camera.aspect<.92,move=ease(t,0,1.24);
    panToPlate.lerpVectors(pan,plateAt,serve);
    shotEye.copy(panToPlate).add(right.set(-.075,.77,.56)).applyMatrix4(truckFrame);
    target.copy(panToPlate).add(vertical.set(0,.035*(1-zoomIn),0)).applyMatrix4(truckFrame);
    const dist=target.distanceTo(shotEye),half=Math.max(.29,.31/camera.aspect)+.10*(1-zoomIn)*(1-serve);
    rotation.setFromRotationMatrix(matrix.lookAt(shotEye,target,up));
    right.set(1,0,0).applyQuaternion(rotation);vertical.set(0,1,0).applyQuaternion(rotation);
    const dx=portrait?0:-.40*zoomIn,dy=portrait?.43*zoomIn:.12*zoomIn;
    // Offset both endpoints in the image plane, keeping the round pan in perspective.
    right.multiplyScalar(-dx*half*camera.aspect);vertical.multiplyScalar(-dy*half);
    target.add(right).add(vertical);shotEye.add(right).add(vertical);
    camera.position.lerpVectors(initialEye,shotEye,move);camera.quaternion.slerpQuaternions(initialRotation,rotation,move);
    camera.up.lerpVectors(initialUp,up,move).normalize();camera.near=mix(initialNear,.022,move);
    camera.zoom=mix(initialZoom,dist*Math.tan(camera.fov*Math.PI/360)/half,move);
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  function microscope(t,show){
    const w=ui.clientWidth,h=ui.clientHeight,portrait=camera.aspect<.92;
    const size=Math.round(portrait?Math.min(w*.72,h*.317):Math.min(w*.365,h*.57));
    const cx=w*(portrait?.5:.744),cy=h*(portrait?.655:.434);
    const visible=!!lens&&show>.001;
    lensNode.hidden=!visible;
    if(!visible)return;
    lensNode.style.width=lensNode.style.height=size+'px';
    lensNode.style.left=(cx-size*.5)+'px';lensNode.style.top=(cy-size*.5)+'px';
    lensNode.style.opacity=show;
    drawAlbumen(lens,credit,size,t,zh);
  }
  function removeKitchen(){
    ended=true;lens?.dispose();
    room.removeFromParent();
    const resources=new Set();
    room.traverse(mesh=>{
      if(!mesh.isMesh)return;
      resources.add(mesh.geometry);
      for(const material of [mesh.material].flat())resources.add(material);
    });
    for(const resource of resources)resource.dispose();
    cook.mesh.visible=true;scene.characters.mesh.visible=true;
    camera.zoom=initialZoom;camera.near=initialNear;camera.updateProjectionMatrix();
    camera.lookAt(camera.target);camera.updateMatrixWorld(true);
  }
  function draw(dt){
    const previous=time;
    if(!document.hidden)time+=dt;
    pad.cues(kitchenTouch,previous,time);
    for(const [at,cue] of kitchenCues){
      if(previous<at&&time>=at)E.play('breakfast-'+cue);
    }
    if(!sizzle&&previous<4.18&&time>=4.18){sizzle=true;E.play('breakfast-sizzle');}
    if(sizzle&&time>=28.65){sizzle=false;E.stop('breakfast-sizzle');}
    if(time>=32.0){
      if(!carried){
        // Move the same plate and egg to Sam during the fully covered match cut.
        carried=carryBreakfast(scene,E,plate,egg);removeKitchen();
      }
      carried.draw();cut.style.opacity=1-ease(time,32.02,32.52);
      if(time>=32.55){ui.remove();return carried;}
      return null;
    }
    const shot=ease(time,6.35,8.2)*(1-ease(time,27.4,28.4));
    const transfer=ease(time,29.15,30.40);
    frameView(time,shot,transfer);
    if(time>.95){cook.mesh.visible=false;scene.characters.mesh.visible=false;}
    const pickup=ease(time,1.20,2.05),fracture= Math.min(1,Math.max(0,(time-2.06)/3));
    const shell=crack(fracture,time>=1.20&&time<5.04);
    if(time>=1.20)stockEgg.visible=false;
    shellRig.visible=time>=1.20&&time<5.04;
    shellRig.rotation.z=(1-pickup)*(Math.PI/2+.13);
    // Match the closed shell to the egg in the carton before lifting to the rim.
    const start=right.set(-.022,.192,.110).multiplyScalar(1.78).applyQuaternion(shellRig.quaternion);
    shellRig.position.copy(carton).sub(start).lerp(pan,pickup);shellRig.position.y+=.068*Math.sin(Math.PI*pickup);
    egg.group.visible=shell.yolkOut;
    egg.white.visible=shell.pool>.001;egg.white.scale.set(shell.pool,1,shell.pool);
    egg.yolk.visible=shell.yolkOut;
    egg.yolk.position.set(shell.yolkX,Math.max(.007,shell.fallY),0);
    egg.yolk.scale.set(.036+.019*shell.flatten,.034-.012*shell.flatten,.036+.017*shell.flatten);
    egg.uniforms.time.value=time;egg.uniforms.set.value=ease(time,8.25,25.0);
    const lift=ease(time,28.68,29.21),land=ease(time,30.39,30.97);
    egg.group.position.lerpVectors(pan,plateAt,transfer);
    egg.group.position.y=mix(pan.y+.001+.115*lift,plateAt.y+.017+.132*(1-land),transfer);
    toolRig.visible=time>=28.03&&time<31.7;
    const slide=(1-ease(time,28.03,28.71))+ease(time,30.97,31.63);
    toolRig.position.copy(egg.group.position);toolRig.position.z+=slide*.35;toolRig.position.y+=slide*.10-.002;
    turner.rotation.y=-.25;
    microscope(time,shot);
    const index=eggCaptions.findIndex(([a,b])=>time>=a&&time<b);
    if(index!==lastCaption){lastCaption=index;caption.hidden=index<0;if(index>=0)caption.textContent=eggCaptions[index][zh?2:3];}
    if(index>=0)caption.style.opacity=ease(time,eggCaptions[index][0],eggCaptions[index][0]+.24)*(1-ease(time,eggCaptions[index][1]-.19,eggCaptions[index][1]));
    cut.style.opacity=ease(time,31.58,31.94);
    return null;
  }
  return {draw};
}
