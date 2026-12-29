// Reuse the island's actual atlas, palette lookup, contour shader and current
// ink settings. The patrol has its own camera and no water compositing pass.
export function islandPassRenderer(E,canvas){
  const art=E.patrolArt,gl=new E.WebGLRenderer({canvas,alpha:false,antialias:false});
  const view=new E.Scene(),camera=new E.OrthographicCamera(-1,1,1,-1,0,1);
  const target=new E.WebGLRenderTarget(1,1,{count:2,type:art.HalfFloatType});
  const pass=art.settings(),uniforms={};
  for(const key of ['uOutlineFade','uOutlineThickness','uOutlineColor','uOutlineScale','uInfoRange','uDepthRange',
    'uNormalRange','uSmoothMargin','uInfoMinScale','uLUTIntensity'])uniforms[key]={value:pass[key].value};
  const lut=pass.tLUT.value.clone();lut.needsUpdate=true;
  Object.assign(uniforms,{
    tDiffuse:{value:target.textures[0]},tInfo:{value:target.textures[1]},tLUT:{value:lut},
    uCameraNear:{value:.3},uCameraFar:{value:100}
  });
  const pen=new E.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 texCoord;void main(){texCoord=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 texCoord;
      uniform sampler2D tDiffuse,tInfo;
      uniform vec3 uInfoRange,uDepthRange,uNormalRange,uOutlineColor;
      uniform vec2 uOutlineFade;
      uniform float uOutlineThickness,uOutlineScale,uSmoothMargin,uInfoMinScale,uLUTIntensity,uCameraNear,uCameraFar;
      ${art.lut}
      uniform sampler3D tLUT;
      ${art.fit}
      ${art.depth}
      ${art.encode}
      ${art.outline}
      void main(){
        vec3 color=texture2D(tDiffuse,texCoord).rgb;
        float first=0.,centre=0.;
        float scale=min(1.,float(textureSize(tDiffuse,0).y)/1300.)*uOutlineScale;
        float edge=outline(tDiffuse,tInfo,texCoord,uOutlineThickness,scale,uInfoRange,uDepthRange,uNormalRange,
          uSmoothMargin,uInfoMinScale,uOutlineFade,vec2(uCameraNear,uCameraFar),first,centre);
        color=mix(color,uOutlineColor,edge);
        gl_FragColor=vec4(apply3DLUTTetrahedral(color,tLUT,uLUTIntensity),1.);
        #include <colorspace_fragment>
      }`
  });
  const geometry=new E.BufferGeometry();
  geometry.setAttribute('position',new E.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const screen=new E.Mesh(geometry,pen);screen.frustumCulled=false;view.add(screen);
  return {
    setSize(w,h){gl.setSize(w,h,false);target.setSize(w,h);},
    render(world,eye){
      uniforms.uCameraNear.value=eye.near;uniforms.uCameraFar.value=eye.far;
      gl.setRenderTarget(target);gl.render(world,eye);
      gl.setRenderTarget(null);gl.render(view,camera);
    },
    dispose(){geometry.dispose();pen.dispose();lut.dispose();target.dispose();gl.dispose();gl.forceContextLoss();}
  };
}
export function islandPaint(E,atlas){
  const art=E.patrolArt;
  return new E.ShaderMaterial({side:2,uniforms:{tColors:{value:atlas}},
    vertexShader:`
      attribute vec3 dye;varying vec3 paint,vN,localP;varying float depth;
      void main(){
        paint=dye;localP=position;vN=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);depth=-p.z;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      layout(location=1) out vec4 gInfo;
      varying vec3 paint,vN,localP;varying float depth;
      uniform sampler2D tColors;
      ${art.encode}
      ${art.noise}
      ${art.colors}
      void main(){
        vec3 n=normalize(vN);
        vec3 base=texture2D(tColors,paint.xy).rgb;
        vec3 shade=rgb2hsv(base);
        shade.r-=.02;shade.b*=.5;
        float light=dot(n,normalize(vec3(-.53,.84,.48)));
        vec3 color=mix(hsv2rgb(shade),base,smoothstep(.1,.15,light));
        float distanceFog=smoothstep(17.,48.,depth);
        color=mix(color,vec3(.32,.728,.655),distanceFog*.86);
        float coverage=step(.3,sinenoise1(localP*12.+vec3(3.324,34.2,56.343)*paint.z)*.5+.5);
        gl_FragColor=vec4(color,paint.z);
        gInfo=vec4(1.-gl_FragCoord.z,encodeNormalSpheremap(vec3(n.xy,max(.001,n.z))),coverage);
      }`});
}
