import {wingPoses} from './gull-point/tomori-wing.js';
import {stageTomori} from './tomori-stage.js';
import {ease} from './muscle-model.js';

// Frame numbers refer to the public GIFs listed in tomori/CREDITS.txt.
// The PMX bind pose is mirrored on screen. Directions are relative to the
// chest, from shoulder to elbow, wrist, then tip (out, up, forward).
const shapes={
  down: [[.10,-.15,.02],[.06,-.17,.03],[.02,-.21,.04]],
  bent: [[.11,-.14,.04],[.042,-.16,.07],[-.115,.143,.122]],
  sweep:[[.12,-.12,.085],[.005,-.11,.15],[-.22,.058,.075]],
  loose:[[.10,-.14,.025],[.12,-.14,.018],[.18,-.114,.024]],
  fold: [[.09,-.13,.09],[.00,.115,.14],[-.08,.188,.09]],
  open: [[.14,-.08,-.08],[.14,-.06,-.10],[.17,-.09,-.12]],
  back: [[.09,-.13,-.09],[.08,-.10,-.13],[.075,-.13,-.17]],
  near: [[.12,-.115,.08],[.14,-.035,.10],[.185,-.045,.11]],
  up:   [[.105,-.12,.09],[.12,.02,.14],[.04,.205,.09]],
  trail:[[.125,-.09,-.09],[.12,-.015,-.14],[.175,-.06,-.125]],
  reach:[[.12,.01,-.14],[.12,.095,-.1],[.12,.15,-.115]]
};

const rolls={loose:1.75,down:1.48,bent:1.19,sweep:.9,near:2.17,up:2.05,back:1.45,trail:1.85,reach:1.3,open:1.5,fold:.38};
function wing(E,bones,sign){
  const first=sign>0?9:13;
  const poses=wingPoses(E,bones,sign,shapes,rolls);
  return (a,b,weight,c,accent=0)=>{
    for(let i=0;i<3;i++){
      const q=bones[first+i].quaternion.copy(poses[a][i]).slerp(poses[b][i],weight);
      if(accent)q.slerp(poses[c][i],accent);
    }
  };
}

function pulse(f,start,peak,hold,end){
  return ease(f,start,peak)*(1-ease(f,hold,end));
}

// 你是凑企鹅. Sample the centre dips as well as the two opposite silhouettes.
// The first swing takes twice as long as most of the later ones (20 fps).
const swings=[
   0,.58,1,1,.67,.24, 0,-.8,-1,-.8,.74,1,
   0,-.88,-1,0,.8,1, 0,-.85,-1,0,.69,1,
   0,-.88,-1,0,.73,1,0,-.94,-1,-.7,.98,.79,
   0,-.91,-1,0,.96,.2,0,-.87,-1,-.69,1,.75,
   0,-.93,-1,.87,1,0,-.75,-1,-.9,.85,1,0,
   -.81,-1,0,.74,1,0,-.86,-1,0,.84,1,0
];
export function danceBeats(time){
  const f=(time*20)%swings.length,i=Math.floor(f);
  const a=swings[i],b=swings[(i+1)%swings.length];
  const swing=a+(b-a)*(f-i);
  return {swing,dip:1-Math.abs(swing)};
}

function dance({bones,face},left,right,t){
  const {swing,dip}=danceBeats(t);
  const weight=Math.abs(swing);
  left('bent',swing>0?'sweep':'loose',weight);
  right('bent',swing<0?'sweep':'loose',weight);
  bones[2].rotation.set(.045+.135*dip,.23*swing,0);
  bones[39].rotation.set(-.093+.175*dip,-.035*swing,.025*swing);
  face.squint.value=.34*dip;
  return {yaw:0,pitch:.16,rise:-.023*dip};
}

// 咕咕嘎嘎. The 30 fps clip turns side-on, folds forward, then goes
// from folded to looking straight up in just six frames (80–86).
export function titleBeats(time){
  const f=63+(time*30)%72;
  return {
    side:pulse(f,66,72,124,135),
    bow:pulse(f,69,73,79,82),
    spread:pulse(f,79,82,85,92),
    cry:pulse(f,80,87,116,124),
    settle:pulse(f,119,124,127,135)
  };
}
function call({bones,face},left,right,t){
  const {side,bow,spread,cry,settle}=titleBeats(t);
  for(const arm of [left,right]){
    if(bow>0)arm('bent','fold',bow,'open',spread);
    else arm('bent','back',cry,'open',spread);
  }
  bones[2].rotation.x=.075+.52*bow-.51*cry+.085*settle;
  bones[39].rotation.x=.06+.83*bow-.91*cry+.07*settle;
  for(const i of [45,46,47,49,54,56])bones[i].rotation.x=.54*bow-.12*cry;
  bones[55].rotation.x=.64*cry;
  bones[53].rotation.x=.35*cry;
  face.open.value=cry;
  face.blink.value=.92*cry;
  face.squint.value=.42*bow;
  return {yaw:-.22-.82*side+.34*cry,pitch:.055,rise:-.058*bow+.035*cry};
}

// 饿啊. Start with the short approach, then show the launch, the nearer
// orange sole and the fast pass by the camera. The cut is outside the frame.
export function kickBeats(time){
  const f=124+(time*30)%72;
  return {
    crouch:pulse(f,135,145,146,148),
    launch:pulse(f,146,147,149,154),
    reach:pulse(f,150,153,155,161),
    air:pulse(f,146,150,167,171),
    foot:pulse(f,147,152,162,166),
    kick:pulse(f,149,154,161,166),
    rush:pulse(f,150,165,168,173),
    pass:ease(f,160,167)*(1-ease(f,176,194)),
    turn:pulse(f,131,146,166,185)
  };
}
function flyingKick({bones,face},left,right,t){
  const {crouch,launch,reach,air,foot,kick,rush,pass,turn}=kickBeats(t);
  if(crouch>0){
    left('loose','down',crouch,'trail',launch);
    right('down','bent',crouch,'up',launch);
  }else{
    left('loose','trail',launch,'near',kick);
    right('down','up',launch,'reach',reach);
  }
  bones[2].rotation.set(.03+.18*crouch-.06*air,.51*kick,0);
  for(const i of [45,46,47,49,54,56])bones[i].rotation.set(.32*air,0,-.6*kick);
  bones[55].rotation.z=-.29*kick;
  bones[48].rotation.z=-.32*kick;
  bones[39].rotation.set(.07+.12*crouch-.2*launch+.34*kick,-.605*kick,-.04*air);
  bones[7].rotation.x=.31*air;
  // The toe points up so that the sole, rather than the edge, is visible.
  bones[24].position.set(.049-.07*foot,-.357-.016*foot,-.132+.30*foot);
  bones[24].rotation.set(-1.31*foot,-.53*foot,-.10*foot);
  bones[24].scale.setScalar(1+.25*foot);
  bones[18].position.set(-.049,-.357+.07*air,-.132-.05*air);
  bones[18].rotation.x=.58*air;
  face.open.value=air*(1-.5*kick);
  face.worry.value=kick;
  face.blink.value=.96*kick;
  return {yaw:-.76+.55*turn+.34*kick,pitch:.05-.15*air,roll:-.27*launch-.24*foot-.225*kick,
    rise:-.11*crouch+.16*air-.06*rush,slide:.085*air-.06*crouch,pass,rush};
}

function bird(E,scene,rig,index){
  const {mesh,bones}=rig;
  const group=new E.Group();group.name='Tomori · '+['call','dance','kick'][index];
  group.add(mesh);scene.add(group);mesh.position.y=-.83;
  mesh.castShadow=mesh.receiveShadow=false;
  const left=wing(E,bones,-1),right=wing(E,bones,1);
  const act=[call,dance,flyingKick][index];
  const orientation=group.rotation.clone();
  const rotation=new E.Quaternion();
  return function animate(time,still,x,y,reveal,exit){
    const t=still?[1,.1,1.1][index]:Math.max(0,time-[.91,0,1.18][index]);
    const {yaw,pitch,roll=0,rise,slide=0,pass=0,rush=0}=act(rig,left,right,t);
    bones[0].updateMatrixWorld(true);
    const ratio=scene.camera.aspect;
    const slot=driftSlot(index,ratio,time);
    const arrival=still?1:ease(time,.24+index*.17,1.12+index*.17);
    const leave=still?0:ease(exit,.04+index*.08,.69+index*.08);
    const z=slot.z+29*rush;
    const height=2*(scene.camera.position.z-z)*Math.tan(scene.camera.fov*Math.PI/360);
    const u=slot.u*ratio+slide*slot.size-.012*x;
    group.position.set((u-ratio*.5-pass*(u+.87*slot.size))*height,
      (.5-slot.v+rise*slot.size+.012*y+.05*(arrival-1))*height,z);
    // Keep the angle to the lens consistent even in the outer corners.
    group.lookAt(scene.camera.position);
    orientation.set(pitch+.065*y,yaw+.14*x,roll,'ZXY');
    group.quaternion.multiply(rotation.setFromEuler(orientation));
    group.scale.setScalar(Math.max(.0001,height*slot.size/1.61*(1+.55*rush)*arrival*(1-leave)*(1-.16*reveal)));
    group.visible=arrival>0&&leave<1&&pass<1;
    group.updateMatrixWorld(true);
  };
}

// Screen-relative centres keep the actors outside the title's drag target.
// In portrait layout float above and below the wordmark instead of beside it.
export function driftSlot(i,ratio,t){
  const phase=t*[.54,.46,.64][i]+[0,2.1,4.0][i];
  const arc=Math.sin(phase),wave=Math.cos(phase*.83);
  const wide=ease(ratio,1.35,1.76);
  const [cx,cy,w,h,s]=ratio<1.40?
    [[.146,.135,.033,.021,.164],[.854,.14,.031,.023,.174],[.125,ratio<.81?.681:.812,.017,.017,.143]][i]:
    [[.097+.033*wide,.24,.017+.022*wide,.085,.192],
     [.912-.025*wide,.427,.012+.012*wide,.145,.207],
     [.129+.047*wide,.82,.018+.022*wide,.041,.164]][i];
  const u=cx+arc*w;
  const v=cy+wave*h;
  const size=s*Math.min(1,ratio*1.16)*(1+.045*Math.cos(phase));
  return {u,v,size,z:-73-13*wave};
}

export async function makeTitleTomori(E,scene){
  const first=await stageTomori(E,true);
  const copies=[first.spawn(),first.spawn()];
  const motions=[first,...copies].map((rig,i)=>bird(E,scene,rig,i));
  return {
    draw(...params){for(const animate of motions)animate(...params);},
    dispose(){
      for(const {mesh} of copies){
        mesh.parent.removeFromParent();mesh.skeleton.dispose();
        for(const m of mesh.material)m.dispose();
      }
      first.mesh.parent.removeFromParent();first.dispose();
    }
  };
}
