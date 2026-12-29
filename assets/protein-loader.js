import {drawSea,releaseSea} from './opening-water.js';

// A single pen path, painted back-to-front at crossings. Keep all coordinates
// in the same view box so the leading point can follow the actual cut edge.
const ink='#263e40',cream='#fff0ce',sun='#ffd16a';
const drawSeconds=2.4,holdSeconds=.52,fadeIn=.18,fadeOut=.32;
const earliestFade=fadeIn+drawSeconds+holdSeconds;
export const loaderDuration=earliestFade+fadeOut;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));

function point(curve,u){
  const [a,b,c,d]=curve,v=1-u;
  return [0,1].map(k=>v*v*v*a[k]+3*v*v*u*b[k]+3*v*u*u*c[k]+u*u*u*d[k]);
}

function backbone(){
  const parts=[];
  let at=[16,88],length=0;
  function add(kind,b,c,d){
    const curve=[at,b,c,d],path=[{s:0,p:at}];
    let span=0;
    for(let i=1;i<=48;i++){
      const p=point(curve,i/48),q=path[i-1].p;
      span+=Math.hypot(p[0]-q[0],p[1]-q[1]);
      path.push({p,s:span});
    }
    parts.push({kind,path,start:length,span});
    at=d;length+=span;
  }
  add('thread',[42,99],[27,49],[52,49]);
  // The narrow cord tucks inside each end of the broad ribbon.
  at=[52,46];
  for(let i=0;i<3;i++){
    const [x,y]=at;
    add('front',[x-14,y+32],[x+78,y+55],[x+65,y+88]);
    if(i<2)add('back',[x+73,y+72],[x+40,y+16],[x+48,y-6]);
  }
  at=[at[0],at[1]-4];
  add('thread',[223,116],[211,39],[255,43]);
  for(let row=0;row<3;row++){
    const r=row===1?-1:1,[x,y]=at;
    add('sheet',[x+r*49,y-r*6],[x+r*86,y-r*2],[x+r*130,y-r*7]);
    if(row<2){
      const [x,y]=at;
      add('thread',[x+r*28,y-4],[x+r*28,y+37],[x,y+40]);
    }
  }
  add('thread',[402,114],[405,131],[425,111]);
  return {parts,length};
}
const {parts,length}=backbone();

function portion(path,s){
  const cut=[path[0].p];
  for(let i=1;i<path.length;i++){
    const {p,s:end}=path[i],{p:q,s:start}=path[i-1];
    if(end>s){
      const u=(s-start)/(end-start);
      cut.push([q[0]+u*(p[0]-q[0]),q[1]+u*(p[1]-q[1])]);
      break;
    }
    cut.push(p);
  }
  return cut;
}
function paint(g,points,fill,stroke,width=2.4){
  g.beginPath();g.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
  if(fill){g.closePath();g.fillStyle=fill;g.fill();}
  if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke();}
}
function thread(g,p){
  paint(g,p,null,ink,11);
  paint(g,p,null,'#b1b8a1',6.8);
  paint(g,p.map(([x,y])=>[x,y-1.1]),null,cream,4.4);
}
function helix(g,p,front){
  const edge=dx=>p.map(([x,y])=>[x+dx,y]);
  const band=(l,r)=>[...edge(l),...edge(r).reverse()];
  const rim=band(-13,13);
  paint(g,rim,front?'#fa9467':'#aa5257');
  paint(g,band(-13,-6),front?'#da6853':'#853e4c');
  paint(g,band(7.5,13),front?'#ffcd87':'#cf6859');
  if(front&&p.length>13)paint(g,edge(4).slice(3,13),null,'#ffe7a7',2);
  paint(g,[...rim,rim[0]],null,ink,2.4);
}
function sheet(g,part,cut){
  const [x,y]=part.path[0].p,sign=Math.sign(part.path.at(-1).p[0]-x);
  g.save();g.translate(x,y);g.scale(sign,1);g.transform(1,-sign*7/130,0,1,0,0);
  // Cut across both facets of the arrow together while the pen travels.
  g.beginPath();g.rect(-5,-22,5+Math.abs(cut[0]-x)+(cut===part.path.at(-1).p?3:0),44);g.clip();
  const rim=[[0,-9],[55,-11],[105,-9],[105,-16],[130,0],[104,17],[104,10],[54,8],[0,10]];
  paint(g,rim,sun);
  paint(g,[[0,5],[54,3],[104,5],[104,10],[54,8],[0,10]],'#dc8c46');
  paint(g,[[0,-9],[55,-11],[105,-9],[105,-5],[54,-7],[0,-5]],'#fff0ac');
  paint(g,[[104,17],[111,5],[130,0]],'#ce8042');
  paint(g,[[104,-16],[110,-5],[130,0]],'#fff1ba');
  paint(g,[...rim,rim[0]],null,ink);
  paint(g,[[9,-1],[22,-2]],null,'#fff6bb',2.2);
  g.restore();
}
function flash(g,x,y,r){
  const h=r*.3;
  paint(g,[[x,y-r*1.35],[x+h,y-h],[x+r,y],[x+h,y+h],[x,y+r*1.35],[x-h,y+h],[x-r,y],[x-h,y-h]],cream,ink,1.7);
}

function paintLoader(canvas,t,reduced=false){
  const g=canvas.getContext('2d');
  g.setTransform(canvas.width/440,0,0,canvas.height/164,0,0);
  g.clearRect(0,0,440,164);g.lineCap='round';g.lineJoin='round';
  const u=reduced?1:clamp(t/drawSeconds),s=length*u;
  let tip;
  const visible=[];
  for(const part of parts){
    if(s<=part.start)break;
    const p=portion(part.path,Math.min(part.span,s-part.start));
    visible.push({part,p});tip=p.at(-1);
  }
  function layer(){
    for(const kind of ['thread','back','front','sheet']){
      for(const {part,p} of visible){
        if(part.kind!==kind)continue;
        if(kind==='thread')thread(g,p);
        else if(kind==='sheet')sheet(g,part,p.at(-1));
        else helix(g,p,kind==='front');
      }
    }
  }
  g.save();g.translate(1,4);layer();g.restore();
  g.globalCompositeOperation='source-in';g.fillStyle='#25494b80';g.fillRect(0,0,440,164);
  g.globalCompositeOperation='source-over';layer();
  if(tip&&u<1)flash(g,...tip,7);
  for(const [x,y,start,r] of [[36,124,.26,6],[183,25,.45,8],[248,14,.64,4],[396,143,.95,6]]){
    const age=t-drawSeconds*start;
    if(!reduced&&age<=0)continue;
    const scale=reduced?1:smooth(age/.15)*(1+.24*Math.cos((age-.15)*5));
    flash(g,x,y,r*scale);
  }
}

// The same drawing and clock drive the title load, the scene change and review.
export function loaderMark(anchor,intoStory=true){
  const root=document.createElement('div');root.id='loader';
  root.innerHTML='<canvas class="loader-water" aria-hidden="true"></canvas><div class="spinner" role="status" lang="en"><canvas class="protein-loader-art" width="1100" height="410" aria-hidden="true"></canvas><span class="protein-loader-label">Loading<span aria-hidden="true"><i></i><i></i><i></i></span></span></div>';
  anchor.before(root);
  const water=root.firstElementChild,mark=root.lastElementChild;
  const canvas=mark.querySelector('canvas'),dots=mark.querySelectorAll('i');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  return {root,draw(elapsed,fadeAt=earliestFade){
    const playhead=Math.max(0,elapsed-fadeIn);
    const w=root.clientWidth,h=root.clientHeight;
    // At the cut both painters sample the identical coastal frame. On the
    // initial load, fade out to the flat colour of the title planet instead.
    if(w&&h)drawSea(water,w,h,reduced.matches?0:Math.min(0,elapsed-loaderDuration));
    water.style.opacity=smooth(elapsed/.54)*(intoStory?1:1-smooth((elapsed-fadeAt)/fadeOut));
    mark.style.opacity=smooth(elapsed/fadeIn)*(1-smooth((elapsed-fadeAt)/fadeOut));
    paintLoader(canvas,playhead,reduced.matches);
    dots.forEach((dot,i)=>{
      const lift=reduced.matches?0:Math.max(0,Math.sin(7*playhead-i*1.2))**3;
      dot.style.transform='translateY('+(-.22*lift)+'em)';
    });
  }};
}

export function createProteinLoader(anchor){
  let active;
  function show(intoStory=false){
    if(active)return;
    const mark=loaderMark(anchor,intoStory);
    let elapsed=0,last,fadeAt,frame,resolve;
    const done=new Promise(r=>{resolve=r;});
    function resetClock(){last=undefined;}
    function finish(){
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange',resetClock);
      mark.root.remove();active=null;
      if(!intoStory)releaseSea();
      resolve();
    }
    const view={ready:false,done,finish};
    function draw(now){
      if(last!==undefined&&!document.hidden)elapsed+=Math.min(.10,(now-last)/1000);
      last=now;
      if(fadeAt===undefined&&view.ready&&elapsed>=earliestFade)fadeAt=elapsed;
      mark.draw(elapsed,fadeAt??Infinity);
      if(fadeAt!==undefined&&elapsed-fadeAt>=fadeOut){finish();return;}
      frame=requestAnimationFrame(draw);
    }
    active=view;
    document.addEventListener('visibilitychange',resetClock);
    frame=requestAnimationFrame(draw);
  }
  function hide(){
    if(!active)return Promise.resolve();
    active.ready=true;
    return active.done;
  }
  return {show,hide,dispose:()=>active?.finish()};
}
