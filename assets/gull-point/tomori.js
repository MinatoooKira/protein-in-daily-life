import {pad} from '../dualsense.js';
import {waterPose} from './water-reaction.js';
import {wingPoses} from './tomori-wing.js';
import {penguinModel} from './tomori-model.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,t)=>a+(b-a)*t;
const cycle=Math.PI*2;
export const firstStepDistance=.32;

// The 18-frame walk has an authored centre sway and independent wing arcs.
// Retain foot positions but discard the VMD IK rotations (one flips by 180°).
function sampleWalk(keys,t,out){
  const end=keys.length-1;
  let k=1;while(k<end&&keys[k][0]<t)k++;
  const a=keys[k-1],b=keys[k],f=clamp((t-a[0])/(b[0]-a[0]));
  const u=f*(1+.45*(1-f)*(2*f-1));
  if(!out)return mix(a[7],b[7],u);
  return out.q.fromArray(a,1).slerp(out.next.fromArray(b,1),u);
}

// The near elbow stays beside the ribs as the tip sweeps onto the belly.
// The far wing unfolds behind it. Each link follows the shoulder a little
// later, passing close to the side on the return (see tomori/CREDITS.txt).
const strideShapes={
  front:[[.10,-.14,.055],[.01,-.074,.167],[-.129,.105,.151]],
  pass: [[.104,-.14,-.024],[.046,-.158,.048],[-.026,-.175,.135]],
  back: [[.095,-.129,-.09],[.065,-.107,-.127],[.065,-.116,-.18]]
};
export function armDrive(phase,sign,link){
  // The left foot is forward at frame zero in the supplied walk.
  return -sign*Math.cos(phase*cycle+.18-link*.24);
}

export async function addTomori(scene,E){
  const {mesh,bones,face,walk}=await penguinModel(E);
  const avatar=scene.characters.mesh,local=avatar._localObject;
  const V=(x=0,y=0,z=0)=>new E.Vector3(x,y,z),Q=()=>new E.Quaternion();
  const rest=bones.map(b=>b.position.clone());
  const sample={q:Q(),next:Q()};
  const from=V(),to=V(),swing=Q(),parent=Q(),inverse=Q(),flat=Q();
  const runningArm=Q(),xAxis=V(1,0,0),zAxis=V(0,0,1);
  const origin=V(),target=V(),bend=V(),joint=V(),axis=V(),mid=V();
  const last=local.position.clone(),worldQ=Q();
  let time=0,phase=0,moving=0,running=0,air=0,flightTime=0,vessel=null,exercise=false,pleased=0;
  const wings=[{sign:-1,i:13,keys:walk['右腕']},{sign:1,i:9,keys:walk['左腕']}];
  for(const wing of wings)wing.run=wingPoses(E,bones,wing.sign,strideShapes,{front:1.04,pass:1.33,back:1.45});
  const feet=[{sign:-1,i:22,keys:walk['右足ＩＫ']},{sign:1,i:16,keys:walk['左足ＩＫ']}];
  function originAt(i,v){return v.setFromMatrixPosition(bones[i].matrixWorld);}
  function aim(i,direction,endpoint){
    const b=bones[i];
    b.parent.getWorldQuaternion(parent);
    from.copy(endpoint).normalize().applyQuaternion(parent);
    to.copy(direction).normalize();
    swing.setFromUnitVectors(from,to);
    b.quaternion.copy(inverse.copy(parent).invert()).multiply(swing).multiply(parent);
    b.updateMatrixWorld(true);
  }
  function reachWithWing({i,sign},goal,press=0){
    // Solve to a point just inside the flipper tip. Keep the elbow out
    // around the belly, then curve the two distal sections onto the handle.
    originAt(i,origin);
    axis.subVectors(goal,origin);
    const length=Math.max(.001,axis.length());axis.multiplyScalar(1/length);
    const a=rest[i+1].length(),b=rest[i+2].length(),tip=rest[sign>0?32:33],c=tip.length()*.87;
    const ratio=Math.max(1,length/(a+b+c-.001));
    const arm=a*ratio,fore=(b+c)*ratio;
    bend.set(sign*.94,-1,-.28+.51*press);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    const along=(arm*arm-fore*fore+length*length)/(2*length);
    joint.copy(origin).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,arm*arm-along*along)));
    bones[i+1].position.copy(rest[i+1]).multiplyScalar(ratio);
    bones[i+2].position.copy(rest[i+2]).multiplyScalar(ratio);
    aim(i,mid.subVectors(joint,origin),rest[i+1]);
    mid.subVectors(goal,joint);
    aim(i+1,mid,rest[i+2]);
    originAt(i+2,origin);
    aim(i+2,mid.subVectors(goal,origin),tip);
  }
  function foot({i,sign,keys},amount,stroke){
    const z=amount*(sampleWalk(keys,phase*18)*(sign>0?.67:.82)+(sign>0?.055:.025));
    // The VMD strides alternate at frames 0 and 9. Lift only the foot
    // travelling forwards so the two soles never leave the floor together.
    const swingPhase=Math.max(0,-sign*Math.sin(phase*cycle));
    const lift=.085*amount*swingPhase*swingPhase;
    const footPos=stroke?(sign>0?stroke.settle:stroke.front):0;
    const travel=stroke?(footPos-stroke.stroke)*firstStepDistance*stroke.intensity:z;
    const height=stroke?Math.sin(footPos*Math.PI)*.11*stroke.intensity:lift;
    // During the second on-screen pull, pivot the support leg around
    // the front toe. The offset is measured from the PMX ankle to the sole.
    const roll=stroke&&sign>0?.52*clamp(2*stroke.stroke-1)*(1-stroke.settle)*stroke.intensity:0;
    const dy=.276*Math.sin(roll)-.15*(1-Math.cos(roll));
    const dz=.15*Math.sin(roll)+.276*(1-Math.cos(roll));
    originAt(i,origin);
    target.set(sign*.134,.1564+height+dy+.043*air,-.045+travel+dz-.056*air);
    axis.subVectors(target,origin);
    const d=Math.max(.001,axis.length());axis.multiplyScalar(1/d);
    const a=rest[i+1].length(),b=rest[i+2].length(),along=(a*a-b*b+d*d)/(2*d);
    bend.set(sign*.105,.20,.18);bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    joint.copy(origin).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
    aim(i,mid.subVectors(joint,origin),rest[i+1]);
    aim(i+1,mid.subVectors(target,joint),rest[i+2]);
    bones[i+1].getWorldQuaternion(parent);
    bones[i+2].quaternion.copy(parent.invert()).multiply(flat.setFromAxisAngle(xAxis,roll+.21*air-.95*height));
    bones[i+2].updateMatrixWorld(true);
  }
  function reset(){
    for(let i=1;i<bones.length;i++){
      bones[i].quaternion.identity();bones[i].position.copy(rest[i]);
    }
    mesh.position.copy(local.position);mesh.quaternion.copy(local.quaternion);
    face.blink.value=Math.pow(Math.max(0,Math.cos(time*2.08+.48)),116);
    face.open.value=face.surprise.value=face.roundMouth.value=0;
    face.squint.value=face.worry.value=0;
    face.happy.value=face.smile.value=pleased;
    face.blink.value*=1-pleased;
  }
  function walkPose(stroke){
    reset();
    const sway=sampleWalk(walk['センター'],phase*18,sample);
    bones[1].quaternion.slerp(sway,moving*.78);
    const wave=Math.sin(time*2.25),bounce=Math.sin(phase*cycle*2);
    bones[1].position.y=(.016*moving+.012*running)*(1-bounce);
    bones[2].rotation.x=.02*wave+.046*moving+.106*running;
    const twist=.105*running*Math.cos(phase*cycle+.18);
    bones[2].rotation.y=twist;
    bones[7].rotation.x=.045*Math.sin(time*2.4)+.065*bounce*moving;
    bones[39].rotation.set(-.018*wave-.04*moving-.089*running,.091*Math.sin(time*1.35)*(1-moving)-.8*twist,.027*Math.sin(time*1.73));
    if(stroke){
      mesh.position.addScaledVector(stroke.forward,(stroke.stroke-1)*firstStepDistance*(1-stroke.release));
      bones[1].position.y-=.036*stroke.ready*(1-stroke.settle)*stroke.intensity;
      bones[1].rotation.z+=.072*Math.sin(stroke.front*Math.PI)*stroke.intensity;
      bones[39].rotation.y-=.26*(1-stroke.release);
    }
    if(vessel)bones[39].rotation.x-=.145*vessel.lift;
    for(const i of [45,46,47,50,53,55])bones[i].rotation.x=.026*wave+.067*moving*Math.cos(phase*cycle*2+i*.05);
    for(const {sign,i,keys,run} of wings){
      const amount=stroke?stroke.intensity*Math.sin(stroke.front*Math.PI):0;
      bones[i].rotation.set(.08,sign*.55,sign*(-.49+.023*wave+.53*air+.23*amount));
      bones[i].quaternion.slerp(sampleWalk(keys,phase*18,sample),.75*moving);
      bones[i+1].rotation.z=-sign*.10*(1-moving);
      if(running>.0001)for(let link=0;link<3;link++){
        const drive=armDrive(phase,sign,link);
        const end=drive>0?run.front:run.back;
        runningArm.copy(run.pass[link]).slerp(end[link],Math.abs(drive));
        bones[i+link].quaternion.slerp(runningArm,running);
      }
    }
    bones[0].updateMatrixWorld(true);
    for(const f of feet)foot(f,moving,stroke);
    if(vessel)holdVessel();
    bones[0].updateMatrixWorld(true);
  }
  const mouth=V(),pitch=Q(),lip=V(),centre=V(),offset=V(),goal=V();
  const restingWing=[Q(),Q(),Q()];
  function holdVessel(){
    const {object,cup,lift,release,size}=vessel;
    const tilt=(cup?-.83:-.50)*lift;
    pitch.setFromAxisAngle(xAxis,tilt);
    centre.set(0,(cup?.76:.74)+bones[1].position.y*.7,.505);
    mouth.set(0,-.024,.189).applyMatrix4(bones[39].matrixWorld);
    if(cup)lip.set(0,.216,-.103).multiplyScalar(size);
    else lip.set(0,.034,-.170);
    centre.lerp(mouth.sub(lip.applyQuaternion(pitch)),lift);
    object.visible=release===0;
    object.position.copy(centre).applyQuaternion(mesh.quaternion).add(mesh.position);
    object.quaternion.copy(mesh.quaternion).multiply(pitch);object.updateMatrixWorld(true);
    face.open.value=.55*lift*(1-release);
    face.happy.value=release;face.smile.value=release;
    face.blink.value*=1-release;
    for(const wing of wings){
      if(cup)offset.set(wing.sign*.115*size,.078*size,-.019);
      else offset.set(wing.sign*.158,-.022,-.038);
      goal.copy(offset).applyQuaternion(pitch).add(centre);
      // Blend back into the live idle/walk pose once the prop is gone.
      const i=wing.i;
      if(release>0)for(let k=0;k<3;k++)restingWing[k].copy(bones[i+k].quaternion);
      reachWithWing(wing,goal);
      if(release>0)for(let k=0;k<3;k++){
        bones[i+k].quaternion.slerp(restingWing[k],release);
        bones[i+k].position.lerp(rest[i+k],release);
      }
    }
  }
  function draw(dt){
    mesh.visible=avatar.visible;
    if(!mesh.visible){last.copy(local.position);return;}
    time+=dt;pleased=Math.max(0,pleased-1.6*dt);
    const distance=last.distanceTo(local.position);last.copy(local.position);
    if(exercise)return;
    const flying=local.userData.medium===avatar.MEDIUMS.AIR;
    const speed=distance<.42&&dt>0?distance/dt:0;
    const before=phase;
    if(!pad.walk)flightTime=0;
    else if(flying){
      if(flightTime===0&&pad.held('square'))pad.feel('spring');
      flightTime+=dt;
    }else{
      if(flightTime>.11)pad.feel('land',Math.min(1,.34+flightTime));
      flightTime=0;
    }
    air+=(Number(flying)-air)*(1-Math.exp(-dt*12));
    moving+=((flying?0:clamp(speed/.84))-moving)*(1-Math.exp(-dt*16));
    const sprint=avatar._controls._sprintPressed?moving:0;
    running+=(sprint-running)*(1-Math.exp(-dt*12));
    phase=(phase+Math.min(.21,dt*Math.min(2.6+.78*running,.72+speed*.66+.18*running))*moving)%1;
    if(pad.walk&&!flying&&air<.2&&moving>.65&&speed>.18&&Math.floor(phase*2)!==Math.floor(before*2)){
      pad.feel((running>.5?'run':'step')+(phase<.5?'L':'R'),Math.min(1,.55+.23*speed));
    }
    walkPose(null);
  }
  function startWorkout(gym,bench){
    const M=()=>new E.Matrix4();
    const frame=bench?M().makeBasis(V(0,0,1),V(1,0,0),V(0,1,0)).setPosition(.80,.90,-1.04):
      M().makeRotationY(Math.PI).setPosition(-2.11,.195,-1.61);
    const instance=M().multiplyMatrices(gym.frame,frame),grip=[V(),V()];
    const holders=gym.weights.map(m=>({inverse:m.parent.matrixWorld.clone().invert(),p:m.position.clone(),q:m.quaternion.clone()}));
    const bar=V(),rotation=Q(),matrix=M(),scale=V(1,1,1),unused=V();
    moving=running=air=0;exercise=true;
    let recoil=0;
    function weight(slot,wing,set){
      const sign=wing.sign,h=set.h[slot],out=set.out[slot],push=set.extension[slot];
      if(bench){
        target.set(sign*(.415-.071*h),.855+.058*h,.28+.28*h);
        bar.set(sign*.16,1,0);
      }else if(set.exercise==='raise'){
        const reach=Math.min(1,Math.hypot(out,h)),a=1.53*reach;
        const arc=Math.sin(a)/Math.max(.00001,reach);
        target.set(sign*(.362+.32*out*arc-.062*h),.875-.478*Math.cos(a),.105+.436*h*arc);
        bar.set(sign*h,0,1-h);
      }else{
        const sweep=Math.sin(h*Math.PI);
        target.set(sign*(.367+.047*sweep+.048*push),.408+.62*h+.545*push,.165+.29*sweep+.18*h-.205*push);
        bar.set(sign*(.13+.25*h+.47*push),.16*sweep,1-.42*push);
      }
      if(slot===set.side){
        // Catch a dropped weight or brake an abrupt curl. Both renderer and
        // hand target use this displaced grip so the wing stays on the bar.
        const jolt=recoil*(set.reason==='fastDown'?-1:1);
        target.x+=sign*.046*recoil;
        if(bench)target.z+=.088*jolt;
        else target.y+=.10*jolt;
        bar.x+=sign*.27*jolt;
      }
      reachWithWing(wing,target,bench?h:push);
      grip[slot].copy(target).applyMatrix4(instance);
      rotation.setFromUnitVectors(zAxis,bar.normalize()).premultiply(worldQ);
      matrix.compose(grip[slot],rotation,scale).premultiply(holders[slot].inverse);
      const m=gym.weights[slot];matrix.decompose(m.position,m.quaternion,unused);
    }
    return {grip,draw(set){
      reset();
      mesh.position.setFromMatrixPosition(instance);mesh.quaternion.setFromRotationMatrix(instance);
      worldQ.copy(mesh.quaternion);
      const work=Math.max(...set.h,...set.out,...set.extension);
      bones[39].rotation.x=bench?.25+.075*work:-.075*work;
      bones[39].rotation.z=.055*(set.h[0]-set.h[1]);
      face.open.value=.27*work;
      recoil=0;
      if(set.phase==='failed'){
        const t=set.failedFor,side=set.side?1:-1,down=set.reason==='fastDown';
        const startle=Math.sin(Math.PI*clamp(t/.30));
        const wince=clamp((t-.12)/.12)*clamp((.88-t)/.33);
        const recover=clamp(t/.10)*clamp((1.36-t)/.58);
        recoil=startle-.36*Math.sin(Math.PI*clamp((t-.30)/.35));
        face.surprise.value=startle*(1-wince);
        face.blink.value=.98*wince;
        face.worry.value=.92*recover;
        face.open.value=.70*wince;
        face.roundMouth.value=startle*(1-wince);
        bones[39].rotation.x+=(down?.32:-.32)*recoil+.17*recover;
        bones[39].rotation.z+=side*(.21*recoil-.15*recover);
        bones[39].rotation.y+=side*.30*recover;
        bones[2].rotation.z=side*(.095*recoil-.04*recover);
        bones[2].rotation.x=bench?.04*recoil:(down?.16:-.12)*recoil+.07*wince;
      }
      if(bench){
        bones[7].rotation.x=-.8;
        bones[18].rotation.x=bones[24].rotation.x=.38;
      }
      bones[0].updateMatrixWorld(true);
      wings.forEach((wing,i)=>weight(i,wing,set));
      bones[0].updateMatrixWorld(true);
    },finish(){
      exercise=false;
      gym.weights.forEach((m,i)=>{m.position.copy(holders[i].p);m.quaternion.copy(holders[i].q);});
      walkPose(null);
    }};
  }
  draw(0);
  scene.add(mesh);

  const emerge=waterPose(E,bones,face);
  return {mesh,draw,startWorkout,step:walkPose,
    portrait(pos,q,shock,t){
      reset();mesh.visible=true;mesh.position.copy(pos);mesh.quaternion.copy(q);
      const hop=Math.sin(Math.PI*clamp((t-3.65)/.49));
      mesh.position.addScaledVector(to.set(0,1,0).applyQuaternion(q),.15*hop);
      bones[2].rotation.z=.17*shock;bones[2].rotation.x=-.23*shock;
      bones[39].rotation.set(-.08-.18*shock,.22*shock,.08+.07*Math.sin(t*2));
      face.happy.value=.94*(1-shock);face.smile.value=1-shock;face.blink.value=0;
      face.surprise.value=shock;face.open.value=shock;face.roundMouth.value=.76*shock;
      for(const {i,sign} of wings){
        bones[i].rotation.set(.12,sign*.34,sign*(-.69+.77*shock+.17*Math.sin(6*t)));
        bones[i+1].rotation.z=sign*(-.23+.17*shock);
      }
      bones[0].updateMatrixWorld(true);
    },
    splash(t,frame){
      reset();
      mesh.visible=true;
      if(vessel)vessel.object.visible=false;
      emerge(t,frame,mesh);
    },
    endSplash(){
      moving=running=air=flightTime=0;last.copy(local.position);
      walkPose(null);
    },
    carry(object,cup,size){vessel={object,cup,size,lift:0,release:0};},
    serve(lift,release){if(vessel){vessel.lift=lift;vessel.release=release;}},
    putDown(){pleased=vessel?.release||0;vessel=null;}
  };
}
