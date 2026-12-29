import {wholeAntibody,antibodyRig} from './patrol-antibody.js';
import {patrolCast} from './patrol-cast.js';
import {islandPaint} from './patrol-print.js';
// Each hexadecimal colour also identifies its texel in the world atlas.
// The same swatches are available to the 2D shape key and the medal.
export const colours=['#d9835e','#5cadd4','#9ecc9e'];
const chip={
  '#365061':[0,1],'#434a4b':[0,3],'#4f5b61':[1,2],'#55737d':[1,1],'#799196':[2,2],
  '#ebe6d9':[5,7],'#d9d2be':[4,7],'#f3f5f2':[8,3],'#e6c0bb':[4,5],'#f2cdc3':[1,6],
  '#b36162':[0,4],'#d69555':[1,4],'#ffcf69':[2,4],'#5cadd4':[3,4],'#e59973':[4,4],
  '#d9835e':[5,4],'#f1ad87':[6,4],'#508dba':[7,4],'#619e73':[2,0],'#6fb29d':[3,0],
  '#70c7bf':[4,0],'#9ae6d7':[5,0],'#7da488':[0,8],'#9ecc9e':[0,10],'#655f6b':[0,5]
};
export function pigment(col,id){
  const [x,y]=chip[col];
  return [(x+.5)/16,1-(y+.5)/16,id];
}
const tau=Math.PI*2;
export function sculpt(E,atlas){
  const ball=new E.SphereGeometry(1,12,9),fine=new E.SphereGeometry(1,24,16);
  const disc=new E.SphereGeometry(1,18,12),v=disc.attributes.position;
  for(let i=0;i<v.count;i++){
    const r=Math.hypot(v.getX(i),v.getZ(i));
    v.setY(i,v.getY(i)*(.14+.63*r*r));
  }
  disc.computeVertexNormals();
  const cushion=new E.SphereGeometry(1,16,12),corners=cushion.attributes.position;
  const soften=n=>Math.sign(n)*Math.pow(Math.abs(n),.53);
  for(let i=0;i<corners.count;i++)corners.setXYZ(i,soften(corners.getX(i)),soften(corners.getY(i)),soften(corners.getZ(i)));
  cushion.computeVertexNormals();
  const paint=atlas?islandPaint(E,atlas):new E.ShaderMaterial({
    side:2,vertexShader:`attribute vec3 dye; varying vec3 tint,n;
      void main(){tint=dye;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 tint,n;
      void main(){gl_FragColor=vec4(tint*(.73+.27*step(.15,dot(normalize(n),vec3(-.47,.78,.42)))),1.);}`});
  let paintIndex=1;
  const geometries=new Set([ball,fine,cushion,disc]);
  function piece(build){
    const group=new E.Group();
    const at=(parent,x,y,z)=>{const g=new E.Group();parent.add(g);g.position.set(x,y,z);return g;};
    function part(parent,geo,x,y,z,a,b,c,col){
      const m=new E.Mesh(geo,paint);parent.add(m);m.position.set(x,y,z);m.scale.set(a,b,c);m.userData.col=col;return m;
    }
    const redDisc=p=>part(p,disc,0,0,0,1,1,1,'#b36162');
    const orb=(p,x,y,z,r,col,b=r,c=r,hi=false)=>part(p,hi?fine:ball,x,y,z,r,b,c,col);
    const box=(p,x,y,z,a,b,c,col)=>part(p,cushion,x,y,z,a,b,c,col);
    // Sweep a tapered, soft-edged stroke through a series of 3D control points.
    // Tube sections share vertices so the outline follows the whole curve.
    function line(p,points,r,col){
      const geo=new E.BufferGeometry(),pos=[],idx=[],sides=10;
      const pts=points.map(a=>new E.Vector3(...a));
      let side;
      pts.forEach((centre,i)=>{
        const dir=pts[Math.min(pts.length-1,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
        side??=Math.abs(dir.z)<.86?new E.Vector3(0,0,1):new E.Vector3(0,1,0);
        side.addScaledVector(dir,-side.dot(dir)).normalize();
        const vertical=new E.Vector3().crossVectors(dir,side);
        for(let j=0;j<sides;j++){
          const u=tau*j/sides,rad=(points[i][3]??1)*r;
          const a=centre.clone().addScaledVector(side,rad*Math.cos(u)).addScaledVector(vertical,rad*Math.sin(u));
          pos.push(a.x,a.y,a.z);
          const k=i*sides+j,b=i*sides+(j+1)%sides;
          if(i)idx.push(k-sides,b-sides,k,b-sides,b,k);
        }
      });
      geo.setAttribute('position',new E.Float32BufferAttribute(pos,3));geo.setIndex(idx);
      geo.computeVertexNormals();geometries.add(geo);
      return part(p,geo,0,0,0,1,1,1,col);
    }
    function arc(p,x,y,z,rx,ry,a,b,r,col,flat=false){
      const n=Math.max(10,Math.ceil((b-a)*6));
      return line(p,Array.from({length:n+1},(_,i)=>{
        const u=a+(b-a)*i/n;
        return [x+Math.cos(u)*rx,y+Math.sin(u)*ry,z,flat?1:Math.min(1,i*.52,(n-i)*.52)];
      }),r,col);
    }
    // Rounded sections along an axis. Each row gives the station, the
    // transverse radii and the offsets of the centre of that section.
    function loft(p,axis,rows,col,power=1){
      const geo=new E.BufferGeometry(),pos=[],idx=[],sides=24;
      const bend=x=>Math.sign(x)*Math.pow(Math.abs(x),power);
      rows.forEach(([t,a,b,u=0,v=0],i)=>{
        for(let j=0;j<sides;j++){
          const theta=tau*j/sides,x=u+a*bend(Math.cos(theta)),y=v+b*bend(Math.sin(theta));
          if(axis==='y')pos.push(x,t,-y);else if(axis==='x')pos.push(t,x,y);else pos.push(x,y,t);
          const k=i*sides+j,n=i*sides+(j+1)%sides;
          if(i)idx.push(k-sides,n-sides,k,n-sides,n,k);
        }
      });
      geo.setAttribute('position',new E.Float32BufferAttribute(pos,3));geo.setIndex(idx);
      geo.computeVertexNormals();geometries.add(geo);return part(p,geo,0,0,0,1,1,1,col);
    }
    function patch(p,rows,columns,point,col){
      const pos=[],indices=[],stride=columns+1;
      for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
        pos.push(...point(i,j));
        const k=i*stride+j;
        if(i&&j)indices.push(k-stride-1,k-stride,k-1,k-stride,k,k-1);
      }
      const geo=new E.BufferGeometry();
      geo.setAttribute('position',new E.Float32BufferAttribute(pos,3));geo.setIndex(indices);
      geo.computeVertexNormals();geometries.add(geo);
      return part(p,geo,0,0,0,1,1,1,col);
    }
    // A single planar decal avoids a dark seam where the Y's arms meet.
    function decal(p,points,faces,col){
      const geo=new E.BufferGeometry();
      geo.setAttribute('position',new E.Float32BufferAttribute(points.flatMap(([x,y])=>[x,y,.033]),3));
      geo.setIndex(faces);geo.computeVertexNormals();geometries.add(geo);
      return part(p,geo,0,0,0,1,1,1,col);
    }
    build(group,{at,orb,box,arc,line,loft,decal,patch,redDisc});group.updateMatrixWorld(true);
    const coords=[],ns=[],cs=[],indices=[],v=new E.Vector3();
    group.traverse(m=>{
      if(!m.isMesh)return;
      const colour=m.userData.col,rgb=atlas?pigment(colour,paintIndex++):[1,3,5].map(i=>parseInt(colour.slice(i,i+2),16)/255);
      const base=coords.length/3,{position,normal}=m.geometry.attributes,idx=m.geometry.index;
      const inv=m.matrixWorld.clone().invert().transpose();
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld);coords.push(v.x,v.y,v.z);
        v.fromBufferAttribute(normal,i).transformDirection(inv);ns.push(v.x,v.y,v.z);cs.push(...rgb);
      }
      for(let i=0;i<idx.count;i++)indices.push(base+idx.getX(i));
    });
    const geo=new E.BufferGeometry();geometries.add(geo);
    for(const [key,values] of [['position',coords],['normal',ns],['dye',cs]])geo.setAttribute(key,new E.Float32BufferAttribute(values,3));
    geo.setIndex(indices);return new E.Mesh(geo,paint);
  }
  return {piece,dispose(){geometries.forEach(g=>g.dispose());paint.dispose();}};
}

export function antibody(E){
  const kit=sculpt(E);
  return kit.piece(wholeAntibody);
}
export function specimens(E,atlas){
  const kit=sculpt(E,atlas),make=kit.piece;
  const shots=colours.map(col=>make((p,kit)=>wholeAntibody(p,kit,col)));
  const antibody=antibodyRig(make,colours[0]);
  const cast=patrolCast(make,colours);
  const beacon=make((p,{arc})=>{
    for(let j=0;j<4;j++)arc(p,0,0,0,1,1,j*1.571+.17,j*1.571+1.4,.063,'#ffcf69');
  });
  const arrow=make((p,{line})=>{
    line(p,[[-.17,.25,0,.04],[-.14,.21,0],[.11,0,0],[-.14,-.21,0],[-.17,-.25,0,.04]],.076,'#ffcf69');
  });
  const tissue=make((p,{orb})=>orb(p,0,0,0,1,'#70c7bf',.76,1,true));
  const wall=make((p,{orb})=>orb(p,0,0,0,1,'#6fb29d',.73,1,true));
  const blood=make((p,{redDisc})=>redDisc(p));
  const pearl=make((p,{orb})=>orb(p,0,0,0,1,'#ebe6d9'));
  const granule=make((p,{orb})=>orb(p,0,0,0,1,'#d9835e'));
  return {...cast,paint:cast.pilot.material,beacon,arrow,pearl,granule,shots,antibody,tissue,wall,blood,dispose:kit.dispose};
}
