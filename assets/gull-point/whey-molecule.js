import {scienceRenderer} from '../science-renderer.js';
import {add,sub,scale,dot,unit,cross,mix,length} from '../ovalbumin.js';
import {ease} from '../muscle-model.js';

// Keep both renderings of Ser36, its neighbours, and the observed water in one
// coordinate frame. The X axis looks across the solvent-facing side of the fold.
export function solventFrame(data){
  const m=data.model,out=unit(sub(data.water,m.OG)),side=unit(sub(m.OG,m.CA));
  // View the real CA–CB and CB–OG bonds in profile. Along the surface
  // normal the terminal oxygen would hide its own neighbouring carbon.
  const front=unit([-.788,-.529,.315]),across=add(out,scale(side,.90));
  const right=unit(sub(across,scale(front,dot(across,front)))),up=cross(front,right);
  return p=>[dot(p,right),dot(p,up),dot(p,front)];
}

const TAU=Math.PI*2;
const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
const colors={loop:rgb('ebe1b6'),sheet:rgb('a2e8cf'),helix:rgb('ff9876'),
  gold:rgb('ffc56f'),amber:rgb('dc9762'),oxygen:rgb('f68a6c'),nitrogen:rgb('799fad'),
  water:rgb('63c6e2'),hydrogen:rgb('f0f8e5'),quiet:rgb('80ad9e')};

// All geometry stores an anchor as well as its position. A ribbon can narrow
// to its own centreline and side chains can appear at their actual peptide.
export function geometry(E){
  const pos=[],norm=[],color=[],anchor=[],tag=[],indices=[];
  function vertex(p,n,c,a,id){
    pos.push(...p);norm.push(...n);color.push(...c);anchor.push(...a);tag.push(id);
  }
  function span(rings,sides,point){
    const base=tag.length;
    for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
      point(i,j,TAU*j/sides);
      if(i){const a=base+(i-1)*sides+j,b=base+(i-1)*sides+(j+1)%sides;indices.push(a,b,a+sides,a+sides,b,b+sides);}
    }
  }
  function ball(p,r,c,a=p,id=0){
    span(10,14,(i,j,angle)=>{
      const phi=Math.PI*i/9,n=[Math.sin(phi)*Math.cos(angle),Math.cos(phi),Math.sin(phi)*Math.sin(angle)];
      vertex(add(p,scale(n,r)),n,c,a,id);
    });
  }
  function bond(p,q,r,c,base,id=0){
    const axis=unit(sub(q,p)),x=unit(cross(axis,Math.abs(axis[1])>.85?[1,0,0]:[0,1,0])),y=cross(axis,x);
    span(2,10,(i,j,a)=>{
      const n=add(scale(x,Math.cos(a)),scale(y,Math.sin(a))),end=i?q:p;
      vertex(add(end,scale(n,r)),n,c,base||end,id);
    });
  }
  function finish(){
    const g=new E.BufferGeometry();
    for(const [name,values,size] of [['position',pos,3],['normal',norm,3],['ink',color,3],['anchor',anchor,3],['tag',tag,1]])
      g.setAttribute(name,new E.Float32BufferAttribute(values,size));
    g.setIndex(indices);return g;
  }
  return {span,vertex,ball,bond,finish};
}
function ribbon(E,data,axes){
  const b=geometry(E);
  b.span(data.frames.length,10,(i,j,a)=>{
    const f=data.frames[i],ca=axes(f.center),co=Math.cos(a),si=Math.sin(a);
    const n=unit(add(scale(f.side,co/f.width),scale(f.normal,si/f.depth)));
    b.vertex(axes(add(f.center,add(scale(f.side,co*f.width),scale(f.normal,si*f.depth)))),
      axes(n),colors[f.type],ca,f.u+Number(data.residues[0].id));
  });
  return b.finish();
}
function peptide(E,residues,axes){
  const b=geometry(E);let previous;
  for(const r of residues.filter(r=>r.id>=34&&r.id<=38)){
    const p=Object.fromEntries(Object.entries(r.atoms).map(([k,v])=>[k,axes(v)]));
    const hero=r.id===36,c=hero?colors.gold:colors.quiet;
    const names=hero?['N','CA','C','O','CB','OG']:['N','CA','C','O'];
    for(const k of names)b.ball(p[k],hero?.36:.24,hero&&k[0]==='O'?colors.oxygen:hero&&k==='N'?colors.nitrogen:c);
    for(const [from,to] of [['N','CA'],['CA','C'],['C','O'],...(hero?[['CA','CB'],['CB','OG']]:[])])
      b.bond(p[from],p[to],hero?.135:.095,c);
    if(previous)b.bond(previous,p.N,.105,colors.quiet);
    previous=p.C;
  }
  return b.finish();
}
function polarBranches(E,data,axes){
  const b=geometry(E),ser=data.model.OG;
  const landmarks=[data.sites.find(s=>s.id===36)];
  for(const s of [...data.sites].sort((a,b)=>b.samples-a.samples))
    if(landmarks.every(o=>length(sub(s.at,o.at))>9.5))landmarks.push(s);
  const featured=new Set(landmarks.map(s=>s.id));
  for(const site of data.sites){
    const atoms=data.residues.find(r=>r.id===site.id).atoms;
    const names=Object.keys(atoms).filter(k=>!['N','C','O'].includes(k));
    // Only draw the covalent path from the backbone to the exposed polar atom.
    const paths=new Map([['CA',['CA']]]);
    for(const [name,path] of paths){
      if(name===site.atom)break;
      for(const next of names)if(!paths.has(next)&&length(sub(atoms[name],atoms[next]))<1.93)paths.set(next,[...path,next]);
    }
    const path=paths.get(site.atom);if(!path)continue;
    const base=axes(site.base),delay=Math.min(.68,length(sub(site.at,ser))*.014);
    const showPath=featured.has(site.id);
    if(showPath){
      for(let i=1;i<path.length;i++)b.bond(axes(atoms[path[i-1]]),axes(atoms[path[i]]),.19,colors.amber,base,delay);
    }
    b.ball(axes(site.at),showPath?.65:.31,colors.gold,base,delay);
  }
  return b.finish();
}
function waterGeometry(E){
  const b=geometry(E),o=[0,0,0];
  b.ball(o,.57,colors.water);
  for(const sign of [-1,1]){
    const h=[.586,sign*.757,0];b.bond(o,h,.17,colors.hydrogen);b.ball(h,.30,colors.hydrogen);
  }
  return b.finish();
}

export function enamel(E,kind){
  return new E.ShaderMaterial({side:2,uniforms:{closeup:{value:0},reveal:{value:0},farTint:{value:0}},
    vertexShader:`
      attribute vec3 ink,anchor;attribute float tag;uniform float closeup,reveal,farTint;
      varying vec3 pigment,face;varying float depth;
      void main(){
        float amount=1.;vec3 col=ink;
        ${kind==='ribbon'?`amount-=closeup*(1.-smoothstep(1.50,2.25,abs(tag-36.)));
          col=mix(col,vec3(.98,.70,.36),(1.-smoothstep(.45,1.,abs(tag-36.)))*reveal);
          col=mix(col,vec3(.26,.48,.47),.58*closeup*smoothstep(2.,5.,abs(tag-36.)));`:''}
        ${kind==='peptide'?'amount=closeup;':''}
        ${kind==='branches'?'amount=smoothstep(tag,tag+.30,reveal);':''}
        vec3 p=mix(anchor,position,amount);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        face=normalMatrix*normal;pigment=mix(col,vec3(.28,.53,.52),farTint*.53);
        depth=eye.z;gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 pigment,face;varying float depth;
      void main(){vec3 n=normalize(face);
        float light=dot(n,normalize(vec3(-.43,.67,.66)));
        float edge=smoothstep(.045,.15,abs(n.z));
        float shade=.65+.23*smoothstep(-.18,-.12,light)+.15*smoothstep(.46,.51,light);
        vec3 c=pigment*shade+vec3(.02,.041,.045)*(1.-shade);
        c=mix(c,vec3(1.,.976,.818),.52*smoothstep(.925,.943,light));
        c=mix(c,vec3(.10,.26,.28),.27*(1.-smoothstep(-223.,-184.,depth)));
        c=mix(c*.67,c,edge);gl_FragColor=vec4(c,1.);
      }`});
}

// Use the same lighting and ribbon cross sections in the subsequent digestion film.
export function foldedProtein(E,data,axes){
  const paint=enamel(E,'ribbon');
  paint.uniforms.reveal.value=1;
  return new E.Mesh(ribbon(E,data,axes),paint);
}

const cloud=[[0,0,0],[-41,19,-16],[29,31,-28],[39,-12,-8],[-24,-33,8],[-12,45,7],[15,-43,-32],[-51,-12,-38],[58,24,4],[-59,44,-60],[35,-55,-62],[15,16,-65],[-35,-52,-72],[61,4,-69],[-72,8,-66],[46,58,-50]];
// Positions of the same molecules after dispersion, across the visible liquid.
const dispersed=[[-.61,.57],[.34,.62],[.77,-.14],[-.48,-.51],[-.12,.75],[.15,-.65],[-.83,-.16],[.82,.60],
  [-.83,.29],[.55,-.61],[-.34,.20],[-.79,-.70],[.44,.12],[.08,.36],[.78,-.82]];
export function molecularView(E,canvas,data){
  const renderer=scienceRenderer(E,canvas,{nib:1.04});

  const scene=new E.Scene(),camera=new E.OrthographicCamera(-1,1,1,-1,1,480);
  const axes=solventFrame(data),hero=new E.Group();scene.add(hero);
  const foldGeo=ribbon(E,data,axes),branchGeo=polarBranches(E,data,axes),detailGeo=peptide(E,data.residues,axes),dropGeo=waterGeometry(E);
  const foldPaint=enamel(E,'ribbon'),distantPaint=enamel(E,'ribbon'),detailPaint=enamel(E,'peptide'),branchPaint=enamel(E,'branches'),waterPaint=enamel(E,'water');
  distantPaint.uniforms.farTint.value=.95;
  function mesh(g,m,parent){const obj=new E.Mesh(g,m);parent.add(obj);return obj;}
  mesh(foldGeo,foldPaint,hero);
  const detail=mesh(detailGeo,detailPaint,hero),branches=mesh(branchGeo,branchPaint,hero);
  const siblings=cloud.slice(1).map((p,i)=>{
    const obj=mesh(foldGeo,distantPaint,scene);obj.rotation.set(i*1.71,.5+i*.92,i*.84);return obj;
  });
  const side=data.sites.find(s=>s.id===36),og=axes(data.model.OG),ca=axes(data.model.CA),contact=axes(data.water);
  const outward=unit(sub(contact,og)),sideward=unit(cross(outward,[0,0,1]));
  const first=mesh(dropGeo,waterPaint,hero),second=mesh(dropGeo,waterPaint,hero),v=new E.Vector3(),right=new E.Vector3(1,0,0);
  const around=[];
  const chosen=[side];
  for(const s of [...data.sites].sort((a,b)=>b.samples-a.samples))
    if(chosen.every(o=>length(sub(o.at,s.at))>7.3))chosen.push(s);
  for(const site of chosen.slice(1,23))around.push({mesh:mesh(dropGeo,waterPaint,hero),p:axes(site.at),n:unit(axes(site.normal))});
  // Separate beads indicate transient contact across the solvent gap.
  const bead=geometry(E);bead.ball([0,0,0],.072,rgb('f4dfac'));const contactGeo=bead.finish();
  const dots=Array.from({length:6},()=>mesh(contactGeo,waterPaint,hero));
  // An orientation inset uses the very same mesh and viewing axes. Keep its
  // marker at Ser36 while the main camera travels to atomic scale.
  const overview=document.createElement('canvas');overview.width=overview.height=224;
  const overviewScene=new E.Scene(),overviewCamera=new E.OrthographicCamera(-24,24,24,-24,1,400);
  overviewCamera.position.z=200;overviewCamera.updateMatrixWorld();mesh(foldGeo,foldPaint,overviewScene);
  foldPaint.uniforms.reveal.value=1;renderer.setSize(224,224,false);renderer.render(overviewScene,overviewCamera);
  overview.getContext('2d').drawImage(canvas,0,0);
  const pin=[.5+ca[0]/48,.5-ca[1]/48];
  let width=0,height=0,lastRatio=0;
  const screen=p=>{
    v.fromArray(p);hero.localToWorld(v);v.project(camera);
    return [(v.x+1)*width*.5,(1-v.y)*height*.5];
  };
  function draw(t,w,h){
    const ratio=Math.min(1.65,devicePixelRatio,1800/Math.max(w,h));
    if(w!==width||h!==height||lastRatio!==ratio){renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);width=w;height=h;lastRatio=ratio;}
    const a=w/h,solo=ease(t,1.6,6.6),close=ease(t,6.8,10.6)*(1-ease(t,17.4,21.4)),out=ease(t,23.1,28.8);
    const hydrate=ease(t,18.2,22.6),focus=ease(close,.12,.90);
    const wide=Math.max(57,52/a),whole=Math.max(29,24/a),near=Math.max(6.9,7/a);
    const range=wide*Math.pow(whole/wide,solo)*Math.pow(near/whole,close)*Math.pow(wide*2.05/whole,out);
    camera.left=-range*a;camera.right=range*a;camera.top=range;camera.bottom=-range;
    const look=mix([0,0,0],mix(ca,contact,.38),close);
    camera.position.set(look[0],look[1]-range*.07,200);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    hero.rotation.set(0,(-.33+.085*Math.sin(t*.23))*(1-close),.06*Math.sin(t*.14)*(1-close));
    foldPaint.uniforms.closeup.value=focus;foldPaint.uniforms.reveal.value=ease(t,4.5,7.1);
    detailPaint.uniforms.closeup.value=focus;detail.visible=focus>.001;
    branchPaint.uniforms.reveal.value=hydrate;branches.visible=hydrate>0;
    distantPaint.uniforms.farTint.value=.95-.70*out;
    for(const [i,obj] of siblings.entries()){
      const p=cloud[i+1],space=.87+.64*solo,dest=dispersed[i],half=wide*2.05;
      obj.position.set((1-out)*p[0]*space+out*dest[0]*half*a+2*Math.sin(t*.21+i),
        (1-out)*p[1]*space+out*dest[1]*half+2*Math.cos(t*.17+i),(p[2]-20)*(1-.72*out));
      obj.rotation.z=i*.84+t*.023;
    }
    const arrive=ease(t,10.15,12.85),leave=ease(t,14.6,16.35),next=ease(t,15.4,17.15);
    const waterPosition=(radial,lateral)=>add(add(contact,scale(outward,radial)),scale(sideward,lateral));
    const firstAt=waterPosition(8*(1-arrive)+10*leave,2.8*(1-arrive)+3.6*leave);
    const secondAt=waterPosition(13*(1-next),-4.6*(1-next));
    for(const [obj,p,angle] of [[first,firstAt,.38],[second,secondAt,-.72]]){
      obj.position.fromArray(p);obj.quaternion.setFromUnitVectors(right,v.fromArray(sub(og,p)).normalize());
      obj.rotateX(angle+.3*Math.sin(t*.9));
    }
    first.visible=t<19;second.visible=t>9;
    const waterAt=leave<.6?firstAt:secondAt,contactStrength=arrive*(1-leave)+next;
    dots.forEach((d,i)=>{d.position.fromArray(mix(og,waterAt,.23+.083*i));d.visible=close>.6&&contactStrength>.82;d.scale.setScalar(ease(contactStrength,.82,1));});
    for(const [i,drop] of around.entries()){
      const u=t*.88+i*2.41,gap=3.05+(1-ease(t,.1+i*.07,3.4+i*.08))*(16+i%4*3)+(1-hydrate)*2+1.6*(.5+.5*Math.cos(u));
      drop.mesh.position.fromArray(add(drop.p,scale(drop.n,gap)));drop.mesh.quaternion.setFromUnitVectors(right,v.fromArray(scale(drop.n,-1)));
      drop.mesh.rotateX(u*.28);drop.mesh.visible=close<.95;
    }
    renderer.render(scene,camera);
    return {serine:screen(ca),tip:screen(og),water:screen(waterAt),close,map:overview,pin};
  }
  return {draw,dispose(){
    for(const g of [foldGeo,branchGeo,detailGeo,dropGeo,contactGeo])g.dispose();
    for(const m of [foldPaint,distantPaint,detailPaint,branchPaint,waterPaint])m.dispose();
    renderer.dispose();
  }};
}
