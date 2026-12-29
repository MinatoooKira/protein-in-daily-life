import {ringAt} from './fair-venues.js';
import {ringLevels,hitDuration} from './fair-games.js';

const clamp=t=>Math.min(1,Math.max(0,t));
// The post catches a ring just before it settles onto the buoy. Both the
// active throw and its guide use the same arc with their own terminal height.
function arc(from,to,power,f,out){
  out.lerpVectors(from,to,f);
  out.y+=(.53+.54*power)*4*f*(1-f);
  return out;
}

export function ringField(E,root,props,camera,guide){
  const targets=Array.from({length:Math.max(...ringLevels.map(a=>a.length))},()=>{
    const b=props.buoy.clone();root.add(b);return b;
  });
  const ring=props.ring.clone();root.add(ring);
  const ctx=guide.getContext('2d'),v=new E.Vector3(),screen=new E.Vector3();
  const ink='#334c4a',cream='#fff3d5';
  const markers=new E.Group(),path=new E.Group();
  root.add(markers);markers.add(path);
  function marker(group,prop){
    const mesh=prop.clone();mesh.castShadow=mesh.receiveShadow=false;
    group.add(mesh);return mesh;
  }
  const goal=marker(markers,props.landingRing);
  const start=marker(path,props.knot),end=marker(path,props.knot);
  const stitches=Array.from({length:15},(_,i)=>marker(path,i===7?props.pennant:props.stitch));
  const lengths=new Float64Array(49);
  const from=new E.Vector3(),impact=new E.Vector3(),eye=new E.Vector3();
  const a=new E.Vector3(),b=new E.Vector3(),direction=new E.Vector3();
  const right=new E.Vector3(),normal=new E.Vector3(),basis=new E.Matrix4();

  function aimGuide(power,flight){
    // A small perspective-preserving lift keeps the guide above the posts.
    // Scaling about the eye leaves the projected centres exactly in place.
    root.worldToLocal(eye.copy(camera.position));
    const lift=flight?0:.09;
    markers.position.copy(eye).multiplyScalar(lift);markers.scale.setScalar(1-lift);
    path.visible=!flight;
    if(flight)return;
    start.position.copy(ring.position);end.position.copy(goal.position);
    const at=(t,out)=>arc(start.position,end.position,power,t,out);
    // Space the ink by projected arc length so the descending stitches stay
    // separated even when the trajectory points almost straight at the eye.
    const steps=lengths.length-1;
    for(let i=0;i<=steps;i++){
      at(i/steps,b).applyMatrix4(root.matrixWorld).project(camera);
      if(i)lengths[i]=lengths[i-1]+Math.hypot((a.x-b.x)*camera.aspect,a.y-b.y);
      a.copy(b);
    }
    let j=1;
    function along(f,out){
      if(f===0||f===1)return at(f,out);
      const distance=lengths[steps]*f;
      while(j<steps&&lengths[j]<distance)j++;
      const mix=(distance-lengths[j-1])/(lengths[j]-lengths[j-1]);
      return at((j-1+mix)/steps,out);
    }
    const n=stitches.length,weight=Math.max(1,Math.min(1.55,650/innerWidth));
    for(const [i,stitch] of stitches.entries()){
      along((i+(i===0?0:.21))/n,a);
      along((i+(i===n-1?1:.79))/n,b);
      stitch.position.lerpVectors(a,b,.5);
      direction.subVectors(b,a);
      if(i===7)stitch.scale.setScalar(Math.min(1.15,direction.length()*7));
      else stitch.scale.set(weight,1,direction.length());
      direction.normalize();
      right.subVectors(eye,stitch.position).cross(direction).normalize();
      normal.crossVectors(direction,right);
      stitch.quaternion.setFromRotationMatrix(basis.makeBasis(right,normal,direction));
    }
  }
  let width,height;
  function project(p){
    screen.copy(p).applyMatrix4(root.matrixWorld).project(camera);
    return [(.5+.5*screen.x)*width,(.5-.5*screen.y)*height];
  }
  function stroke(color,size){ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();}
  function splash(x,z,landing){
    width=guide.clientWidth;height=guide.clientHeight;
    const dpr=Math.min(2,window.devicePixelRatio);
    if(guide.width!==Math.round(width*dpr)||guide.height!==Math.round(height*dpr)){
      guide.width=Math.round(width*dpr);guide.height=Math.round(height*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    const [tx,ty,tz]=ringAt(x,z),size=Math.max(.68,Math.min(1,height/650,width/730));
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    if(landing?.peg){
      // Sparkles follow the ringed post as it bounces clear of the water.
      const f=clamp((landing.time-.10)/.55),[cx,cy]=project(ring.position);
      ctx.globalAlpha=Math.sin(f*Math.PI);
      for(let j=0;j<7;j++){
        const a=j*2.4,r=(25+42*f)*size;
        const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;
        ctx.beginPath();
        for(let k=0;k<8;k++){
          const b=Math.PI*k/4,w=(k%2?2:8)*size;
          ctx.lineTo(px+Math.cos(b)*w,py+Math.sin(b)*w*1.4);
        }
        ctx.closePath();stroke(ink,2);ctx.fillStyle=j%2?cream:'#ffd16c';ctx.fill();
      }
    }else{
      const ripple=clamp(landing.time/.39),radius=.315+.26*ripple;
      const point=(dx,dz)=>project(v.set(tx+dx,ty-.21,tz+dz));
      ctx.beginPath();
      for(let i=0;i<=36;i++){
        const a=i*Math.PI/18;
        ctx.lineTo(...point(radius*Math.cos(a),radius*Math.sin(a)));
      }
      ctx.closePath();
      ctx.globalAlpha=1-ripple;stroke(cream,3*size);
    }
    ctx.restore();
  }
  let firstFrame;
  function paint(g,playing){
    if(!playing)firstFrame=g;
    const {flight,landing}=g,hit=landing?.peg;
    const f=hit?clamp(landing.time/hitDuration):0,drop=clamp((f-.62)/.38);
    const bounce=.42*Math.sin(Math.PI*clamp((f-.20)/.65));
    const scale=(1+.12*bounce)*(1-drop*drop);
    for(const [i,obj] of targets.entries()){
      const peg=g.pegs[i];
      obj.visible=!!peg&&(!peg.hit||peg===hit);
      if(!obj.visible)continue;
      obj.geometry=(peg.moving?props.drifter:props.buoy).geometry;
      obj.position.fromArray(ringAt(peg.x,peg.z));
      if(peg===hit){
        obj.position.y+=bounce-.51*drop*drop;
        obj.scale.setScalar(scale);
      }else{
        const intro=firstFrame!==g?clamp((g.time-i*.04)/.35):1;
        obj.position.y-=.72*(1-intro)**2;
        obj.scale.setScalar(1);
      }
    }
    const x=flight?.x??landing?.x??g.aim,z=flight?.z??landing?.z??(g.holding?g.power():.12);
    ring.visible=playing&&(!g.done||!!landing);
    markers.visible=ring.visible&&!landing;
    guide.hidden=!ring.visible||!landing;
    if(!ring.visible)return;
    from.set(.85+x*.18,.82,.73);
    goal.position.fromArray(ringAt(x,z));goal.position.y+=.07;
    impact.copy(goal.position);impact.y+=.4;
    ring.scale.setScalar(1);ring.rotation.set(0,0,0);
    if(landing){
      ring.position.copy(impact);
      if(hit){
        const b=targets[g.pegs.indexOf(hit)],u=clamp(f/.24);
        ring.position.lerp(v.copy(b.position).setY(b.position.y+.053*scale),1-(1-u)**2);
        ring.scale.setScalar(scale);
      }else ring.position.y-=landing.time*4.1;
    }else{
      const progress=flight?flight.time/flight.duration:0;
      arc(from,impact,z,progress,ring.position);
      ring.rotation.set(.16*Math.sin(Math.PI*progress),progress*6,.12*Math.sin(2*Math.PI*progress));
    }
    if(landing)splash(x,z,landing);
    else aimGuide(z,flight);
  }
  return paint;
}
