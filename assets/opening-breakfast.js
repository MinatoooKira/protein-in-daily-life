import {friedEgg} from './fried-egg.js';
import {fryingPan,panSize} from './frying-pan.js';
import {breakfastPlate} from './gull-point/breakfast-plate.js';
import {scienceRenderer} from './science-renderer.js';
import {ease} from './muscle-model.js';

// Use the truck's enamel dish in the portrait camera. Its individual bands
// normally get their colour from the terrain atlas in the world pass.
function enamelPlate(E,root){
  const positions=[],tints=[];
  const palette={ivory:0xfff1cc,shade:0x79a69d,marine:0x26565b,teal:0x318e8b};
  const plate=breakfastPlate({E,root,surface(_,points,indices,paint){
    const c=new E.Color(palette[paint]).toArray();
    for(const i of indices){
      positions.push(...points[i]);
      tints.push(...c);
    }
  }});
  const geo=new E.BufferGeometry();
  geo.setAttribute('position',new E.Float32BufferAttribute(positions,3));
  geo.setAttribute('tint',new E.Float32BufferAttribute(tints,3));
  geo.computeVertexNormals();
  const mat=new E.ShaderMaterial({
    vertexShader:`
      attribute vec3 tint;
      varying vec3 pigment,n;
      varying vec2 at;
      void main(){
        pigment=tint;n=normalMatrix*normal;at=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 pigment,n;
      varying vec2 at;
      void main(){
        float sun=dot(normalize(n),normalize(vec3(-.43,.68,.59)));
        float shadow=1.-smoothstep(.77,1.07,length((at-vec2(.007,.006))/vec2(.131,.114)));
        vec3 c=pigment*(.47+.31*smoothstep(-.4,.15,sun)+.23*smoothstep(.71,.81,sun));
        c*=mix(vec3(1.),vec3(.62,.54,.42),shadow);
        gl_FragColor=vec4(c,1.);
      }`
  });
  plate.add(new E.Mesh(geo,mat));
  return plate;
}

// One live egg for both pages. Everything, including the wet front, is
// evaluated at the film time so scrubbing backwards restores the raw egg.
export function openingBreakfast(E){
  const canvas=document.createElement('canvas');
  const scene=new E.Scene(),root=new E.Group();scene.add(root);
  const pan=fryingPan(root,E,new E.Vector3(),{singleTarget:true});
  const contact=pan.getObjectByName('Skillet body').material.uniforms.contact.value;
  const plate=enamelPlate(E,root);
  const egg=friedEgg(root,E,{clearAlbumen:true,singleTarget:true});
  const camera=new E.OrthographicCamera(-1,1,1,-1,.1,3);
  const renderer=scienceRenderer(E,canvas,{linear:true,nib:1.04});
  let previousSize=0;
  return {
    draw(g,span,hero,time,served){
      // Extra camera room for the raised handle. Keep the same render
      // resolution from the first appearance to the last shrink frame.
      const overscan=1.5;
      const size=Math.ceil(Math.min(960,hero*overscan*Math.min(devicePixelRatio,1.6)));
      if(size!==previousSize){renderer.setSize(size,size);previousSize=size;}
      const arrive=ease(time,.45,1.38);
      const spread=ease(time,.68,1.49);
      const heat=served?1:ease(time,1.48,3.55);
      const wobble=Math.sin(time*1.9);
      const angle=(served?.78:.90)+.092*Math.sin(time*1.37)-.29*(1-arrive);
      const half=(served?.187:.16)*overscan;
      camera.left=camera.bottom=-half;camera.right=camera.top=half;
      camera.position.set(0,Math.sin(angle),Math.cos(angle));
      camera.lookAt(0,0,0);camera.updateProjectionMatrix();
      root.position.set(served?0:-.014,served?-.019:.026,0);
      pan.visible=!served;plate.visible=served;
      pan.rotation.y=-1.047+.135*Math.cos(1.03*time)+.065*(1-arrive);
      plate.rotation.y=.35*Math.sin(time);
      egg.group.scale.setScalar(served?1.52:1.10);
      egg.group.position.y=served?.019:panSize.floorHeight+.00065;
      egg.group.rotation.y=-.29+.17*Math.sin(time*1.23);
      // Conserve the white's volume as the pool runs across the pan.
      const sx=.62+.38*spread,sz=.71+.29*spread;
      egg.white.scale.set(sx,1/(sx*sz),sz);
      egg.uniforms.set.value=heat;egg.uniforms.time.value=time;
      const settle=(1-spread)*.009;
      egg.yolk.position.set(-.008,.007+settle,-.003);
      egg.yolk.scale.set(.055-settle,.022+settle+.0007*wobble*(1-heat),.053-settle);
      contact.set(0,0,.7*heat);
      renderer.render(scene,camera);
      const edge=span*overscan;
      g.drawImage(canvas,-edge/2,-edge/2,edge,edge);
    },
    dispose(){
      const resources=new Set();
      scene.traverse(m=>{if(m.isMesh){resources.add(m.geometry);resources.add(m.material);}});
      for(const resource of resources)resource.dispose();
      renderer.dispose();
    }
  };
}
