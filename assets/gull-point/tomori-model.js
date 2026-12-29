// Adapted from the user-supplied Adélie PMX / walking VMD. Credits and
// original model references are in assets/tomori/CREDITS.txt.
const base=new URL('../tomori/',import.meta.url);
export function unpackTomori(buffer){
  const header=new DataView(buffer);
  if(header.getUint32(0)!==0x41444c31)throw Error('Unrecognised penguin mesh');
  const bytes=header.getUint32(4,true);
  const data=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,bytes)));
  let cursor=8+bytes;
  function take(Type,count){
    const view=new Type(buffer,cursor,count);
    cursor+=view.byteLength;return view;
  }
  const attributes={};
  for(const [key,size] of [['position',3],['normal',3],['uv',2],['skinIndex',4],['skinWeight',4],['surfaceId',1],
      ...data.morphs.map(name=>['pose_'+name,3])]){
    attributes[key]={array:take(key==='skinIndex'?Uint8Array:Float32Array,size*data.count),size};
  }
  const indices=take(Uint16Array,data.groups.reduce((n,g)=>n+g[1],0));
  if(cursor!==buffer.byteLength)throw Error('Incomplete penguin mesh');
  return {...data,attributes,indices};
}

export async function penguinModel(E,makeMaterial=()=>E.baseMaterial({isNPC:true})){
  const loader=new E.TextureLoader();
  const [data,...maps]=await Promise.all([
    fetch(new URL('penguin.bin',base)).then(r=>{
      if(!r.ok)throw Error('Missing penguin mesh');return r.arrayBuffer();
    }).then(unpackTomori),
    ...['body','eyes','face','hair'].map(name=>loader.loadAsync(new URL(name+'.png',base).href))
  ]);
  const geometry=new E.BufferGeometry();
  for(const [key,{array,size}] of Object.entries(data.attributes))geometry.setAttribute(key,new E.BufferAttribute(array,size));
  geometry.setIndex(new E.BufferAttribute(data.indices,1));
  let start=0;
  for(const [tex,count] of data.groups){geometry.addGroup(start,count,tex);start+=count;}
  // The title birds share their geometry and textures, but each has an
  // independent skeleton and its own expression uniforms.
  for(const map of maps){map.flipY=false;map.colorSpace=E.SRGBColorSpace;map.needsUpdate=true;}
  return spawn();
  function spawn(){
    const expressions=data.morphs;
    const face=Object.fromEntries(expressions.map(key=>[key,{value:0}]));
    const materials=maps.map((map,i)=>{
      const material=makeMaterial();
      material.name='Tomori '+['plumage','eyes','face','hair'][i];
      material.uniforms.tColors.value=map;
      if(i===2){
        Object.assign(material.uniforms,face);
        const declarations=expressions.map(name=>'attribute vec3 pose_'+name+'; uniform float '+name+';').join('\n');
        const moves=expressions.map(name=>'transformed += '+name+' * pose_'+name+';').join('\n');
        material.vertexShader=declarations+'\n'+material.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+moves);
      }
      return material;
    });
    const mesh=new E.SkinnedMesh(geometry,materials);
    mesh.name='Tomori';mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
    const bones=data.bones.map(([name,,xyz])=>{
      const bone=new E.Bone();bone.name=name;bone.position.fromArray(xyz);return bone;
    });
    data.bones.forEach(([,parent],i)=>{
      if(parent<0)return;
      const b=bones[i];bones[parent].add(b);
      b.position.sub(new E.Vector3().fromArray(data.bones[parent][2]));
    });
    // Bones stay in model coordinates. A separate world transform follows
    // the spherical terrain or the exercise station's local frame.
    bones[0].updateMatrixWorld(true);
    mesh.bindMode='detached';
    mesh.bind(new E.Skeleton(bones),new E.Matrix4());
    return {mesh,bones,face,walk:data.walk,spawn};
  }
}
