import { homeProps } from './home-props.js';
import { loadArtwork,framedView } from './illustrated-set.js';

export async function morningRoom(room,E){
  const view=framedView(room,E,await loadArtwork(E,'morning-window'),{windowLight:true});
  const props=homeProps(room,E), {prop,round}=props;
  const stool=new E.Group();stool.name='Walnut stool';room.add(stool);
  stool.position.set(-.25,0,-.15);stool.rotation.y=-.65;
  function wood(c,size,at,geo){
    const m=prop('Turned walnut',c,size,at,geo);stool.add(m);return m;
  }
  wood('#8b6046',[.40,.056,.34],[0,.416,0],round);
  wood('#bc8559',[.375,.028,.32],[0,.434,0],round);
  for(const x of [-.13,.13])for(const z of [-.10,.10]){
    const leg=wood('#936849',[.033,.418,.033],[x,.207,z]);
    leg.rotation.set(-z*.43,0,x*.44);
  }
  for(const x of [-.13,.13])wood('#906346',[.021,.023,.22],[x,.145,0]);
  const shadeGeo=new E.BoxGeometry(1,.0004,1);
  const shadeMat=new E.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`layout(location=1) out highp vec4 gInfo;varying vec2 q;void main(){float k=1.-smoothstep(.26,.50,length(q));
      if(k<.014)discard;gl_FragColor=vec4(.09,.089,.076,k*.32);gInfo=vec4(1.-gl_FragCoord.z,.5,.9,k*.32);}`});
  const shadow=new E.Mesh(shadeGeo,shadeMat);shadow.position.set(-.36,.001,.06);shadow.scale.set(.92,1,.46);shadow.rotation.y=-.47;room.add(shadow);
  return {view,dispose(){view.dispose();props.dispose();shadeGeo.dispose();shadeMat.dispose();}};
}
