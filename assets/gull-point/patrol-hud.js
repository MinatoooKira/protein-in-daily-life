import {shape,oval,ink,paper,sun,writing,tab} from '../science-art.js';
import {colours} from './patrol-models.js';

function sigil(c,k,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  const colour=colours[k];
  if(k===0)oval(c,0,0,1,1,colour,ink,2/r);
  else shape(c,k===1?'M0 -1.14L1.08 0 0 1.14 -1.08 0Z':'M-.96 -.91L-.48 -1.1 0 -.25 .48 -1.1 .96 -.91 .27 .27 .27 1H-.27V.27Z',colour,ink,2/r);
  if(!k)oval(c,-.32,-.39,.27,.18,'#ffeec5');
  if(k===1)shape(c,'M0 -.85L.08 0 -.81 0Z','#fff4dc');
  c.restore();
}
function heart(c,x,y,r,fill){
  c.save();c.translate(x,y);c.scale(r,r);
  shape(c,'M0 .94C-.21 .8-1 .18-1-.31C-1-.98-.32-1.1 0-.59C.32-1.1 1-.98 1-.31C1 .18 .21 .8 0 .94Z',fill,ink,1.7/r);
  c.restore();
}
function pointer(c,x,y,size,angle,kind){
  c.save();c.translate(x,y);c.rotate(angle);
  c.beginPath();c.moveTo(size,0);c.lineTo(-size,-size);c.lineTo(-size*.6,0);c.lineTo(-size,size);c.closePath();
  c.fillStyle=colours[kind];c.fill();c.lineWidth=2;c.strokeStyle=ink;c.stroke();c.restore();
}

export function hudPaint(canvas,t){
  const c=canvas.getContext('2d');
  let w,h,s;
  function begin(){
    const ratio=Math.min(devicePixelRatio,2);
    w=innerWidth;h=innerHeight;s=Math.min(1.52,Math.max(.73,Math.min(w/1080,h/680)));
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);c.lineCap=c.lineJoin='round';
  }
  function photo(time){
    if(time<.72)return;
    c.save();
    const m=Math.min(w,h)*.092;
    for(const sx of [-1,1])for(const sy of [-1,1]){
      c.save();c.translate(w/2+sx*(w*.45),h/2+sy*h*.4);c.scale(-sx,-sy);
      const d='M'+m+' 0L0 0 0 '+m;
      shape(c,d,null,ink,5);shape(c,d,null,paper,2.6);c.restore();
    }
    for(let i=0;i<48;i++){
      const f=(time-1)*.28-i*.19%1;
      if(f<0||f>1.25)continue;
      const x=w*(1.06-f),y=h*(.21+.17*Math.sin(i*7.1+time*1.3)+.15*Math.cos(i));
      oval(c,x,y,2+i%4,2+i%4,'#ffe07b','#925e36',1.12);
    }
    if(time<3.8)tab(c,String(Math.min(3,Math.ceil(3.8-time))),w/2,h*.18,34*s,sun);
    if(time>=3.74&&time<4.9)tab(c,t('阿嚏！','Achoo!'),w*.7,h*.25,30*s,paper,-.16);
    if(time>=3.93&&time<4.48){c.globalAlpha=Math.max(0,1-(time-3.93)*2);c.fillStyle=paper;c.fillRect(0,0,w,h);}
    c.restore();
  }
  // Top-down bearings rotate with the ship. The illuminated sector is fixed
  // to the antigen, showing where the ship (centre triangle) needs to fly.
  function compass(g){
    c.save();
    const scale=s*(w<670?.72:1);
    c.translate(w-91*scale,h-147*scale-(w<720?25:0));c.scale(scale,scale);
    oval(c,1,3,66,66,ink);
    oval(c,0,0,65,65,paper,ink,2);oval(c,0,0,58,58,'#295961',ink,1.7);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      oval(c,54*Math.sin(a),54*Math.cos(a),i%6?1:2,i%6?1:2,i%6?'#84aba4':paper);
    }
    shape(c,'M0 0L-29 -48Q0 -66 29 -48Z','#40797a');
    if(g.cell){
      const a=Math.atan2(g.cell.x-g.player.x,g.player.z-g.cell.z)-g.yaw;
      const r=Math.min(46,Math.hypot(g.cell.x-g.player.x,g.cell.z-g.player.z)*2.54);
      const x=r*Math.sin(a),y=-r*Math.cos(a);
      oval(c,x,y,10.4,10.4,paper,ink,1.4);
      heart(c,x,y,7.4,'#eb7964');
    }
    for(const o of g.targets){
      if(o.clear)continue;
      const a=Math.atan2(o.x-g.player.x,g.player.z-o.z)-g.yaw;
      const r=Math.min(45,Math.hypot(o.x-g.player.x,o.z-g.player.z)*(g.cell?2.54:3.24));
      const x=r*Math.sin(a),y=-r*Math.cos(a);
      if(o.axis){
        const b=Math.PI/2-o.bearing-g.yaw;
        c.save();c.beginPath();c.arc(0,0,56,0,Math.PI*2);c.clip();
        c.beginPath();c.moveTo(x,y);c.arc(x,y,41,b-.628,b+.628);c.closePath();
        c.fillStyle=g.open(o)?'#88e4ac9e':'#f9c85387';c.fill();c.lineWidth=1.3;c.strokeStyle=sun;c.stroke();c.restore();
      }
      if(o===g.lock)oval(c,x,y,9.8,9.8,sun);
      if(o.remaining<2.5)oval(c,x,y,11+2*Math.sin(g.t*10),11+2*Math.sin(g.t*10),null,'#ff7952',2.4);
      oval(c,x,y,7.3,7.3,paper,ink,1);sigil(c,o.k,x,y,5.6);
    }
    shape(c,'M0 -8L7 7 0 4 -7 7Z',paper,ink,2);
    c.restore();
  }
  function health(g){
    const {hurt,hp,max}=g.cell;
    c.save();
    c.translate(w*.023,h*.03+Math.min(26,Math.max(16,w*.01785))*2.55);
    const k=w<660?s*.83:s;
    c.scale(k,k);c.rotate(-.017);
    shape(c,'M1 2L149 1 150 32 1 33Z',ink,ink,2);
    shape(c,'M0 0L147 -1 148 29 0 30Z',paper,ink,2);
    for(let i=0;i<max;i++){
      const flash=i===hp&&hurt>.59;
      const pulse=flash?Math.sin(Math.PI*(hurt-.59)/.53):0;
      heart(c,18+28*i,14-pulse*6,10.4+pulse*2.4,i<hp?'#e86f59':flash?sun:'#b7c6b7');
    }
    c.restore();
  }
  function game(g){
    const cx=w/2,cy=h/2;
    compass(g);
    if(g.cell)health(g);
    for(const o of g.targets){
      if(o.clear||o.age<.18)continue;
      const p=g.project(o),r=p.r*cy,x=cx+p.x*cy,y=cy-p.y*cy;
      if(p.depth<1||x<40*s||x>w-40*s||y<h*.16||y>h*.83){
        const dx=p.depth<1?(p.x<0?-1:1):p.x,dy=p.depth<1?0:-p.y;
        const a=Math.atan2(dy,dx),m=Math.min((cx-35*s)/Math.abs(Math.cos(a)),cy*.56/Math.abs(Math.sin(a)));
        const px=cx+m*Math.cos(a),py=cy+m*Math.sin(a);
        if(o.remaining<2.5)oval(c,px,py,17*s,17*s,'#fa775b',ink,2);
        pointer(c,px,py,12*s,a,o.k);
        sigil(c,o.k,px-22*s*Math.cos(a),py-22*s*Math.sin(a),8*s);continue;
      }
      const tracked=g.lock===o,open=g.open(o);
      c.save();c.translate(x,Math.max(53*s,y-(o.k===2?1.72:1.41)*r-18*s));c.scale(s,s);
      if(o.remaining<2.5){
        const dy=4*Math.sin(g.t*10);
        oval(c,48,dy,12,12,'#ea6655',ink,1.9);
        writing(c,21);c.fillStyle=paper;c.fillText('!',48,dy+1);
      }
      oval(c,0,0,36,14,tracked?sun:paper,ink,2);sigil(c,o.k,-20,0,8.6);
      for(let j=0;j<o.goal;j++)oval(c,-3+j*11,0,4,4,j<o.hits?'#81edb9':'#456463',ink,1.1);
      c.restore();
      if(tracked||o===g.aim){
        c.save();c.translate(x,y);const size=r*1.43+s*(4+g.pulse*3);
        for(let i=0;i<4;i++){
          c.rotate(Math.PI/2);c.beginPath();c.arc(0,0,size,.56,1.01);
          c.strokeStyle=ink;c.lineWidth=5*s;c.stroke();
          c.strokeStyle=open&&o.k===g.kind?sun:paper;c.lineWidth=2.3*s;c.stroke();
        }
        c.restore();
      }
    }
    if(!g.aim||g.aim.clear){
      const r=s*12*(1+g.pulse*.31);
      c.save();c.translate(cx,cy);
      for(let j=0;j<4;j++){
        c.rotate(Math.PI*.5);c.beginPath();c.arc(0,0,r,.26,1.31);
        for(const [col,sz] of [[ink,4.1],[paper,2.1]]){
          c.strokeStyle=col;c.lineWidth=sz*s;c.stroke();
        }
      }
      oval(c,0,0,2*s,2*s,paper,ink,1.15);c.restore();
    }
    if(g.stage){
      c.save();c.translate(w>620?101*s:cx,h-105*s);c.scale(s,s);
      for(let i=0;i<3;i++){
        const selected=i===g.kind,tx=(i-1)*49;
        oval(c,tx,2,selected?23:18,selected?23:18,ink);
        oval(c,tx,0,selected?23:18,selected?23:18,selected?sun:paper,ink,2);
        sigil(c,i,tx,0,selected?13:9);
      }
      c.restore();
    }
  }
  function cut(f){
    if(f<=0)return;
    const p=new Path2D();p.rect(0,0,w,h);p.arc(w/2,h/2,(1-f)*Math.hypot(w,h)*.51,0,2*Math.PI,true);
    c.fillStyle='#253f46';c.fill(p,'evenodd');
  }
  return {begin,photo,game,cut};
}
