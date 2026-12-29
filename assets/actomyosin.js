import {scienceRenderer} from './science-renderer.js';
// Keep the deposited rigor-state complex intact in the structural close-up.
// Display axes put the deposited filament's helical (PDB Z) axis horizontally.
import {ribbonTrace} from './protein-cartoon.js';

export function readActomyosinBackbones(pdb) {
  const chains = new Map(), ranges = [];
  for (const line of pdb.split('\n')) {
    if (line.startsWith('HELIX ')) ranges.push([line[19], +line.slice(21,25), +line.slice(33,37), 'helix']);
    if (line.startsWith('SHEET ')) ranges.push([line[21], +line.slice(22,26), +line.slice(33,37), 'sheet']);
    if (!line.startsWith('ATOM  ') || ![' ', 'A'].includes(line[16])) continue;
    const atom = line.slice(12,16).trim();
    if (!['CA','C','O'].includes(atom)) continue;
    const chain = line[21], number = +line.slice(22,26);
    if (!chains.has(chain)) chains.set(chain, new Map());
    const rows = chains.get(chain);
    if (!rows.has(number)) rows.set(number, {number, ss:'loop'});
    rows.get(number)[atom] = [+line.slice(46,54)-180, +line.slice(30,38)-111, +line.slice(38,46)-149];
  }
  const result = new Map();
  for (const [id, rows] of chains) {
    const segments = [];
    let segment = [];
    for (const r of rows.values()) {
      if (!r.CA || !r.O || !r.C) continue;
      if (segment.length && r.number !== segment.at(-1).number+1) segment = [];
      if (!segment.length) segments.push(segment);
      segment.push({...r, p:r.CA, carbonyl:r.O.map((v,i)=>v-r.C[i])});
    }
    for (const run of segments) {
      for (const [chain,first,last,ss] of ranges) {
        if (chain!==id) continue;
        const end=run.findLastIndex(r=>r.number<=last);
        for (const r of run) if(r.number>=first && r.number<=last) Object.assign(r,{ss,ssEnd:end});
      }
    }
    result.set(id,segments);
  }
  if (!['A','B','C','D','E'].every(k=>result.has(k))) throw Error('Incomplete 5H53 actomyosin complex');
  return result;
}

export function chainGeometry(E,segments,thickness=1) {
  const xyz=[], normals=[], detail=[], indices=[];
  for (const residues of segments) {
    if (residues.length<2) continue;
    const frames=ribbonTrace(residues), base=xyz.length/3, sides=6;
    frames.forEach((f,row)=>{
      for(let h=0;h<sides;h++){
        const angle=h*2*Math.PI/sides, c=Math.cos(angle),s=Math.sin(angle);
        for(let j=0;j<3;j++){
          xyz.push(f.center[j]+thickness*(1.24*f.side[j]*f.width*c+1.23*f.normal[j]*f.depth*s));
          normals.push(f.side[j]*c/f.width+f.normal[j]*s/f.depth);
        }
        detail.push(f.type==='helix'?.8:f.type==='sheet'?1:.48);
        if(row){
          const a=base+row*sides+h,b=base+row*sides+(h+1)%sides;
          indices.push(a-sides,b-sides,a,a,b-sides,b);
        }
      }
    });
  }
  const g=new E.BufferGeometry();
  for(const [name,data,n] of [['position',xyz,3],['normal',normals,3],['detail',detail,1]])
    g.setAttribute(name,new E.Float32BufferAttribute(data,n));
  g.setIndex(indices);
  return g;
}

export function drawActomyosin(E,canvas,pdb) {
  const chains=readActomyosinBackbones(pdb);
  const renderer=scienceRenderer(E,canvas,{linear:true,nib:.78});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  const scene=new E.Scene(), camera=new E.OrthographicCamera(-100,100,100,-100,1,800);
  const group=new E.Group();scene.add(group);camera.position.z=450;
  const geometries=new Map(),materials=[];
  function add(chain,turn=0,advance=0,far=false) {
    if(!geometries.has(chain))geometries.set(chain,chainGeometry(E,chains.get(chain)));
    const actin=chain==='D'||chain==='E';
    const hero=chain==='D' && turn===0;
    const mat=new E.ShaderMaterial({side:2,uniforms:{turn:{value:turn},advance:{value:advance},
      ink:{value:new E.Color(actin?(hero?'#ffb18b':far?'#c07665':'#e79576'):(chain==='A'?'#89f4bd':'#c0f6c6'))}},
      vertexShader:`
        attribute float detail; uniform float turn,advance;
        varying vec3 face;varying float shade,depth;
        mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
        void main(){
          vec3 p=position,n=normalize(normal);
          // Filament copies use the helical axis from the two deposited actins.
          p.yz=rot(turn)*(p.yz-vec2(58.,20.))+vec2(58.,20.);
          n.yz=rot(turn)*n.yz;p.x+=advance;
          face=normalMatrix*n;shade=detail;depth=(modelViewMatrix*vec4(p,1.)).z+450.;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`, fragmentShader:`
        uniform vec3 ink;varying vec3 face;varying float shade,depth;
        void main(){
          vec3 n=normalize(face);if(!gl_FrontFacing)n=-n;
          float lit=dot(n,normalize(vec3(-.4,.7,.65)));
          vec3 color=ink*(.43+.13*shade+.28*smoothstep(-.23,-.15,lit)+.26*smoothstep(.45,.51,lit));
          color*=mix(.84,1.16,smoothstep(-24.,26.,depth));gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`});
    const mesh=new E.Mesh(geometries.get(chain),mat);mesh.frustumCulled=false;
    group.add(mesh);materials.push(mat);
  }
  // D and E are successive subunits on one long-pitch strand. Alternate
  // subunits on the complementary strand using the half-rise and helical twist.
  for(const step of [-3,-2,-1,0,1,2,3,4]) {
    if(step===0) add('D');
    else if(step===2) add('E');
    else add('D',step*(-166.63)*Math.PI/180,step*28.06,Math.abs(step%2)===1);
  }
  for(const chain of ['A','B','C'])add(chain);
  // Keep the same framing as the diagram when it dissolves into the structure.
  camera.top=115;camera.bottom=-115;camera.left=-115;camera.right=115;
  camera.position.x=23;camera.updateProjectionMatrix();
  // The opening isolates the regulatory light chain of this very complex.
  // Both shots share one mesh buffer and WebGL context. Only one renders at
  // a time. The later camera and its actin coordinates remain untouched.
  const portrait=new E.Scene(),close=new E.OrthographicCamera(-36,36,36,-36,1,800);
  close.position.z=170;
  const lightChain=new E.Group();portrait.add(lightChain);
  const geometry=geometries.get('B');
  geometry.computeBoundingBox();
  const mat=new E.ShaderMaterial({side:2,vertexShader:`
    attribute float detail;varying float kind,z;varying vec3 face;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      face=normalMatrix*normal;kind=detail;z=p.z+170.;
    }`,fragmentShader:`
    varying float kind,z;varying vec3 face;
    void main(){
      vec3 n=normalize(face);if(n.z<0.)n=-n;
      float sun=dot(n,normalize(vec3(-.44,.68,.59)));
      vec3 hue=mix(vec3(1.,.809,.415),vec3(.99,.231,.113),smoothstep(.59,.72,kind));
      hue=mix(hue,vec3(1.,.55,.09),smoothstep(.86,.95,kind));
      hue*=.45+.32*smoothstep(-.25,-.16,sun)+.23*smoothstep(.43,.50,sun);
      hue=mix(hue,vec3(1.,.88,.59),.43*smoothstep(.81,.87,sun));
      hue*=.73+.33*smoothstep(-14.,13.,z);
      gl_FragColor=vec4(hue,1.);
      #include <colorspace_fragment>
    }`});
  materials.push(mat);
  const subunit=new E.Mesh(geometry,mat);
  geometry.boundingBox.getCenter(subunit.position).negate();lightChain.add(subunit);
  let lastSize=0;
  function sizeBuffer(size){
    if(size!==lastSize){renderer.setSize(size,size,false);lastSize=size;}
  }
  return {
    location(size,{scene,camera}){
      sizeBuffer(size);renderer.render(scene,camera);
    },
    portrait(size,angle){
      sizeBuffer(size);
      lightChain.rotation.set(.45+.14*Math.sin(angle*1.6),angle,-.33);
      renderer.render(portrait,close);return canvas;
    },
    draw(size,turn){
      sizeBuffer(size);
      group.rotation.y=turn;
      renderer.render(scene,camera);
    },
    dispose(){for(const g of geometries.values())g.dispose();for(const m of materials)m.dispose();renderer.dispose();}
  };
}
