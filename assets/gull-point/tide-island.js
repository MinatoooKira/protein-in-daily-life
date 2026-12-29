import {photoSpot} from './patrol-photo.js';
import {ribbon} from './landscape.js';
import {coastChart,elevation,landscape,trails} from './fair-coast.js';
import {fairVenues} from './fair-venues.js';

export const fairBridge=[[-12.6,-2.8],[-15,-4.3],[-18.5,-6.4,.045],[-22,-8.6,.06]];
function boardwalk(K,route,width=2.4){
  ribbon(K,route,width,.046,'cedar',true,.13);
  for(let i=1;i<route.length;i++){
    const [x,z,ha=0]=route[i-1],[u,v,hb=0]=route[i],len=Math.hypot(u-x,v-z);
    const dx=(u-x)/len,dz=(v-z)/len,n=Math.ceil(len/.38);
    const sidePoint=(t,side,h)=>K.point(x+(u-x)*t-dz*side,z+(v-z)*t+dx*side,h+ha+(hb-ha)*t).toArray();
    for(let j=0;j<n;j++){
      const vs=[];
      for(const t of [(j+.055)/n,(j+.96)/n])for(const w of [-width*.487,width*.487])vs.push(sidePoint(t,w,.062));
      K.surface(K.root,vs,[0,1,2,2,1,3],j%4===0?'honey':'cedar');
    }
    for(const side of [-width*.51,width*.51]){
      for(const t of i===1?[0,1]:[1]){
        K.cylinder(K.root,sidePoint(t,side,-.58),sidePoint(t,side,.69),.065,.055,'cedar',8,true);
        K.cylinder(K.root,sidePoint(t,side,.53),sidePoint(t,side,.64),.061,.059,'ivory',8);
      }
      const mid=sidePoint(.5,side,.39);
      K.cylinder(K.root,sidePoint(0,side,.55),mid,.024,.024,'rope');
      K.cylinder(K.root,mid,sidePoint(1,side,.55),.024,.024,'rope');
    }
  }
}


function waypost(K,x,z,h,signs){
  const p=K.frame(x,z,0,h);
  const shaft=K.cylinder(p,[0,-.12,0],[0,2.03,0],.073,.052,'cedar',8,true);
  signs.forEach(([id,yaw,side=1],i)=>{
    const y=1.81-i*.40;
    const g=new K.E.Group();p.add(g);g.rotation.y=yaw;
    K.sign(g,[side*.29,y,-.07],1.28,.34,id);
    K.surface(g,[[side*.95,y-.16,-.08],[side*1.16,y,-.08],[side*.95,y+.16,-.08]],[0,1,2,2,1,0],'honey');
  });
  K.seatPost(p,shaft);
}
export function fairground(K,cottage){
  const start=K.root.children.length,crownStart=K.crowns.length,C=coastChart(K);
  boardwalk(K,fairBridge);
  const gate=K.frame(-13.8,-1.62);const approach=gate.worldToLocal(K.point(-10.2,-1.9));
  gate.rotateY(Math.atan2(-approach.x,-approach.z));
  const gatePost=K.cylinder(gate,[0,0,0],[0,1.38,0],.063,.055,'cedar',8);K.sign(gate,[0,1.28,-.05],1.00,.38,'arcade');
  K.seatPost(gate,gatePost);
  const grass=landscape(C);
  boardwalk(C,[[34.8,7.65,elevation('headland',34.8,7.65)],[38.1,7.33,1.10],[41.4,6.15,elevation('grove',41.4,6.15)+.065]],1.68);
  const keeper=C.frame(21.3,12.6,.47,elevation('headland',21.3,12.6)+.18);
  keeper.scale.setScalar(.76);C.slab(keeper,0,.0,2.20,1.98,-.055,-.78,'stone','shade',.14,true);C.part(keeper,cottage,'ivory',true).userData.nativeAtlas=true;
  // Each span starts on its own arm of the sandy fork. Leave clearance across the uphill edge of its deck.
  for(const [landing,end,id,mid,rise] of [[trails.capeApproach.at(-1),trails.cape[0],'headland',[15.2,1.6,.74],.14],[trails.coveApproach.at(-1),[18.8,-8.23],'strand',[15.45,-4.3,.77],.04]]){
    const [x,z]=landing,[u,v]=end;
    boardwalk(C,[[x,z,elevation('harbour',x,z)+rise],mid,[u,v,elevation(id,u,v)+.055]],1.7);
  }
  waypost(C,4.35,-1.64,elevation('harbour',4.35,-1.64),[['rings',1.30],['lights',1.82]]);
  waypost(C,11.8,.22,elevation('harbour',11.8,.22),[['lights',1.64,-1],['shells',1.46,1]]);
  waypost(C,28.2,5.0,elevation('headland',28.2,5.0),[['grove',.27]]);
  const photo=photoSpot(C),{stations,models}=fairVenues(C),section=new K.E.Group();
  for(const child of K.root.children.slice(start))section.add(child);
  K.root.add(section);
  const centre=C.point(15.7,.0,.45);
  return {section,photo,stations,models,grass,grove:{pin:C.point(46.3,5.15,3.5),eye:C.point(39,-5,14),look:C.point(48,4.3,2)},crowns:K.crowns.splice(crownStart),centre,landing:C.point(2.5,-.35),
    eye:C.point(13,-8,45),look:C.point(16,-2.8,-.25),bridgeStart:K.point(-11.9,-2.2,.05)};
}
