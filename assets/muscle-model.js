import {shape,ink,sun,oval} from './science-art.js';

// Diagram coordinates use a 400-unit circular field. The rightmost head is
// magnified into the same contact point and lever orientation as PDB 5H53.
export function ease(t,start,end){
  const n=Math.max(0,Math.min(1,(t-start)/(end-start)));
  return n*n*(3-2*n);
}
const pullDistance=14;
export function pullingCycle(t){
  const first=ease(t,11.8,14.35), second=ease(t,16.05,18.95);
  const slide=pullDistance*(first+second);
  return {first,second,slide,inner:28-slide,outer:154-slide,shortening:(first+second)/2};
}

function line(g,points,color,width){
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function rail(g,{inner,outer}){
  // The two rows keep their helical stagger while translating as a unit.
  line(g,[[inner,-41],[outer,-41]],ink,11);
  for(let i=0;i<18;i++){
    const x=inner+i*7;
    oval(g,x+3,-44+(i%2?2:-2),6.1,5.8,'#c36251',ink,1.35);
  }
  for(let i=0;i<19;i++){
    g.save();g.translate(inner+i*7,-40+(i%2?-2.8:1.6));g.rotate(-.27);
    shape(g,'M-6 -1L-4 -5 1 -6 6 -3 6 2 2 5 -3 5 -6 2Z',i%2?'#f68e67':'#ffb27b',ink,1.22);
    shape(g,'M-5 2L2 1 5 -2 5 2 2 4 -3 4Z','#c7604c');
    shape(g,'M-5 -2L-3 -4 1 -5 3 -4 -2 -2Z','#ffe7b0');g.restore();
  }
}

export function headPosition(base,t,{first,second},delay){
  const grip=ease(t,8.65+delay,10.65+delay);
  const reset=ease(t,14.35+delay,15.6+delay);
  // During an attached stroke the head and its binding site move the same
  // distance. The disengaged head reaches the next site during recovery.
  const x=base-27-pullDistance*(first-reset+second);
  const y=-28+19*(1-grip)+17*Math.sin(Math.PI*reset);
  return {x,y};
}

function motor(g,base,t,cycle,delay){
  const {x,y}=headPosition(base,t,cycle,delay);
  const elbowX=base-8+(x-(base-27))*.24;
  const stem=[[base,26],[elbowX,5],[x+6,y+8],[x,y]];
  line(g,stem,ink,11.8);line(g,stem,'#389589',8.4);
  line(g,[[base-1,24],[elbowX-1,5],[x+5,y+7]],'#a5ebbf',4.4);
  g.save();g.translate(x,y);
  const hook='M6 9Q-9 9 -12 0Q-14 -7 -6 -13Q-2 -15 -3 -11Q-8 -5 -3 -4Q2 -1 6 -6Q10 -9 11 -1L10 5Z';
  shape(g,hook,'#94e7b6',ink,1.7);
  shape(g,'M-10 2Q2 6 10 -3L9 4 5 8 -4 6Z','#46a38c');
  shape(g,'M-10 -2L-9 -7 -6 -10 -8 -4 -6 -1Z M2 0L7 -5 7 -2Z','#edfccd');
  g.restore();oval(g,base,26,6.2,5.3,'#9bdeb1',ink,1.5);
}

function endPlate(g,x){
  g.save();g.translate(x,0);
  shape(g,'M-5 -66L3 -68 6 -50 2 -29 5 -8 3 15 5 35 -3 39 -5 22 -3 0 -7 -25 -3 -48Z','#f1b85f',ink,1.9);
  shape(g,'M-3 -65L1 -65 0 -47 -3 -28 0 -5 -2 0 -5 -26 -1 -48Z','#fff1b7');
  g.restore();
}

function lengthGuide(g,slide,alpha){
  g.save();g.globalAlpha*=alpha;
  g.strokeStyle='#234c50';g.lineWidth=1.4;g.setLineDash([3,4]);
  for(const s of [-1,1])line(g,[[s*154,42],[s*154,80]],'#234c50',1.4);
  g.setLineDash([]);
  const end=154-slide;
  line(g,[[-end,65],[end,65]],ink,4.4);
  line(g,[[-end,65],[end,65]],'#ffedae',2.2);
  for(const s of [-1,1]){
    line(g,[[s*end,59],[s*end,71]],ink,6);
    line(g,[[s*end,59],[s*end,71]],sun,3);
    if(slide>4){
      const x=s*end;
      line(g,[[s*154,80],[x,80],[x+s*4,77]],ink,2.7);
      line(g,[[x,80],[x+s*4,83]],ink,2.7);
    }
  }
  g.restore();
}

// Start on several repeating units of the two filaments, then push in on
// the central pair. The live character remains visible beside the microscope.
function drawUnit(g,t,cycle,focus){
  const {outer}=cycle;
  g.save();
  // A 5H53 contact projects to (-67,-56), its distal tip to (81,134).
  // Map the schematic tip (69,-28) and base (110,26) onto those positions.
  g.translate(-67*focus,-56*focus);g.scale(1+2.54*focus,1+2.54*focus);g.translate(-69*focus,28*focus);
  for(const sign of [-1,1]){
    g.save();g.scale(sign,1);
    g.save();g.globalAlpha*=1-focus;
    endPlate(g,outer);
    line(g,[[0,27],[105,27],[115,25]],ink,15);
    line(g,[[0,27],[105,27],[115,25]],'#419482',11.4);
    line(g,[[0,24],[105,24],[115,23]],'#95e6b1',5.5);
    motor(g,69,t,cycle,sign<0?.18:0);g.restore();
    if(sign<0)g.globalAlpha*=1-focus;
    rail(g,cycle);
    motor(g,110,t,cycle,sign<0?.05:.31);
    g.restore();
  }
  g.restore();
}

export function drawMuscleModel(canvas,diameter,t,cycle,focus){
  const n=Math.max(2,Math.round(diameter*Math.min(devicePixelRatio,2)));
  if(canvas.width!==n||canvas.height!==n){canvas.width=n;canvas.height=n;}
  const g=canvas.getContext('2d');
  g.setTransform(n/400,0,0,n/400,n/2,n/2);g.clearRect(-200,-200,400,400);
  g.lineCap='round';g.lineJoin='round';
  const {slide,outer}=cycle;
  const zoom=ease(t,5.25,8.74);
  g.save();g.rotate(-.16*(1-zoom));
  const scale=.41+.59*zoom;
  g.scale(scale,scale);
  if(zoom<1){
    g.save();
    g.globalAlpha=.6*(1-ease(zoom,.12,.87));
    for(const dir of [-1,1]){
      g.save();g.translate(dir*308,0);drawUnit(g,t,cycle,0);g.restore();
    }
    g.globalAlpha*=.73;
    for(const y of [-181,181]){
      for(const x of [-308,0,308]){
        g.save();g.translate(x,y);drawUnit(g,t,cycle,0);g.restore();
      }
    }
    g.restore();
  }
  drawUnit(g,t,cycle,focus);
  lengthGuide(g,slide,ease(t,10.5,11.6)*(1-focus));
  const pullCue=(ease(t,11.6,12.1)*(1-ease(t,14.3,14.6))+ease(t,15.95,16.5)*(1-ease(t,19.15,19.65)))*(1-focus);
  if(pullCue>0){
    g.save();g.globalAlpha*=pullCue;
    for(const side of [-1,1]){
      const tail=side*100,tip=side*(75-12*(cycle.first+cycle.second));
      g.save();g.translate(tip,-79);g.scale(side,1);
      const end=(tail-tip)*side;
      shape(g,`M-2 0L12 -10V-4H${end}V4H12V10Z`,sun,ink,1.95);
      line(g,[[12,-2],[end-3,-2]],'#fff4b9',1.5);g.restore();
    }
    g.restore();
  }
  // A row of neighboring sections makes the summed shortening visible.
  const together=ease(t,15.4,16.1)*(1-focus);
  if(together>0){
    g.save();g.globalAlpha*=together;
    const rest=44,length=rest*outer/154;
    line(g,[[-2.5*length,116],[2.5*length,116]],ink,24);
    line(g,[[-2.5*length,116],[2.5*length,116]],'#326065',20);
    for(let i=-2;i<=2;i++){
      const x=i*length;
      line(g,[[x-length/2,113],[x+length/2,113]],'#eea286',4);
      line(g,[[x-9,119],[x+9,119]],'#8bcbb8',3);
      line(g,[[x-length/2,106],[x-length/2,125]],'#e2cda2',2);
    }
    line(g,[[2.5*length,106],[2.5*length,125]],'#e2cda2',2);
    g.restore();
  }
  g.restore();
}
