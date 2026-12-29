import {scienceRenderer} from '../science-renderer.js';
import {readOvalbumin,copyCount} from '../ovalbumin.js';
import {cartoonChain,ribbonTrace} from '../protein-cartoon.js';

const clamp=t=>Math.min(1,Math.max(0,t));
let source;
export function loadAlbumen(){
  if(!source)source=fetch('./assets/structures/1OVA.pdb').then(response=>{
    if(!response.ok)throw Error('Missing ovalbumin structure');
    return response.text();
  }).then(readOvalbumin).catch(error=>{source=undefined;throw error;});
  return source;
}

export function albumenLens(E,canvas,residues){
  const renderer=scienceRenderer(E,canvas,{linear:true,nib:.91});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  const view=new E.Scene(),camera=new E.OrthographicCamera(-55,55,55,-55,1,900);
  const group=new E.Group();view.add(group);camera.position.z=380;
  const frames=ribbonTrace(residues);
  const chains=Array.from({length:copyCount},(_,i)=>{
    const chain=cartoonChain(E,residues,frames,i,{inset:true});group.add(chain.group);return chain;
  });
  const sites=[[0,0,0],[-105,80,-30],[80,95,-60],[112,-52,-62],[-105,-60,-57]];
  // Blue markers stand for the water retained in the gaps in the gel.
  const waterShape=new E.SphereGeometry(2.12,10,8);
  const waterInk=new E.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{opacity:{value:0}},
    vertexShader:`varying vec3 face;void main(){face=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 face;uniform float opacity;void main(){
      float sheen=smoothstep(.68,.75,dot(normalize(face),normalize(vec3(-.4,.7,.6))));
      gl_FragColor=vec4(mix(vec3(.13,.5,.98),vec3(.69,.98,1.),sheen),opacity);
      #include <colorspace_fragment>
    }`});
  const waterSites=[[-58,37,-8],[-37,26,4],[-22,8,0],[-12,36,3],[15,8,-7],
    [38,19,6],[-40,-8,2],[6,-12,7],[31,-14,-8],[56,24,0],[-15,-26,-4],[28,42,-4]];
  const water=waterSites.map(()=>{const dot=new E.Mesh(waterShape,waterInk);group.add(dot);return dot;});
  let previousSize=0;
  return {
    draw(size,time,opening,together){
      if(size!==previousSize){renderer.setSize(size,size,false);previousSize=size;}
      const extent=37+59*opening-16*together;
      camera.left=camera.bottom=-extent;camera.right=camera.top=extent;camera.updateProjectionMatrix();
      group.rotation.set(-.18+.06*Math.sin(time*.23),.20+.20*Math.sin(time*.21),-.16+.16*together);
      chains.forEach((chain,i)=>{
        chain.group.visible=!i||together>.001;
        if(!chain.group.visible)return;
        const p=i?clamp((together-.035*(i-1))/.83):together;
        const center=chain.pose(i?clamp(p*1.25):opening);
        chain.group.position.set(...sites[i].map((v,j)=>(v-center[j])*(1-p)));
        chain.uniforms.reveal.value=i?clamp(p*5):1;
        chain.uniforms.focus.value=together;
      });
      waterInk.uniforms.opacity.value=together;
      water.forEach((dot,i)=>{
        dot.visible=together>.005;
        if(!dot.visible)return;
        const [x,y,z]=waterSites[i],drift=3.8-2.7*together;
        dot.position.set(x+drift*Math.sin(time*.79+i),y+drift*Math.cos(time*.92+i*2.3),z);
      });
      renderer.render(view,camera);
    },
    dispose(){
      for(const chain of chains)chain.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      waterShape.dispose();waterInk.dispose();
      renderer.dispose();
    }
  };
}
