// The original title ships as nine individually modelled, tumbling letters.
// Use its E, N and R directly. The additional letterforms follow the square
// counters and straight strokes of the game's heading alphabet.
const alphabet = {
  P:['1111','1001','1001','1111','1000','1000'],
  O:['1111','1001','1001','1001','1001','1111'],
  T:['11111','00100','00100','00100','00100','00100'],
  I:['1','1','1','1','1','1'],
  D:['1111','1001','1001','1001','1001','1111'],
  A:['1111','1001','1001','1111','1001','1001'],
  L:['10','10','10','10','10','11'],
  Y:['1001','1001','1001','1111','0110','0110'],
  F:['1111','1000','1000','1110','1000','1000']
};
function sculpt(letter,BufferGeometry,Attribute) {
  const grid=alphabet[letter], rows=grid.length, cols=grid[0].length;
  const width={I:.99,L:2.55,T:4.02}[letter]||3.66, height=5.35;
  const p=[],normals=[],uv=[],ids=[],indices=[];
  function quad(corners,n,face){
    const first=p.length/3;
    for(const corner of corners){
      p.push(...corner);normals.push(...n);ids.push(face/12);
      uv.push((corner[0]+corner[2])*.23,corner[1]*.2);
    }
    indices.push(first,first+1,first+2,first,first+2,first+3);
  }
  const solid=(r,c)=>grid[r]?.[c]==='1';
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    if(!solid(r,c))continue;
    const x=(c/cols-.5)*width,X=((c+1)/cols-.5)*width;
    const Y=(.5-r/rows)*height,y=(.5-(r+1)/rows)*height;
    const z=-1.85,Z=1.85;
    quad([[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],[0,0,1],1);
    quad([[X,y,z],[x,y,z],[x,Y,z],[X,Y,z]],[0,0,-1],2);
    if(!solid(r,c-1))quad([[x,y,z],[x,y,Z],[x,Y,Z],[x,Y,z]],[-1,0,0],3);
    if(!solid(r,c+1))quad([[X,y,Z],[X,y,z],[X,Y,z],[X,Y,Z]],[1,0,0],4);
    if(!solid(r-1,c))quad([[x,Y,Z],[X,Y,Z],[X,Y,z],[x,Y,z]],[0,1,0],5);
    if(!solid(r+1,c))quad([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],[0,-1,0],6);
  }
  const g=new BufferGeometry();
  for(const [name,data,size] of [['position',p,3],['normal',normals,3],['uv',uv,2],['surfaceId',ids,1]])
    g.setAttribute(name,new Attribute(data,size));
  g.setIndex(indices);g.computeBoundingBox();return g;
}

export function planetLettering(original,BufferGeometry,Attribute){
  const letters={R:original[8],E:original[1],N:original[5]};
  const glyphs=[],positions=[],widths=[];
  let maxWidth=0;
  for(const [row,text] of ['PROTEIN','IN DAILY','LIFE'].entries()){
    const start=positions.length;
    let x=0;
    for(const ch of text){
      if(ch===' '){x+=1.72;continue;}
      const g=letters[ch]??(letters[ch]=sculpt(ch,BufferGeometry,Attribute));
      g.computeBoundingBox();
      const width=g.boundingBox.max.x-g.boundingBox.min.x;
      glyphs.push(g);widths.push(width);positions.push([x+width/2,(1-row)*6.55]);
      x+=width+.72;
    }
    const lineWidth=x-.72;maxWidth=Math.max(maxWidth,lineWidth);
    for(let j=start;j<positions.length;j++)positions[j][0]-=lineWidth/2;
  }
  return {glyphs,positions,widths,maxWidth};
}
