import {makeExhibits} from './title-exhibits.js';

const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
const transition=.94;
const modelZ=-32;

// Project the baked parts onto the four sides of a safe frame. The truck
// and its awning need more horizontal space as the cab turns towards us.
function fit(E,page,camera){
  const matrix=new E.Matrix4(),rotation=new E.Matrix4();
  // Keep the nose of a rotated truck behind the back of the letters.
  const depth=23-modelZ;
  const parts=[];
  page.group.traverse(m=>{if(m.isMesh)parts.push(m);});
  return (cx,cy,w,h,scale)=>{
    const g=page.group;
    const distance=camera.position.z-modelZ;
    rotation.makeRotationFromQuaternion(g.quaternion);
    let extent=0;
    for(const mesh of parts){
      matrix.copy(rotation);
      if(mesh.parent!==g){
        mesh.parent.updateMatrix();
        matrix.multiply(mesh.parent.matrix);
      }
      const m=matrix.elements,p=mesh.geometry.attributes.position.array;
      for(let i=0;i<p.length;i+=3){
        const x=p[i],y=p[i+1],z=p[i+2];
        const d=(m[2]*x+m[6]*y+m[10]*z+m[14])/distance;
        const u=(m[0]*x+m[4]*y+m[8]*z+m[12]+cx*d)/w;
        const v=(m[1]*x+m[5]*y+m[9]*z+m[13]+cy*d)/h;
        extent=Math.max(extent,Math.abs(u)+d,Math.abs(v)+d,d*distance/depth);
      }
    }
    const ratio=extent*scale;
    return scale/(.5*(1+ratio+Math.hypot(1-ratio,.049)));
  };
}

export async function titleGallery({E,scene,atlas,noise,market,section,chain}){
  let exhibits=[];
  try{exhibits=await makeExhibits(E,scene,atlas,noise,market);}
  catch(error){console.warn('Title will run without the island models',error);}
  for(const page of exhibits)page.fit=fit(E,page,scene.camera);
  const protein={group:chain,rest:0};
  const pages=chain.children.length?[protein,...exhibits]:exhibits;
  let index=0,previous=0,elapsed=0,hold=4.8;
  return {
    get proteinRotation(){return protein.rest;},
    update({dt,t,still,dragging,reveal,exit,turn,pitch,x,y,ratio,locked}){
      if(!pages.length)return;
      if(dragging||reveal)hold=5;
      if(!locked&&!still&&section.isConnected&&!document.hidden&&pages.length>1){
        hold-=dt;
        if(hold<=0){
          previous=index;
          index=(index+1)%pages.length;
          pages[index].rest=turn;
          elapsed=0;
          hold=6.25;
        }
      }
      elapsed+=dt;
      if(still||elapsed>=transition)previous=index;
      const phase=previous===index?1:elapsed/transition;
      const zoom=still?0:ease((exit-.18)/1.1);
      const inspect=ease(reveal);
      for(const [i,page] of pages.entries()){
        const {group}=page;
        const incoming=i===index;
        const a=incoming?1-ease((phase-.34)/.66):ease(phase/.63);
        group.visible=(incoming||i===previous)&&a<.999;
        if(!group.visible)continue;
        if(group!==chain){
          const swing=still?0:Math.sin(t*.72)*.179;
          const cx=-x+.52*Math.sin(t*.92);
          const cy=5.8+.51*Math.sin(t*1.53);
          group.position.set(cx,cy,modelZ);
          group.rotation.set(Math.max(.04,page.pitch+.118*y+.022*Math.sin(t)+pitch*.51),
            page.yaw+turn-page.rest+swing+x*.34+zoom*.96,.021*Math.sin(t*1.31),'ZXY');
          page.animate(t,(1-inspect)*(1-ease(exit/.47)));
          const maxW=Math.min(48*ratio,57);
          const scale=page.scale*(1.72-.11*inspect+.29*zoom);
          group.scale.setScalar(page.fit(cx,cy,maxW,33.5,scale));
        }
        // Pass through the depth of the stage, behind the stationary title.
        group.position.z-=a*42;
        group.scale.multiplyScalar(1-a);
        group.rotation.y+=(incoming?1:-1)*a*1.18;
        group.updateMatrixWorld(true);
      }
    }
  };
}
