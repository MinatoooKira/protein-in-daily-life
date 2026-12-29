import {designs,rounds,inletFins} from './golf-courses.js';
import {bridgeProfile,deckHalf,railX,ballRadius,greenY,bridgeSurface} from './putting.js';
// Courses are built in local tangent planes. The cup is an opening in the turf,
// with a dark floor and a recessed liner below the rim.
function portal(K,p,x,z,w,h,depth,opening,paint){
  const r=opening*.5, outline=[[-w/2,0],[-r,0]];
  for(let i=0;i<=12;i++){const a=Math.PI-i*Math.PI/12;outline.push([r*Math.cos(a),.19+r*Math.sin(a)]);}
  outline.push([r,0],[w/2,0],[w*.44,h],[-w*.44,h]);
  const tri=K.E.ShapeUtils.triangulateShape(outline.map(v=>new K.E.Vector2(...v)),[]);
  const vs=outline.map(([u,y])=>[x+u,.20+y,z-depth/2]).concat(outline.map(([u,y])=>[x+u,.20+y,z+depth/2]));
  const n=outline.length,idx=[];
  for(const [a,b,c] of tri)idx.push(a,c,b,n+a,n+b,n+c);
  for(let j=0;j<n;j++){const k=(j+1)%n;idx.push(j,k,n+k,j,n+k,n+j);}
  K.surface(p,vs,idx,paint,true);
}
export function mill(K,p){
  const z=.38;portal(K,p,0,z,1.35,.96,.85,.52,'ivory');
  for(const dz of [-.44,.44]){
    for(const x of [-.55,.55])K.box(p,[x,.36,z+dz],[.153,.30,.035],'stone');
    for(let j=0;j<7;j++){
      const a=(j+.5)*Math.PI/7;
      const key=K.box(p,[.31*Math.cos(a),.39+.31*Math.sin(a),z+dz],[.102,.085,.041],j===3?'clay':'stone');
      key.rotation.z=a-Math.PI*.5;
    }
  }
  K.cylinder(p,[0,1.14,z],[0,2.04,z],.59,.425,'sand',8,true);
  K.cylinder(p,[0,1.21,z],[0,1.275,z],.60,.587,'shade',8);
  K.cylinder(p,[0,1.98,z],[0,2.087,z],.50,.55,'marine',8,true);
  K.cylinder(p,[0,2.084,z],[0,2.55,z],.57,.052,'teal',8,true);
  K.cylinder(p,[0,2.52,z],[0,2.68,z],.055,.028,'honey',8);
  const rotor=new K.E.Group();p.add(rotor);rotor.name='Sea-breeze sails';
  rotor.position.set(0,1.84,z+.61);rotor.rotation.y=Math.PI;rotor.rotation.z=.20;
  for(let k=0;k<4;k++){
    const arm=new K.E.Group();rotor.add(arm);arm.rotation.z=k*Math.PI/2;
    K.box(arm,[0,.65,0],[.056,1.27,.062],'cedar');
    K.surface(arm,[[.01,.44,-.03],[.28,.53,-.03],[.25,1.19,-.03],[.01,1.25,-.03]],[0,2,1,0,3,2,0,1,2,0,2,3],'ivory');
    K.timber(arm,[.28,.49,-.044],[.25,1.24,-.044],.024,.03,'cedar');
    for(let j=0;j<4;j++)K.box(arm,[.135,.53+j*.196,-.055],[.275,.022,.023],'cedar');
    K.box(arm,[.127,1.17,-.05],[.24,.085,.013],'red');
  }
  K.cylinder(p,[0,1.84,z+.69],[0,1.84,z+.44],.103,.113,'iron',10);
  return rotor;
}
function bridge(K,p){
  const spans=bridgeProfile;
  for(let i=1;i<spans.length;i++){
    const [z,y]=spans[i-1],[v,k]=spans[i];
    K.surface(p,[[-deckHalf,y,z],[deckHalf,y,z],[-deckHalf,k,v],[deckHalf,k,v]],[0,2,1,1,2,3],'cedar',true);
    if(i>1&&i<spans.length-1)for(const x of [-railX,railX])K.timber(p,[x,y+.18,z],[x,k+.18,v],.032,.040,'red');
  }
  for(const [z,y] of spans.slice(1,-1))for(const x of [-railX,railX])K.box(p,[x,y+.09,z],[.045,.19,.046],'red');
}
export function flag(K,p,x,z,num){
  K.cylinder(p,[x,.077,z],[x,1.46,z],.015,.013,'ivory',8);
  for(let j=0;j<3;j++)K.cylinder(p,[x,.28+j*.32,z],[x,.44+j*.32,z],.016,.016,'iron',8);
  const vs=[[x,1.45,z],[x+.21,1.48,z+.035],[x+.48,1.37,z+.009],[x+.22,1.27,z+.04],[x,1.23,z]];
  K.surface(p,vs,[0,1,3,1,2,3,0,3,4,0,3,1,1,3,2,0,4,3],['clay','red','marine'][num]);
  K.cylinder(p,[x,1.44,z],[x,1.49,z],.024,.017,'honey',8);
}
function group(K,parent,name){
  const g=new K.E.Group();g.name=name;parent.add(g);return g;
}
function stageModels(K,p,stage,add){
  const trim=group(K,p,stage.title[1]);
  for(const [x,z,a,b,w] of stage.rails){
    K.timber(trim,[x,.236,z],[a,.236,b],w,.143,'cedar');
    K.timber(trim,[x,.313,z],[a,.313,b],w*.85,.019,'ivory');
  }
  for(const [x,z,r] of stage.posts){
    K.cylinder(trim,[x,.16,z],[x,.32,z],r,r*.92,'teal',10);
    K.cylinder(trim,[x,.32,z],[x,.35,z],r*.92,r*.82,'ivory',10);
    K.cylinder(trim,[x,.351,z],[x,.39,z],r*.52,r*.37,'honey',8);
  }
  if(stage.water){
    // Clip both water insets to the actual waist of the third putting green.
    const o=designs[2].outline;
    const edgeAt=(z,sign)=>{
      for(let i=0;i<o.length;i++){
        const [a,b]=o[i],[c,d]=o[(i+1)%o.length];
        if(a*sign>0&&c*sign>0&&z>=Math.min(b,d)&&z<=Math.max(b,d)&&b!==d)return a+(c-a)*(z-b)/(d-b);
      }
    };
    for(const sign of [-1,1]){
      const z0=-stage.water,z1=stage.water;
      const breaks=[z0,...o.filter(([x,z])=>x*sign>0&&z>z0&&z<z1).map(v=>v[1]).sort((a,b)=>a-b),z1];
      const outline=[[(deckHalf-.008)*sign,z0],...breaks.map(z=>[edgeAt(z,sign)-.026*sign,z]),[(deckHalf-.008)*sign,z1]];
      K.plate(trim,outline,.172,.159,'teal','marine');
      for(let j=0;j<5;j++){
        const z=z0+.14+(z1-z0-.30)*j/4,x=(Math.abs(edgeAt(z,sign))+deckHalf)*.5*sign;
        K.timber(trim,[x-.046,.176,z],[x+.046,.176,z+.022],.014,.010,'mint');
      }
    }
  }
  let shutter=null;
  if(stage.gate){
    const {z,half}=stage.gate;
    K.timber(trim,[-.65,.168,z],[.65,.168,z],.055,.012,'tin');
    for(const x of [-.65,.65])K.box(trim,[x,.23,z],[.065,.13,.094],'steel');
    const g=group(K,p,'Windmill sliding shutter');g.position.z=z;
    K.box(g,[0,.249,0],[half*2,.17,.075],'red');
    for(const k of [-1,0,1]){const stripe=K.box(g,[k*half*.61,.255,-.041],[.040,.13,.009],'ivory');stripe.rotation.z=-.23;}
    K.box(g,[0,.34,0],[half*2+.025,.028,.09],'cedar');shutter=add(g);
  }
  const rings=stage.marks.map(([x,z,r])=>{
    const g=group(K,p,'Brass checkpoint');g.position.set(x,0,z);
    const h=stage.bridge?bridgeSurface(x,z)[0]:greenY;
    K.plate(g,K.circle(0,0,r,24),h+.015,h+.009,'honey','clay',false,[K.circle(0,0,r-.045,24)]);
    for(const side of [-1,1]){
      K.cylinder(g,[side*r,h+.016,0],[side*r,h+.085,0],.024,.019,'ivory',8);
      K.cylinder(g,[side*r,h+.085,0],[side*r,h+.103,0],.023,.013,'honey',8);
    }
    return add(g);
  });
  return {trim:trim.children.length?add(trim):null,shutter,rings};
}
function course(K,design,i,add){
  const p=K.frame(design.x,design.z,design.yaw,.02),o=design.outline;
  const [x,z]=design.cup,liner=K.circle(x,z,.101);
  K.plate(p,o,.115,-.41,'stone','shade',true,[liner]);
  const inside=o.map(([x,z])=>[x*.94,z*.975]);
  const turf=K.plate(p,inside,.158,.114,'leaf','sage',true,[liner]);turf.userData.turf=true;
  for(let j=0;j<o.length;j++){
    const a=o[j],b=o[(j+1)%o.length],v=[a[0],.170,a[1]],w=[b[0],.170,b[1]];
    K.timber(p,v,w,.080,.084,'cedar');
  }
  K.plate(p,K.circle(x,z,.145),.161,.142,'ivory','stone',false,[liner]);
  K.plate(p,K.circle(x,z,.099),.079,.055,'ink','iron');
  const tee=group(K,p,'Tee mat');
  K.slab(tee,0,0,.78,.48,.167,.156,'sage','sage',.045,false);
  for(const a of [-.30,.30])K.box(tee,[a,.173,0],[.035,.012,.29],'ivory');
  tee.position.set(design.tee[0],0,design.tee[1]);
  const ball=K.part(p,new K.E.SphereGeometry(ballRadius,16,12),'white');
  ball.position.set(tee.position.x,.168+ballRadius,tee.position.z);
  const putter=group(K,p,'Club putter');
  K.slab(putter,0,-.093,.22,.078,.080,.023,'tin','iron',.023,false);
  K.box(putter,[0,.082,-.096],[.018,.006,.055],'ivory');
  K.cylinder(putter,[.074,.07,-.102],[.18,.60,-.17],.013,.011,'steel',9);
  K.cylinder(putter,[.18,.59,-.17],[.216,.77,-.192],.022,.021,'cedar',9);
  K.cylinder(putter,[.216,.77,-.192],[.218,.782,-.193],.023,.022,'ivory',9);
  const lid=group(K,p,'Cup cover');lid.position.set(x,0,z);
  K.cylinder(lid,[0,.157,0],[0,.166,0],.102,.102,'steel',16);
  for(const side of [-1,1])K.box(lid,[side*.044,.169,0],[.021,.006,.103],'sand');
  flag(K,p,x,z,i);
  const marker=new K.E.Group();p.add(marker);marker.position.set(.27,0,-2.55);
  K.box(marker,[-1.09,.35,0],[.105,.75,.12],'marine',true);K.sign(marker,[-1.09,.76,-.07],.81,.23,'hole'+i);
  const rotor=i===1?add(mill(K,p)):null;
  if(i===2)bridge(K,p);
  if(i===0)for(const [x,z,a,b,w] of inletFins)K.timber(p,[x,.22,z],[a,.22,b],w,.13,'ivory',true);
  const variants=rounds[i].levels.map(stage=>stageModels(K,p,stage,add));
  p.updateWorldMatrix(true,false);
  return {matrix:p.matrixWorld.clone(),variants,tee:add(tee),ball:add(ball),putter:add(putter),lid:add(lid),rotor};
}
export function golf(K){
  const moving=[];
  const add=item=>moving.push(item)-1;
  const greens=designs.map((design,i)=>course(K,design,i,add));
  const p=K.frame(2.84,1.25,.37,.035);
  for(const x of [-.43,.43]){K.box(p,[x,.44,0],[.085,.88,.30],'marine',true);K.box(p,[x,.08,0],[.13,.14,.51],'stone');}
  K.box(p,[0,.20,.01],[.92,.095,.24],'cedar');K.box(p,[0,.79,.08],[.92,.095,.18],'ivory');
  for(let j=0;j<4;j++){
    const x=-.295+j*.19;
    K.cylinder(p,[x,.24,-.10],[x+.034,.99,.10],.014,.014,'tin',8);
    K.cylinder(p,[x+.024,.80,.05],[x+.034,1.04,.112],.023,.023,j%2?'red':'ink',8);
    K.box(p,[x+.039,.243,-.12],[.15,.049,.075],'iron');
  }
  // Moving batches keep the original terrain atlas, outline and lighting.
  return {moving,bind(island){
    return greens.map(g=>{
      const frame=new K.E.Group();g.matrix.decompose(frame.position,frame.quaternion,frame.scale);island.group.add(frame);
      function attach(index){
        if(index===null)return null;
        const mesh=island.pivots[index];frame.attach(mesh);return mesh;
      }
      const variants=g.variants.map(v=>({trim:attach(v.trim),shutter:attach(v.shutter),rings:v.rings.map(attach)}));
      for(const v of variants)for(const mesh of [v.trim,v.shutter,...v.rings])if(mesh)mesh.visible=false;
      const putter=attach(g.putter);putter.visible=false;
      const lid=attach(g.lid);lid.visible=false;
      return {frame,variants,lid,ball:attach(g.ball),tee:attach(g.tee),putter,rotor:attach(g.rotor)};
    });
  }};
}
