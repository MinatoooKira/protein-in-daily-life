// Look down through the ripples onto the shallows. The surface and the
// moving shadow below it use the intro camera and its directional light.
export function lagoon(E,camera,noise,clock,aspect){
  const uniforms=E.UniformsUtils.clone(E.UniformsLib.lights);
  const bed=-83;
  const span=2*(camera.basePosition.z-bed)*Math.tan(camera.fov*Math.PI/360);
  Object.assign(uniforms,{tNoise:{value:noise},clock,aspect,span:{value:span},bed:{value:bed}});
  const material=new E.ShaderMaterial({
    uniforms,lights:true,depthWrite:false,
    vertexShader:`
      #include <common>
      #include <shadowmap_pars_vertex>
      uniform float aspect,span,bed;
      varying vec2 st;
      void main(){
        st=(uv-.5)*vec2(aspect,1.);
        vec4 worldPosition=vec4(st*span,bed,1.);
        vec3 transformedNormal=vec3(0.,0.,1.);
        #include <shadowmap_vertex>
        gl_Position=vec4(position.xy,.9999,1.);
      }`,
    fragmentShader:`
      layout(location=1) out highp vec4 gInfo;
      #include <common>
      #include <packing>
      #include <shadowmap_pars_fragment>
      uniform sampler2D tNoise;
      uniform float clock,aspect;
      varying vec2 st;
      float cut(float at,float f){
        float w=max(.005,.73*fwidth(f));
        return smoothstep(at-w,at+w,f);
      }
      float softShadow(vec2 drift,float grain){
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          vec3 q=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
          float edge=min(min(q.x,q.y),min(1.-q.x,1.-q.y));
          if(edge<.026)return 0.;
          vec2 offset=vec2(cos(grain*6.28),sin(grain*6.28));
          float hits=0.;
          for(int i=0;i<10;i++){
            vec2 tap=q.xy+drift+(.002+.0036*float(i))*offset;
            hits+=1.-texture2DCompare(directionalShadowMap[0],tap,q.z);
            offset=mat2(-.73737,.67549,-.67549,-.73737)*offset;
          }
          return .1*hits*smoothstep(.026,.13,edge);
        #else
          return 0.;
        #endif
      }
      void main(){
        float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));
        vec2 uv=st/vec2(aspect,1.);
        vec2 current=clock*vec2(.006,-.0039);
        vec2 p=st+vec2(.037,-.031);
        vec3 bed=texture2D(tNoise,p*.38+.23+current*.34).rgb;
        vec3 tide=texture2D(tNoise,p*.97+current*.77).rgb;
        // A broad patch of sun that breaks up towards the channel.
        float shoal=clamp(.53+.55*uv.y-.44*uv.x+.31*(bed.r-.5)+.13*(tide.g-.5),0.,1.);
        vec3 color=mix(vec3(.067,.325,.392),vec3(.269,.693,.604),shoal);
        color+=vec3(.012,.024,.021)*(cut(.45,bed.g)+cut(.55,bed.r)-1.);
        color+=vec3(.008,.017,.013)*(cut(.62,tide.g)-cut(.64,tide.b));
        vec2 swell=texture2D(tNoise,p*.69-current).gb-.5;
        vec2 chop=texture2D(tNoise,p*2.7+current*2.).rg-.5;
        float shade=softShadow(.023*swell+.009*chop,grain);
        color*=1.-shade*vec3(.41,.285,.205);

        // Soft refracted light below the surface, then short dry strokes
        // of reflected sun above it. Keep the centre quiet behind the type.
        float openWater=smoothstep(.22,.62,length(uv*vec2(1.34,1.04)));
        vec2 q=(p+.048*swell+.011*chop)*vec2(.91,1.13);
        vec2 a=texture2D(tNoise,q*1.41+current*.91).gb;
        vec2 b=texture2D(tNoise,q.yx*1.73-current*1.36).gr;
        float lens=pow(1.-abs(a.x-b.y),14.)+.57*pow(1.-abs(a.y-b.x),21.);
        color+=vec3(.059,.071,.043)*lens*(.14+openWater*shoal);
        vec2 along=vec2(p.x,p.y-.19*p.x+.02*swell.x);
        vec3 reflection=texture2D(tNoise,along*vec2(1.05,4.96)-current*3.).rgb;
        vec3 fleck=texture2D(tNoise,along*vec2(2.37,9.43)+current*3.86).rgb;
        float path=1.-smoothstep(.02,.22,abs(uv.x+.26-.42*uv.y+.21*swell.x));
        float shimmer=reflection.g*.56+fleck.r*.44;
        float sparkle=(.27+.73*path)*(.24+.76*openWater);
        color+=vec3(.089,.12,.092)*sparkle*cut(.59,shimmer);
        color=mix(color,vec3(.78,.97,.78),sparkle*(.43*cut(.651,shimmer)+.49*cut(.691,shimmer)));
        color+=.029*(grain-.5);
        gl_FragColor=vec4(color,.1);
        gInfo=vec4(0.,vec2(.5),0.);
      }`
  });
  const sea=new E.Mesh(new E.PlaneGeometry(2,2),material);
  sea.frustumCulled=false;
  sea.receiveShadow=true;
  sea.renderOrder=10;
  return sea;
}
