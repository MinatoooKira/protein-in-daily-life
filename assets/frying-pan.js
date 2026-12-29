// Measurements are in avatar space. The pan is built around its flat underside.
export const panSize = {radius: .128, depth: .034, floorHeight: .004};
export const ironShader = `
  float metalHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float metalNoise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(metalHash(i),metalHash(i+vec2(1.,0.)),u.x),mix(metalHash(i+vec2(0.,1.)),metalHash(i+1.),u.x),u.y);}
  vec3 iron(vec2 p){
    float worn=metalNoise(p*39.)*.43+metalNoise(p*216.)*.34+metalNoise(p*853.)*.23;
    float groove=.5+.5*cos(length(p+vec2(.003,-.004))*3710.+3.*metalNoise(p*70.));
    return mix(vec3(.063,.067,.075),vec3(.114,.109,.103),worn)+vec3(.007)*groove;
  }`;

export function fryingPan(parent, engine, origin, {singleTarget=false}={}) {
  const {BufferGeometry, Float32BufferAttribute, ShaderMaterial, Color, Mesh, Group, SphereGeometry} = engine;
  const pan = new Group();
  pan.name = 'Frying pan';
  pan.position.copy(origin);
  pan.rotation.y = .54;
  parent.add(pan);
  const material = new ShaderMaterial({
    uniforms:{contact:{value:new engine.Vector3()}},
    vertexShader:`
      attribute vec3 tint;
      varying vec3 colour, face, part;
      void main() {
        face = normalize(normalMatrix * normal);
        colour = tint;
        vec4 w = modelMatrix * vec4(position,1.);
        part = position;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader:`
      layout(location=1) out highp vec4 gInfo;
      varying vec3 colour, face, part;
      uniform vec3 contact;
      ${ironShader}
      void main(){
        vec3 n = normalize(face);
        float light = dot(n,normalize(vec3(-.40,.76,.51)));
        vec3 col = colour * (.87 + .21 * light);
        if(colour.r < 0.) {
          col=iron(part.xz)*(.88+.12*light);
          vec2 q=mat2(.8577,-.5141,.5141,.8577)*part.xz-contact.xy;
          float sh=(1.-smoothstep(.78,1.12,length(q/vec2(.079,.067))))*contact.z;
          col*=1.-.40*sh;
        }
        if(colour.r>0.){
          float grain=metalNoise(part.xz*174.);
          col*=.92+.14*grain;
          if(part.x>.151)col*=.80+.24*metalNoise(vec2(part.x*18.,part.z*950.+part.y*85.));
        }
        gl_FragColor=vec4(col,${singleTarget?'1.':'.5'});
        gInfo=vec4(1.-gl_FragCoord.z, n.xy*.5+.5, 1.);
      }`
  });
  // Revolve the outside, rolled lip, inside wall and cooking surface as one shell.
  // Each strip has its own normals at the profile break and shares the same edge.
  function build(name, sections, segments, point, reverse=false) {
    const positions=[], colours=[], indices=[];
    for(let i=0;i<sections.length-1;i++){
      const shade=sections[i][sections[i].length-1];
      const rgb=shade==='iron'?[-1,0,0]:new Color(shade).toArray();
      const rings=[sections[i],sections[i+1]].map(section=>{
        const first=point(section,0),quarter=point(section,Math.PI/2);
        const count=first.every((value,k)=>value===quarter[k])?1:segments;
        const start=positions.length/3;
        for(let j=0;j<count;j++){
          positions.push(...point(section,j*2*Math.PI/segments));
          colours.push(...rgb);
        }
        return j=>start+j%count;
      });
      for(let j=0;j<segments;j++){
        const a=rings[0](j),b=rings[0](j+1),c=rings[1](j),d=rings[1](j+1);
        if(c!==d) indices.push(...(reverse?[a,d,c]:[a,c,d]));
        if(a!==b) indices.push(...(reverse?[a,b,d]:[a,d,b]));
      }
    }
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
    geometry.setAttribute('tint',new Float32BufferAttribute(colours,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new Mesh(geometry,material);mesh.name=name;pan.add(mesh);return mesh;
  }
  const {radius,depth,floorHeight}=panSize;
  const profile=[
    [0,0,'#364e53'],[.092,0,'#41494d'],[.099,.002,'#43424c'],
    [.106,.007,'#585450'],[.121,.025,'#565456'],
    [radius,depth-.002,'#9fa8a2'],[radius,depth,'#a99c81'],
    [radius-.002,depth+.0005,'#79837f'],[radius-.004,depth-.002,'#4c5558'],
    [.115,.022,'#414a4e'],[.103,.009,'#454d4f'],[.095,floorHeight,'iron'],
    [0,floorHeight,'iron']
  ];
  // The handle meets a flat face. Every profile ring is a concentric regular octagon.
  build('Skillet body',profile,8,([r,y],angle)=>[
    r*Math.cos(angle+Math.PI/8),y,r*Math.sin(angle+Math.PI/8)
  ]);
  // Cross-sections along the tang and grip. The steel fits into both the wall and the grip.
  const sectionPoint=([x,y,width,height],a)=>[x,y+height*Math.cos(a),width*Math.sin(a)+Math.max(0,x-.166)*.19];
  build('Steel tang',[
    [.104,.023,.018,.004,'#707a7b'],[.125,.027,.018,.004,'#7e898a'],
    [.143,.035,.008,.004,'#8b9491'],[.164,.039,.009,.004,'#8b9491']
  ],8,sectionPoint,true);
  build('Pan grip',[
    [.151,.038,0,0,'#51453e'],[.153,.038,.012,.008,'#614c42'],
    [.170,.040,.010,.008,'#985d32'],[.240,.048,.014,.010,'#a46135'],
    [.281,.051,.016,.010,'#a0693f'],[.289,.051,.011,.008,'#685045'],
    [.294,.051,0,0,'#685045']
  ],8,sectionPoint,true);
  const rivetGeo=new SphereGeometry(.5,12,8);
  rivetGeo.setAttribute('tint',new Float32BufferAttribute(
    Array.from({length:rivetGeo.attributes.position.count},()=>new Color('#a9aea4').toArray()).flat(),3));
  for(const z of [-.010,.010]){
    const rivet=new Mesh(rivetGeo,material);
    rivet.name='Inner rivet';rivet.scale.set(.004,.008,.008);
    rivet.position.set(.106,.024,z);pan.add(rivet);
  }
  for(const x of [.183,.271]){
    const pin=new Mesh(rivetGeo,material);pin.name='Grip pin';pin.scale.set(.007,.003,.007);
    pin.position.set(x,x<.2?.049:.060,Math.max(0,x-.166)*.19);pan.add(pin);
  }
  return pan;
}
