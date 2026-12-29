export const seaRadius=22.02;
export const cove={x:26,z:-13,height:-.82};

// Shared by the terrain, floating shells and the water material.
const inset=.23,curvature=.103,grade=.18;
const scallop={a:.12,k:2.05,phase:.52},sweep={a:.16,k:1.03,phase:.44},tilt={a:.014,k:2.2,phase:.8};

// Tangent coordinates at mean sea level. Positive z points up the beach.
export function shoreRise(x,z){
  const edge=-inset-curvature*x*x+scallop.a*Math.cos(scallop.k*x-scallop.phase)
    +sweep.a*Math.sin(sweep.k*x-sweep.phase);
  return (grade+tilt.a*Math.sin(x*tilt.k+tilt.phase))*(z-edge);
}

// The shell lanes have fixed tangent x/z, whereas the terrain is sampled along
// radial rays. Project back to mean sea level to follow that same beach.
export function shoreRadius(x,z){
  let r=seaRadius;
  for(let i=0;i<4;i++)r=seaRadius+shoreRise(x*seaRadius/r,z*seaRadius/r);
  return r;
}

export function configureCoveWater(material,club){
  const {fair}=club;
  const station=fair.stations.find(s=>s.id==='shells');
  const tide={value:0},visible={value:0};
  let phase=0;
  fair.tide=tide;
  fair.updateTide=dt=>{
    const open=club.district.visible?Math.max(0,Math.min(1,1-(1-club.district.scale.x)*34)):0;
    phase+=dt;
    visible.value=open;
    tide.value=open*(.015+.057*Math.sin(phase*1.17)+.017*Math.sin(phase*2.18+.8));
  };
  Object.assign(material.uniforms,{uShore:{value:station.inverse},uTide:tide,uBay:visible});
  const varyings='varying vec3 vBayPosition; varying float vBay;\n';
  material.vertexShader=varyings+'uniform mat4 uShore; uniform float uTide; uniform float uBay;\n'+
    material.vertexShader.replace('vMvPos = modelViewMatrix * vec4(position, 1.0);',`
      vec3 local = (uShore * vec4(position, 1.0)).xyz;
      float bay = 1.0 - smoothstep(5.5, 8.0, length(local));
      vBay = bay * uBay;
      vec3 surface = position + normalize(position) * bay * uTide;
      vBayPosition = mat3(uShore) * surface;
      vMvPos = modelViewMatrix * vec4(surface, 1.0);
    `);
  // Use the radial gap to the sand directly below the water. Camera depth
  // can jump from the submerged island rim to the sky in a single pixel.
  material.fragmentShader=varyings+material.fragmentShader.replace('// add foam',`
    if (vBay > 0.0) {
      float radius = length(vBayPosition);
      vec2 p = vBayPosition.xz * (${seaRadius} / radius);
      // Mirror shoreRise on the shelf. Beyond its sides, let the sea take over.
      float x = clamp(p.x,-4.55,4.55);
      float edge = -${inset}-${curvature}*x*x
        + ${scallop.a}*cos(${scallop.k}*x-${scallop.phase})
        + ${sweep.a}*sin(${sweep.k}*x-${sweep.phase});
      float slope = ${grade}+${tilt.a}*sin(x*${tilt.k}+${tilt.phase});
      float depth = max(0.0,radius-${seaRadius}-slope*(p.y-edge));
      float beach = 1.0-smoothstep(4.45,5.60,abs(p.x));
      float n = texture2D(tNoise,p*vec2(.09,.16)-vec2(.003,.013)*time).r;
      float fleck = texture2D(tNoise,p*vec2(.29,.48)+vec2(.003,-.012)*time).r;

      // Keep the same moving wave highlights all the way in. Light reflected
      // by the sandy bottom falls off gradually without a shelf cutoff.
      float light = beach*exp(-depth*(3.9+.65*(n-.5)));
      vec3 shallows = seaColor + vec3(.078,.31,.235)*light;
      shallows = mix(shallows,vec3(.58,.83,.69),.64*pow(light,3.0));
      colorWater = mix(colorWater,shallows,vBay);

      float width = .004+.016*smoothstep(.32,.72,n)+.012*fleck;
      float rim = 1.0-smoothstep(width-.005,width+.004,depth);
      float lace = 1.0-smoothstep(.004,.009,abs(depth-.05-.04*n-.009*fleck));
      lace *= smoothstep(.50,.66,n*.76+fleck*.24);
      float surf = beach*max(rim*(.57+.4*n),lace*.72);
      // Only use screen depth for a thin fringe against the actual rocks.
      float contact = 1.0-smoothstep(.012,.062,abs(viewDistDiff));
      foam = mix(foam,max(surf,contact*(.25+.54*n)),vBay);
    }
  `);
}
