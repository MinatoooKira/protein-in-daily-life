import {scienceRenderer} from '../science-renderer.js';
import {foldedProtein} from './whey-molecule.js';
import {loadCrystallin} from './crystallin.js';
import {fairMiniatures} from './fair-miniatures.js';
import {ease} from '../muscle-model.js';

export function lensModels(E){
  const canvas=document.createElement('canvas'),renderer=scienceRenderer(E,canvas,{nib:1});
  const scene=new E.Scene(),camera=new E.OrthographicCamera(-1,1,1,-1,1,600);
  const {shell,ring,float}=fairMiniatures(E),group=new E.Group(),molecules=new E.Group();
  group.add(shell,float,ring);scene.add(group,molecules);
  camera.position.z=220;
  const zoom=(span)=>{
    camera.top=camera.right=span;camera.bottom=camera.left=-span;
    camera.updateProjectionMatrix();renderer.render(scene,camera);
  };
  let disposed=false,ready=false;
  const loaded=loadCrystallin().then(data=>{
    if(disposed)return;
    const master=foldedProtein(E,data,p=>p);
    master.material.uniforms.reveal.value=0;
    // The two beta-rich domains stay distinguishable throughout the rotation.
    const ink=master.geometry.attributes.ink;
    data.frames.forEach((f,i)=>{
      if(f.type!=='sheet')return;
      const colour=f.u<84?[1,.73,.34]:[.49,.93,.83];
      for(let j=0;j<10;j++)ink.setXYZ(i*10+j,...colour);
    });
    const distant=master.material.clone();
    distant.uniforms.farTint.value=.61;
    molecules.add(master);
    for(let i=1;i<=34;i++)molecules.add(new E.Mesh(master.geometry,distant));
    ready=true;
  });
  function size(px){
    const n=Math.min(1060,Math.max(360,Math.ceil(px/32)*32));
    if(canvas.width!==n)renderer.setSize(n,n);
  }
  function target(isRing,t,near){
    group.visible=true;molecules.visible=false;
    float.visible=isRing&&near<.53;shell.visible=!isRing;ring.visible=isRing;
    if(isRing){
      const toss=ease(t,.3,1.83),lift=1-toss;
      float.position.set(0,-.018,.01);
      ring.position.set(-.235*lift,.043+.605*lift+.13*Math.sin(toss*Math.PI),0);
      ring.rotation.set(-.44*lift+.43*near,2.18*toss+.22*near,-.48*lift+.23*near);
      float.scale.setScalar(1-ease(near,0,.53));
      group.rotation.set(.34+.022*Math.cos(t*1.48),-.16,.055*Math.sin(t*1.8));
      group.position.y=-.127*lift;
      zoom(.665-.15*near);
    }else{
      shell.rotation.set(1.1+.17*Math.sin(t*1.3),-.15+.27*Math.sin(t*.84),-.21*Math.sin(t*.96));
      group.rotation.set(0,0,-.15+.1*Math.cos(t));group.position.y=-.025;
      zoom(.552);
    }
    return canvas;
  }
  function protein(t,wide){
    if(!ready)return;
    group.visible=false;molecules.visible=true;
    // A loose, non-periodic packing. Zoom out from the very same molecule.
    const span=29+104*wide;
    molecules.children.forEach((m,i)=>{
      const r=i===0?0:28*Math.sqrt(i),a=i*2.399963;
      m.visible=r<span+24&&(i===0||wide>.015);
      if(i!==0)m.scale.setScalar(ease(wide,.015,.29));
      if(!m.visible)return;
      m.position.set(Math.cos(a)*r,Math.sin(a)*r,i===0?0:-6-14*Math.sin(i*2.4));
      m.rotation.set(.19+.22*Math.sin(.73*t+i)+.34*Math.sin(i*3.75),
        1.04+.49*Math.sin(t*.8-1.7+i)+.45*Math.sin(1.47*i),.14*Math.sin(t*.66)+i*2.1);
    });
    zoom(span);
    return canvas;
  }
  // At optical scale a folded molecule is only a few pixels wide.
  // Downsample this very same 3D render once instead of drawing 250 meshes.
  let tile;
  function sample(){
    if(!tile&&ready){
      tile=document.createElement('canvas');tile.width=tile.height=96;
      tile.getContext('2d').drawImage(protein(1.85,0),0,0,96,96);
    }
    return tile;
  }
  function dispose(){
    disposed=true;
    const items=new Set();
    scene.traverse(o=>{if(o.isMesh){items.add(o.geometry);items.add(o.material);}});
    for(const item of items)item.dispose();
    renderer.dispose();
  }
  return {size,target,protein,sample,loaded,dispose};
}
