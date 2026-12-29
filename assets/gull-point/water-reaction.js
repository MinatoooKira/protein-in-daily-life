import {ease} from '../muscle-model.js';
import {wingPoses} from './tomori-wing.js';
import {seaRadius} from './cove-shore.js';
import {pad} from '../dualsense.js';

export const waterLimit=21.47;
const cue='tomori-gugugaga';
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));

// Seconds in voice2.mp3. The breath has a short silent hold before the
// first rounded vowel. Keep the two hard attacks at 1.38 and 1.68 distinct.
export function waterBeats(t){
  const inhale=pulse(t,.11,.24,.38,.53);
  const tuck=pulse(t,.34,.54,.62,.80);
  const gu=pulse(t,.61,.69,.84,.96)+pulse(t,.96,1.035,1.17,1.31);
  const ga=pulse(t,1.36,1.42,1.54,1.65)+pulse(t,1.67,1.74,1.92,2.075);
  const arc=pulse(t,.61,.84,2.02,2.31);
  const flinch=pulse(t,.63,.75,.80,.99);
  const sink=ease(t,2.35,2.68);
  return {inhale,tuck,gu,ga,arc,flinch,sink,
    blink:1-ease(t,.045,.165)+pulse(t,.44,.55,.63,.78)+.94*pulse(t,1.32,1.41,2.11,2.23),
    rise:-1.55+.99*ease(t,0,.24)-.13*ease(t,.23,.44)-.076*tuck+
      .15*arc+.062*flinch+.033*gu+.084*ga-.064*pulse(t,2.06,2.24,2.31,2.44)-.98*sink};
}

// Flippers start out in the water. Their folded silhouette and the sharp
// release into the backward lean use the same reference as the title call.
const shapes={
  paddle:[[.12,-.12,.06],[.14,-.08,.06],[.19,.013,.11]],
  fold:[[.09,-.13,.09],[.00,.115,.14],[-.08,.188,.09]],
  fling:[[.14,-.08,-.08],[.14,-.06,-.10],[.17,-.09,-.12]],
  trail:[[.09,-.13,-.09],[.08,-.10,-.13],[.075,-.13,-.17]]
};
export function waterPose(E,bones,face){
  const arms=[-1,1].map(sign=>({
    first:sign<0?13:9,sign,
    pose:wingPoses(E,bones,sign,shapes,{paddle:1.46,fold:.38,fling:1.5,trail:1.45})
  }));
  return (t,frame,mesh)=>{
    const {inhale,tuck,gu,ga,arc,flinch,sink,blink,rise}=waterBeats(t);
    const gasp=inhale+.82*pulse(t,2.075,2.22,2.36,2.55);
    const roll=.064*inhale-.08*tuck+.055*arc-.075*ga-.15*sink;
    mesh.position.copy(frame.position).addScaledVector(frame.up,rise);
    mesh.quaternion.copy(frame.quaternion);
    mesh.rotateY(-.08-.58*tuck-.47*arc+.14*ga);
    bones[2].rotation.set(.036+.32*tuck-.26*arc-.1*flinch-.07*ga,0,roll);
    bones[39].rotation.set(.04+.57*tuck-.47*arc-.115*gu-.19*ga-.09*flinch+.115*sink,
        .24*arc+.11*gasp,-.46*roll-.07*gasp);
    for(const {first,sign,pose} of arms){
      const spread=Math.max(flinch,.46*ga,.21*gu);
      const delay=.06*(1+sign);
      for(let i=0;i<3;i++){
        const q=bones[first+i].quaternion;
        q.copy(pose.paddle[i]).slerp(pose.fold[i],tuck).slerp(pose.trail[i],arc).slerp(pose.fling[i],spread);
      }
      bones[first].rotateZ(sign*(.30*pulse(t,.05,.21+delay,.32+delay,.49)+
        .28*pulse(t,2.09,2.27+delay,2.39,2.61)));
    }
    for(const i of [45,46,47,49,54,56])bones[i].rotation.x=.54*tuck-.22*flinch+.18*ga-.12*arc;
    bones[55].rotation.x=.55*arc;
    bones[53].rotation.x=.29*arc;
    face.smile.value=face.happy.value=0;
    face.blink.value=blink;
    face.surprise.value=gasp;
    face.worry.value=.64*arc+.45*sink;
    face.squint.value=.34*tuck;
    face.roundMouth.value=.74*inhale+.85*gu+.32*gasp*(1-inhale);
    face.open.value=ga+.22*gu;
    bones[0].updateMatrixWorld(true);
    mesh.updateMatrixWorld(true);
  };
}

// Place a reverse shot over open sea so a pier, rock or overhanging shore
// cannot pass between the lens and the face. Use the planet's real water,
// depth, lighting and ink pass throughout.
function makeWaterSet(scene,E){
  const frame=new E.Group();
  frame.name='Gull Point · water close-up';
  frame.up.copy(scene.gullPoint.point(-31,8)).normalize();
  frame.position.copy(frame.up).multiplyScalar(seaRadius);
  const towards=scene.gullPoint.doorstep.clone().normalize();
  const right=frame.up.clone().cross(towards).normalize();
  frame.quaternion.setFromRotationMatrix(new E.Matrix4().makeBasis(right,frame.up,right.clone().cross(frame.up)));
  scene.add(frame);frame.updateMatrixWorld(true);
  // Give spray a two-tone, wet highlight and write depth for the game's ink pass.
  const foam=new E.SphereGeometry(1,10,7);
  const material=new E.ShaderMaterial({
    vertexShader:`varying vec3 n;
      void main(){
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`layout(location=1) out highp vec4 gInfo;
      varying vec3 n;
      void main(){
        float light=dot(normalize(n),normalize(vec3(-.46,.78,.43)));
        vec3 colour=mix(vec3(.21,.72,.73),vec3(.78,.96,.92),smoothstep(.1,.2,light));
        colour=mix(colour,vec3(1.),smoothstep(.82,.87,light));
        gl_FragColor=vec4(colour,.56);
        gInfo=vec4(1.-gl_FragCoord.z,vec2(.5),.76);
      }`
  });
  const droplets=Array.from({length:22},(_,i)=>{
    const m=new E.Mesh(foam,material);frame.add(m);
    // Leave the middle of the foreground open for the face.
    const a=(i%2?Math.PI:0)+(i%2?-1:1)*(.95-((i*1.854)%2.53));
    return {m,x:Math.cos(a),z:Math.sin(a),phase:(i%5)*.023,
      height:.46+.54*Math.abs(Math.cos(i*3.71)),radius:.014+.022*((i*7)%13)/13};
  });
  // Taper both ends of each brush stroke. The two wave fronts each cost
  // one draw call, and narrow to nothing as they travel out over the sphere.
  function ripple(turn){
    const g=new E.BufferGeometry(),vertices=[],indices=[];
    for(let i=0;i<7;i++){
      const start=i*2*Math.PI/7,span=.41+.39*Math.abs(Math.sin(i*1.83));
      for(let j=0;j<=16;j++){
        const f=j/16,a=start+span*f,index=vertices.length/3;
        for(const side of [-1,1])vertices.push(Math.cos(a),side*Math.sin(f*Math.PI),Math.sin(a));
        if(j>0)indices.push(index-2,index,index-1,index,index+1,index-1);
      }
    }
    g.setAttribute('position',new E.Float32BufferAttribute(vertices,3));g.setIndex(indices);
    const mat=new E.ShaderMaterial({
      uniforms:{width:{value:0}},
      vertexShader:`uniform float width;
        void main(){
          vec3 p=vec3(position.x,0.,position.z)*(1.+position.y*width);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`layout(location=1) out highp vec4 gInfo;
        void main(){
          gl_FragColor=vec4(.72,.96,.91,.56);
          gInfo=vec4(1.-gl_FragCoord.z,vec2(.5),0.);
        }`
    });
    const m=new E.Mesh(g,mat);frame.add(m);m.rotation.y=turn;
    return (age,power)=>{
      const f=age/.84,radius=.27+.85*f;
      const w=(1-ease(f,.12,1))*(.56+.44*power);
      m.visible=w>.02;
      mat.uniforms.width.value=.023*w/radius;
      m.scale.setScalar(radius);
      m.position.y=.013-radius*radius/(2*seaRadius);
    };
  }
  const inner=ripple(0),outer=ripple(.48);
  function water(t){
    const burst=t<.79?0:t<1.69?.79:t<2.4?1.69:2.4;
    const power=burst===0?1:burst===2.4?.64:burst===.79?.56:.41;
    const age=t-burst;
    for(const {m,x,z,phase,height,radius} of droplets){
      const dt=age-phase,vy=(2.45+height*2.8)*power;
      const y=dt*(vy-7.8*dt);
      m.visible=dt>0&&y>-.06;
      if(!m.visible)continue;
      const distance=.31+dt*(.86+height);
      const r=radius*(.46+.54*power);
      m.position.set(x*distance,y,z*distance);
      m.scale.set(r,r*(1+.25*Math.abs(vy-15.6*dt)),r);
      m.rotation.z=-x*(vy-15.6*dt)*.14;
    }
    inner(age,power);outer(age+.32,power*.68);
    frame.updateMatrixWorld(true);
  }
  return {frame,water};
}

export function waterReaction(scene,E,map,wipe,returnToDoor){
  const {camera,tomori,characters}=scene;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const point=new E.Vector3();
  // The same reverse angle is shared by every coastline. Hide the fair
  // as a single layer, including boats that can travel in front of the lens.
  const district=scene.gullPoint.district;
  const iris=document.createElement('div');
  iris.className='splash-iris';iris.hidden=true;document.body.append(iris);
  function close(f){
    wipe.value=f;
    iris.hidden=f<=0;
    if(f>0)iris.style.setProperty('--opening',Math.max(-2,73-75*f)+'vmax');
  }
  let set,started=null,returned=null,saved;
  function begin(now){
    if(started!==null)return;
    if(!tomori){returnToDoor();return;}
    started=now;
    saved={zoom:camera.zoom,near:camera.near,fair:district.visible};
    district.visible=false;
    set??=makeWaterSet(scene,E);
    set.frame.visible=true;
    characters.disable();map.showWalkHud(false);
    document.body.classList.add('water-reaction');
    pad.walk=false;pad.feel('splash');
    E.play(cue);
  }
  function draw(now){
    if(started===null)return false;
    const t=(now-started)/1000;
    if(returned===null&&t<2.75){
      const {frame,water}=set;
      const {arc,flinch,ga}=waterBeats(t);
      tomori.splash(t,frame);
      water(t);
      const push=reduced.matches?0:ease(t,.06,.65)*.20+arc*.15+flinch*.05+.025*ga;
      const height=(1.63-.82*push)*Math.max(1,.99/camera.aspect);
      const dist=height/(2*Math.tan(camera.fov*Math.PI/360));
      const lookY=.45+.145*arc-.06*ease(t,2.3,2.66);
      camera.near=.04;camera.zoom=1;camera.updateProjectionMatrix();
      camera.position.copy(point.set(.05,lookY+dist*.26,dist).applyMatrix4(frame.matrixWorld));
      camera.up.copy(frame.up);
      camera.lookAt(point.set(-.035*arc,lookY,0).applyMatrix4(frame.matrixWorld));
      camera.updateMatrixWorld(true);
      close(ease(t,2.36,2.7));
      return true;
    }
    if(returned===null){
      returned=now;close(1);
      district.visible=saved.fair;
      set.frame.visible=false;
      camera.near=saved.near;camera.zoom=saved.zoom;camera.updateProjectionMatrix();
      returnToDoor();tomori.endSplash();
    }
    // Allow the follow camera to settle at the doorstep under the closed wipe.
    close(1-ease((now-returned)/1000,.21,.65));
    if(wipe.value===0){
      started=returned=null;
      characters.enable();map.showWalkHud(true);
      document.body.classList.remove('water-reaction');
    }
    return true;
  }
  return {begin,draw,get active(){return started!==null;}};
}
