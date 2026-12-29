// Shared inks and scenery for the lens inserts and full-screen plates.
export const ink='#293e43',paper='#fff1d2',sun='#ffd164';
export function shape(c,d,fill,edge,width=1.6){
  const path=typeof d==='string'?new Path2D(d):d;
  if(fill){c.fillStyle=fill;c.fill(path);}
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(path);}
}
export function oval(c,x,y,rx,ry,fill,edge,width,tilt=0){
  const p=new Path2D();p.ellipse(x,y,rx,ry,tilt,0,Math.PI*2);shape(c,p,fill,edge,width);
}
export function writing(c,size){
  c.font='400 '+size+'px "Pelago Prose","PingFang SC","Microsoft YaHei",sans-serif';
  c.textAlign='center';c.textBaseline='middle';
}
export function tab(c,text,x,y,size,fill=paper,angle=-.02){
  c.save();c.translate(x,y);c.rotate(angle);writing(c,size);
  const a=c.measureText(text).width*.5+size*.51,b=size*.79;
  const card=new Path2D(`M${-a} ${-b} L${a-2} ${-b*.94} ${a} ${b} ${-a+1} ${b*.94}Z`);
  c.translate(1.7,2.4);shape(c,card,ink);c.translate(-1.7,-2.4);
  shape(c,card,fill,ink,Math.max(1.2,size*.071));c.fillStyle=ink;c.fillText(text,0,size*.035);c.restore();
}
export function flecks(c,x,y,s,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  shape(c,'M-12 -7L-21 -10M-8 -12L-14 -20M0 -15L-1 -24',null,ink,4.4);
  shape(c,'M-12 -7L-21 -10M-8 -12L-14 -20M0 -15L-1 -24',null,sun,2.1);c.restore();
}
function grove(c,x,y,s,flip){
  c.save();c.translate(x,y);c.scale(flip?-s:s,s);
  shape(c,'M-5 0L-2 -23 -12 -40 2 -31 17 -54 7 -26 4 0Z','#916e57',ink,1.8);
  shape(c,'M-26 -34L-32 -46 -28 -68 -19 -72 -17 -82 1 -89 17 -83 26 -68 25 -57 34 -50 31 -36 21 -28 4 -29 -3 -24 -20 -27Z','#559e72',ink,1.6);
  shape(c,'M-26 -34L-32 -46 -28 -68 -19 -72 -17 -82 1 -89 17 -83 20 -70 12 -52 5 -51 1 -41 -13 -33Z','#86c389');
  shape(c,'M-26 -63L-17 -71 -15 -80 1 -86 9 -81 -7 -76 -11 -65Z','#abda94');
  shape(c,'M25 -57L21 -49M-20 -66L-19 -72M6 -32L12 -37M16 -43L21 -45M-12 -34L-15 -39',null,'#365954',1.45);
  c.restore();
}
function lighthouse(c,x,y){
  c.save();c.translate(x,y);
  shape(c,'M-16 2L-10 -81 10 -81 17 2Z','#fff2d6',ink,2);
  shape(c,'M-13 -50L13 -50 14 -33 -14 -33ZM-16 -14H16L17 2H-16Z','#d16452',ink,1.5);
  shape(c,'M4 -81L10 -81 17 1 4 1Z','#36475051');
  shape(c,'M-14 -70L14 -70 11 -62 -7 -62Z','#68767469');
  shape(c,'M-10 -76V-92H10V-76Z',sun,ink,2);
  shape(c,'M-14 -92L0 -103 15 -92Z','#d46251',ink,1.9);
  shape(c,'M-19 -75L19 -75 16 -70 -15 -70Z','#486361',ink);
  shape(c,'M-18 -75V-83H18V-76M-5 -91V-76M5 -91V-76M0 -103V-111M-5 -55V-60M1 -20L1 -26',null,ink,1.8);
  shape(c,'M-4 1V-9Q0 -14 5 -9V1','#384f54',ink);
  shape(c,'M0 -111L15 -108 0 -105Z','#de6959',ink,1.2);c.restore();
}
function headland(c){
  shape(c,'M-300 23L-265 -28 -207 -22 -146 -57 -86 -49 -56 -64 17 -65 70 -44 83 -18 102 -16 128 9 109 26 61 24 31 42 -87 44Z','#b7ab8a','#415150',2);
  shape(c,'M-146 -55L-87 -49 -79 -12 -75 17 -45 39 -103 40 -136 16Z M-52 -56L12 -57 -3 -16 -18 4 -30 13Z M14 -36L68 -34 75 -12 54 3 6 6Z','#e7d09f');
  shape(c,'M16 -36L5 -12 7 -4 -21 38 25 36 42 13 38 -9ZM72 -11L90 -14 106 9 94 21 51 24Z M-86 -43L-68 -10 -72 22 -61 37 -48 40 -56 -3Z','#8a9380');
  shape(c,'M-116 -19L-86 -18 -68 -14 -16 -16M7 6L53 2 65 6M-63 25L-40 23 -18 26M38 12L57 11M-72 -12L-72 0M-40 31L-33 32M-7 19L-4 14',null,'#576561',1.6);
  shape(c,'M-253 -20L-179 -61 -124 -56 -89 -75 -65 -67 -15 -76 24 -71 58 -54 73 -48 81 -33 46 -31 22 -38 -3 -29 -50 -35 -89 -29 -112 -43 -147 -36 -195 -40Z','#83b87e','#365554',1.8);
  shape(c,'M-150 -48L-92 -72 -74 -66 -20 -73 24 -69 52 -53 19 -54 4 -42 -26 -45 -61 -41 -78 -49 -127 -46Z','#adcd83');
  lighthouse(c,1,-59);
  for(const [x,y,s] of [[-147,-40,.95],[-112,-45,.7],[-87,-50,.83],[-53,-39,.56],[40,-39,.47],[-23,-48,.37]])grove(c,x,y,s,x%2);
  shape(c,'M-55 -54L-53 -73 -19 -73 -14 -64 -15 -51Z','#f3e5b7',ink);
  shape(c,'M-59 -70L-51 -84 -24 -84 -14 -68 -22 -66Z','#c9594f',ink);
  shape(c,'M-42 -54V-64H-34V-53M-28 -60V-63',null,ink,2.6);
  shape(c,'M63 24L76 9 99 5 113 21 102 29 78 30ZM111 18L125 2 138 8 145 22 133 26Z','#7b8f82',ink);
  shape(c,'M63 24L76 9 98 6 87 18ZM114 17L125 4 136 9 129 16Z','#dbc69c');
  shape(c,'M-150 38L-98 36 -70 42 -18 39 21 43 63 26 88 30 142 23 162 25 111 33 73 32 41 45 4 49 -52 45 -68 51 -125 42Z','#c9eee1');
}
function cloud(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  shape(c,'M-126 8L-81 2 -70 -10 -48 -12 -40 -31 -23 -39 -9 -36 4 -52 22 -57 47 -52 61 -37 64 -26 82 -29 94 -16 95 -6 109 -6 123 0 165 5 89 9 54 6 -13 13Z','#dcf2d9');
  shape(c,'M-126 8L-51 4 -31 -5 -8 -2 9 -14 20 -14 33 -27 63 -29 66 -21 78 -24 92 -10 85 -7 110 -2 165 5 89 9 54 6 -13 13Z','#b8e4d3');
  shape(c,'M-6 -35L5 -51 23 -56 46 -51 56 -42 29 -48 14 -47Z M-151 14L-94 13 -125 17Z','#fdf4d7');c.restore();
}
// The coastline uses the same stepped rock strata and red beacon as the fair.
export function coast(c,w,h,horizon,t=0){
  c.save();c.lineJoin='round';c.lineCap='round';
  c.fillStyle='#82d5cb';c.fillRect(0,0,w,h);
  c.fillStyle='#a1dfce';c.fillRect(0,horizon*.69,w,.31*horizon+1);
  const unit=Math.min(w/1040,h/670),breeze=Math.sin(t*.21)*9;
  for(const [x,y,s] of [[.06,.35,1.2],[.35,.61,.8],[.96,.28,1.65],[.74,.71,.95],[.56,.16,.47]])
    cloud(c,x*w+unit*breeze*s,horizon*y,s*unit);
  c.save();c.translate(w,horizon);c.scale(unit,unit);
  shape(c,'M-350 0L-301 -8 -242 -7 -205 -23 -188 -24 -152 -54 -120 -51 -103 -36 -74 -36 -26 -88 0 -86V1Z','#76b7ab');
  shape(c,'M-200 1L-122 -13 -81 -33 -41 -27 0 -45V0Z','#56998a');
  c.restore();
  c.fillStyle='#4ba9a6';c.fillRect(0,horizon,w,h-horizon);
  c.fillStyle='#368888';c.fillRect(0,horizon+.122*h,w,h);
  c.save();c.translate(w*.127,horizon);c.scale(unit*1.14,unit*1.14);headland(c);c.restore();
  for(let i=0;i<54;i++){
    const x=(i*.618034%1)*w+Math.cos(i+t*.53)*unit*4,y=horizon+(i*.4673%1)*.32*h;
    if(x<w*.29&&y<horizon+unit*62)continue;
    c.save();c.translate(x,y);c.scale(unit*(.35+(i%6)*.17),unit);
    shape(c,'M-26 0L-7 -1 1 -3 13 -1 33 0 8 1 3 2 -11 1Z',i%3?'#8bdac8':'#d7eed1');c.restore();
  }
  for(const [x,y,s] of [[.23,.33,.79],[.265,.23,.47],[.87,.55,.72]]){
    c.save();c.translate(x*w-breeze*unit*s,y*horizon+unit*4*Math.sin(t*.87+x*11));c.scale(s*unit,s*unit);
    shape(c,'M-17 -4Q-4 -5 0 4 Q3 -6 17 -9Q6 -4 1 7Z','#fdf4d7','#3a5b59',1.6);c.restore();
  }
  c.restore();
}
export function park(c,y){
  c.save();c.translate(-200,-200);coast(c,400,400,186+y);
  c.translate(0,y);
  shape(c,'M-10 262L65 233 149 243 215 235 304 235 352 217 410 214V500H-10Z','#9dc888','#497767',1);
  shape(c,'M-10 263L74 245 154 261 279 256 390 229 416 229V242L257 275 45 287Z','#c2d888');
  grove(c,372,222,.78);grove(c,340,235,.42,1);grove(c,20,251,.46);
  shape(c,'M-10 301Q66 263 191 276T410 252V500H-10Z','#eed6a7','#956f55',1);
  shape(c,'M-10 307Q66 268 191 281T410 257',null,'#ffecb7',3.3);
  for(let i=0;i<25;i++){
    const x=(i*93)%395,cy=297+(i*51)%84;
    oval(c,x,cy,1.5+i%4,.81,i%3?'#d8b98e':'#ffedbc');
  }
  c.restore();
}

// Broad, flat bands of reflected colour instead of a spotlight or radial glow.
// Cache the field at the cut's backing resolution; only the motes float.
export function waterLight(w,h){
  const field=document.createElement('canvas');field.width=w;field.height=h;
  const c=field.getContext('2d');
  c.scale(w/1200,h/750);
  c.fillStyle='#56a7a5';c.fillRect(0,0,1200,750);
  shape(c,'M0 0H1200V124L1083 133 1023 159 924 169 853 147 723 160 679 184 474 182 402 159 340 177 240 173 182 227 91 239 34 285 0 280Z','#64b9b1');
  shape(c,'M0 0H1200V38L1037 63 895 49 814 78 740 80 668 69 603 85 467 79 271 117 126 86 0 132Z','#77cdc0');
  shape(c,'M0 437L106 508 240 512 316 570 541 624 619 607 792 596 884 557 982 580 1063 518 1155 510 1200 460V750H0Z','#489696');
  shape(c,'M0 542L55 587 183 604 340 678 499 707 765 701 865 668 1022 678 1101 612 1200 586V750H0Z','#398687');
  shape(c,'M0 218L65 193 111 195 157 166 271 160 161 173 114 204 74 203 0 238Z M811 97L905 67 982 80 1130 48 978 89 904 77Z M22 406L91 456 189 482 105 468 55 451Z M905 631L969 625 1067 559 1124 548 1059 579 980 633Z','#97d5c571');
  let seed=5942;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  for(let i=0;i<1900;i++){
    const x=rand()*1200,y=rand()*750;
    c.fillStyle=rand()>.5?'#29585913':'#fffad920';c.fillRect(x,y,rand()*3+.4,.8+rand());
  }
  return field;
}
export function drift(c,w,h,t){
  const unit=Math.min(w/1040,h/630);
  c.save();
  for(let i=0;i<39;i++){
    const x=(i*.618034%1)*w+unit*7*Math.sin(t*.61+i);
    const y=h+20-((i*.369%1)*h+unit*t*(2+i%4))%(h+40);
    c.save();c.translate(x,y);const r=unit*(1.9+i%5);
    c.scale(r,r);
    shape(c,'M-.91 -.4L-.3 -1 .55 -.8 1 .18 .51 .93 -.5 .79Z','#c6f4ce41',i%4?null:'#356c7069',.18);
    if(!(i%4))shape(c,'M-.7 -.26L-.29 -.82 .15 -.67 -.36 -.39Z','#f2ffe1b5');
    c.restore();
  }
  c.restore();
}
