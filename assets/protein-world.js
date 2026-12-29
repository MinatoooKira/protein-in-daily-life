import {readOvalbumin,copyCount} from './ovalbumin.js';
import {cartoonChain,ribbonTrace} from './protein-cartoon.js';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
function ease(x){const t=clamp(x);return t*t*(3-2*t);}

function fluidField(E){
  const geo=new E.BufferGeometry();
  geo.setAttribute('position',new E.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const mat=new E.ShaderMaterial({uniforms:{clock:{value:0},aspect:{value:1},gel:{value:0}},
    vertexShader:`varying vec2 uvScreen;
      void main(){uvScreen=position.xy;gl_Position=vec4(position.xy,.9999,1.);}`,
    fragmentShader:`layout(location=1) out highp vec4 gInfo;
    uniform float clock,aspect,gel;varying vec2 uvScreen;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.63,239.42)))*43758.54);}
    float particles(vec2 p,float t){
      vec2 id=floor(p),f=fract(p)-.5;float n=hash(id);
      f-=.29*vec2(sin(n*18.+t*.41),cos(n*9.+t*.35));
      f.y+=.03*sin(t+f.x*3.);
      return (1.-smoothstep(.021,.055+.022*n,length(f)))*(.23+.77*n);
    }
    void main(){
      vec2 p=uvScreen*vec2(aspect,1.);float t=clock;
      float wash=exp(-.60*dot(p-vec2(-.26,.38),p-vec2(-.26,.38)));
      vec3 col=mix(vec3(.025,.091,.105),vec3(.12,.32,.32),wash);
      float flow=sin(p.x*1.6-p.y*2.9+.64*sin(p.y*3.4+.14*t)+.16*t);
      col+=vec3(.009,.023,.016)*smoothstep(.12,.95,flow);
      float suspended=particles(p*3.1+vec2(t*.038,t*.019),t);
      suspended+=.58*particles(p*5.7+vec2(-t*.023,t*.035),t*.8);
      col+=vec3(.17,.23,.19)*suspended;
      col+=vec3(.018,.016,.007)*gel;
      gl_FragColor=vec4(col,.50);gInfo=vec4(0.,.5,.92,1.);
    }`});
  const mesh=new E.Mesh(geo,mat);mesh.frustumCulled=false;
  return {mesh,uniforms:mat.uniforms};
}

function fieldNotes(){
  const panel=document.createElement('section');
  panel.className='protein-view';panel.setAttribute('aria-label','Molecular view');
  panel.innerHTML=`<div class="protein-orbit" role="group" tabindex="0" aria-label="Rotate the molecule with arrow keys or drag"></div>
    <aside class="protein-note"><strong></strong><span></span></aside>
    <div class="protein-actions" hidden><button type="button">Explore the planet</button><button type="button">Watch again</button><button type="button">Back to breakfast</button></div>`;
  document.body.append(panel);
  const orbit=panel.querySelector('.protein-orbit'),name=panel.querySelector('strong'),detail=panel.querySelector('span');
  const actions=panel.querySelector('.protein-actions');
  const [explore,again,breakfast]=actions.querySelectorAll('button');
  breakfast.onclick=()=>{const url=new URL(location.href);url.searchParams.set('scene','breakfast');location.assign(url);};
  let yaw=0,pitch=0,pointer=null,lastX,lastY;
  function rotate(x,y){yaw+=x;pitch=clamp(pitch+y,-1.0,1.0);}
  orbit.onpointerdown=e=>{
    if(pointer!==null)return;
    pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;orbit.setPointerCapture(pointer);
  };
  orbit.onpointermove=e=>{
    if(pointer!==e.pointerId)return;
    rotate((e.clientX-lastX)*.009,(e.clientY-lastY)*.009);
    lastX=e.clientX;lastY=e.clientY;
  };
  orbit.onlostpointercapture=()=>{pointer=null;};
  orbit.onkeydown=e=>{
    const directions={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,-.14],ArrowDown:[0,.14]};
    if(directions[e.key]){e.preventDefault();rotate(...directions[e.key]);}
  };
  return {get yaw(){return yaw;},get pitch(){return pitch;},
    label(title,caption){name.textContent=title;detail.textContent=caption;},
    reset(){yaw=0;pitch=0;actions.hidden=true;},
    next(){actions.hidden=false;return new Promise(resolve=>{
      again.onclick=()=>{actions.hidden=true;resolve('repeat');};
      explore.onclick=()=>{actions.hidden=true;resolve('planet');};
    });}, remove(){panel.remove();}
  };
}

export async function exploreProtein(scene,E,say,wipe){
  const response=await fetch('./assets/structures/1OVA.pdb');
  if(!response.ok)throw Error('Ovalbumin coordinates unavailable');
  const residues=readOvalbumin(await response.text()),frames=ribbonTrace(residues);
  const room=new E.Group(),models=new E.Group(),field=fluidField(E);
  room.name='Inside the egg white';room.position.set(190,240,180);
  room.add(field.mesh,models);scene.add(room);models.scale.setScalar(.021);
  const chains=Array.from({length:copyCount},(_,i)=>{
    const chain=cartoonChain(E,residues,frames,i);models.add(chain.group);return chain;
  });
  const notes=fieldNotes(),state={unfold:0,gather:0,contact:0,free:0};
  const pair=chains.filter(c=>c.contactPosition);
  const contactCenter=new E.Vector3().fromArray(pair[0].contactPosition)
    .add(new E.Vector3().fromArray(pair[1].contactPosition)).multiplyScalar(.5);
  const aim=new E.Vector3();
  const camera=scene.camera,viewOrigin=room.position;
  scene.waterScene.visible=false;scene.characters.mesh.visible=false;
  camera.near=.12;camera.far=52;camera.zoom=1;camera.updateProjectionMatrix();
  const start=performance.now(),peers=[[0,0,0],[-128,64,-56],[36,111,-80],[129,-41,-78],[-92,-80,-100]];
  let dragX=0,dragY=0;
  function draw(){
    const t=(performance.now()-start)/1000, g=state.gather,u=state.unfold, aspect=camera.aspect;
    const wide=ease((aspect-.57)/.54);
    field.uniforms.clock.value=t;field.uniforms.aspect.value=aspect;field.uniforms.gel.value=g;
    dragX=lerp(dragX,notes.pitch,.16);dragY=lerp(dragY,notes.yaw,.16);
    models.rotation.set(dragX-.10+.045*Math.sin(t*.25),dragY+.25*(1-u)+.10*Math.sin(t*.27),
      (1-wide)*(.94*u-.37*g)+.035*Math.sin(t*.22));
    for(let i=0;i<chains.length;i++){
      const chain=chains[i],hero=i===0;
      const travel=hero?g:ease((g-.03*(i-1))/.87);
      chain.group.visible=hero||g>.005;
      if(!chain.group.visible)continue;
      const amount=hero?u:ease((g-.13-.025*(i%3))/.64);
      const center=chain.pose(amount),far=peers[i];
      chain.group.position.set((far[0]-center[0])*(1-travel),(far[1]-center[1])*(1-travel),(far[2]-center[2])*(1-travel));
      chain.uniforms.reveal.value=hero?1:ease(g/.22);
      chain.uniforms.focus.value=state.contact;
    }
    const nativeHalf=Math.max(53,39/aspect);
    const soloHalf=Math.max(lerp(97,48,wide),lerp(77,117,wide)/aspect);
    const gelHalf=Math.max(112,lerp(111,126,wide)/aspect);
    const overview=lerp(lerp(nativeHalf,soloHalf,u),gelHalf,g);
    const half=lerp(overview,Math.max(30,27/aspect),state.contact)*.021;
    models.localToWorld(aim.copy(contactCenter));
    aim.lerp(viewOrigin,1-state.contact);
    aim.y-=half*lerp(.27,.07,state.free);
    camera.position.copy(aim);camera.position.z+=half/Math.tan(camera.fov*Math.PI/360);
    camera.up.set(0,1,0);camera.lookAt(aim);camera.updateMatrixWorld(true);
  }
  scene.beforeRenderCbs.push(draw);
  for(;;){
    state.unfold=0;state.gather=0;state.contact=0;state.free=0;dragX=0;dragY=0;notes.reset();draw();
    notes.label('Folded ovalbumin','PDB 1OVA  /  Chain A  /  Drag to rotate');
    await E.tween(wipe,{to:{value:0},duration:.70});
    await say("Before the pan warmed up, the white was mostly water. Floating in it were folded proteins. This one is ovalbumin.");
    await say("I can follow one chain all the way around! The spirals are helices. The flat arrows are strands that form sheets.");
    notes.label('Heat denaturation','1OVA chain A  /  Illustrated motion');
    await E.tween(state,{to:{unfold:1},duration:4.4,ease:'inOut1'});
    await say("Heat loosens contacts inside the fold. Parts of the chain open up, exposing patches that were tucked away. That's denaturation.");
    notes.label('Chains coming together','Copies of 1OVA  /  Illustrated motion');
    await E.tween(state,{to:{gather:1},duration:5.0,ease:'inOut1'});
    notes.label('Where two chains meet','Coral and blue  /  Illustrative contact');
    await E.tween(state,{to:{contact:1},duration:1.65,ease:'inOut1'});
    await say("Here the coral chain winds past the blue one. Exposed patches can stick together. Some chains also form new chemical bonds.");
    notes.label('An egg-white gel','Five copies of chain A  /  Illustrative network');
    await E.tween(state,{to:{contact:0},duration:1.65,ease:'inOut1'});
    await say("Water stays in the spaces between chains. That's why the white holds its shape. The clusters scatter light, so it looks white, too.");
    await E.tween(state,{to:{free:1},duration:.55,ease:'inOut1'});
    const next=await notes.next();
    await E.tween(wipe,{to:{value:1},duration:.36});
    if(next==='planet')break;
  }
  scene.beforeRenderCbs.splice(scene.beforeRenderCbs.indexOf(draw),1);
  notes.remove();room.removeFromParent();
  room.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
}
