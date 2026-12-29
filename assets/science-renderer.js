// Orthographic counterpart of the island's outline pass. Preserve the colour of
// narrow strands by putting the contour OUTSIDE the nearer surface. A strand
// crossing another still gets an ink edge even when both have the same colour.
export function scienceRenderer(E,canvas,{linear=false,nib=1}={}){
  const gl=new E.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'low-power'});
  gl.setClearColor(0,0);
  const target=new E.WebGLRenderTarget(1,1,{
    depthTexture:new E.DepthTexture(1,1),samples:Math.min(4,gl.capabilities.maxSamples)
  });
  const scene=new E.Scene(),camera=new E.OrthographicCamera(-1,1,1,-1,0,1);
  const triangle=new E.BufferGeometry();
  triangle.setAttribute('position',new E.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const pen=new E.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{paint:{value:target.texture},zMap:{value:target.depthTexture},perspective:{value:false},stepZ:{value:0},radius:{value:1}},
    vertexShader:`varying vec2 st;
      void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 st;
      uniform sampler2D paint;
      uniform highp sampler2D zMap;
      uniform float stepZ,radius;uniform bool perspective;
      void main(){
        vec4 here=texture2D(paint,st);
        float z=texture2D(zMap,st).r;
        vec2 d=radius/vec2(textureSize(paint,0));
        float outside=0.,fold=0.;
        for(int i=0;i<8;i++){
          float a=float(i)*.78539816;
          vec2 uv=st+vec2(cos(a),sin(a))*d;
          float cover=texture2D(paint,uv).a;
          outside=max(outside,cover);
          float ahead=z-texture2D(zMap,uv).r;
          float threshold=perspective?max(.000015,stepZ*(1.-z)):stepZ;
          fold=max(fold,cover*smoothstep(threshold,threshold*2.7,ahead));
        }
        // The tooth of the paper stays stationary as the model moves.
        vec2 cell=floor(gl_FragCoord.xy*.73);
        float tooth=fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
        vec3 ink=vec3(.132,.198,.211)+.047*tooth;
        vec3 colour=here.rgb/max(here.a,.001);
        ${linear?'colour=sRGBTransferOETF(vec4(colour,1.)).rgb;':''}
        float strength=(.76+.18*tooth)*min(1.,radius);
        colour=mix(colour,ink,.78*fold*strength);
        float outline=max(0.,outside-here.a)*strength;
        gl_FragColor=vec4(colour*here.a+ink*outline,here.a+outline);
      }`
  });
  const mesh=new E.Mesh(triangle,pen);mesh.frustumCulled=false;scene.add(mesh);
  return {
    setSize:(w,h)=>gl.setSize(w,h,false),
    setPixelRatio:ratio=>gl.setPixelRatio(ratio),
    render(world,eye){
      const w=canvas.width,h=canvas.height;
      target.setSize(w,h);
      const width=nib*Math.min(2.6,Math.max(.74,Math.min(w,h)/470));
      pen.uniforms.radius.value=width;
      pen.uniforms.perspective.value=!!eye.isPerspectiveCamera;
      pen.uniforms.stepZ.value=eye.isPerspectiveCamera?.016:2.2*width*(eye.top-eye.bottom)/(h*(eye.far-eye.near));
      gl.setRenderTarget(target);gl.render(world,eye);
      gl.setRenderTarget(null);gl.render(scene,camera);
    },
    dispose(){
      triangle.dispose();pen.dispose();target.dispose();gl.dispose();gl.forceContextLoss();
    }
  };
}
