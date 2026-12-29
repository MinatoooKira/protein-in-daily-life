import {ink,sun,paper,shape,oval,tab} from '../science-art.js';
import {ease} from '../muscle-model.js';

export function layer(g,alpha,draw){
  if(alpha<=.001)return;
  g.save();g.globalAlpha*=alpha;draw();g.restore();
}
export function glint(g,x,y,r){
  if(r<=0)return;
  g.save();g.translate(x,y);g.scale(r,r);
  shape(g,'M0 -1.4Q.12 -.13 1 0Q.13 .1 0 1.4Q-.15 .12 -1 0Q-.12 -.15 0 -1.4Z','#fffbe2','#ec9f43',.085);
  g.restore();
}
// One point on the target, five representative rays. Both refracting
// surfaces change direction. The retina stays in place during accommodation.
// Paraxial schematic. Calibrate the lens power at the two working
// distances. A fixed far setting puts the near focus behind the retina.
export const objectX=near=>-324+116*near;
export function rayPath(ray,near,focus){
  const x=objectX(near),lens=16,retina=299,cornea=-94+5*ray*ray;
  const y=35*ray;
  const slope=distance=>.74*35/(cornea-objectX(distance))-.18;
  const height=distance=>35+slope(distance)*(lens-cornea);
  const power=1/(retina-lens)+slope(focus)/height(focus);
  const h=height(near)*ray,after=slope(near)*ray-power*h;
  const dx=(31+13*focus)*Math.sqrt(1-(h/(91-10*focus))**2);
  return [[x,0],[cornea,y],[lens-dx,h-slope(near)*ray*dx],
    [lens+dx,h+after*dx],[retina,h+after*(retina-lens)]];
}
export function beam(g,points,time,progress,weight=1){
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  const distance=lengths.reduce((a,b)=>a+b,0);
  function at(k){
    let d=distance*k;
    for(let i=0;i<lengths.length;i++){
      const l=lengths[i];
      if(d<=l||i===lengths.length-1)return points[i].map((x,j)=>x+(points[i+1][j]-x)*d/l);
      d-=l;
    }
  }
  const p=new Path2D();p.moveTo(...points[0]);
  let remaining=progress*distance;
  for(let i=0;i<lengths.length;i++){
    if(remaining<lengths[i]){p.lineTo(...at(progress));break;}
    p.lineTo(...points[i+1]);remaining-=lengths[i];
  }
  shape(g,p,null,'#b76633a3',4.1*weight);
  shape(g,p,null,'#ffe080',2.8*weight);
  for(let i=0;i<3;i++){
    const k=(i/3+time*.51)%1;
    if(k>progress)continue;
    const [x,y]=at(k),[u,v]=at(Math.min(1,k+.018));
    shape(g,`M${x} ${y}L${u} ${v}`,null,'#fffef3',3.6*weight);
  }
}

function globe(g){
  // Cut edge of the sclera, choroid and retina. Leave the optic nerve
  // below the optical axis so the selected ray lands on the retina.
  shape(g,'M286 42Q319 70 367 76L387 106Q326 109 280 89Z','#ffb373',ink,3);
  shape(g,'M300 76Q342 91 381 97M312 71L365 88',null,'#c55c44',3);
  shape(g,'M302 56Q330 75 365 78L374 89Q337 84 306 69Z','#ffe6ac');
  oval(g,136,0,194,188,'#cecbb3',ink,3.6);
  oval(g,135,-5,191,182,'#fff4d9');
  oval(g,136,0,177,174,'#ab5150',ink,2.6);
  oval(g,136,0,170,166,'#ff9871','#733f41',1.35);
  oval(g,136,0,162,157,'#ffdc93','#a45148',1.6);
  oval(g,136,0,156,151,'#ffeabe');
  shape(g,'M10 -92C52 -173 203 -195 273 -77Q230 -117 176 -112L115 -121 93 -113Q44 -117 10 -92Z','#ffcd90');
  shape(g,'M4 68Q26 104 63 118L148 136 231 113Q146 192 44 121Z','#ffe0a4');
  shape(g,'M30 -140Q90 -189 175 -176M207 -167Q245 -154 268 -127M209 163Q247 150 276 116',null,'#fffdf1',4.7);
  for(let i=-12;i<=12;i++){
    const a=i*.154;
    shape(g,`M${136+166*Math.cos(a)} ${161*Math.sin(a)}l${4*Math.cos(a)} ${4*Math.sin(a)}`,null,'#d06f54',1.7);
  }
  shape(g,'M123 -84Q162 -96 215 -83L240 -65 198 -73 184 -69 154 -78Z M204 96L234 76 222 92 189 106Z','#fff4d3');
  shape(g,'M-15 -105C-117 -112 -131 102 -15 105Q-39 -6 -15 -105Z','#acf0df',ink,3.1);
  shape(g,'M-18 -94C-104 -95 -112 89 -18 96Z','#6ebeaf','#436964',1.7);
  shape(g,'M-76 -39Q-66 -75 -31 -82L-26 -13 -33 57Q-53 49 -69 29Z','#9edccd');
  shape(g,'M-82 -20Q-79 -51 -54 -74M-84 -7L-84 2',null,'#ffffde',4.6);
}
function lens(g,focus){
  const rx=31+13*focus,ry=91-10*focus;
  for(const side of [-1,1]){
    g.save();g.scale(1,side);
    // The ciliary body moves inward. The zonules relax into shallow arcs.
    g.translate(0,17*focus);
    shape(g,'M-20 -100Q18 -164 80 -152L43 -127 20 -112 14 -101 6 -106 -1 -95Z','#c75a49',ink,2.3);
    shape(g,'M-12 -103Q11 -131 46 -139L10 -110 2 -107Z','#ff9970');
    for(let i=0;i<5;i++){
      const x=1+8*i,y=-107-i*5;
      shape(g,`M${x} ${y}Q${x-12*focus} ${y+12-12*focus} ${1+7.5*i} ${-ry+17-17*focus}`,null,'#744f44',2.4);
      shape(g,`M${x} ${y}Q${x-12*focus} ${y+12-12*focus} ${1+7.5*i} ${-ry+17-17*focus}`,null,'#ffe5aa',.74);
    }
    g.restore();
    g.save();g.scale(1,side);
    shape(g,'M-30 -111Q-57 -94 -47 -52L-43 -42Q-34 -37 -32 -50L-24 -90 -8 -103Z','#236065',ink,2.7);
    shape(g,'M-31 -97Q-47 -84 -43 -61L-37 -51 -34 -82 -19 -96Z','#4a998c');
    shape(g,'M-49 -65L-40 -63 M-49 -74L-38 -72M-46 -83L-36 -81',null,'#8ac6a9',1.8);
    g.restore();
  }
  g.save();g.translate(16,0);g.scale(rx/44,ry/92);
  oval(g,0,0,44,92,'#368f91',ink,3.5);
  oval(g,-2,-2,40.6,88,'#a6ecdc','#e6ffd8',1.65);
  oval(g,3,3,32,76,'#75c9c2','#56aba9',1.8);
  oval(g,1,0,23,63,'#8ddbd2');
  shape(g,'M-36 -16Q-34 -63 -9 -80L-5 -77Q-24 -54 -28 -24Z M10 77L25 50 32 46Q25 69 10 77','#e9ffe6');
  shape(g,'M-38 0L-37 11 M-35 18L-33 26',null,'#fffadf',3.1);
  g.restore();
}

export function drawEye(g,params,tr){
  const {t,source,near,focus,progress,labels,font,isRing}=params;
  globe(g);lens(g,focus);
  if(progress>0){
    const rays=[-1,-.5,0,.5,1].map(k=>rayPath(k,near,focus));
    const area=new Path2D();
    for(const [x,y] of [...rays[0],...rays.at(-1).slice().reverse()])area.lineTo(x,y);
    layer(g,.28*ease(progress,.64,1),()=>shape(g,area,'#ffd236'));
    for(const path of rays)beam(g,path,t,progress,.81);
    glint(g,source,0,8+1.7*Math.cos(t*6));
    glint(g,299,0,(14+2*Math.cos(t*6))*ease(progress,.91,1)*(1-Math.abs(near-focus)));
  }
  layer(g,labels,()=>{
    tab(g,tr('晶状体','Lens'),16,113,font,sun,.036);
    if(isRing){
      tab(g,tr('视网膜','Retina'),296,-81,font,'#ffb58c',-.024);
      if(params.farLabel){
        tab(g,tr('角膜','Cornea'),-109,-95,font);
      }else{
        tab(g,tr('睫状肌','Ciliary muscle'),35,-147,font,'#ffb58c',-.04);
      }
    }
  });
}
