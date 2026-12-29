import {stationOrigin,cupStart,tap,trayY,tubAt} from './shake-motion.js';
function vessel(K,g,rings){
  const sides=16;
  for(let i=1;i<rings.length;i++){
    const [a,y]=rings[i-1],[b,h,paint]=rings[i],v=[],indices=[];
    for(let j=0;j<sides;j++){
      const t=j*2*Math.PI/sides,u=(j+1)*2*Math.PI/sides,k=v.length;
      for(const [r,level,angle] of [[a,y,t],[b,h,t],[b,h,u],[a,y,u]])
        v.push([r*Math.cos(angle),level,r*Math.sin(angle)]);
      indices.push(k,k+1,k+2,k,k+2,k+3);
    }
    K.surface(g,v,indices,paint);
  }
}
export function shakeProps(K,deck){
  const {E}=K,nodes={};
  function component(name){
    const g=new E.Group();g.name=name;deck.add(g);nodes[name]=g;return g;
  }
  const machine=component('dispenser'),jar=component('tub'),label=component('label'),lid=component('lid');
  const cup=component('cup'),liquid=component('liquid'),scoop=component('scoop'),dose=component('dose');
  const grain=component('grain'),swirl=component('swirl');
  const jet=component('water'),lever=component('lever'),powder=component('powder'),mound=component('mound');
  const body=(x,z,w,d,h,bottom,top,edge)=>K.slab(machine,x,z,w,d,h,bottom,top,edge,.035,false);
  body(0,0,.51,.64,.045,0,'marine','ink');
  body(0,.136,.47,.34,.63,.045,'ivory','sand');
  body(0,.043,.50,.54,.735,.60,'teal','marine');
  body(0,.065,.48,.45,.756,.735,'ivory','sand');
  // The recessed tap sits over a slotted drip tray. The bottle is an inverted carboy.
  K.box(machine,[0,.36,-.042],[.31,.40,.018],'teal');
  body(0,-.162,.40,.275,trayY,.044,'steel','marine');
  for(let i=-2;i<=2;i++)K.box(machine,[i*.057,trayY+.002,-.169],[.018,.004,.16],'iron');
  K.cylinder(machine,[0,.604,-.207],[0,.548,-.207],.041,.031,'tin',10);
  K.cylinder(machine,[0,.551,-.207],[0,.535,-.207],.034,.031,'ink',10);
  K.box(machine,[.12,.664,-.233],[.058,.032,.018],'honey');
  const drop=[[0,.046],[.032,.006],[.028,-.017],[.012,-.031],[-.012,-.031],[-.028,-.017],[-.032,.006]];
  K.surface(machine,drop.map(([x,y])=>[x,.667+y,-.231]),[0,1,2,0,2,3,0,3,4,0,4,5,0,5,6],'mint');

  K.box(lever,[0,.003,-.049],[.091,.023,.117],'honey');
  for(const [y,h,r,t,c] of [[.756,.80,.085,.085,'steel'],[.80,.865,.086,.171,'mint'],[.865,.90,.171,.184,'teal'],
    [.90,1.155,.184,.184,'mint'],[1.155,1.19,.184,.17,'teal'],[1.19,1.215,.17,.15,'mint']])
    K.cylinder(machine,[0,y,.065],[0,h,.065],r,t,c,12);
  for(const y of [.932,1.087])K.cylinder(machine,[0,y,.065],[0,y+.021,.065],.189,.189,'teal',12);
  K.timber(machine,[-.085,.986,-.099],[-.085,1.062,-.099],.016,.008,'ivory');
  vessel(K,jar,[[0,0],[.197,0,'marine'],[.208,.023,'teal'],[.208,.297,'ivory'],[.201,.330,'ivory'],[.170,.350,'sand'],[.169,.367,'teal'],[.149,.367,'ivory'],[.149,.344,'shade'],[.184,.303,'sand'],[.184,.06,'sand'],[0,.06,'shade']]);
  K.cylinder(jar,[0,.042,0],[0,.067,0],.210,.210,'coral',16);
  K.decal(label,.241,.145,'whey');
  vessel(K,lid,[[0,.031],[.174,.031,'shade'],[.174,0,'marine'],[.180,0,'marine'],[.184,.013,'teal'],[.184,.048,'marine'],[.171,.057,'teal'],[0,.057,'mint']]);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const m=K.box(lid,[.183*Math.cos(a),.030,.183*Math.sin(a)],[.007,.026,.010],'teal');m.rotation.y=-a;
  }
  // Both sides of the enamel cup and scoop are modelled, so their contents are visible.
  vessel(K,cup,[[0,0],[.072,0,'marine'],[.080,.012,'teal'],[.089,.042,'ivory'],[.091,.058,'ivory'],[.093,.080,'teal'],[.106,.200,'ivory'],[.107,.216,'marine'],[.098,.217,'teal'],[.096,.196,'white'],[.071,.020,'ivory'],[0,.020,'ivory']]);
  // Water streaks spiral through the cream-coloured powder, then disappear.
  for(let j=0;j<3;j++){
    const vs=[],tri=[];
    for(let i=0;i<=16;i++){
      const u=i/16,a=j*2*Math.PI/3+u*2.95,r=.18+.68*u,w=.13*Math.sin(u*Math.PI);
      for(const n of [r-w,r+w])vs.push([n*Math.cos(a),.001,n*Math.sin(a)]);
      if(i){const k=2*i;tri.push(k-2,k,k-1,k,k+1,k-1);}
    }
    K.surface(swirl,vs,tri,'mint');
  }
  K.cylinder(grain,[0,-.004,0],[0,.004,0],.005,.003,'sand',5);
  const surface=K.circle(0,0,1,16);
  K.surface(liquid,[[0,0,0],...surface.map(([x,z])=>[x,0,z])],
    surface.flatMap((_,i)=>[0,1+(i+1)%surface.length,1+i]),'ivory');
  vessel(K,scoop,[[0,-.040],[.047,-.031,'shade'],[.067,-.003,'ivory'],[.068,.005,'marine'],[.062,.006,'ivory'],[.046,-.022,'tin'],[0,-.031,'sand']]);
  K.timber(scoop,[.061,-.001,0],[.248,.037,0],.028,.015,'marine');
  K.timber(scoop,[.152,.022,0],[.250,.041,0],.041,.019,'teal');
  function heap(g,r,h){
    K.cylinder(g,[0,0,0],[0,h*.62,0],r,r*.69,'sand',14);
    K.cylinder(g,[0,h*.62,0],[.007,h,0],r*.69,r*.2,'ivory',14);
  }
  heap(powder,.167,.035);heap(dose,.061,.024);heap(mound,.062,.045);
  K.cylinder(jet,[0,-1,0],[0,0,0],.010,.013,'mint',8);
  return {moving:Object.values(nodes),bind(meshes,group,frame){
    const root=new E.Group();group.add(root);
    root.position.fromArray(stationOrigin).applyMatrix4(frame);root.quaternion.setFromRotationMatrix(frame);
    const items=Object.fromEntries(Object.keys(nodes).map((name,i)=>[name,meshes[i]]));
    const rig=()=>{const g=new E.Group();root.add(g);return g;};
    const left=rig(),right=rig();
    left.position.x=tap[0];right.position.fromArray(tubAt);
    left.add(items.dispenser,items.lever);items.lever.position.set(0,.622,-.200);
    right.add(items.tub,items.powder,items.label,items.lid);items.label.position.set(0,.18,-.209);
    items.powder.position.y=.29;items.lid.position.y=.360;
    root.add(items.cup,items.scoop,items.water);items.cup.position.fromArray(cupStart);
    items.cup.add(items.liquid,items.mound,items.swirl);items.mound.position.y=.023;
    items.scoop.add(items.dose);items.water.position.fromArray(tap);
    left.visible=right.visible=items.cup.visible=items.scoop.visible=items.water.visible=false;
    items.liquid.visible=items.mound.visible=items.dose.visible=items.swirl.visible=false;
    const grains=Array.from({length:16},(_,i)=>i?items.grain.clone():items.grain);
    for(const bit of grains){root.add(bit);bit.visible=false;}
    root.updateWorldMatrix(true,true);
    return {...items,root,left,right,grains};
  }};
}
