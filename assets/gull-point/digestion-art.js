import {drift,oval,tab,sun,paper,flecks} from '../science-art.js';
import {ease} from '../muscle-model.js';

const tau=2*Math.PI;
const mix=(a,b,u)=>a+(b-a)*u;
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
const ink='#293e43',gold='#ffbf4f';
const drawPath=(c,d,fill,line,width=2)=>{
  const path=typeof d==="string"?new Path2D(d):d;
  if(fill){c.fillStyle=fill;c.fill(path);}
  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(path);}
};
function line(c,points,paint,width){
  c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);
  c.strokeStyle=paint;c.lineWidth=width;c.stroke();
}
function ellipse(c,x,y,rx,ry,paint,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);c.fillStyle=paint;c.fill();
}
function label(c,text,x,y,size){
  const m=c.getTransform();
  c.font='400 '+size+'px "Pelago Prose","PingFang SC",sans-serif';
  const half=c.measureText(text).width*.5+size*.87;
  x=Math.max(half-m.e/m.a,Math.min((c.canvas.width-m.e)/m.a-half,x));
  tab(c,text,x,y,size);
}
// Labels sit adjacent to the highlighted site without crossing the structure.
function note(c,text,at,offset,size){
  const m=c.getTransform(),w=c.canvas.width/m.a;
  c.font='400 '+size+'px "Pelago Prose","PingFang SC",sans-serif';
  const half=c.measureText(text).width*.5+size*.95;
  const x=Math.max(half-w/2,Math.min(w/2-half,at[0]+offset[0]));
  const y=Math.max(-m.f/m.d+size*1.25,Math.min((c.canvas.height*.72-m.f)/m.d,at[1]+offset[1]));
  tab(c,text,x,y,size,paper,.02);
}
function layer(c,a,fn){
  if(a<=0)return;c.save();c.globalAlpha*=a;fn();c.restore();
}
function marker(c,x,y,r,t){
  for(const [color,width] of [[ink,3.8],[sun,1.9]]){
    c.strokeStyle=color;c.lineWidth=width;
    for(let i=0;i<3;i++){const a=i*tau/3+t*.16;c.beginPath();c.arc(x,y,r,a,a+1.42);c.stroke();}
  }
}
const paints=[
  ['#97d4bb','#598d85','#c9e5ca'],['#90bdd0','#597d92','#b8dfe0'],
  ['#dcaa91','#ab736d','#f4c6a6'],[gold,'#bf8246','#ffe9a1']
];
// One faceted bead represents one residue throughout the schematic shots.
function bead(c,x,y,r,color,angle=0){
  const [lit,shade,glint]=paints[color];c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
  drawPath(c,'M-.84,-.52 L-.17,-.98 .65,-.74 1,.02 .57,.80 -.26,.97 -.94,.49 Z',lit,ink,.105);
  drawPath(c,'M-.94,.49 L-.15,.34 .66,-.17 1,.02 .57,.80 -.26,.97 Z',shade);
  drawPath(c,'M-.84,-.52 L-.17,-.98 .44,-.8 -.06,-.63 -.64,-.17 Z',glint);c.restore();
}

const stomach='M-46,-184 L-20,-184 C-19,-143 -24,-108 -9,-87 C9,-118 39,-137 81,-129 C142,-120 181,-67 176,-12 C172,45 134,93 84,113 C29,135 -22,123 -64,86 C-83,71 -95,58 -115,58 L-142,60 L-146,36 C-112,25 -86,31 -64,46 C-40,61 -14,62 0,46 C17,25 12,1 -5,-27 C-37,-66 -49,-93 -47,-139 Z';
const lumen='M-39,-184 L-27,-184 C-26,-132 -33,-104 -10,-75 C13,-99 42,-124 80,-115 C126,-109 161,-69 162,-22 C164,36 120,84 80,100 C29,121 -14,103 -52,76 C-76,57 -90,44 -117,48 L-143,51 L-143,44 C-116,36 -91,38 -66,53 C-38,72 -6,75 12,54 C35,29 23,-5 4,-34 C-24,-68 -39,-91 -39,-137 Z';
function stomachView(c,t,tr,font){
  const zoom=ease(t,3.45,6.15),origin=[79,12];
  c.save();c.scale(1+1.48*zoom,1+1.48*zoom);c.translate(-origin[0]*zoom,-origin[1]*zoom+9);
  const outlet='M-143,48 C-192,49 -204,83 -183,106 C-166,126 -125,115 -125,142';
  drawPath(c,outlet,null,ink,30);
  drawPath(c,outlet,null,'#cf7660',25);
  drawPath(c,outlet,null,'#ffb17a',18);
  drawPath(c,outlet,null,'#ffdc9d',8);
  c.save();c.translate(4,5);drawPath(c,stomach,'#2657577a');c.restore();
  drawPath(c,stomach,'#c45a51',ink,3.1);
  drawPath(c,lumen,'#e88d72','#ffcb8b',6);
  drawPath(c,lumen,null,'#813f42',1.45);
  c.save();c.clip(new Path2D(lumen));
  drawPath(c,'M-40 -188H-26V-121L-20 -98 -5 -79 39 -111 91 -120 142 -90 172 -43 170 -4 131 15 105 -9 63 8 43 -2 17 10 -30 -42 -43 -101Z','#ee9d77');
  // Folds of the inner wall converge towards the outlet.
  for(let i=0;i<5;i++){
    c.save();c.translate(6+i*23,-34-(i<2?i*14:(4-i)*12));c.rotate((i-2)*.24);
    drawPath(c,'M-12 103Q21 60 2 17Q-14 -14 -2 -47L1 -49Q-3 -18 13 11Q30 46 12 82Z','#d87563');
    drawPath(c,'M-7 78Q17 52 0 15Q-14 -11 -4 -39',null,'#b7584f',1.6);
    drawPath(c,'M-8 -25Q-10 -5 1 11 M6 21L9 34',null,'#ffbd88',3);
    c.restore();
  }
  drawPath(c,'M-35 -182Q-38 -99 -20 -86L-9 -74 9 -86',null,'#ffbc88',3);
  const level=52-37*ease(t,1.26,3.9);
  c.save();c.translate(0,level);
  const wave=3*Math.sin(t*4.3);
  drawPath(c,`M-178 12Q-112 -6 -37 6L23 -6 Q56 ${10+wave} 85 -5T169 -15V148H-179Z`,'#f2b66e','#8f5546',2);
  drawPath(c,'M-128 22L-43 19 5 38 59 42 100 35 135 20 163 -11 157 113 -117 120Z','#dc8758');
  drawPath(c,`M-129 10Q-95 4 -61 14T20 -4Q60 ${14+wave} 85 -3T168 -12L149 2Q114 18 98 11T50 12Q10 10 -12 23T-58 20Z`,'#ffe1a0');
  drawPath(c,'M40 23Q63 30 88 20M96 18L108 18M50 68Q97 72 128 35M10 58L27 64M142 6L150 0',null,'#ffdc8d',2.4);
  for(let i=0;i<17;i++){
    const x=18+(i*89.63)%132,y=7+((i*37.09+150-t*7)%69);
    oval(c,x,y,1.8+i%3,1.5+i%2,'#ffe5ac','#a96549',.95);
  }
  c.restore();
  // One continuous ribbon of shake follows the curved oesophagus. The front
  // reaches the liquid before the last droplets and the eddies spread out.
  const path='M-33 -192 C-33 -120 -44 -96 -4 -57 S49 -32 79 15';
  c.save();c.setLineDash([260,260]);c.lineDashOffset=260*(1-ease(t,0,2.4))-260*ease(t,1.67,3.95);
  drawPath(c,path,null,'#b8784e',10.5);drawPath(c,path,null,'#ffecb3',8.3);c.restore();
  for(let i=0;i<18;i++){
    const u=ease(t,.28+i*.08,2.28+i*.08);
    if(u<=0||u>=1)continue;
    const x=-33+112*u*u*u+Math.sin(2.2*i)*5,y=-176+194*u+Math.sin(i*1.9)*4;
    oval(c,x,y,2+i%3,3.1+i%2,i%3?'#fff6d0':gold,'#925747',.85,-.37);
  }
  layer(c,ease(t,2.25,2.8),()=>{
    for(let i=0;i<6;i++){
      const v=(t*1.13+i*.23)%1;
      oval(c,79+v*(i%2?-1:1)*(12+i*4),level-3-Math.sin(v*Math.PI)*(10+i*2),1.9,3.2,'#ffedb9','#995341',.9);
    }
    marker(c,origin[0],origin[1]+7,17+zoom*3,t);
  });
  c.restore();
  for(const d of ['M74,-122 Q143,-112 164,-48','M161,20 Q139,83 82,107','M-54,80 Q-7,119 31,117'])
    drawPath(c,d,null,'#ffac80',2.6);
  layer(c,1-zoom,()=>{
    tab(c,tr('食管','Oesophagus'),-88,-114,font);
    tab(c,tr('胃','Stomach'),184,48,font,paper,.022);
  });c.restore();
}

function moleculeView(c,t,tr,font,structures){
  const pose=structures.draw(c,t);if(!pose)return;
  const {focus,cuts}=pose;
  layer(c,pulse(t,5.1,5.8,13.1,14.2),()=>{
    marker(c,...focus,12,t);
    note(c,tr('丝氨酸','Serine'),focus,[0,-54],font);
  });
  layer(c,pulse(t,5.3,5.9,8.4,9.0),()=>label(c,tr('乳清蛋白','Whey protein')+'  ·  2BLG',0,131,font*.88));
  layer(c,pulse(t,13.9,14.65,17.85,18.5),()=>{
    marker(c,...cuts[0],14,t);
    note(c,tr('肽键','Peptide bond'),cuts[0],[-73,-80],font);
  });
  layer(c,pulse(t,19.55,20.2,21.65,22.25),()=>{
    marker(c,...focus,15,t);
    note(c,tr('含丝氨酸的肽段','Peptide containing serine'),focus,[0,-81],font);
  });
  for(const [i,cut] of [18.05,23.35,25.75].entries()){
    const at=cuts[i];
    layer(c,pulse(t,cut-1.3,cut-.76,cut+.18,cut+.9),()=>{
      const ring=12+18*ease(t,cut,cut+.78);
      if(i)marker(c,...at,ring,t);
      layer(c,pulse(t,cut-.12,cut+.07,cut+.26,cut+.56),()=>flecks(c,...at,1.45,.1));
    });
  }
  layer(c,pulse(t,26.8,27.55,30.5,31.1),()=>{
    note(c,tr('游离的丝氨酸','Free serine'),focus,[0,-116],font);
    marker(c,...focus,60,t);
  });
}

function bloodCell(c,x,y,r,a){
  c.save();c.translate(x,y);c.rotate(a);c.scale(r/24,r/24);
  drawPath(c,'M-23 -4Q-16 -16 2 -13Q26 -12 25 4L22 11Q12 21 -10 14Q-27 10 -23 -4Z','#ac4850',ink,2.1);
  drawPath(c,'M-23 -4Q-16 -16 2 -13Q22 -11 24 2Q21 14 -1 11Q-24 9 -23 -4Z','#e86954','#893d43',1.35);
  drawPath(c,'M-19 -4Q-11 -15 7 -10L13 -7 -3 -7 -12 -3Z','#ffac76');
  oval(c,1,0,11,4.7,'#a94343','#9c4542',1,.12);
  drawPath(c,'M-8 1Q-1 6 9 3',null,'#fd9364',1.6);c.restore();
}
function cell(c,i,t){
  const x=i*184;
  c.save();c.translate(x,0);
  // One ink silhouette encloses the membrane and the microvilli. Leave a
  // short opening on the tracked cell for the first transport protein.
  const wall=new Path2D('M-91 -36Q-91 -42 -84 -41Q-8 -45 85 -40Q91 -40 91 -33L84 59Q83 81 60 83L-62 83Q-86 82 -86 59Z');
  drawPath(c,wall,'#ffbd83',ink,2.35);
  c.save();c.clip(wall);
  drawPath(c,'M-80 -37L-44 -23 7 -29 73 -33 93 -27 92 90 -92 90 -99 -24Z','#efa174');
  drawPath(c,'M-89 -38L-73 -36 -72 48 -66 66 -51 72 34 71 68 65 78 36 81 -39 96 -39 107 93 -94 93Z','#c9695c');
  drawPath(c,'M-81 28L-79 51Q-76 73 -57 74L-15 76M70 56L67 62',null,'#ffca91',2.3);
  drawPath(c,'M-83 -29L-81 -11M-80 -7L-79 2',null,'#ffe1a2',2);
  oval(c,3,44,28,18,'#b65b63',ink,1.9,-.15);
  oval(c,1,41,24,14,'#de7873',null,0,-.15);
  oval(c,10,39,7,5.3,'#9e5059','#763f51',1);
  drawPath(c,'M-18 40Q-12 31 -2 31M0 31L3 31',null,'#ffb482',2.7);
  for(let j=0;j<7;j++){
    const px=-59+(j*43+i*13+511)%113,py=-13+(j*23+2*i+97)%41;
    c.save();c.translate(px,py+Math.cos(j+t)*1.3);c.rotate(.42*Math.sin(j+i));c.scale(.7+j%3*.17,.7+j%3*.17);
    oval(c,0,0,7,3.6,'#dd7e59','#ac584b',1.2);
    drawPath(c,'M-4 0L-2 -2 0 2 3 -2 5 0',null,'#ffbf7f',1.2);c.restore();
  }
  c.restore();
  for(let j=0;j<19;j++){
    const xx=-85+j*9.4;
    if(Math.abs(x+xx+65)<12)continue;
    const top=-48-3*Math.cos(.82*j+2*i)-2*Math.sin(.82*t+j*.3);
    drawPath(c,`M${xx-4.1} -39L${xx-4.2} ${top}q3 -9 7 -2L${xx+4} -39`,'#ffcb8d','#80443f',1.3);
    drawPath(c,`M${xx-2} ${top+1}l1 -2`,null,'#fff0b4',1.7);
  }
  c.restore();
}
function lining(c,t){
  c.fillStyle='#b35e54';c.fillRect(-2400,-37,4800,108);
  c.fillStyle='#f6d29c';c.fillRect(-2400,66,4800,45);
  const m=c.getTransform(),lo=Math.floor(-m.e/m.a/184),hi=Math.ceil((c.canvas.width-m.e)/m.a/184);
  for(let i=lo;i<=hi;i++)cell(c,i,t);
  for(const [x,y] of [[-65,-38],[52,81]]){
    c.save();c.translate(x,y);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      drawPath(c,'M4 -9L10 -12 15 -8 12 -1 15 7 11 11 6 9 3 2Z','#58ae97',ink,1.7);
      drawPath(c,'M5 -7L9 -10 13 -8 8 -6 6 0Z','#c8ebae');c.restore();
    }
    c.restore();
  }
  c.fillStyle='#aa4d50';c.fillRect(-2400,104,4800,1600);
  drawPath(c,'M-2400 104H2400V130L540 131 322 119 196 126 -89 117 -236 129 -413 124 -550 133 -2400 128Z','#cd6456');
  const vessel='M-2400 104H-650Q-170 111 25 103T880 104H2400';
  drawPath(c,vessel,null,ink,8);drawPath(c,vessel,null,'#f2916d',5);
  drawPath(c,'M-1800 176Q-470 144 -129 178T324 153T1800 180V1100H-1800Z','#8a444e');
  drawPath(c,'M-1800 175Q-470 143 -129 177T324 152T1800 179',null,'#ec7663',2);
  const flow=Math.max(0,t-24)*30;
  for(let i=0;i<22;i++){
    const x=(i*111+flow)%2442-1221;
    const y=142+11*Math.sin(i*2.42+t*.5);
    bloodCell(c,x,y,18+i%3*3,.32*Math.sin(i*2+t*.14));
    drawPath(c,`M${x-54} ${y-8}l18 -2 6 2 M${x+24} ${y+13}l12 -1`,null,'#ef8c6a',1.7);
    bloodCell(c,x+39,208+15*Math.sin(i+t*.24),27,-.28);
    if(m.a*300<c.canvas.height*.45){
      for(let j=0;j<4;j++){
        const px=x+61*Math.cos(i*j)+j*flow*.15,py=267+j*71+18*Math.sin(t*.51+i+j);
        bloodCell(c,px,py,22+j*4,.44*Math.cos(t*.32+i+j));
      }
    }
  }
}

function absorptionPoint(t){
  const keys=[[24.4,-13,-16],[27.0,-77,-89],[29.3,-65,-64],[30.7,-65,-15],[32.55,34,28],[34.2,52,69],[35.5,52,106],[37.2,94,128],[40.2,238,122]];
  let i=1;while(i<keys.length-1&&t>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],f=ease(t,a[0],b[0]);return [mix(a[1],b[1],f),mix(a[2],b[2],f)];
}
function gut(c,t,tr,font){
  const offset=mix(152,-32,ease(t,24.7,28.5));
  let [x,y]=absorptionPoint(t);
  if(t<29.3){
    const sx=0,sy=0,f=ease(t,25.25,29.3);
    x=mix(sx,-65,f);y=mix(sy,-96,f)-offset;
  }
  const travel=ease(t,35.4,39.6),s=1+.67*travel;
  c.save();c.scale(s,s);c.translate(-x*travel,offset*(1-travel)-y*travel-6*travel);
  lining(c,t);
  layer(c,pulse(t,26,27.25,33.8,35.5),()=>{
    label(c,tr('肠腔','Intestinal lumen'),95,-88,font);
    label(c,tr('小肠上皮细胞','Intestinal cell'),-121,11,font*.9);
  });
  layer(c,ease(t,32.5,34)*(1-travel),()=>label(c,tr('毛细血管','Capillary'),-84,134,font));
  bead(c,x,y,9.5,3,-.3+t*.13);marker(c,x,y,14,t);c.restore();
}

function carrier(c,x,y,color){
  // L-shaped tRNA: amino acid at the acceptor end, anticodon at the foot.
  c.save();c.translate(x,y);
  const outline=[[0,3],[4,22],[17,34],[20,57],[12,67],[0,69]];
  line(c,outline,'#36595c',10);line(c,outline,color,6.6);
  line(c,[[7,19],[23,30],[25,44]],color,3.5);
  for(let j=0;j<3;j++)line(c,[[j*4,67],[j*4,74]],'#d8dcb6',2.4);
  c.restore();
}
// Four recurring pigments let a viewer follow individual ingredients into the
// same chain. The camera only passes the ribosome on its way back to muscle.
const ingredients=[
  {cn:'丝氨酸',en:'Serine',hue:3,x:-114,y:-72},
  {cn:'甘氨酸',en:'Glycine',hue:1,x:90,y:-86},
  {cn:'丙氨酸',en:'Alanine',hue:2,x:117,y:49},
  {cn:'亮氨酸',en:'Leucine',hue:0,x:-83,y:66}
];
// A shared amino/carboxyl backbone and four distinct heavy-atom side chains.
const sideGroups=[[[0,-16],[-12,-28]],[],[[0,-16]],[[0,-16],[12,-27],[27,-23],[10,-42]]];
function aminoAcid(c,kind,show){
  const item=ingredients[kind],branch=sideGroups[kind];
  const carbon=paints[item.hue][0],nitrogen='#84b6d0',oxygen='#ec9a80';
  const points=[[-16,6],[0,0],[14,8],[26,1],[15,21],...branch];
  const bonds=[[0,1],[1,2],[2,3],[2,4]];
  if(branch.length)bonds.push([1,5]);
  if(branch.length>=2)bonds.push([5,6]);
  if(kind===3)bonds.push([6,7],[6,8]);
  c.save();c.scale(show*1.24,show*1.24);
  for(const [a,b] of bonds){
    line(c,[points[a],points[b]],'#2d5655',4.8);line(c,[points[a],points[b]],'#e4dabc',2.8);
  }
  for(const [i,[x,y]] of points.entries()){
    const colour=i===0?nitrogen:i===3||i===4||(kind===0&&i===6)?oxygen:carbon;
    oval(c,x,y,5.75,5.75,colour,ink,1.28);
    drawPath(c,`M${x-4} ${y+2}q7 1 8 -5q2 6 -4 8Z`,'#30495254');
    ellipse(c,x-1.6,y-2.2,1.65,1.05,'#f6ecc9',-.4);
  }
  c.restore();
}
const order=[1,2,3,0,2,1,3,0,1,2,0,3,1,2,1,3,2,0];
function workshop(c,t){
  const appear=pulse(t,48.9,50.05,51.88,53.38);
  layer(c,appear,()=>{
    c.translate(38,29);c.scale(.70,.70);
    drawPath(c,'M-77,5 Q-91,-14 -73,-32 Q-65,-64 -32,-61 Q-6,-80 20,-61 Q53,-65 66,-40 Q88,-31 78,0 Q62,18 32,14 Q16,13 13,0 Q-2,-16 -19,-3 Q-28,14 -49,14 Z','#c59292','#535b60',2.8);
    drawPath(c,'M-73,-24 Q-63,-54 -35,-52 Q-19,-68 3,-59 L-8,-46 -32,-44 -51,-29 Z','#e0afa1');
    drawPath(c,'M-75,40 Q-59,22 -24,31 Q5,38 34,28 Q66,21 79,35 Q82,49 58,56 Q35,66 7,60 Q-22,68 -45,58 Q-68,58 -75,47 Z','#ce9c83','#565d5a',2.8);
    drawPath(c,'M-78 -17Q-65 3 -43 4Q-24 -6 -18 -14Q1 -29 23 -11Q51 2 77 -20L80 0Q52 19 24 10L11 -5Q-4 -14 -18 -2Q-34 20 -65 7Z','#b96c67');
    drawPath(c,'M-62 48Q-12 60 17 50L68 41 71 47Q47 64 6 59L-35 60Z','#b16c56');
    const rail=Array.from({length:35},(_,i)=>[-133+i*8,29+4*Math.sin(i*.21+t)]);
    line(c,rail,ink,5.6);line(c,rail,'#94ceb9',3);
    for(let i=0;i<rail.length;i++)line(c,[rail[i],[rail[i][0]+1,rail[i][1]-4]],i%2?'#e3b88e':'#a8d8c3',2);
  });
}
function synthesis(c,t,tr,font){
  const pool=ease(t,44.8,47),fold=ease(t,52.4,55.55);
  // Remain with the product of synthesis. Turn the same chain in depth,
  // keeping each coloured amino acid in its original sequence.
  const close=ease(t,55.72,59.15),size=1+.34*ease(t,49.5,50.9)+.58*close;
  c.save();c.translate(0,-3-21*close);c.scale(size,size);
  workshop(c,t);
  const path=[];
  for(const [i,kind] of order.entries()){
    const item=ingredients[kind];
    // The front four are the labelled molecules. Their duplicates enter from
    // the edge with a stagger so each residue visibly joins its neighbours.
    const first=kind===0?i===order.length-1:order.indexOf(kind)===i,theta=i*2.399;
    const spread=first?0:39+(i%3)*15;
    const start=[item.x+spread*Math.cos(theta),item.y+spread*Math.sin(theta)];
    const due=49.7+i*.135,arrive=ease(t,due-.74,due);
    const count=Math.min(17,Math.max(0,(t-49.7)/.135));
    const passed=Math.max(0,count-i),spreadChain=ease(t,52.3,53.1);
    const straight=[30-passed*10.5+spreadChain*56,-3-passed*.9+Math.sin(passed*.65)*5];
    // A schematic folded domain: two helical turns connected to adjacent strands.
    const folded=[[-50,11],[-74,-4],[-67,-29],[-37,-33],[-30,-8],[-53,-1],[-52,-25],[-21,-41],[3,-32],[17,-9],
      [44,-25],[65,-14],[46,3],[15,18],[32,27],[57,13],[70,30],[46,44]][i];
    const startX=kind===0&&first?mix(0,start[0],pool):start[0];
    const startY=kind===0&&first?mix(-6,start[1],pool):start[1];
    const gatherX=mix(startX,straight[0],arrive),gatherY=mix(startY,straight[1],arrive);
    const thetaY=close*(.58+.14*Math.sin((t-56)*.81));
    const z=15*Math.sin(i*1.27),projectedX=folded[0]*Math.cos(thetaY)+z*Math.sin(thetaY);
    const point=[mix(gatherX,projectedX,fold),mix(gatherY,folded[1]+close*6*Math.cos(i*.9),fold)];
    if(kind===0&&first)layer(c,pulse(t,50.1,50.75,52.0,52.75),()=>{
      const release=ease(t,due,due+.64);
      c.translate(gatherX+40*release,gatherY+29*release);c.scale(.51,.51);
      carrier(c,0,2,'#b9d8a6');
    });
    path.push({point,arrive,first,hue:item.hue,kind});
  }
  for(let i=1;i<path.length;i++)layer(c,ease(Math.min(path[i].arrive,path[i-1].arrive),.85,1),()=>{
    line(c,[path[i-1].point,path[i].point],ink,7);line(c,[path[i-1].point,path[i].point],'#ddd6ac',3.6);
  });
  for(const [i,p] of path.entries()){
    const show=p.kind===0&&p.first?1:p.first?pool:ease(t,47.25+(i%3)*.18,49.2);
    const detail=p.first?pulse(t,45.1,46.1,48.75,49.55):0;
    layer(c,show,()=>bead(c,...p.point,mix(p.first?12:6.7,6.4,p.arrive)*(1-.47*detail),p.hue,i*.6));
    if(detail>0)layer(c,show*detail,()=>{
      c.translate(...p.point);aminoAcid(c,p.kind,detail);
    });
    if(p.first)layer(c,pulse(t,46.0,46.85,48.62,49.48),()=>{
      const word=tr(ingredients[p.kind].cn,ingredients[p.kind].en);
      tab(c,word,p.point[0]+4,p.point[1]+51,font*.86,p.kind===0?sun:paper);
    });
  }
  c.restore();
  layer(c,pulse(t,53.5,54.3,55.9,56.6),()=>label(c,tr('折叠中的新蛋白','The new protein folds'),0,100,font));
  layer(c,ease(t,56.6,57.55),()=>label(c,tr('新合成的蛋白质','Newly made protein'),0,100,font));
}

export function drawDigestion(c,t,w,h,tr,structures,field){
  c.drawImage(field,0,0,w,h);
  drift(c,w,h,t);
  // Bands at the edges suggest neighbouring bundles as the camera re-enters
  // muscle. The centre remains clear for the four labelled building blocks.
  layer(c,ease(t,44.1,46.6)*(1-ease(t,55.8,58.4))*.48,()=>{
    c.translate(w*.5,h*.45);c.rotate(-.08);
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      const u=Math.min(h,w/.8)/600;
      c.scale(u,u);
      for(let j=0;j<4;j++){
        const y=.32*h/u+j*55;
        const strand=`M-1800 ${y+26}Q-350 ${y-29} 1800 ${y+19}`;
        drawPath(c,strand,null,'#285859',53);
        drawPath(c,strand,null,j%2?'#488b7e':'#559889',49);
        for(let i=-12;i<=12;i++){
          const x=i*109+(j%2?54:0),py=y-4+.000016*x*x;
          drawPath(c,`M${x} ${py-17}l1 32`,null,'#315752',4);
          drawPath(c,`M${x+4} ${py-10}h37m26 0h38`,null,'#a3d8ad',6);
          drawPath(c,`M${x+27} ${py+8}h54`,null,'#265b56',8);
          for(const dir of [-1,1]){
            drawPath(c,`M${x+54+dir*22} ${py+8}l${dir*11} -14`,null,'#285c56',5);
          }
        }
      }
      c.restore();
    }
  });
  const portrait=w/h<.82;
  const portraitWidth=480-74*pulse(t,4.2,6.6,10,14)-136*pulse(t,25,29,42.4,46)+58*ease(t,54,58);
  const scale=Math.min(w/(portrait?portraitWidth:695),h/475),font=Math.max(16,13.25/scale);
  c.save();c.translate(w*.5,h*.46);c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';

  const gutTime=t-5.9,stomachFade=ease(t,4.1,5.8),liningFade=ease(gutTime,24.7,26.45),cellFade=ease(gutTime,38.6,40.15);
  layer(c,1-stomachFade,()=>stomachView(c,t,tr,font));
  layer(c,stomachFade*(1-liningFade),()=>moleculeView(c,t,tr,font,structures));
  layer(c,liningFade*(1-cellFade),()=>gut(c,gutTime,tr,font));
  // Match the final caption to the same heel lift shown on the porch.
  const back=ease(t,57.72,59.15);
  const step=back>0&&structures.step((t-57.72)/4.28,Math.round(Math.min(w,h,850)));
  layer(c,cellFade*(step?1-back:1),()=>{
    c.translate(-6*back,107*back);c.scale(1-.94*back,1-.94*back);
    synthesis(c,t,tr,font);
  });
  if(step)layer(c,back,()=>{
    const size=337+26*back;
    c.drawImage(step,-size/2,-size/2-5,size,size);
  });
  c.restore();
}
