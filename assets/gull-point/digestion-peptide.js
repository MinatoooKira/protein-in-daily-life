// Repose a local stretch of 2BLG by turning backbone torsions. Atom identity,
// peptide planes and C–N distances survive the change of display conformation.
import {add,sub,scale,unit,cross,dot} from '../ovalbumin.js';

const rad=Math.PI/180;
function torsion(a,b,c,d){
  const axis=unit(sub(c,b)),u=sub(a,b),v=sub(d,c);
  const x=sub(u,scale(axis,dot(u,axis))),y=sub(v,scale(axis,dot(v,axis)));
  return Math.atan2(dot(cross(axis,x),y),dot(x,y));
}
function turn(p,origin,n,a){
  const v=sub(p,origin),c=Math.cos(a),s=Math.sin(a);
  return add(origin,add(add(scale(v,c),scale(cross(n,v),s)),scale(n,dot(n,v)*(1-c))));
}
function frame(atoms){
  const x=unit(sub(atoms.C,atoms.CA)),z=unit(cross(x,sub(atoms.N,atoms.CA)));
  return [x,cross(z,x),z];
}
export function openWheySegment(data){
  const local=data.residues.filter(r=>r.id>=30&&r.id<=42);
  const poses=local.map(r=>Object.fromEntries(Object.entries(r.atoms).map(([k,p])=>[k,[...p]])));
  for(let i=1;i<poses.length-1;i++){
    const p=poses[i],previous=poses[i-1],next=poses[i+1];
    for(const phi of [true,false]){
      const origin=phi?p.N:p.CA,end=phi?p.CA:p.C,axis=unit(sub(end,origin));
      const current=phi?torsion(previous.C,p.N,p.CA,p.C):torsion(p.N,p.CA,p.C,next.N);
      const target=phi?(local[i].kind==='PRO'?current:-115*rad):124*rad;
      for(let j=i;j<poses.length;j++)for(const [name,v] of Object.entries(poses[j])){
        if(j===i&&(phi?['N','CA'].includes(name):name!=='O'))continue;
        poses[j][name]=turn(v,origin,axis,target-current);
      }
    }
  }
  const ser=poses[6],x=unit(sub(poses.at(-1).CA,poses[0].CA)),side=sub(ser.OG,ser.CA);
  const y=unit(sub(side,scale(x,dot(side,x)))),z=cross(x,y);
  // Tilt the exposed side chain slightly towards the lens.
  const orient=p=>{const v=sub(p,ser.CA),up=dot(v,y),front=dot(v,z);
    return [dot(v,x),.96*up-.28*front,.28*up+.96*front];};
  const opened=new Map(),guides=new Map();
  for(const [i,r] of local.entries()){
    const atoms=Object.fromEntries(Object.entries(poses[i]).map(([k,p])=>[k,orient(p)]));
    opened.set(r.id,atoms);guides.set(r.id,{a:r.atoms,b:atoms,from:frame(r.atoms),to:frame(atoms)});
  }
  function place(p,id){
    const g=guides.get(Math.min(42,Math.max(30,id))),q=sub(p,g.a.CA);
    return g.to.reduce((v,n,i)=>add(v,scale(n,dot(q,g.from[i]))),g.b.CA);
  }
  // The second carboxyl oxygen belongs to the newly free carboxyl group.
  const s=opened.get(36),out=unit(add(unit(sub(s.C,s.O)),unit(sub(s.C,s.CA))));
  const terminalO=add(s.C,scale(out,1.25));
  return {opened,place,terminalO};
}

export const cleavageSites=[
  {after:39,at:18.05},{after:35,at:23.35},{after:36,at:25.75}
];
