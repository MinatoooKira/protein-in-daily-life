// All positions are in the tangent plane of the green, in world units.
export const ballRadius=.052,greenY=.158,stepSeconds=1/120;
export const deckHalf=.36,railX=.378;
export const bridgeProfile=[[-.87,greenY],[-.69,.22],[-.42,.31],[0,.37],[.42,.31],[.69,.22],[.87,greenY]];
const friction=1.18;
export function bridgeSurface(x,z){
  if(Math.abs(x)>railX)return [greenY,0];
  for(let i=1;i<bridgeProfile.length;i++){
    const [a,h]=bridgeProfile[i-1],[b,k]=bridgeProfile[i];
    if(z>=a&&z<=b){const slope=(k-h)/(b-a);return [h+(z-a)*slope,slope];}
  }
  return [greenY,0];
}
export function ballAt(tee){
  return {x:tee[0],z:tee[1],vx:0,vz:0,marks:0,rolling:false,event:''};
}
export function strike(ball,angle,power){
  const speed=.40+4.25*Math.max(0,Math.min(1,power));
  ball.vx=Math.sin(angle)*speed;ball.vz=Math.cos(angle)*speed;ball.rolling=true;ball.event='';
}
function rebound(ball,ax,az,bx,bz,thickness,velocity=0){
  const dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((ball.x-ax)*dx+(ball.z-az)*dz)/(dx*dx+dz*dz||1)));
  let nx=ball.x-ax-t*dx,nz=ball.z-az-t*dz;
  const d=Math.hypot(nx,nz),reach=ballRadius+thickness;
  if(d>=reach)return;
  if(d>.00001){nx/=d;nz/=d;}else{const l=Math.hypot(dx,dz)||1;nx=-dz/l;nz=dx/l;}
  ball.x+=nx*(reach-d+.0001);ball.z+=nz*(reach-d+.0001);
  const normal=(ball.vx-velocity)*nx+ball.vz*nz;
  if(normal<0){ball.vx-=1.76*normal*nx;ball.vz-=1.76*normal*nz;if(normal<-.30)ball.event='bank';}
}
export function gateCenter(gate,time){return gate.travel*Math.sin(time*gate.rate);}
export function tickBall(ball,layout,stage,time,dt=stepSeconds){
  if(!ball.rolling)return;
  ball.event='';
  const slope=stage.bridge?bridgeSurface(ball.x,ball.z)[1]:0;
  ball.vz-=5.8*slope*dt;
  const speed=Math.hypot(ball.vx,ball.vz);
  if(speed>0){
    const damping=Math.max(0,1-friction*dt/speed);
    ball.vx*=damping;ball.vz*=damping;
  }
  ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;
  layout.outline.forEach(([x,z],i)=>{const [a,b]=layout.outline[(i+1)%layout.outline.length];rebound(ball,x,z,a,b,.04);});
  for(const [x,z,a,b,w] of stage.rails)rebound(ball,x,z,a,b,w/2);
  for(const [x,z,r] of stage.posts)rebound(ball,x,z,x,z,r);
  if(stage.mill){
    for(const s of [-1,1]){
      const l=s*.26,r=s*.675,a=-.045,b=.805;
      rebound(ball,l,a,r,a,0);rebound(ball,l,b,r,b,0);rebound(ball,l,a,l,b,0);rebound(ball,r,a,r,b,0);
    }
  }
  if(stage.gate){
    const g=stage.gate,c=gateCenter(g,time);
    rebound(ball,c-g.half,g.z,c+g.half,g.z,.037,g.travel*g.rate*Math.cos(time*g.rate));
  }
  if(stage.bridge){
    for(const x of [-railX,railX])rebound(ball,x,-.69,x,.69,.018);
  }
  const marker=stage.marks[ball.marks];
  if(marker&&Math.hypot(ball.x-marker[0],ball.z-marker[1])<marker[2]){
    ball.marks++;ball.event='mark';
  }
  if(stage.water&&Math.abs(ball.z)<stage.water&&Math.abs(ball.x)>railX){
    ball.rolling=false;ball.event='water';return;
  }
  const [x,z]=layout.cup,dist=Math.hypot(ball.x-x,ball.z-z);
  if(ball.marks===stage.marks.length&&dist<.098&&Math.hypot(ball.vx,ball.vz)<1.35){
    ball.rolling=false;ball.event='cup';return;
  }
  if(Math.hypot(ball.vx,ball.vz)<.034&&Math.abs(slope)*5.8<friction){
    ball.rolling=false;ball.vx=ball.vz=0;
  }
}
