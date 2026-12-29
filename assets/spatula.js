// Build the blade around its openings so the egg is visible through the slots.
export function breakfastSpatula(room,E,prop){
  const tool=new E.Group();room.add(tool);
  const xs=[-1,-.65,-.42,-.13,.13,.42,.65,1],zs=[-.043,-.032,.030,.048,.066];
  const positions=[],indices=[];
  for(let row=0;row<zs.length;row++){
    const half=[.024,.033,.031,.022,.008][row];
    for(const x of xs)positions.push(x*half,Math.max(0,zs[row]-.054)*.16,zs[row]);
  }
  for(let k=0;k<zs.length-1;k++)for(let j=0;j<xs.length-1;j++){
    if(k===1&&j%2===1)continue;
    const a=k*xs.length+j,b=a+1,c=a+xs.length,d=c+1;
    indices.push(a,c,b,b,c,d);
  }
  const g=new E.BufferGeometry();g.setAttribute('position',new E.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();
  const blade=prop('Slotted steel turner','#a3b5b5',[1,1,1],[0,0,0],g);
  blade.material=blade.material.clone();blade.material.side=2;tool.add(blade);
  const stem=prop('Turner neck','#96a5a2',[.008,.006,.071],[0,.012,.099]);
  const grip=prop('Turner grip','#9a6243',[.016,.013,.150],[0,.032,.190]);
  tool.add(stem,grip);stem.rotation.x=-.28;grip.rotation.x=-.22;
  return tool;
}
