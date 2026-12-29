import {add,sub,scale,mix,dot,cross,unit,length,rotate,buildRig,sampleRig} from './ovalbumin.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function spline(a,b,c,d,t){
  const t2=t*t,t3=t2*t;
  return b.map((x,i)=>.5*((2*x)+(-a[i]+c[i])*t+(2*a[i]-5*x+4*c[i]-d[i])*t2+(-a[i]+3*x-3*c[i]+d[i])*t3));
}

// Orient strand ribbons with the peptide planes, helix ribbons with the helix
// binormal. Round connectors and widening strand tips share one indexed surface.
export function ribbonTrace(residues){
  const last=residues.length-1, at=i=>clamp(i,0,last);
  const centers=residues.map((r,i)=>{
    const neighbors=mix(residues[at(i-1)].p,residues[at(i+1)].p,.5);
    return mix(r.p,neighbors,i===0||i===last?0:r.ss==='sheet'?.52:r.ss==='helix'?.09:.19);
  });
  const sides=[];
  for(let i=0;i<=last;i++){
    const prev=residues[at(i-1)].p,p=residues[i].p,next=residues[at(i+1)].p;
    const tangent=unit(sub(next,prev));
    let side=residues[i].ss==='helix'?cross(tangent,sub(mix(prev,next,.5),p)):residues[i].carbonyl;
    side=sub(side,scale(tangent,dot(side,tangent)));
    if(length(side)<.001)side=cross(tangent,[0,1,0]);
    side=unit(side);
    if(i && dot(side,sides[i-1])<0)side=scale(side,-1);
    sides.push(side);
  }
  const frames=[], steps=4;
  function point(i,t){return spline(centers[at(i-1)],centers[i],centers[at(i+1)],centers[at(i+2)],t);}
  for(let j=0;j<=last*steps;j++){
    const u=j/steps,i=Math.min(last-1,Math.floor(u)),t=u-i;
    const center=point(i,t),tangent=unit(sub(point(i,t+.006),point(i,t-.006)));
    const guide=mix(sides[i],sides[i+1],t);
    const normal=unit(cross(tangent,guide)),side=unit(cross(normal,tangent));
    const r=residues[Math.round(u)],type=r.ss;
    let width=.50,depth=.50;
    if(type==='helix'){width=1.43;depth=.33;}
    if(type==='sheet'){
      const fromTip=r.ssEnd+.50-u;
      width=fromTip<2.1?clamp(fromTip/2.1,.09,1)*2.65:1.50;depth=.31;
    }
    frames.push({u,center,normal,side,width,depth,type});
  }
  return frames;
}

const palettes=[
  ['#ffc19d','#f78e71','#ffcd70'],['#b6ebd7','#77c7ad','#a8dfc1'],
  ['#a9dff5','#73b9da','#8ad4e6'],['#e8c4df','#c799cb','#ddb4dd'],
  ['#f8dd98','#eab36d','#f8ce80']
];
export function cartoonChain(E,residues,frames,copy,{inset=false}={}){
  const rig=buildRig(residues,copy), group=new E.Group();
  const g=new E.BufferGeometry(),sides=8,xyz=[],normals=[],coil=[],round=[],joints=[],details=[],indices=[];
  const contact=rig.contacts.find(pin=>pin.junction===2&&pin.step===0);
  let k=0;
  frames.forEach((f,row)=>{
    while(k<rig.blocks.length-1 && f.u>=rig.blocks[k].b)k++;
    const block=rig.blocks[k];
    let i=k,j=k,blend=0;
    // The two transforms share their hinge exactly. Blend just its ribbon edge.
    if(k>0 && f.u<block.a+.7){i=k-1;blend=.5+(f.u-block.a)/1.4;}
    else if(k+1<rig.blocks.length && f.u>block.b-.7){j=k+1;blend=.5+(f.u-block.b)/1.4;}
    const type=['loop','helix','sheet'].indexOf(f.type);
    const interior=clamp(Math.min(f.u-block.a,block.b-f.u)/2.3,0,1);
    const retained=block.b-block.a>=7?interior*.78:0;
    const patch=contact?clamp((9-Math.abs(f.u-contact.index))/5,0,1):0;
    for(let h=0;h<sides;h++){
      const a=h*Math.PI*2/sides,cs=Math.cos(a),sn=Math.sin(a);
      const offset=add(scale(f.side,f.width*cs),scale(f.normal,f.depth*sn));
      const radial=add(scale(f.side,cs),scale(f.normal,sn));
      xyz.push(...add(f.center,offset));coil.push(...add(f.center,scale(radial,inset?1.28:.72)));round.push(...radial);
      normals.push(...unit(add(scale(f.side,cs/f.width),scale(f.normal,sn/f.depth))));
      joints.push(i,j,blend);details.push(type,retained,patch);
      if(row){
        const here=row*sides+h,next=row*sides+(h+1)%sides;
        indices.push(here-sides,next-sides,here,here,next-sides,next);
      }
    }
  });
  for(const [name,array,size] of [['position',xyz,3],['normal',normals,3],['coil',coil,3],['roundNormal',round,3],['joints',joints,3],['details',details,3]]){
    g.setAttribute(name,new E.Float32BufferAttribute(array,size));
  }
  g.setIndex(indices);
  const count=rig.blocks.length;
  const uniforms={
    turns:{value:new Float32Array(count*4)}, shifts:{value:new Float32Array(count*3)},
    ink:{value:palettes[copy].map(c=>new E.Color(c))}, open:{value:0}, reveal:{value:1}, focus:{value:0}
  };
  const mat=new E.ShaderMaterial({uniforms,side:2,vertexShader:`
    uniform vec4 turns[${count}]; uniform vec3 shifts[${count}]; uniform float open;
    attribute vec3 coil,roundNormal,joints,details;
    varying vec3 face; varying float ss,contactLight;
    vec3 rot(vec4 q,vec3 p){vec3 t=2.*cross(q.xyz,p);return p+q.w*t+cross(q.xyz,t);}
    void main(){
      int a=int(joints.x),b=int(joints.y);float t=joints.z;
      float loosen=open*(1.-details.y);
      vec3 local=mix(position,coil,loosen),norm=mix(normal,roundNormal,loosen);
      vec3 p=mix(rot(turns[a],local)+shifts[a],rot(turns[b],local)+shifts[b],t);
      face=normalMatrix*mix(rot(turns[a],norm),rot(turns[b],norm),t);
      ss=details.x*(1.-.16*loosen);contactLight=details.z;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,fragmentShader:`${inset?'':'layout(location=1) out highp vec4 gInfo;'}
    uniform vec3 ink[3];uniform float reveal,focus,open;varying vec3 face;varying float ss,contactLight;
    void main(){
      if(reveal<.995 && fract(dot(floor(gl_FragCoord.xy),vec2(.75487767,.56984029)))>reveal)discard;
      vec3 n=normalize(face);if(n.z<0.)n=-n;
      vec3 color=mix(ink[0],ink[1],clamp(ss,0.,1.));
      color=mix(color,ink[2],clamp(ss-1.,0.,1.));
      color=mix(color,mix(ink[1],ink[0],.13),open*.82);
      float light=dot(n,normalize(vec3(-.52,.74,.72)));
      color*=.49+.26*smoothstep(-.55,.05,light)+.29*smoothstep(.20,.34,light);
      color+=vec3(.10,.078,.048)*smoothstep(.78,.90,light);
      color=mix(color,color*.78+vec3(.18,.15,.09)*contactLight,focus);
      ${inset?'gl_FragColor=vec4(color,1.);\n#include <colorspace_fragment>':'gl_FragColor=vec4(color,.50);gInfo=vec4(1.-gl_FragCoord.z,.5+.36*n.xy,1.);'}
    }`});
  const mesh=new E.Mesh(g,mat);mesh.frustumCulled=false;group.add(mesh);
  group.name='1OVA A / '+(copy+1);
  let previous=-1, center=[0,0,0];
  function pose(amount){
    if(amount===previous)return center;
    previous=amount;
    const {rotations,offsets}=sampleRig(residues,rig,amount);
    center=[0,0,0];
    for(let n=0;n<count;n++){
      uniforms.turns.value.set(rotations[n],4*n);uniforms.shifts.value.set(offsets[n],3*n);
      const b=rig.blocks[n],mid=mix(residues[b.a].p,residues[b.b].p,.5);
      center=add(center,scale(add(rotate(rotations[n],mid),offsets[n]),rig.weight[n]));
    }
    uniforms.open.value=amount;
    return center;
  }
  let contactPosition=null;
  if(contact){
    const final=sampleRig(residues,rig,1),id=rig.owner[contact.index];
    contactPosition=add(rotate(final.rotations[id],residues[contact.index].p),final.offsets[id]);
  }
  pose(0);
  return {group,uniforms,pose,contactPosition};
}
