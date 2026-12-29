import {lagoon} from './title-water.js';
import {readBackboneA} from './ovalbumin.js';
import {chainGeometry} from './actomyosin.js';
import {lettering} from './title-type.js';

// The colour pass stores a surface ID in alpha. The second buffer carries
// depth and pen coverage for the same outline and palette pass as the island.
const vertex=`
  #include <common>
  #include <shadowmap_pars_vertex>
  #ifdef BACKBONE
    attribute float detail;
    attribute float exposure;
  #else
    attribute float face;
  #endif
  varying vec3 vNormal, vModel;
  varying float vKind, vLight;
  void main(){
    #ifdef BACKBONE
      vKind=detail;
      vLight=exposure;
    #else
      vKind=face;
      vLight=1.;
    #endif
    vModel=position;
    vec3 transformedNormal=normalize(normalMatrix*normal);
    vNormal=transformedNormal;
    vec4 worldPosition=modelMatrix*vec4(position,1.);
    #include <shadowmap_vertex>
    gl_Position=projectionMatrix*viewMatrix*worldPosition;
  }`;

const fragment=`
  layout(location=1) out highp vec4 gInfo;
  #include <common>
  #include <packing>
  #include <shadowmap_pars_fragment>
  varying vec3 vNormal,vModel;
  varying float vKind,vLight;
  uniform sampler2D tNoise;

  void main(){
    vec3 n=normalize(vNormal);
    vec3 light=normalize(vec3(-.49,.74,.54));
    vec2 sampleAt=vModel.xy+.57*vModel.z;
    #ifdef BACKBONE
      if(n.z<0.)n=-n;
      float sun=dot(n,light);
      vec3 tooth=texture2D(tNoise,sampleAt*.14).rgb;
      float strand=smoothstep(.86,.95,vKind);
      float helix=smoothstep(.57,.74,vKind)-strand;
      vec3 pigment=mix(vec3(.57,.795,.455),vec3(.075,.386,.327),strand);
      pigment=mix(pigment,vec3(.874,.245,.144),helix);
      vec3 shade=mix(vec3(.084,.253,.181),vec3(.019,.079,.102),strand);
      shade=mix(shade,vec3(.263,.065,.060),helix);
      float lightness=.32*smoothstep(-.65,.78,sun)+.32*smoothstep(-.16,-.09,sun)
                     +.36*smoothstep(.43,.50,sun);
      vec3 color=mix(shade,pigment,lightness);
      color*=mix(vec3(.46,.59,.65),vec3(1.),vLight);
      color+=vec3(.14,.11,.06)*smoothstep(.82,.94,sun);
      color+=vec3(.039,.112,.12)*max(0.,-n.y)*vLight;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        DirectionalLightShadow lamp=directionalLightShadows[0];
        float visible=getShadow(directionalShadowMap[0],lamp.shadowMapSize,
          lamp.shadowIntensity,lamp.shadowBias,lamp.shadowRadius,vDirectionalShadowCoord[0]);
        color*=mix(vec3(.48,.60,.68),vec3(1.),smoothstep(.15,.83,visible));
      #endif
      float id=.34;
    #else
      // Ivory paint over a thin amber undercoat. Brush marks stay on
      // the block as it tilts, and are slightly stronger at the sawn ends.
      float sun=dot(n,light);
      vec3 tooth=texture2D(tNoise,sampleAt*.03).rgb;
      vec2 grainAt=vec2(sampleAt.x+.095*sampleAt.y,sampleAt.y+.045*sampleAt.x);
      float grain=texture2D(tNoise,grainAt*vec2(.016,.14)+.031*tooth.rg).b;
      vec3 color;
      if(vKind>.95){
        float warm=smoothstep(-51.,51.,vModel.y-.28*vModel.x+13.*(tooth.g-.5));
        color=mix(vec3(.893,.756,.507),vec3(1.05,1.,.876),warm);
        color*=.92+.19*sun;
        color+=.09*(grain-.5)+.086*(tooth.g-.5);
      }else if(vKind>.6){
        float lit=smoothstep(-.26,.78,sun);
        color=mix(vec3(.615,.465,.26),vec3(1.18,1.08,.89),lit);
        color+=.10*(grain-.5);
      }else if(vKind>.36){
        color=mix(vec3(.458,.303,.163),vec3(.93,.69,.32),.58+.42*sun);
      }else{
        float bounce=max(0.,-n.y);
        color=mix(vec3(.026,.079,.101),vec3(.219,.394,.337),smoothstep(-.45,.75,sun));
        color+=vec3(.04,.087,.071)*bounce+vec3(.19,.13,.057)*smoothstep(20.,24.,-vModel.z);
        color*=.65+.35*smoothstep(9.,21.,-vModel.z);
        color*=.93+.14*grain;
      }
      float id=.64+.15*step(.58,vKind);
    #endif
    float paper=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))-.5;
    color*=1.+.067*(tooth.r-.5)+.049*paper;
    float ink=mix(.43,1.,smoothstep(.11,.23,tooth.g*tooth.b));
    gl_FragColor=vec4(color,id);
    gInfo=vec4(1.-gl_FragCoord.z,vec2(.5),ink);
  }`;

function pigment(E,noise,backbone){
  const uniforms=E.UniformsUtils.clone(E.UniformsLib.lights);
  uniforms.tNoise={value:noise};
  return new E.ShaderMaterial({side:2,vertexShader:vertex,fragmentShader:fragment,
    defines:backbone?{BACKBONE:1}:{},lights:true,uniforms});
}

// Estimate ambient light along the ribbon once. A nearby loop shades its
// neighbour, including on the side facing away from the directional light.
function shelter(E,g,residues){
  const {position,normal}=g.attributes;
  const exposure=new Float32Array(position.count);
  const p=new E.Vector3(),n=new E.Vector3();
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    n.fromBufferAttribute(normal,i).normalize();
    let occlusion=0;
    for(const {p:[x,y,z]} of residues){
      const a=x-p.x,b=y-p.y,c=z-p.z;
      const d=a*a+b*b+c*c;
      if(d>144)continue;
      const facing=Math.max(0,n.x*a+n.y*b+n.z*c);
      occlusion+=(1-d/144)*facing/(6+d);
    }
    exposure[i]=Math.exp(-1.28*occlusion);
  }
  g.setAttribute('exposure',new E.Float32BufferAttribute(exposure,1));
}

// Keep the lowest turn of the chain clear of the start control at any
// azimuth. Project onto the inclined plane through the camera and the safe
// lower screen edge. A sphere around this asymmetric fold leaves a large gap.
function bottomClearance(E,mesh,camera){
  const vertices=mesh.geometry.attributes.position.array;
  const normal=new E.Vector3(),inverse=new E.Quaternion();
  return (root,scale,distance,edge)=>{
    const slope=2*Math.tan(camera.fov*Math.PI/360)*edge;
    inverse.copy(root.quaternion).invert();
    normal.set(0,-1,slope).applyQuaternion(inverse);
    let extent=-Infinity;
    for(let i=0;i<vertices.length;i+=3){
      const h=vertices[i]*normal.x+vertices[i+1]*normal.y+vertices[i+2]*normal.z;
      if(h>extent)extent=h;
    }
    return scale*(extent+mesh.position.dot(normal))-distance*slope;
  };
}

export async function makeCover(E,scene,noise){
  const clock={value:0},aspect={value:1};
  const group=lettering(E,pigment(E,noise,false));
  const chain=new E.Group();
  scene.add(lagoon(E,scene.camera,noise,clock,aspect),chain,group);
  const lamp=new E.DirectionalLight();
  lamp.position.set(-10,14,169);
  lamp.castShadow=true;
  lamp.shadow.mapSize.set(1024,1024);
  Object.assign(lamp.shadow.camera,{left:-66,right:66,top:66,bottom:-66,near:50,far:300});
  lamp.shadow.camera.updateProjectionMatrix();
  lamp.shadow.bias=-.001;
  scene.add(lamp);

  let clearance=()=>0;
  if(new URLSearchParams(location.search).get('scene')==='fair')return {clock,aspect,chain,group,clearance};
  try{
    // One beta-lactoglobulin chain from the later drink lesson. Keep every
    // observed residue, including the turns connecting the beta strands.
    const response=await fetch('./assets/structures/2BLG.pdb',{signal:AbortSignal.timeout?.(25000)});
    if(!response.ok)throw Error(String(response.status));
    const residues=readBackboneA(await response.text(),162,'2BLG');
    const g=chainGeometry(E,[residues],1.13);
    shelter(E,g,residues);
    g.computeBoundingSphere();
    const mesh=new E.Mesh(g,pigment(E,noise,true));
    mesh.position.copy(g.boundingSphere.center).negate();
    mesh.receiveShadow=mesh.castShadow=true;
    chain.add(mesh);
    clearance=bottomClearance(E,mesh,scene.camera);
  }catch(error){
    console.warn('Title will run without its 2BLG model',error);
  }
  return {clock,aspect,chain,group,clearance};
}
