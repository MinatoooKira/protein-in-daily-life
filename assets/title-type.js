// The face of each letter is cut from a 100-unit-high blank. Keep the angled
// ends and the changes in stroke width, including where the bowl joins the R.
const cuts={
  P:[72,'1 0 0 98 37 101 55 99 68 90 72 76 70 53 60 41 45 37 25 36 26 1',
        '24 79 25 56 40 56 47 61 48 73 43 79'],
  R:[75,'0 1 1 99 41 100 59 97 70 85 71 65 67 52 54 43 75 4 48 -1 31 37 25 37 25 0',
        '25 79 25 57 41 58 47 63 47 74 42 79'],
  O:[79,'1 26 1 69 5 86 17 97 36 102 55 100 70 92 77 78 79 35 76 17 64 4 47 -1 22 0 9 9',
        '26 72 26 30 31 22 43 20 52 27 53 67 50 77 42 81 32 80'],
  T:[70,'24 0 22 77 0 77 1 100 70 99 69 76 48 77 49 1'],
  E:[62,'0 0 1 99 61 101 62 79 25 78 25 61 54 62 54 42 25 41 25 21 62 23 62 1'],
  I:[27,'1 0 0 99 26 100 27 1'],
  N:[78,'0 0 1 99 24 100 54 46 53 100 76 101 78 2 55 -1 24 55 24 1'],
  D:[76,'1 0 0 100 40 100 58 96 71 84 75 65 74 30 69 15 56 4 40 0',
        '24 79 25 21 38 21 48 27 50 39 49 68 43 77 36 79'],
  A:[84,'0 1 24 99 57 101 84 2 57 -1 53 18 28 18 24 0',
        '40 76 31 38 49 38'],
  L:[60,'0 0 1 100 26 101 25 23 59 24 60 2'],
  Y:[80,'27 0 28 37 0 97 27 101 41 63 55 101 80 98 53 38 52 1'],
  F:[61,'1 0 0 100 60 101 61 79 25 78 25 59 56 60 55 38 25 37 26 2'],
  i:[22,'0 0 2 62 22 63 20 1',null,'2 76 1 91 8 97 19 96 24 89 21 75 8 73'],
  n:[57,'0 0 1 62 19 63 19 56 31 64 44 64 54 57 57 45 56 1 36 0 36 41 32 46 26 45 20 40 20 1']
};

// Short, slightly different radii on the outside corners soften the saw cuts.
// Offset before rounding, so the narrow counters keep a constant lip width.
function section(E,points,inset){
  const count=points.length,loop=[];
  points.forEach((v,i)=>{
    const a=points[(i+count-1)%count],b=points[(i+1)%count];
    const incoming=v.clone().sub(a).normalize(),outgoing=b.clone().sub(v).normalize();
    const cos=incoming.dot(outgoing);
    const m=inset/Math.max(.36,1+cos);
    const p=new E.Vector2(v.x+m*(incoming.y+outgoing.y),v.y-m*(incoming.x+outgoing.x));
    if(cos>.84){loop.push(p);return;}
    const r=Math.min(5.1+1.1*Math.sin(i*12.1),a.distanceTo(v)*.23,b.distanceTo(v)*.23);
    const outer=incoming.cross(outgoing)<0;
    const trim=Math.max(1,r+(outer?-1:1)*.84*inset);
    for(const t of [0,.5,1]){
      loop.push(p.clone().addScaledVector(incoming,-trim*(1-t)**2).addScaledVector(outgoing,trim*t*t));
    }
  });
  return loop;
}

function cutLetter(E,letter){
  const [width,edge,counter,dot]=cuts[letter];
  const positions=[],faces=[];
  function ring(text,hole=false){
    const digits=text.split(' ').map(Number),points=[];
    for(let i=0;i<digits.length;i+=2)points.push(new E.Vector2(digits[i]-width/2,digits[i+1]-50));
    if(E.ShapeUtils.isClockWise(points)===hole)points.reverse();
    return points;
  }
  function triangle(a,b,c,face){
    for(const v of [a,b,c]){positions.push(...v);faces.push(face);}
  }
  function extrude(contour,hole){
    const rings=[ring(contour)];
    if(hole)rings.push(ring(hole,true));
    const layers=[
      // Inset, depth and material. A double chamfer catches the key light.
      [2.28,  0,1],[.55,-.84,.85],[0,-2.36,.70],
      [0,-5.7,.45],[.30,-6.2,.25],[.64,-23,.1],[2.12,-25,0]
    ];
    let prev;
    for(const [inset,z,face] of layers){
      const paths=rings.map(points=>section(E,points,inset));
      const profile=paths.map(path=>path.map(p=>[p.x+z*.135,p.y+z*.168,z]));
      if(face===1||face===0){
        const flat=profile.flat();
        for(const [a,b,c] of E.ShapeUtils.triangulateShape(paths[0],paths.slice(1))){
          if(face)triangle(flat[a],flat[b],flat[c],1);
          else triangle(flat[c],flat[b],flat[a],0);
        }
      }
      if(prev){
        profile.forEach((loop,l)=>{
          loop.forEach((p,i)=>{
            const j=(i+1)%loop.length;
            triangle(prev[l][i],prev[l][j],p,face);
            triangle(prev[l][j],loop[j],p,face);
          });
        });
      }
      prev=profile;
    }
  }
  extrude(edge,counter);
  if(dot)extrude(dot);
  const g=new E.BufferGeometry();
  g.setAttribute('position',new E.Float32BufferAttribute(positions,3));
  g.setAttribute('face',new E.Float32BufferAttribute(faces,1));
  g.computeVertexNormals();
  return g;
}

export function lettering(E,material){
  const group=new E.Group(),forms=new Map();
  function line(text,width,y,tracking,tilt){
    let x=0;
    const run=[];
    for(const c of text){
      if(c===' '){x+=23;continue;}
      x+=({Y:-14,A:-3,n:3,I:2,N:4})[c]??0;
      const span=cuts[c][0];
      if(!forms.has(c))forms.set(c,cutLetter(E,c));
      const letter=new E.Mesh(forms.get(c),material);
      letter.castShadow=true;
      group.add(letter);
      run.push({letter,x:x+span/2});
      x+=span+tracking;
    }
    const size=x-tracking,scale=width/size;
    run.forEach(({letter,x},i)=>{
      const u=x/size-.5;
      const jog=[0,2,0,-1,1,-1,2,-1,1,0,1][i];
      const top=y>0;
      const h=y+scale*jog+(top?1.08:1.04)-(top?10.4:7.7)*u*u;
      const angle=(tilt[i]??0)*Math.PI/180-u*(top?.21:.152);
      letter.scale.setScalar(scale);
      letter.position.set(u*width,h,1.3-7*u*u);
      letter.rotation.set(-.128,.18*u-.065,angle);
      letter.userData={u,top,scale,home:letter.position.clone(),angle,hover:0,velocity:0};
    });
  }
  line('PROTEIN',61,5.25,12,[2,-2.7,1.5,-1,-1,2,-2.3]);
  line('in DAILY LIFE',55.6,-7.12,12,[-9,-8,1.5,-2,1,-1,-2,2,-2,1,-1]);
  return group;
}
