// The button, its two materials and the animations are the game's original
// intro components. Keep the HTML control only for input and accessibility.
export function connectStartButton(brick,button,camera,reduced,begin,index){
  const mesh=brick.mesh;
  mesh.geometry.computeBoundingBox();
  const box=mesh.geometry.boundingBox;
  const length=box.max.x-box.min.x;
  brick.resize();
  let previousY=0,lastWidth,lastHeight;
  const touch=action=>{if(!button.disabled)brick.touch({action});};
  button.onclick=begin;
  button.onpointerenter=e=>{
    previousY=e.clientY;
    if(!button.disabled&&!reduced.matches)brick.hover({action:'hover_in',event:{input:e.pointerType}});
  };
  button.onpointermove=e=>{if(e.movementY)previousY=e.clientY-e.movementY;};
  button.onpointerleave=e=>{
    if(e.buttons===1)touch('touch_end');
    if(!button.disabled&&!reduced.matches&&e.pointerType==='mouse')
      brick.hover({action:'hover_out',event:{delta11:{y:previousY-e.clientY}}});
  };
  button.onpointerdown=e=>{
    if(e.button===0&&e.isPrimary)touch('touch_start');
  };
  button.onpointerup=button.onpointercancel=()=>touch('touch_end');
  return {
    show(){
      if(!reduced.matches)brick.playInAnimation(1.42);
    },
    update(age,locked){
      if(lastWidth!==innerWidth||lastHeight!==innerHeight){
        lastWidth=innerWidth;lastHeight=innerHeight;
        const span=90*Math.tan(camera.fov*Math.PI/360);
        const width=Math.min(innerWidth*.344,Math.max(118,innerHeight*.191));
        brick.baseScale=span*(width/innerHeight)/length;
        const x=(index?1:-1)*width*.697;
        brick.groupAnim.position.x=x*length/width;
        brick.baseOffset=-span*Math.min(.307,.46-(width*.235+36)/innerHeight);
        button.style.left=innerWidth*.5+x+'px';
        button.style.setProperty('--mode-size',Math.min(21,Math.max(13,width*.121))+'px');
        button.style.width=width*1.1+'px';
        button.style.height=Math.max(46,width*.47)+'px';
        button.style.top=(.5-brick.baseOffset/span)*innerHeight+'px';
      }
      button.disabled=locked||!reduced.matches&&age<1.88;
    },
    leave(){
      brick.playOutAnimation();
      if(!reduced.matches)brick.spinOut();
    },
    dispose(){brick.interaction.dispose();}
  };
}
