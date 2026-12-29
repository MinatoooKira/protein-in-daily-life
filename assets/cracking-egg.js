// Both halves use the same ovoid and the same meridian-dependent fracture.
// Their rims meet exactly before the tap, including the inner shell surface.
function shellHalf(E,side) {
  const segments=28, rings=9, positions=[], normals=[], indices=[];
  const geometry=new E.BufferGeometry();
  const tangent=new E.Vector3(), around=new E.Vector3(), point=new E.Vector3(), normal=new E.Vector3();
  const polarSeam=j=>Math.PI/2+.086*Math.cos(8*Math.PI*j/segments+.6)+.060*Math.sin(18*Math.PI*j/segments)+.095*Math.sin(12*Math.PI*j/segments+.2);
  const pivot=side*.013;
  function vertex(phi,a,inner){
    const k=inner?.967:1,c=Math.cos(phi),s=Math.sin(phi);
    const radius=.021*s*(1-.155*c),dr=.021*(c*(1-.155*c)+.155*s*s);
    point.set(.030*c,radius*Math.cos(a),radius*Math.sin(a)).multiplyScalar(k);
    positions.push(point.x-pivot,point.y,point.z);
    tangent.set(-.03*s,dr*Math.cos(a),dr*Math.sin(a));
    around.set(0,-Math.sin(a),Math.cos(a));
    normal.crossVectors(tangent,around).normalize().multiplyScalar(inner?-1:1);
    normals.push(normal.x,normal.y,normal.z);
    return positions.length/3-1;
  }
  const lips=[];
  function tri(a,b,c,reverse){if(reverse)indices.push(c,b,a);else indices.push(a,b,c);}
  for(const inner of [false,true]){
    const start=indices.length;
    const pole=vertex(side>0?0:Math.PI,0,inner);
    let previous=[];
    for(let r=1;r<=rings;r++){
      const row=[];
      for(let j=0;j<segments;j++){
        const seam=polarSeam(j);
        const phi=side>0?seam*r/rings:Math.PI+(seam-Math.PI)*r/rings;
        row.push(vertex(phi,2*Math.PI*j/segments,inner));
      }
      const reverse=(side<0)!==inner;
      for(let j=0;j<segments;j++){
        const n=(j+1)%segments;
        if(r===1)tri(pole,row[j],row[n],reverse);
        else {tri(previous[j],row[j],row[n],reverse);tri(previous[j],row[n],previous[n],reverse);}
      }
      previous=row;
    }
    lips.push(previous);geometry.addGroup(start,indices.length-start,inner?1:0);
  }
  const start=indices.length;
  for(let j=0;j<segments;j++){
    const n=(j+1)%segments,[outer,inner]=lips;
    tri(outer[j],inner[j],inner[n],side<0);tri(outer[j],inner[n],outer[n],side<0);
  }
  geometry.addGroup(start,indices.length-start,1);
  geometry.setIndex(indices);
  geometry.setAttribute('position',new E.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new E.Float32BufferAttribute(normals,3));
  return geometry;
}

export function crackingEgg(E,prop,origin,floorY){
  const shells=[-1,1].map(side=>{
    const shell=prop('Eggshell', '#f0d1a7',[1,1,1],[0,0,0],shellHalf(E,side));
    const inside=shell.material.clone();inside.uniforms.tint.value.set('#fff2db');
    shell.material=[shell.material,inside];return shell;
  });
  const wholeGeo=new E.SphereGeometry(.5,28,18);
  wholeGeo.rotateZ(-Math.PI/2);
  const pos=wholeGeo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=2*pos.getX(i), taper=1-.155*x;
    pos.setXYZ(i,.030*x,.042*pos.getY(i)*taper,.042*pos.getZ(i)*taper);
  }
  wholeGeo.computeVertexNormals();
  const whole=prop('Unbroken egg','#f0d1a7',[1,1,1],[0,0,0],wholeGeo);
  const sat=t=>Math.min(1,Math.max(0,t));
  const ease=(t,a,b)=>{const n=sat((t-a)/(b-a));return n*n*(3-2*n);};
  function frame(t,active){
    const tap=ease(t,.09,.23)*(1-ease(t,.24,.38));
    const approach=ease(t,.24,.43),open=ease(t,.38,.68),leave=ease(t,.78,.98);
    const x=origin.x-.022*(1-approach),z=origin.z+.110*(1-approach);
    const y=floorY+.132-.081*tap+.008*approach+.060*(1-ease(t,0,.11));
    const tilt=-.13*(1-open);
    whole.visible=active&&t<.24;
    whole.position.set(x,y,z);whole.rotation.z=tilt;
    for(let i=0;i<2;i++){
      const side=i*2-1,shell=shells[i];
      shell.visible=active&&t>=.24&&t<.98;
      shell.position.set(x+side*(.013*Math.cos(tilt)+.022*open+.135*leave),
        y+side*.013*Math.sin(tilt)+.009*open+.12*leave,z+.060*leave);
      shell.rotation.set(0,-side*.58*open,tilt+side*.84*open,'YXZ');
    }
    // Release the yolk between the opening shells. The white starts spreading
    // on the pan at impact, and stays on that surface as it sets.
    const fall=sat((t-.50)/.19);
    const fallY=y-(y-floorY-.014)*fall*fall;
    return {
      fallY,yolkX:x-origin.x-.008*fall,yolkOut:t>=.44,
      pool:ease(t,.685,.855),flatten:ease(t,.68,.76)
    };
  }
  return frame;
}
