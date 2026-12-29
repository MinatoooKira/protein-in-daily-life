import {stageTomori} from './tomori-stage.js';
import {ease} from './muscle-model.js';

const regions=['calf','arm','shoulder','chest'];

// The colour is painted in bind coordinates. Follow the moving joint with
// the camera, keeping the patch anchored as the flipper folds or the heel rises.
export async function muscleLocation(E,kind,side=1,ending=false){
  const rig=await stageTomori(E,false,ending);
  const {mesh,bones,face,light,region}=rig;
  const scene=new E.Scene(),camera=new E.OrthographicCamera(-1,1,1,-1,.1,12);
  scene.add(mesh);camera.position.z=5;
  region.value=regions.indexOf(kind);rig.side.value=side;
  const calf=kind==='calf',chest=kind==='chest',curl=kind==='arm';
  const arm=side>0?9:13,ankle=side>0?18:24;
  const center=new E.Vector3(),focus=new E.Vector3();
  const nearHeel=bones[18].position.clone(),farHeel=bones[24].position.clone();
  const armAxis=new E.Vector3(),aim=new E.Vector3();
  function pose(progress){
    const t=Math.max(0,Math.min(1,progress));
    const lift=ease(t,.06,.52),close=ending?0:ease(t,.24,.84);
    const effort=ending?Math.sin(t*Math.PI):lift;
    const pulse=.5+.5*Math.sin(t*13);
    const yaw=calf?-1.03:chest?-.22:curl?-side*1.14:-side*.42;
    mesh.rotation.y=yaw+.25*side*(1-lift)-.09*close;
    bones[2].rotation.x=calf?.11*effort:.036*effort;
    bones[39].rotation.set(.08*effort,-.22*mesh.rotation.y,-.038*effort);
    face.blink.value=ease(t,.12,.17)*(1-ease(t,.17,.22));
    face.smile.value=ending?.86:.22;
    for(const sign of [-1,1]){
      const i=sign>0?9:13,active=sign===side||chest;
      let swing=0,spread=-.49,elbow=0;
      if(calf)swing=sign*.49*effort;
      else if(active&&curl){swing=-.24*effort;spread=-.47;}
      else if(chest){swing=-.72-.82*effort;elbow=-.97*(1-effort);spread=-.24-.48*effort;}
      else if(active)spread+=1.08*effort;
      bones[i].rotation.set(swing,sign*.15,sign*spread,'XZY');
      bones[i+1].rotation.set(elbow,0,-sign*.095);
      if(active&&curl){
        // Flex the elbow in the sagittal plane, retaining the length of
        // both flipper sections while the tip is turning towards the head.
        const theta=effort*1.94;
        aim.set(sign*.16,-Math.cos(theta),Math.sin(theta)).normalize()
          .applyQuaternion(bones[i].quaternion.clone().invert());
        bones[i+1].quaternion.setFromUnitVectors(armAxis.copy(bones[i+2].position).normalize(),aim);
        bones[i+2].rotation.x=-.26*effort;
      }
    }
    if(calf){
      const rock=(ending?.34:.24)*effort;
      bones[18].rotation.x=rock;
      bones[18].position.y=nearHeel.y+.276*Math.sin(rock)-.15*(1-Math.cos(rock));
      bones[18].position.z=nearHeel.z+.15*Math.sin(rock)+.276*(1-Math.cos(rock));
      bones[24].position.z=farHeel.z+.135*effort;
      bones[24].rotation.x=-.14*effort;
    }
    bones[0].updateMatrixWorld(true);
    if(chest)focus.set(0,.84,.21);
    else{
      focus.setFromMatrixPosition(bones[calf?ankle:arm].matrixWorld);
      if(calf)focus.y+=.026;
      else focus.lerp(center.setFromMatrixPosition(bones[arm+1].matrixWorld),curl?.85:.19);
    }
    focus.applyQuaternion(mesh.quaternion);
    center.set(0,.815,0).lerp(focus,close);
    camera.position.set(center.x,center.y,5);
    const radius=1.00-close*(calf?.65:.54);
    camera.left=camera.bottom=-radius;camera.right=camera.top=radius;
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    light.value=ease(t,.10,.25)*(.85+.15*pulse);
    return {scene,camera,focus};
  }
  return {pose,dispose:rig.dispose};
}
