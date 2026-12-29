import {penguinModel} from './gull-point/tomori-model.js';

// Shared by the lagoon and the small microscope: the same PMX coordinates,
// skinning and expressions, with the appropriate output for each renderer.
export async function stageTomori(E,cover=false,displayRGB=false){
  const light={value:0},region={value:0},side={value:1};
  const rig=await penguinModel(E,()=>new E.ShaderMaterial({
    uniforms:{tColors:{value:null},light,region,side},
    defines:cover?{LAGOON:1}:displayRGB?{DISPLAY_RGB:1}:{},
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      attribute float surfaceId;
      varying vec3 normalView,rest;
      varying vec2 tex;
      varying float surface;
      void main(){
        tex=uv;rest=position;surface=surfaceId;
        #include <skinbase_vertex>
        #include <beginnormal_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        normalView=normalMatrix*objectNormal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
      }`,
    fragmentShader:`
      #ifdef LAGOON
        layout(location=1) out highp vec4 gInfo;
      #endif
      varying vec3 normalView,rest;
      varying vec2 tex;
      varying float surface;
      uniform sampler2D tColors;
      uniform float light,region,side;
      void main(){
        vec3 n=normalize(normalView);
        float key=dot(n,normalize(vec3(-.48,.71,.67)));
        vec3 pigment=texture2D(tColors,tex).rgb;
        float diffuse=.57*smoothstep(-.68,.78,key)+.43*smoothstep(-.03,.04,key);
        vec3 color=pigment*mix(vec3(.44,.55,.58),vec3(1.11,1.04,.94),diffuse);
        color+=vec3(.016,.043,.039)*max(0.,-n.y);
        color+=vec3(.058,.093,.076)*smoothstep(.68,.96,1.-abs(n.z));
        #ifdef LAGOON
          gl_FragColor=vec4(color,surface);
          gInfo=vec4(1.-gl_FragCoord.z,vec2(.5),.86);
        #else
          // Measure in the bind pose, so the colour follows the exact same
          // vertices throughout the step, curl, lateral raise or press.
          vec3 p=vec3(rest.x*side,rest.yz);
          float d;
          if(region<.5)d=length((p-vec3(.139,.175,.006))/vec3(.087,.113,.091));
          else if(region<1.5)d=length((p-vec3(.294,.775,.07))/vec3(.119,.123,.14));
          else if(region<2.5)d=length((p-vec3(.204,.859,.04))/vec3(.122,.12,.166));
          else d=length((p-vec3(0.,.846,.205))/vec3(.201,.113,.269));
          float edge=1.-smoothstep(.94,1.04,d);
          vec3 accent=mix(vec3(.99,.23,.073),vec3(1.,.70,.17),1.-smoothstep(.16,.88,d));
          accent=mix(accent,vec3(1.,.88,.50),smoothstep(.82,.88,d));
          color=mix(color,accent*(.77+.25*diffuse),edge*light);
          #ifdef DISPLAY_RGB
            color=sRGBTransferOETF(vec4(color,1.)).rgb;
          #endif
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        #endif
      }`
  }));
  function dispose(){
    rig.mesh.removeFromParent();
    rig.mesh.geometry.dispose();rig.mesh.skeleton.dispose();
    for(const material of rig.mesh.material){material.uniforms.tColors.value.dispose();material.dispose();}
  }
  return {...rig,light,region,side,dispose};
}
