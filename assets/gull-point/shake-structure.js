import {ribbonTrace} from '../protein-cartoon.js';
import {add,sub,scale,dot,unit} from '../ovalbumin.js';

// Surface accessibility of each polar side-chain atom, sampled with a 1.4 Å
// water probe against all heavy atoms of the deposited A chain.
const polar={ARG:['NE','NH1','NH2'],LYS:['NZ'],HIS:['ND1','NE2'],ASP:['OD1','OD2'],GLU:['OE1','OE2'],
  SER:['OG'],THR:['OG1'],ASN:['OD1','ND2'],GLN:['OE1','NE2'],TYR:['OH'],CYS:['SG']};
const radius={C:1.70,N:1.55,O:1.52,S:1.80};
const dirs=Array.from({length:64},(_,i)=>{
  const z=1-(2*i+1)/64,r=Math.sqrt(1-z*z),a=i*Math.PI*(3-Math.sqrt(5));return [r*Math.cos(a),r*Math.sin(a),z];
});
let structure;
export function readWhey(text){
  const rows=new Map(),spans=[],atoms=[],disulfides=new Set();
  let crystalWater;
  for(const l of text.split('\n')){
    if(l.startsWith('HETATM')&&l.slice(17,26)==='HOH A 213')crystalWater=[30,38,46].map(i=>+l.slice(i,i+8));
    if(l.startsWith('HELIX ')&&l[19]==='A')spans.push(['helix',+l.slice(21,25),+l.slice(33,37)]);
    if(l.startsWith('SHEET ')&&l[21]==='A')spans.push(['sheet',+l.slice(22,26),+l.slice(33,37)]);
    if(l.startsWith('SSBOND')){disulfides.add(+l.slice(17,21));disulfides.add(+l.slice(31,35));}
    if(!l.startsWith('ATOM')||l[21]!=='A'||![' ','A'].includes(l[16]))continue;
    const id=+l.slice(22,26),name=l.slice(12,16).trim(),element=l.slice(76,78).trim();
    if(!radius[element])continue;
    if(!rows.has(id))rows.set(id,{id,kind:l.slice(17,20),ss:'loop',atoms:{}});
    const pos=[30,38,46].map(i=>+l.slice(i,i+8));rows.get(id)[name]=pos;
    atoms.push({id,name,pos,r:radius[element]+1.4});
  }
  const residues=[...rows.values()];
  if(residues.length!==162||!rows.get(36)?.OG||!crystalWater)throw Error('Incomplete 2BLG chain A');
  const center=scale(residues.reduce((v,r)=>add(v,r.CA),[0,0,0]),1/residues.length);
  residues.forEach(r=>{r.p=sub(r.CA,center);r.carbonyl=sub(r.O,r.C);});
  for(const [type,a,b] of spans)for(const r of residues)if(r.id>=a&&r.id<=b){r.ss=type;r.ssEnd=residues.findIndex(x=>x.id===b);}
  const surface=new Map();
  for(const a of atoms){
    const r=rows.get(a.id);
    if(!polar[r.kind]?.includes(a.name)||disulfides.has(a.id))continue;
    const neighbors=atoms.filter(b=>b!==a&&Math.hypot(...sub(a.pos,b.pos))<a.r+b.r);
    const open=dirs.filter(d=>{
      const p=add(a.pos,scale(d,a.r));
      return neighbors.every(b=>{const v=sub(p,b.pos);return dot(v,v)>=b.r*b.r;});
    });
    if(open.length<2||open.length<=(surface.get(a.id)?.samples||0))continue;
    surface.set(a.id,{id:a.id,atom:a.name,at:sub(a.pos,center),base:r.p,samples:open.length,
      normal:unit(open.reduce(add,[0,0,0]))});
  }
  for(const a of atoms)rows.get(a.id).atoms[a.name]=sub(a.pos,center);
  return {frames:ribbonTrace(residues),residues,sites:[...surface.values()],
    model:rows.get(36).atoms,water:sub(crystalWater,center)};
}
export function loadWhey(){
  if(!structure)structure=fetch('./assets/structures/2BLG.pdb').then(r=>{if(!r.ok)throw Error(r.status);return r.text();}).then(readWhey).catch(e=>{structure=null;throw e;});
  return structure;
}
