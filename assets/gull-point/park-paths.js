// Build the connected paths as one pavement. At a fork the neighbouring path
// edges meet at the same miter, so there are no overlapping surfaces on the lawn.
export function parkPaths(K,gymApproach){
  const gate=[.60,-2.46,.10], westFork=[.08,-.28], firstGreen=[.02,2.32], northFork=[-.64,8.98];
  const nodes=new Map(),segments=[];
  const anchors=new Set([westFork,firstGreen,northFork,gymApproach[0]]);
  function walk(route,width){
    const waypoints=[route[0]];
    // Ease ordinary bends before cutting the junctions. Keep the shared
    // fork points and the straight approach to the gym ramp in place.
    for(let i=1;i<route.length-1;i++){
      const a=route[i-1],b=route[i],c=route[i+1];
      if(anchors.has(b)){waypoints.push(b);continue;}
      const toward=(p)=>[b[0]+.26*(p[0]-b[0]),b[1]+.26*(p[1]-b[1])];
      const enter=toward(a),leave=toward(c);
      waypoints.push(enter,[(enter[0]+2*b[0]+leave[0])/4,(enter[1]+2*b[1]+leave[1])/4],leave);
    }
    waypoints.push(route.at(-1));
    for(let i=1;i<waypoints.length;i++){
      const a=waypoints[i-1],b=waypoints[i];
      const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      const pair=[];
      for(const [at,sign] of [[a,1],[b,-1]]){
        const port={at,dx:sign*dx/length,dz:sign*dz/length,half:at===gate?.88:width/2};
        if(!nodes.has(at))nodes.set(at,[]);
        nodes.get(at).push(port);pair.push(port);
      }
      segments.push(pair);
    }
  }
  walk([gate,westFork,firstGreen,[-.39,4.8],[-.98,7.05],northFork,[-.30,11.4],[.86,13.48]],2.32);
  walk([westFork,[-2.35,-.08],[-4.75,-.61],[-6.58,-1.46],...gymApproach],1.70);
  walk([firstGreen,[2.7,2.45],[5.5,3.19],[8.12,3.46],[11.23,2.88],[13.72,2.88],
    [15.39,3.78],[16.23,5.42],[16.30,7.36],[15.13,9.23],[13.09,10.09],[10.77,9.74],
    [8.30,8.72],[5.73,8.21],[3.06,8.27],northFork],1.52);
  walk([northFork,[-3.15,9.57],[-5.65,10.16],[-8.30,10.11],[-10.4,9.61]],1.35);

  const points=[],indices=[];
  const middle=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  function vertex(p,h){points.push(K.point(p[0],p[1],h).toArray());return points.length-1;}
  for(const [at,ports] of nodes){
    ports.sort((a,b)=>Math.atan2(a.dz,a.dx)-Math.atan2(b.dz,b.dx));
    if(ports.length===1){
      const p=ports[0];
      p.right=[at[0]+p.dz*p.half,at[1]-p.dx*p.half];
      p.left=[at[0]-p.dz*p.half,at[1]+p.dx*p.half];
      continue;
    }
    const corners=[];
    for(let i=0;i<ports.length;i++){
      const p=ports[i],q=ports[(i+1)%ports.length];
      const left=[at[0]-p.dz*p.half,at[1]+p.dx*p.half];
      const right=[at[0]+q.dz*q.half,at[1]-q.dx*q.half];
      const cross=p.dx*q.dz-p.dz*q.dx;
      let tip=middle(left,right);
      if(Math.abs(cross)>.04){
        const t=((right[0]-left[0])*q.dz-(right[1]-left[1])*q.dx)/cross;
        if(Math.abs(t)<2.6*Math.max(p.half,q.half))tip=[left[0]+p.dx*t,left[1]+p.dz*t];
      }
      p.left=q.right=tip;corners.push(tip);
    }
    if(ports.length<3)continue;
    const h=at[2]??.034,hub=vertex(at,h);
    for(let i=0;i<corners.length;i++){
      const a=corners[i],b=corners[(i+1)%corners.length];
      const u=vertex(a,h),m=vertex(middle(a,b),h),v=vertex(b,h);
      indices.push(hub,m,u,hub,v,m);
    }
  }
  for(const [a,b] of segments){
    const length=Math.hypot(b.at[0]-a.at[0],b.at[1]-a.at[1]),n=Math.ceil(length/.62);
    for(let i=0;i<=n;i++){
      const t=i/n,h=(a.at[2]??.034)*(1-t)+(b.at[2]??.034)*t;
      const blend=(u,v)=>[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t];
      const right=blend(a.right,b.left),left=blend(a.left,b.right);
      const k=vertex(right,h);vertex(middle(right,left),h);vertex(left,h);
      if(i)indices.push(k-3,k-2,k,k,k-2,k+1,k-2,k-1,k+1,k+1,k-1,k+2);
    }
  }
  K.surface(K.root,points,indices,'sand',true);
}
