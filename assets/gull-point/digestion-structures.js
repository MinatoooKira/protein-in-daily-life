import {muscleLocation} from '../muscle-location.js';
import {scienceRenderer} from '../science-renderer.js';
import {add,sub,scale,unit,mix} from '../ovalbumin.js';
import {ease} from '../muscle-model.js';
import {loadWhey} from './shake-structure.js';
import {foldedProtein,solventFrame,geometry,enamel} from './whey-molecule.js';
import {openWheySegment,cleavageSites} from './digestion-peptide.js';

const lerp=(a,b,t)=>a+(b-a)*t;
const pigments={gold:[1,.76,.39],carbon:[.51,.80,.73],oxygen:[.99,.56,.44],nitrogen:[.49,.73,.88],bond:[.79,.84,.71],light:[.98,.87,.60]};
// The same ribbon vertices travel from their deposited positions to the opened
// backbone. Off-camera folds recede as the camera selects this short stretch.
function openingRibbon(E,data,rig,axes){
  const mesh=foldedProtein(E,data,axes),g=mesh.geometry,positions=[],normals=[];
  for(const f of data.frames){
    const id=Math.floor(f.u)+1,blend=f.u%1;
    const opened=p=>mix(rig.place(p,id),rig.place(p,id+1),blend);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5,n=add(scale(f.side,Math.cos(a)),scale(f.normal,Math.sin(a)));
      const at=opened(f.center),next=opened(add(f.center,n));
      const norm=unit(sub(next,at));
      positions.push(...add(at,scale(norm,.50)));normals.push(...norm);
    }
  }
  g.setAttribute('openPosition',new E.Float32BufferAttribute(positions,3));
  g.setAttribute('openNormal',new E.Float32BufferAttribute(normals,3));
  const mat=mesh.material;mat.uniforms.opening={value:0};mat.uniforms.detail={value:0};
  mat.vertexShader=`
    attribute vec3 ink,openPosition,openNormal;attribute float tag;
    uniform float opening,detail;varying vec3 pigment,face;varying float depth,visibility;
    void main(){
      vec3 p=mix(position,openPosition,opening);
      vec4 eye=modelViewMatrix*vec4(p,1.);depth=eye.z;
      float middle=1.-smoothstep(5.,7.5,abs(tag-36.));
      visibility=1.-max(detail,opening*(1.-middle));
      pigment=mix(ink,vec3(.55,.86,.76),opening*.5);
      pigment=mix(pigment,vec3(1.,.76,.40),1.-smoothstep(.42,.95,abs(tag-36.)));
      face=normalMatrix*mix(normal,openNormal,opening);gl_Position=projectionMatrix*eye;
    }`;
  mat.fragmentShader='varying float visibility;\n'+mat.fragmentShader.replace('vec3 n=normalize(face);',
    'if(visibility<.015)discard;vec3 n=normalize(face);').replace('vec4(c,1.)','vec4(c,visibility)');
  mat.transparent=true;mesh.frustumCulled=false;return mesh;
}

function buildPeptide(E,rig,root){
  const material=enamel(E,'atoms'),parts=[],links=new Map(),atoms=rig.opened;
  function make(b,parent){
    const mesh=new E.Mesh(b.finish(),material);parent.add(mesh);return mesh;
  }
  for(const [id,p] of atoms){
    const parent=new E.Group();root.add(parent);
    const center=p.CA,local=v=>sub(v,center),hero=id===36,b=geometry(E);
    // Keep the neighbouring backbone legible; serine alone gets its full side chain.
    const names=['N','CA','C','O',...(hero?['CB','OG']:[])];
    for(const k of names){
      const col=k[0]==='O'?pigments.oxygen:k==='N'?pigments.nitrogen:hero?pigments.gold:pigments.carbon;
      b.ball(local(p[k]),hero?.39:k==='CA'?.35:.30,col);
    }
    for(const [a,z] of [['N','CA'],['CA','C'],['C','O'],...(hero?[['CA','CB'],['CB','OG']]:[])]){
      b.bond(local(p[a]),local(p[z]),hero?.135:.115,hero?pigments.gold:pigments.bond);
    }
    make(b,parent);let terminal;
    if(hero){
      const finish=geometry(E);finish.ball(local(rig.terminalO),.39,pigments.oxygen);
      finish.bond(local(p.C),local(rig.terminalO),.135,pigments.gold);terminal=make(finish,parent);
    }
    parts.push({id,parent,center,terminal});
    if(atoms.has(id+1)){
      const bond=geometry(E),next=atoms.get(id+1).N;
      const mid=mix(p.C,next,.5);
      bond.bond(sub(p.C,mid),sub(next,mid),.175,cleavageSites.some(s=>s.after===id)?pigments.light:pigments.bond);
      links.set(id,{mesh:make(bond,root),mid});
    }
  }
  return {parts,links,material};
}
function drift(id,t){
  const stomach=ease(t,18.08,21.45),left=ease(t,23.41,26.18),right=ease(t,25.81,28.55);
  const disperse=32*ease(t,28,31.7);
  if(id>39)return [10*stomach+7*right+disperse,3.0*stomach+2*right,-4*stomach];
  if(id<36)return [-13*left-disperse,-3.4*left,-4*left];
  if(id>36)return [13*right+disperse,3.5*right,-3*right];
  return [0,0,0];
}

export function digestionStructures(E){
  const canvas=document.createElement('canvas'),scene=new E.Scene(),camera=new E.OrthographicCamera(-1,1,1,-1,1,400);
  const track=new E.Group();scene.add(track);camera.position.z=100;camera.updateMatrixWorld();
  const v=new E.Vector3();
  let renderer,rig,ribbon,peptide,water,origin,disposed=false;
  let tomori;
  const returnShot=muscleLocation(E,'calf',1,true).then(rig=>{
    if(disposed)rig.dispose();else tomori=rig;
  }).catch(error=>console.warn('Muscle return unavailable',error));
  const molecules=loadWhey().then(whey=>{
    if(disposed)return;
    renderer=scienceRenderer(E,canvas,{nib:1.04});

    const axes=solventFrame(whey);rig=openWheySegment(whey);origin=axes(whey.model.CA);
    ribbon=openingRibbon(E,whey,rig,axes);track.add(ribbon);peptide=buildPeptide(E,rig,track);
    const waterShape=geometry(E);
    waterShape.ball([0,0,0],.37,[.44,.80,.91]);
    for(const sign of [-1,1]){
      const h=[sign*.59,.73,0];waterShape.bond([0,0,0],h,.10,[.84,.94,.88]);waterShape.ball(h,.24,[.90,.98,.88]);
    }
    water=new E.Mesh(waterShape.finish(),peptide.material);track.add(water);
  });
  return {ready:Promise.all([molecules,returnShot]),
    step(t,size){
      if(!renderer||!tomori)return;
      const shot=tomori.pose(t);
      if(canvas.width!==size||canvas.height!==size)renderer.setSize(size,size);
      renderer.render(shot.scene,shot.camera);
      return canvas;
    },
    draw(c,t){
      if(!renderer||!peptide)return;
      const open=ease(t,7.7,13.35),detail=ease(t,12.5,14.35),free=ease(t,26.22,29.18);
      const retreat=ease(t,29.7,31.75);
      const a=rig.opened.get(36),cuts=cleavageSites.map(s=>peptide.links.get(s.after).mid);
      const target=ease(t,12.5,16.4)*(1-ease(t,18.8,22.35));
      const locus=mix([0,0,0],cuts[0],target*.88);
      const look=add(scale(origin,(1-open)*ease(t,5.5,8.5)),locus);
      // Settle on the intact bond and hold it in frame as its two ends separate.
      const bondClose=ease(t,13.7,16.1)*(1-ease(t,18.9,21.9));
      const range=lerp(lerp(lerp(24,7.9,ease(t,7.3,14.9))-1.55*bondClose,3.6,free),14,retreat);
      const m=c.getTransform(),left=-m.e/m.a,top=-m.f/m.d;
      const width=c.canvas.width/m.a,height=c.canvas.height/m.d,units=range/178;
      if(canvas.width!==c.canvas.width||canvas.height!==c.canvas.height)renderer.setSize(c.canvas.width,c.canvas.height,false);
      camera.left=left*units;camera.right=(left+width)*units;
      camera.top=-top*units;camera.bottom=-(top+height)*units;
      camera.position.set(look[0],look[1]+(1-open)*.45,100);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      track.rotation.set(.09*Math.sin(t*.47)*open,lerp(-.28+.12*Math.sin(t*.48),.16*Math.sin((t-13)*.58),open),.035*Math.sin(t*.35));
      ribbon.material.uniforms.opening.value=open;ribbon.material.uniforms.detail.value=detail;
      ribbon.visible=detail<1;
      const show=ease(t,12.5,14.13);
      for(const {id,parent,center,terminal} of peptide.parts){
        parent.visible=show>0;parent.scale.setScalar(show);
        parent.position.fromArray(add(center,drift(id,t)));
        if(id===36)parent.rotation.y=.53*free*Math.sin((t-26)*.73);
        if(terminal){terminal.visible=t>25.75;terminal.scale.setScalar(ease(t,25.75,26.22));}
      }
      for(const [id,{mesh,mid}] of peptide.links){
        const cut=cleavageSites.find(s=>s.after===id);
        mesh.visible=show>0&&(!cut||t<cut.at);
        mesh.position.fromArray(add(mid,drift(id,t)));mesh.scale.setScalar(show);
      }
      const active=cleavageSites.findIndex(s=>t>=s.at-2.25&&t<s.at+.24);
      water.visible=active>=0;
      if(water.visible){
        const at=cleavageSites[active].at,reach=ease(t,at-2.25,at-.02);
        const f=1-reach,loc=cuts[active];water.position.set(loc[0]+2.2*f,loc[1]+5.9*f+.5,loc[2]+2.4*f+.3);
        water.scale.setScalar(ease(t,at-2.25,at-1.9)*(1-ease(t,at-.28,at+.24)));
        water.rotation.set(.18,t*.30,.42);
      }
      track.updateMatrixWorld(true);
      const toWorld=p=>v.fromArray(p).applyMatrix4(track.matrixWorld).clone();
      renderer.render(scene,camera);c.drawImage(canvas,left,top,width,height);
      const screen=p=>{p.project(camera);return [left+(p.x+1)*width/2,top+(1-p.y)*height/2];};
      return {focus:screen(toWorld(mix(origin,a.CA,open))),cuts:cuts.map(p=>screen(toWorld(p))),
        short:screen(toWorld(add(rig.opened.get(34).CA,drift(34,t))))};
    },
    dispose(){
      disposed=true;tomori?.dispose();const geometry=new Set(),material=new Set();
      scene.traverse(o=>{if(o.geometry)geometry.add(o.geometry);if(o.material)material.add(o.material);});
      for(const g of geometry)g.dispose();for(const m of material)m.dispose();
      renderer?.dispose();
    }
  };
}
