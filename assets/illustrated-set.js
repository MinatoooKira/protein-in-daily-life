// The framed views share the scene depth buffer with the actor and the cookware.
// Surface illustrations are projected in table coordinates, so they stay attached
// to the stove and the serving counter through changes of camera angle.
export async function loadArtwork(engine,name){
  const texture=await new engine.TextureLoader().loadAsync('./assets/images/'+name+'.webp');
  texture.colorSpace=engine.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

export function framedView(room,E,texture,{windowLight=false}={}){
  const geo=new E.BufferGeometry();
  geo.setAttribute('position',new E.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  const mat=new E.ShaderMaterial({
    uniforms:{painting:{value:texture},aspect:{value:1},clock:{value:0},drift:{value:0}},
    defines:windowLight?{MORNING:1}:{},
    vertexShader:`varying vec2 screenUv;
      void main(){screenUv=position.xy*.5+.5;vec4 distance=projectionMatrix*vec4(0.,0.,-7.,1.);
        gl_Position=vec4(position.xy*distance.w,distance.z,distance.w);}`,
    fragmentShader:`layout(location=1) out highp vec4 gInfo;
      uniform sampler2D painting; uniform float aspect,clock,drift;varying vec2 screenUv;
      void main(){vec2 uv=(screenUv-.5)*vec2(min(1.,aspect/1.5),min(1.,1.5/aspect));
        uv=uv*(.981-.018*drift)+vec2(.5+.007*drift,.5+.006*drift);
        #ifdef MORNING
        float win=smoothstep(.294,.31,uv.x)*(1.-smoothstep(.698,.712,uv.x))*smoothstep(.50,.515,uv.y);
        // Displace the boat and its surrounding patch of open, flat-coloured water together.
        float harbour=smoothstep(.404,.452,uv.x)*(1.-smoothstep(.542,.594,uv.x))*
          smoothstep(.596,.628,uv.y)*(1.-smoothstep(.680,.698,uv.y));
        uv.x-=harbour*.010*sin(clock*.20);
        float leaves=smoothstep(.76,.94,uv.y);
        uv.x+=win*(.004*drift+.0016*leaves*sin(clock*1.3+uv.y*17.));
        uv.y+=win*leaves*.0009*sin(clock*1.8+uv.x*27.);
        #else
        float leaves=smoothstep(.82,.93,uv.x)*smoothstep(.72,.89,uv.y);
        uv.x+=leaves*.0017*sin(clock*1.3+uv.y*14.);
        float sail=smoothstep(.130,.144,uv.x)*(1.-smoothstep(.182,.206,uv.x))*
          smoothstep(.604,.635,uv.y)*(1.-smoothstep(.683,.70,uv.y));
        uv.x+=sail*.005*sin(clock*.29);
        #endif
        vec3 col=texture2D(painting,uv).rgb;
        #ifdef MORNING
        float sea=win*smoothstep(.15,.32,col.b-col.r)*(1.-smoothstep(.66,.74,uv.y));
        col+=vec3(.025,.029,.024)*sea*pow(max(0.,sin(uv.x*134.+sin(uv.y*501.)+clock*1.4)),8.);
        #endif
        gl_FragColor=vec4(col,.5);gInfo=vec4(1.-gl_FragCoord.z,.5,.9,1.);}`
  });
  const mesh=new E.Mesh(geo,mat);mesh.frustumCulled=false;mesh.name='Illustrated room';room.add(mesh);
  return {mesh,update(aspect,time,drift){mat.uniforms.aspect.value=aspect;mat.uniforms.clock.value=time;mat.uniforms.drift.value=drift;},
    dispose(){room.remove(mesh);geo.dispose();mat.dispose();texture.dispose();}};
}

export function workSurface(room,E,origin,stove,plate,galley) {
  const geo=new E.BufferGeometry();
  geo.setAttribute('position',new E.Float32BufferAttribute([-8,0,-8,-8,0,8,8,0,8,8,0,-8],3));
  geo.setIndex([0,1,2,0,2,3]);
  const mat=new E.ShaderMaterial({
    uniforms:{art:{value:stove},serving:{value:0},heat:{value:0},time:{value:0},eggPosition:{value:new E.Vector3()}},
    vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`layout(location=1) out highp vec4 gInfo;
      varying vec2 p;uniform sampler2D art;uniform float serving,heat,time;uniform vec3 eggPosition;
      float segment(vec2 p,vec2 a,vec2 b){vec2 e=b-a;return length(p-a-e*clamp(dot(p-a,e)/dot(e,e),0.,1.));}
      void main(){
        vec2 sz=mix(vec2(.68,.45333),vec2(.49,.32667),serving);
        vec2 uv=vec2(-p.x,p.y)/sz+vec2(.5,.513+.010*serving);
        vec2 outside=max(-uv,uv-1.);float beyond=max(outside.x,outside.y);
        vec3 col=texture2D(art,clamp(uv,.001,.999)).rgb;
        // Continue the timber past the edge of the worktop in tall aspect ratios.
        float board=floor(p.y*15.);float knot=sin(board*237.+1.3);
        float seam=smoothstep(.019,.034,abs(fract(p.y*15.)-.5));
        float line=1.-smoothstep(.008,.025,abs(sin(p.y*176.+.45*sin(11.*p.x+board))));
        vec3 wood=mix(vec3(.44+.023*knot,.244+.014*knot,.132),vec3(.21,.14,.087),.2*line+.64*(1.-seam));
        if(beyond>0.)col=wood;
        vec2 q=p-vec2(-.013,-.012);
        float shadow=max(1.-smoothstep(.116,.143,length(q)),1.-smoothstep(.011,.026,segment(q,vec2(.087,-.063),vec2(.242,-.143))));
        col*=mix(vec3(1.),vec3(.59,.68,.73),shadow*(1.-serving));
        float height=clamp(eggPosition.y/.074,0.,1.);
        vec2 under=p-eggPosition.xz+vec2(.003,.004)*(1.+2.*height);
        float eggShade=1.-smoothstep(.81-.16*height,1.05+.19*height,length(under/vec2(.078,.067)));
        col*=mix(vec3(1.),vec3(.68,.64,.52),serving*eggShade*(1.-.59*height));
        float jet=.5+.5*cos(atan(p.y,p.x)*28.);
        float blue=(1.-smoothstep(.002,.009,abs(length(p)-.101-.005*jet)))*smoothstep(.10,.85,jet);
        col=mix(col,vec3(.28,.60,.68),blue*heat*.76*(.95+.05*sin(time*8.)));
        gl_FragColor=vec4(col,.5);gInfo=vec4(1.-gl_FragCoord.z,.5,.92,1.);}`
  });
  const mesh=new E.Mesh(geo,mat);mesh.name='Painted work surface';mesh.position.copy(origin);mesh.position.y-=.009;room.add(mesh);
  // Continue the illustrated galley's tile wall behind the live burner. Its
  // bottom edge meets the back of the stove even in portrait framing.
  const wallGeo=new E.BufferGeometry();
  wallGeo.setAttribute('position',new E.Float32BufferAttribute([-3,-.014,.234,3,-.014,.234,3,1.8,.234,-3,1.8,.234],3));
  wallGeo.setIndex([0,2,1,0,3,2]);
  const wallMat=new E.ShaderMaterial({side:2,uniforms:{galley:{value:galley}},
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D galley;varying vec2 p;layout(location=1) out highp vec4 gInfo;
    void main(){vec2 tile=vec2(.385+fract(-p.x/.45+.4)*.148,.631+fract((p.y+.02)/.15)*.073);
      vec3 col=texture2D(galley,tile).rgb;col*=.90+.10*smoothstep(0.,.025,p.y);
      gl_FragColor=vec4(col,.5);gInfo=vec4(1.-gl_FragCoord.z,.5,.80,1.);}`});
  const wall=new E.Mesh(wallGeo,wallMat);mesh.add(wall);
  return {mesh,update(served,heat,time,eggPosition){wall.visible=!served;mat.uniforms.art.value=served?plate:stove;mat.uniforms.serving.value=served?1:0;
    mat.uniforms.eggPosition.value.copy(eggPosition);
    mat.uniforms.eggPosition.value.y-=mesh.position.y;
    mat.uniforms.heat.value=heat?1:0;mat.uniforms.time.value=time;}};
}
