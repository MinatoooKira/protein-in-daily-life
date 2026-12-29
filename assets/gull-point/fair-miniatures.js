import {buoy,shellMesh,throwingRing,tower} from './fair-venues.js';

// The lens film and prize medallions share the same small-scale island models.
export function fairMiniatures(E,withTower=false){
  const paint={honey:[1,.71,.29],ivory:[1,.94,.79],red:[.89,.37,.28],cedar:[.68,.41,.26],
    marine:[.16,.34,.40],teal:[.20,.56,.54],stone:[.65,.66,.57],iron:[.20,.24,.24]};
  function part(p,g,key){
    const mat=new E.ShaderMaterial({
      side:2,uniforms:{colour:{value:new E.Vector3(...paint[key])}},
      vertexShader:`varying vec3 face,local;
        void main(){face=normalMatrix*normal;local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 face,local;uniform vec3 colour;
        void main(){
          vec3 n=normalize(face);
          if(n.z<0.)n=-n;
          float l=dot(n,normalize(vec3(-.65,.66,.47)));
          float k=.66+.22*smoothstep(-.16,-.12,l)+.17*smoothstep(.39,.44,l);
          vec3 c=mix(vec3(.1,.22,.21),colour,k);
          c=mix(c,vec3(1.,.96,.76),.5*smoothstep(.88,.91,l));
          #ifdef SCALLOP
            float r=length(local.xz-vec2(0,.20));
            c=mix(c,vec3(.93,.43,.21),.65*smoothstep(.35,.36,r)*(1.-smoothstep(.40,.41,r)));
            c=mix(c,vec3(1.,.92,.66),.67*smoothstep(.438,.443,r));
            c*=.91+.09*smoothstep(-.1,.04,cos(16.29*atan(local.x,.20-local.z)));
          #endif
          gl_FragColor=vec4(c,1.);
        }`
    });
    const mesh=new E.Mesh(g,mat);p.add(mesh);return mesh;
  }
  function surface(p,points,index,key){
    const g=new E.BufferGeometry();
    g.setAttribute('position',new E.Float32BufferAttribute(points.flat(),3));g.setIndex(index);g.computeVertexNormals();
    return part(p,g,key);
  }
  function cylinder(p,a,b,lo,hi,key,n){
    const pts=[],tri=[];
    for(let j=0;j<n;j++){
      const x=Math.cos(j*2*Math.PI/n),z=Math.sin(j*2*Math.PI/n);
      pts.push([x*lo,a[1],z*lo],[x*hi,b[1],z*hi]);
      const i=2*j,k=(i+2)%(2*n);
      tri.push(i,i+1,k,k,i+1,k+1);
      if(j>0&&j<n-1)tri.push(0,i,k,1,k+1,i+1);
    }
    surface(p,pts,tri,key).position.set(a[0],0,a[2]);
  }
  function box(p,v,d,key){part(p,new E.BoxGeometry(...d),key).position.fromArray(v);}
  const kit={surface,cylinder,box},float=new E.Group(),ring=new E.Group(),shell=new E.Group();
  buoy(kit,float,false);throwingRing(kit,ring);shellMesh(kit,shell,true);
  shell.children[0].material.defines={SCALLOP:1};
  const light=new E.Group();
  if(withTower)tower(kit,light);
  return {float,ring,shell,light};
}
