// Keep actual HTML buttons for touch, focus and screen readers. The visible ink,
// glyphs and offset paper edges are drawn by the game's own 2D renderer.
export async function cookingHUD(ui,E) {
  const panel=document.createElement('section');panel.className='cooking-controls';panel.hidden=true;
  panel.setAttribute('aria-label','Frying pan');
  panel.innerHTML='<output aria-live="polite"></output><div><button type="button">Flip egg</button><button type="button">Turn off heat</button></div>';
  document.body.append(panel);
  const [flip,off]=panel.querySelectorAll('button'),status=panel.querySelector('output');
  const hints={raw:'Watch the clear egg white.',ready:'The white has set.',turned:'The second side is cooking.',
    dark:'The edges are getting dark!',flipping:''};
  const root=new E.Group();root.visible=false;ui.add(root);
  const paper=ui.dialogBox.arrowBox.bg;
  const labels=new Map();
  async function lettering(text,action){
    const label=new E.meshText({text:text.toUpperCase(),font:action?'heading.font':'UglyDave-Alternates-optimized.font',
      size:28,width:800,align:'left',color:'#29333a',lineHeight:1,small:false,letterSpacing:action?.025:-.025});
    await label.ready;
    // The original UI uses negative RGB to exempt glyphs from its ink outline pass.
    label.material.fragmentShader=label.material.fragmentShader.replace('gl_FragColor = color;',
      'gl_FragColor = vec4(-color.rgb,color.a);');
    label.material.needsUpdate=true;
    label.material.depthTest=false;label.material.depthWrite=false;label.renderOrder=922;
    label.frustumCulled=false;root.add(label);label.visible=false;labels.set(text,label);
  }
  await Promise.all([...Object.values(hints).filter(Boolean).map(t=>lettering(t,false)),
    ...['Flip egg','Turn off heat'].map(t=>lettering(t,true))]);
  function tile(el,action){
    const source=paper.material;
    const mat=new E.ShaderMaterial({vertexShader:source.vertexShader,fragmentShader:source.fragmentShader,
      uniforms:E.UniformsUtils.clone(source.uniforms),uniformsGroups:source.uniformsGroups,transparent:source.transparent});
    mat.depthTest=false;mat.depthWrite=false;mat.uniforms.uShow.value=1;mat.uniforms.uScaleHover.value=1;
    const bg=new E.Mesh(paper.geometry,mat);bg.renderOrder=921;bg.frustumCulled=false;root.add(bg);
    return {el,bg,action};
  }
  const tiles=[tile(status,false),tile(flip,true),tile(off,true)];let dirty=true;
  const observer=new ResizeObserver(()=>{dirty=true;});observer.observe(panel);
  function invalidate(){dirty=true;}
  window.addEventListener('resize',invalidate);
  for(const el of [flip,off])for(const e of ['pointerenter','pointerleave','pointerdown','pointerup','focus','blur'])el.addEventListener(e,invalidate);
  function draw(){
    root.visible=!panel.hidden;if(!root.visible||!dirty)return;dirty=false;
    for(const l of labels.values())l.visible=false;
    for(const {el,bg,action} of tiles){
      const r=el.getBoundingClientRect(),l=labels.get(el.textContent);
      bg.visible=!!l&&r.width>0;if(!bg.visible)continue;
      const cx=r.left+r.width/2,cy=-(r.top+r.height/2),hot=action&&!el.disabled&&el.matches(':hover,:focus-visible');
      bg.position.set(cx,cy,0);bg.scale.set(r.width,r.height,1);
      bg.material.uniforms.uColor.value.set(!action?'#fff8e8':el.disabled?'#c1c5bd':hot?'#f6d17a':'#78c2da');
      bg.material.uniforms.uColorShadow.value.set(action?'#536777':'#8a816a');
      bg.material.uniforms.uScaleHover.value=hot?1.025:1;
      const b=l.geometry.boundingBox,w=b.max.x-b.min.x,h=b.max.y-b.min.y;
      const z=Math.min((r.width-20)/Math.max(1,w),(r.height*(action?.46:.48))/Math.max(1,h));
      l.scale.setScalar(z);l.position.set(cx-(b.min.x+b.max.x)*z/2,cy-(b.min.y+b.max.y)*z/2,1);l.visible=true;
    }
  }
  ui.beforeRenderCbs.push(draw);
  return {panel,flip,off,hints,
    refresh(stage,dark){flip.disabled=stage!=='ready';off.disabled=stage==='flipping';status.textContent=dark?hints.dark:hints[stage]||'';dirty=true;},
    show(){panel.hidden=false;dirty=true;},hide(){panel.hidden=true;},
    dispose(){
      observer.disconnect();window.removeEventListener('resize',invalidate);
      ui.beforeRenderCbs.splice(ui.beforeRenderCbs.indexOf(draw),1);
      flip.onclick=null;off.onclick=null;panel.remove();root.removeFromParent();
      for(const label of labels.values()){label.geometry.dispose();label.material.dispose();}
      // The original dialogue owns the paper geometry shared by these tiles.
      for(const {bg} of tiles)bg.material.dispose();
    }
  };
}
