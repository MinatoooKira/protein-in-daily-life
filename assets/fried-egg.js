import {ironShader} from './frying-pan.js';

// A closed mesh with a gently ruffled edge, a shallow dome and a distinct pan side.
export function friedEgg(room,E,{clearAlbumen=false,singleTarget=false}={}){
  // In the world the alpha channel carries the surface ID for outlines.
  // The opening portrait composites onto the sea and needs true opacity.
  const solidAlpha=singleTarget?'1.':'.5';
  const ringCount=13,sides=96,pos=[],indices=[],coords=[],underside=[];
  for(let face=0;face<2;face++){
    const base=pos.length/3;
    for(let ring=0;ring<=ringCount;ring++)for(let j=0;j<sides;j++){
      const r=ring/ringCount,a=j*Math.PI*2/sides;
      const outline=.92+.059*Math.sin(3*a+.55)+.046*Math.sin(5*a-.3)+.026*Math.sin(8*a+1.4)+.009*Math.sin(17*a);
      const x=r*Math.cos(a)*outline,z=r*Math.sin(a)*outline;
      const h=.00045+.0044*(1-r*r)+.0022*Math.exp(-5*((x+.17)**2+(z+.06)**2))+
        .0013*r**4*(.5+.5*Math.cos(11*a));
      pos.push(x*.081,face?-.0003:h,z*.071);
      coords.push(r*Math.cos(a),r*Math.sin(a));underside.push(face);
      if(ring<ringCount){
        const i=base+ring*sides+j,n=base+ring*sides+(j+1)%sides;
        indices.push(...(face?[i,i+sides,n,i+sides,n+sides,n]:[i,n,i+sides,i+sides,n,n+sides]));
      }
    }
  }
  const stride=(ringCount+1)*sides;
  for(let j=0;j<sides;j++){const a=ringCount*sides+j,b=ringCount*sides+(j+1)%sides;indices.push(a,b+stride,b,a,a+stride,b+stride);}
  const geometry=new E.BufferGeometry();
  for(const [name,buf,size] of [['position',pos,3],['disc',coords,2],['underside',underside,1]])geometry.setAttribute(name,new E.Float32BufferAttribute(buf,size));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const uniforms={set:{value:0},burn:{value:0},time:{value:0},press:{value:0}};
  const mat=new E.ShaderMaterial({uniforms,side:2,transparent:clearAlbumen,depthWrite:!clearAlbumen,vertexShader:`
    attribute vec2 disc;attribute float underside;uniform float press;
    varying vec2 uvEgg,ironAt;varying float back;
    void main(){uvEgg=disc;ironAt=position.xz;back=underside;
      vec2 yolk=(disc+vec2(.11,.047))/vec2(.35,.38);
      vec3 deformed=position;deformed.y-=.004*press*underside*exp(-dot(yolk,yolk));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(deformed,1.);}`,
    fragmentShader:`layout(location=1) out highp vec4 gInfo;
    varying vec2 uvEgg,ironAt;varying float back;uniform float set,burn,time;
    ${ironShader}
    void main(){vec2 p=uvEgg;float r=length(p), grain=metalNoise(p*31.);
      float front=.64*r+.19*metalNoise(p*4.+.6)+.058*metalNoise(p*11.)+.049*sin(p.y*8.+p.x*3.);
      float heat=front+set*.94;
      float opaque=(.39*smoothstep(.85,.879,heat)+.61*smoothstep(.936,.973,heat))*smoothstep(0.,.13,set);
      opaque=mix(opaque,1.,smoothstep(.82,1.,set));
      float rim=smoothstep(.82,.99,r),wet=1.-opaque;
      vec3 clear=mix(iron(ironAt),vec3(.60,.65,.49),.12+.10*rim);
      float glint=(1.-smoothstep(.011,.033,abs(r-.91-.025*sin(p.x*13.))))*smoothstep(.06,.65,p.x-p.y);
      clear+=vec3(.21,.20,.16)*glint;
      vec3 white=mix(vec3(.83,.84,.71),vec3(.99,.968,.85),.42+.43*metalNoise(p*4.)+.12*grain);
      vec2 cell=fract(p*12.)-.5;float seed=metalNoise(floor(p*12.)*3.);
      float bubble=length(cell)-(.09+.16*seed+.020*sin(time*4.+seed*6.));
      float pits=(1.-smoothstep(.035,.09,abs(bubble)))*smoothstep(.42,.76,seed)*smoothstep(.58,.91,r);
      white-=vec3(.20,.17,.10)*pits;
      vec3 edge=mix(vec3(.83,.58,.29),vec3(.56,.32,.12),grain);
      white=mix(white,edge,rim*(.18+.45*grain)*set);
      float toasted=smoothstep(.49,.72,metalNoise(p*7.+1.)*.69+grain*.31);
      white=mix(white,vec3(.68,.41,.17),back*(.08+.50*toasted)*(.40+.60*r));
      vec2 covered=(p+vec2(.11,.047))/vec2(.35,.38);
      float warm=1.-smoothstep(.40,1.29,length(covered)+.08*grain);
      white=mix(white,vec3(.98,.775,.42),back*warm*(.73+.12*grain));
      vec3 col=mix(clear,white,opaque);
      float yolkShade=1.-smoothstep(.77,1.23,length((p+vec2(.14,.092))/vec2(.335,.393)));
      col*=1.-.21*yolkShade*(1.-back);
      col=mix(col,vec3(.48,.39,.22),.36*smoothstep(.971,.998,r)*opaque);
      col=mix(col,vec3(.135,.078,.044)*(.63+.7*grain),smoothstep(0.,1.,burn*(.82+.32*r+.18*grain)));
      ${clearAlbumen?`
      if(back>.5)discard;
      // Broken reflections track the wet front. The dry rim gets a warm
      // facet and a dark lip instead of a soft halo.
      float lip=smoothstep(.972,.989,r);
      float curl=smoothstep(.863,.9,r+grain*.051)*smoothstep(.2,.8,p.y-p.x+.4);
      float skim=(1.-smoothstep(.005,.017,abs(r-.84-.032*sin(p.y*9.))))*smoothstep(.25,.57,-p.x-p.y);
      white=mix(white,vec3(.86,.7,.43),.48*curl);
      white=mix(white,vec3(.39,.28,.16),.68*lip);
      white=mix(white,vec3(.78,.56,.26),.34*smoothstep(.51,.55,yolkShade));
      float alpha=mix(.16+.13*rim+.52*glint+.54*skim,1.,opaque);
      col=mix(vec3(.74,.85,.77)+.25*(glint+skim),white,opaque);
      col=mix(col,vec3(.19,.25,.24),.4*lip);
      gl_FragColor=vec4(col,alpha);gInfo=vec4(1.-gl_FragCoord.z,.51,.94,alpha);`:
      `gl_FragColor=vec4(col,${solidAlpha});gInfo=vec4(1.-gl_FragCoord.z,.51,.94,1.);`}}`});
  const group=new E.Group();group.name='Frying egg';room.add(group);
  const white=new E.Mesh(geometry,mat);group.add(white);
  // For the portrait, light the dome from the camera's upper left so
  // highlights move across its curved surface as the view tilts.
  const domeNormal=singleTarget?
    'mat3(-1.,0.,0., 0.,.6,.8, 0.,.8,-.6)*normalMatrix*normal':'normal';
  const yolk=new E.Mesh(new E.SphereGeometry(.5,32,22),new E.ShaderMaterial({uniforms:{burn:uniforms.burn},
    vertexShader:`varying vec3 n;void main(){n=${domeNormal};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`layout(location=1) out highp vec4 gInfo;varying vec3 n;uniform float burn;
      void main(){vec3 v=normalize(n);
        float light=dot(v,normalize(vec3(.53,.80,.22)));
        vec3 col=mix(vec3(.77,.21,.03),vec3(1.,.51,.036),smoothstep(.04,.11,light));
        col=mix(col,vec3(1.,.69,.062),smoothstep(.49,.54,light));
        float shine=dot(v,normalize(vec3(.36,.89,.24)));
        float spot=dot(v,normalize(vec3(.71,.70,.1)));
        col=mix(col,vec3(1.,.9,.45),.74*smoothstep(.85,.866,shine));
        col=mix(col,vec3(1.,.969,.73),max(smoothstep(.961,.973,shine),smoothstep(.984,.991,spot)));
        col=mix(col,vec3(.41,.18,.03),burn*.62);
        gl_FragColor=vec4(col,${solidAlpha});gInfo=vec4(1.-gl_FragCoord.z,.5+.12*v.x,.87+.09*v.z,1.);}`}));
  group.add(yolk);
  return {group,white,yolk,uniforms};
}
