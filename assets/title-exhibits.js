import {modellingKit} from './gull-point/model.js';
import {breakfastTruck} from './gull-point/breakfast-stop.js';
import {mill,flag} from './gull-point/greens.js';
import {tower,skiff} from './gull-point/fair-venues.js';
import {crag} from './gull-point/fair-coast.js';
import {rosette} from './gull-point/coastal-planting.js';

// Read the same 16 x 16 palette and painted canvas that the walking scene
// uses. A view-space key lights the little models as the player turns them.
function paint(E,atlas,noise){
  const uniforms=E.UniformsUtils.clone(E.UniformsLib.lights);
  uniforms.tColors={value:atlas};
  uniforms.titleShade={value:1};
  uniforms.tNoise={value:noise};
  return new E.ShaderMaterial({
    uniforms,lights:true,
    vertexShader:`
      #include <common>
      #include <shadowmap_pars_vertex>
      attribute int surfaceId;
      varying vec3 vNormal,local;
      varying vec2 vUv;
      flat varying float face;
      varying vec2 screen;
      void main(){
        local=position;vUv=uv;
        face=.12+.39*fract(float(surfaceId)*.0000917);
        vec3 transformedNormal=normalMatrix*normal;
        vNormal=length(transformedNormal)>.00001?normalize(transformedNormal):vec3(0.,0.,1.);
        vec4 worldPosition=modelMatrix*vec4(position,1.);
        #include <shadowmap_vertex>
        gl_Position=projectionMatrix*viewMatrix*worldPosition;
        screen=gl_Position.yw;
      }`,
    fragmentShader:`
      layout(location=1) out highp vec4 gInfo;
      #include <common>
      #include <packing>
      #include <shadowmap_pars_fragment>
      uniform sampler2D tColors,tNoise;
      uniform float titleShade;
      varying vec3 vNormal,local;
      varying vec2 vUv;
      flat varying float face;
      varying vec2 screen;
      void main(){
        vec3 n=normalize(vNormal);
        vec3 pigment=texture2D(tColors,vUv).rgb;
        vec3 grain=texture2D(tNoise,local.xy*.78+local.z*vec2(.52,-.37)).rgb;
        float sun=dot(n,normalize(vec3(-.6,.9,.57)));
        float light=.08+.51*smoothstep(-.48,.9,sun)+.41*smoothstep(.20,.29,sun);
        vec3 color=pigment*mix(vec3(.26,.39,.45),vec3(1.03,1.005,.96),light);
        color+=max(0.,-n.y)*vec3(.008,.037,.04);
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow lamp=directionalLightShadows[0];
          float visible=getShadow(directionalShadowMap[0],lamp.shadowMapSize,
            lamp.shadowIntensity,lamp.shadowBias,lamp.shadowRadius,vDirectionalShadowCoord[0]);
          color*=mix(vec3(.44,.53,.62),vec3(1.),smoothstep(.17,.8,visible));
        #endif
        // Let light return to the model as the lettering rolls away.
        float underType=1.-smoothstep(.20,.50,abs(screen.x/screen.y-.12));
        color*=mix(vec3(1.),vec3(.59,.67,.72),underType*titleShade);
        color*=1.+.085*(grain.r-.5);
        gl_FragColor=vec4(color,face);
        gInfo=vec4(1.-gl_FragCoord.z,vec2(.5),mix(.63,1.,smoothstep(.13,.21,grain.g*grain.b)));
      }`
  });
}

function at(K,parent,x,y,z,scale=1){
  const node=new K.E.Group();
  node.position.set(x,y,z);node.scale.setScalar(scale);parent.add(node);
  return node;
}
function grasses(K,parent,locations){
  let seed=175;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const [x,y,z,scale] of locations)rosette(K,at(K,parent,x,y,z,scale),rand,false);
}

function windmill(K,root){
  // A cutaway of the putting green keeps the actual sail axle and arch.
  const scene=at(K,root,0,-1.235,0);
  const green=[[-2,-.68],[-1.28,-1.32],[.55,-1.32],[1.68,-.52],[2.12,.56],[1.19,1.29],[-1.17,1.29],[-2.08,.54]];
  const hole=K.circle(1.03,.44,.12);
  K.plate(scene,green,.14,-.27,'stone','shade',false,[hole]);
  K.plate(scene,green.map(([x,z])=>[.976*x,z*.97]),.201,.14,'leaf','pine',false,[hole]);
  K.plate(scene,K.circle(1.03,.44,.16),.206,.195,'ivory','stone',false,[hole]);
  K.plate(scene,hole,.132,.093,'ink','iron');
  for(let i=0;i<green.length;i++){
    const [x,z]=green[i],[u,w]=green[(i+1)%green.length];
    K.timber(scene,[x,.211,z],[u,.211,w],.075,.082,'cedar');
  }
  const rotor=mill(K,at(K,scene,-.56,.002,-.82));
  flag(K,scene,1.03,.44,1);
  const ball=K.part(scene,new K.E.SphereGeometry(.104,14,10),'white');
  ball.position.set(-.56,.305,.88);
  grasses(K,scene,[[-1.67,.2,-.34,.66],[-1.49,.2,-.68,.78],[.56,.2,-.97,.65],[1.55,.2,.3,.75]]);
  return [rotor];
}

function headland(K,root){
  const rocks=at(K,root,-1.12,-2.29,-.32);
  tower(K,rocks);
  for(const [i,[x,z,r,h]] of [[-1.08,-.13,1.01,.63],[-.34,.93,.72,.24],[.68,.78,.47,.23],
    [1.01,-.05,.72,.44],[.8,-1,.81,.62],[-.76,-1.15,.88,.69],[-1.42,.84,.59,.19]].entries()){
    crag(K,rocks,x,z,r,h,3.8*i,i%2?'shade':'stone');
  }
  grasses(K,rocks,[[-1.25,.57,.03,1.14],[-1.4,.51,-.28,.8],[1.11,.36,.15,.86],[.78,.53,-1.14,1.15]]);
  const boat=at(K,root,1.89,-2.49,.66,1.12);
  boat.rotation.y=1.16;skiff(K,boat);
  return [boat];
}

export async function makeExhibits(E,scene,atlas,noise,market){
  const [[cab,pot]]=await Promise.all([market,document.fonts.load('400 64px "Pelago Prose"','EGG STOP').catch(()=>{})]);
  const material=paint(E,atlas,noise);
  const kit=modellingKit(E,material);
  const models=[];
  function add(name,build,scale,pitch,yaw,motion){
    const {group,pieces}=kit.exhibit(name,g=>build(kit,g));
    group.visible=false;
    scene.add(group);
    models.push({name,group,scale,pitch,yaw,animate(t,shade){
      material.uniforms.titleShade.value=shade;
      motion?.(t,...pieces);
    }});
  }
  if(cab.attributes.surfaceId&&pot.attributes.surfaceId){
    add('EGG STOP',(K,g)=>{breakfastTruck(K,at(K,g,.08,-1.54,-.22),{cab,pot});},11.15,.219,.385);
  }
  add('Gull Point',windmill,11.25,.25,-.41,(t,rotor)=>{
    rotor.rotation.z=.20+t*.68;
  });
  add('Beacon Ridge',headland,7.11,.155,-.27,(t,boat)=>{
    boat.position.y=-2.49+.089*Math.sin(t*1.72);
    boat.rotation.x=.045*Math.sin(t*1.84);
    boat.rotation.z=.077*Math.sin(t*1.38);
  });
  return models;
}
