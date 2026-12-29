// Cut the trail's footprint into each terrain face in chart space. New vertices
// interpolate on that face, so the paint and the collision floor are one surface.
export function trailFootprint(route,halfWidth){
  const sections=route.map(([x,z],i)=>{
    const a=route[Math.max(i-1,0)],b=route[Math.min(i+1,route.length-1)];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const dx=halfWidth*(a[1]-b[1])/length,dz=halfWidth*(b[0]-a[0])/length;
    return [[x-dx,z-dz],[x+dx,z+dz]];
  });
  const shapes=sections.slice(1).map(([right,left],i)=>[sections[i][0],right,left,sections[i][1]]);
  // The faceted ends tuck under a bridge even when the approach meets it at an angle.
  for(const [x,z] of [route[0],route.at(-1)]){
    shapes.push(Array.from({length:8},(_,i)=>{
      const angle=Math.PI*i/4;
      return [x+halfWidth*Math.cos(angle),z+halfWidth*Math.sin(angle)];
    }));
  }
  return shapes.map(outline=>{
    const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]);
    return {outline,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
  });
}
function split(poly,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const distances=poly.map(p=>{
    const d=dx*(p.z-a[1])-dz*(p.x-a[0]);
    return Math.abs(d)<1e-10?0:d;
  });
  if(distances.every(d=>d>=0))return [poly,[]];
  if(distances.every(d=>d<=0))return [[],poly];
  const inside=[],outside=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length];
    const dp=distances[i],dq=distances[(i+1)%poly.length];
    if(dp>=0)inside.push(p);
    if(dp<=0)outside.push(p);
    if(dp*dq<0){
      const t=dp/(dp-dq);
      const edge={x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t,
        pos:p.pos.map((v,k)=>v+(q.pos[k]-v)*t),distance:p.distance+(q.distance-p.distance)*t};
      inside.push(edge);outside.push(edge);
    }
  }
  return [inside,outside];
}
export function paintTrail(tri,footprints,paint){
  const xs=tri.map(p=>p.x),zs=tri.map(p=>p.z);
  const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
  let bare=[tri];
  for(const band of footprints){
    if(x1<band.x0||x0>band.x1||z1<band.z0||z0>band.z1)continue;
    const remainder=[];
    for(const poly of bare){
      let inner=poly;const scraps=[];
      const edges=band.outline;
      for(let j=0;j<edges.length&&inner.length>=3;j++){
        const [keep,cut]=split(inner,edges[j],edges[(j+1)%edges.length]);inner=keep;
        if(cut.length>=3)scraps.push(cut);
      }
      if(inner.length<3){remainder.push(poly);continue;}
      paint(inner,true);remainder.push(...scraps);
    }
    bare=remainder;
  }
  for(const poly of bare)paint(poly,false);
}
