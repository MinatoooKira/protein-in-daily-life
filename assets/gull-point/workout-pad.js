// Standard Gamepad mapping: each stick owns the hand on its side of the screen.
export function stickDrive(x,y,sign){
  const radius=Math.hypot(x,y);
  if(radius<.16)return [0,0];
  const gain=Math.min(1,(radius-.16)/.80)/radius;
  return [Math.max(0,-y*gain),Math.max(0,sign*x*gain)];
}
export function workoutPad(){
  let index=null;
  return ()=>{
    let pads;
    try{pads=navigator.getGamepads?.();}catch{return null;}
    if(!pads)return null;
    const usable=p=>p?.connected&&p.mapping==='standard'&&p.axes.length>=4;
    let pad=pads[index];
    if(!usable(pad)){
      pad=Array.from(pads).find(usable);index=pad?.index;
    }
    if(!pad)return null;
    const [left,outLeft]=stickDrive(pad.axes[0],pad.axes[1],-1);
    const [right,outRight]=stickDrive(pad.axes[2],pad.axes[3],1);
    return {front:[left,right],side:[outLeft,outRight],confirm:pad.buttons[0]?.pressed,back:pad.buttons[1]?.pressed};
  };
}
