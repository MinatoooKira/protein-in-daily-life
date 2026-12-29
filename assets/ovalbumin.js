// All distances in this module are angstroms. The experimental and illustrated
// poses share residue indices, block pivots and the original C-alpha bond lengths.
export const add = (a,b) => a.map((x,i)=>x+b[i]);
export const sub = (a,b) => a.map((x,i)=>x-b[i]);
export const scale = (a,k) => a.map(x=>x*k);
export const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
export const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const length = a => Math.hypot(...a);
export const unit = a => scale(a,1/(length(a)||1));
export const mix = (a,b,t) => add(scale(a,1-t),scale(b,t));

export function readBackboneA(pdb,expectedCount,entry,chain='A') {
  const rows = new Map(), spans = [];
  for(const line of pdb.split('\n')){
    const kind=line.slice(0,6).trim();
    if(kind==='HELIX' && line[19]===chain && line[31]===chain)
      spans.push(['helix',line.slice(21,26).trim(),line.slice(33,38).trim()]);
    if(kind==='SHEET' && line[21]===chain && line[32]===chain)
      spans.push(['sheet',line.slice(22,27).trim(),line.slice(33,38).trim()]);
    if(line[21]!==chain || ![' ','A'].includes(line[16]))continue;
    if(kind!=='ATOM' && !(kind==='HETATM' && line.slice(17,20)==='SEP'))continue;
    const name=line.slice(12,16).trim();
    if(!['CA','C','O'].includes(name))continue;
    const id=line.slice(22,27).trim();
    if(!rows.has(id))rows.set(id,{id,name:line.slice(17,20),ss:'loop'});
    rows.get(id)[name]=[30,38,46].map(i=>Number(line.slice(i,i+8)));
  }
  const residues=[...rows.values()].filter(r=>r.CA);
  if(residues.length!==expectedCount || residues.some((r,i)=>!r.O || !r.C || (i && length(sub(r.CA,residues[i-1].CA))>4.1)))
    throw Error('Incomplete '+entry+' chain '+chain+' backbone');
  const index=new Map(residues.map((r,i)=>[r.id,i]));
  for(const [type,first,last] of spans){
    if(!index.has(first)||!index.has(last))throw Error('Unmapped secondary structure');
    for(let i=index.get(first);i<=index.get(last);i++){
      residues[i].ss=type;residues[i].ssEnd=index.get(last);
    }
  }
  const center=scale(residues.reduce((s,r)=>add(s,r.CA),[0,0,0]),1/residues.length);
  return residues.map(r=>({...r,p:sub(r.CA,center),carbonyl:sub(r.O,r.C)}));
}

export function readOvalbumin(pdb){return readBackboneA(pdb,385,'1OVA');}

function between(a,b){
  const u=unit(a),v=unit(b), d=dot(u,v);
  if(d<-.999999)return [...unit(cross(u,Math.abs(u[0])<.8?[1,0,0]:[0,1,0])),0];
  return unit([...cross(u,v),1+d]);
}
export function rotate(q,p){
  const xyz=q.slice(0,3), t=scale(cross(xyz,p),2);
  return add(add(p,scale(t,q[3])),cross(xyz,t));
}
function turn(q,t){
  const theta=Math.acos(Math.min(1,q[3])), s=Math.sin(theta);
  if(s<1e-7)return [0,0,0,1];
  return [...scale(q.slice(0,3),Math.sin(t*theta)/s),Math.cos(t*theta)];
}

// Two chains pass on opposite sides of each short shared contact region.
// Entry and exit wind about the same axis. The routes between contacts are free.
const junctions=[[-54,12,-5],[-27,46,7],[3,20,0],[50,5,-4],[-32,-27,4],[17,-30,3],[53,37,6]];
const routes=[
  [[-103,-11,-12],0,2,3,[97,25,8]],
  [[-79,57,8],1,0,4,[-58,-58,0]],
  [[5,71,-3],1,2,5,[40,-59,-10]],
  [[95,-41,7],5,3,6,[85,66,5]],
  [[-86,-47,1],4,[2,-4,-10],6,[34,66,-2]]
];
export const copyCount=routes.length;
function guides(copy){
  return routes[copy].flatMap(node=>{
    if(Array.isArray(node))return [{p:node}];
    const second=routes.findIndex(route=>route.includes(node))!==copy;
    const angle=node*1.17, axis=[Math.cos(angle),Math.sin(angle),0], normal=[-axis[1],axis[0],0];
    return [-1,0,1].map(step=>{
      const phase=step*1.42+(second?Math.PI:0);
      let p=add(junctions[node],scale(axis,step*5.6));
      p=add(p,scale(normal,2.15*Math.cos(phase)));p[2]+=2.15*Math.sin(phase);
      return {p,contact:node,step};
    });
  });
}

// Solve each guide interval with fixed-length rigid pieces of the native trace.
// A forward/backward pass moves joints, never stretches a residue-to-residue step.
function fitPieces(knots,rest,start,end,phase){
  const span=sub(end,start), n=rest.length;
  const side=unit(cross(unit(span),[.17,.39,1])),up=unit(cross(unit(span),side));
  const spare=Math.max(0,rest.reduce((s,x)=>s+x,0)-length(span));
  const amp=Math.min(19,Math.max(2,spare*.32));
  for(let i=0;i<=n;i++){
    const t=i/n;
    const wave=scale(side,Math.sin(Math.PI*t)*Math.sin(phase+t*5)*amp);
    const depth=scale(up,Math.sin(Math.PI*t)*Math.cos(phase+t*6)*amp*.83);
    knots[i]=add(mix(start,end,t),add(wave,depth));
  }
  for(let pass=0;pass<200;pass++){
    knots[n]=end;
    for(let i=n-1;i>=0;i--)knots[i]=add(knots[i+1],scale(unit(sub(knots[i],knots[i+1])),rest[i]));
    knots[0]=start;
    for(let i=1;i<=n;i++)knots[i]=add(knots[i-1],scale(unit(sub(knots[i],knots[i-1])),rest[i-1]));
    if(length(sub(knots[n],end))<.0001)break;
  }
}

export function buildRig(residues,copy){
  const pins=guides(copy), last=residues.length-1,blocks=[],owner=new Uint8Array(last+1);
  const weights=pins.slice(1).map((p,i)=>length(sub(p.p,pins[i].p))+4);
  const total=weights.reduce((a,b)=>a+b,0);
  let used=0, first=0;
  const contacts=[];
  for(let k=0;k<weights.length;k++){
    used+=weights[k];
    const end=Math.round(last*used/total),n=end-first;
    const indices=[first];
    // More hinges in short contact regions. Longer pieces retain local folds.
    const count=Math.min(n,Math.max(3,Math.ceil(n/(k%3===1?6:8))));
    for(let j=1;j<=count;j++)indices.push(first+Math.round(n*j/count));
    const rest=indices.slice(1).map((b,j)=>length(sub(residues[b].p,residues[indices[j]].p)));
    const knots=[];
    fitPieces(knots,rest,pins[k].p,pins[k+1].p,.7+copy*1.91+k*.94);
    for(let j=0;j<count;j++){
      const a=indices[j],b=indices[j+1],d=sub(residues[b].p,residues[a].p);
      owner.fill(blocks.length,a,b+1);
      blocks.push({a,b,d,q:between(d,sub(knots[j+1],knots[j]))});
    }
    const pin=pins[k+1];
    if(pin.contact!==undefined)contacts.push({index:end,junction:pin.contact,step:pin.step});
    first=end;
  }
  return {blocks,owner,contacts,start:pins[0].p,weight:blocks.map(b=>(b.b-b.a)/last)};
}

export function sampleRig(residues,rig,amount){
  const rotations=[],offsets=[];
  if(amount===0)return {rotations:rig.blocks.map(()=>[0,0,0,1]),offsets:rig.blocks.map(()=>[0,0,0])};
  let cursor=mix(residues[0].p,rig.start,amount);
  for(const block of rig.blocks){
    const q=turn(block.q,amount);
    rotations.push(q);offsets.push(sub(cursor,rotate(q,residues[block.a].p)));
    cursor=add(cursor,rotate(q,block.d));
  }
  return {rotations,offsets};
}
