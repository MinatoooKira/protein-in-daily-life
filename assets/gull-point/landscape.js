import {parkPaths} from './park-paths.js';

const outline=[[-17.0,1.35],[-16.1,-.65],[-14.4,-2.58],[-11.95,-4.26],[-9.15,-4.52],
  [-6.14,-3.66],[-3.24,-2.95],[-.2,-3.10],[2.8,-3.43],[5.95,-3.86],[9.03,-3.56],
  [12.14,-2.95],[15.05,-1.59],[17.33,.34],[18.47,2.98],[18.92,5.94],[18.27,8.80],
  [16.65,10.91],[14.33,12.46],[11.48,13.68],[8.4,14.56],[5.58,14.72],[2.1,15.58],
  [-.65,15.82],[-3.95,15.19],[-7.13,14.14],[-10.63,13.4],[-13.36,12.36],[-15.77,10.55],
  [-17.47,8.25],[-18.02,5.21],[-17.67,3.17]];
const center=[.30,5.5];
const noise=n=>{const v=Math.sin(n*78.13+2.69)*43758.54;return v-Math.floor(v);};
export function shoreline(K,shore=outline,mid=center,elevation=()=>0){
  const outline=shore,center=mid;
  const reach=Math.max(...shore.map(([x,z])=>Math.hypot(x-mid[0],z-mid[1])));
  const rings=Math.max(8,Math.ceil(reach/1.4));
  const {root,point,surface}=K, top=[],idx=[],sides=outline.length;
  for(let ring=0;ring<=rings;ring++)for(const [x,z] of outline){
    const t=ring/rings;
    const u=center[0]+(x-center[0])*t,v=center[1]+(z-center[1])*t;
    top.push(point(u,v,elevation(u,v)-.015-.055*t**8).toArray());
  }
  for(let r=0;r<rings;r++)for(let j=0;j<sides;j++){
    const a=r*sides+j,b=r*sides+(j+1)%sides;idx.push(a,b+sides,a+sides,a,b,b+sides);
  }
  const ground=K.groundSurface(root,top,idx,'sage');
  const levels=[[-.067,1],[-.21,1.012],[-.69,1.025],[-1.05,1.085],[-1.43,1.12],[-2.0,1.16]];
  for(let r=0;r<levels.length-1;r++){
    for(let j=0;j<sides;j++){
      const vs=[];
      for(const [l,k] of [[r,j],[r+1,j],[r+1,(j+1)%sides],[r,(j+1)%sides]]){
        const [h,t]=levels[l],[x,z]=outline[k];
        const lift=elevation(x,z)*(1-l/(levels.length-1));
        vs.push(point(center[0]+t*(x-center[0]),center[1]+t*(z-center[1]),lift+h+(l>1?.12*(noise(k+l)-.5):0)).toArray());
      }
      const m=surface(root,vs,[0,3,1,3,2,1],['leaf','shade','stone','sand','stone'][r],true);
      m.userData.rock=r>=2;
    }
  }
  return ground.geometry;
}

// Project every cross-section onto the sphere so paths stay flush with the lawn.
export function ribbon(K,route,width,height,color,solid=false,edgeDepth=0){
  const pts=[],idx=[],steps=[];
  for(let i=1;i<route.length;i++){
    const [x,z,h=0]=route[i-1],[u,v,k=0]=route[i];
    const count=Math.ceil(Math.hypot(u-x,v-z)/.52);
    for(let j=0;j<count;j++){const t=j/count;steps.push([x+(u-x)*t,z+(v-z)*t,h+(k-h)*t]);}
  }
  steps.push(route.at(-1));
  steps.forEach(([x,z,h=0],i)=>{
    const a=steps[Math.max(0,i-1)],b=steps[Math.min(steps.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);
    for(const side of [-1,1])pts.push(K.point(x-dz/d*width*.5*side,z+dx/d*width*.5*side,height+h).toArray());
    const n=i*2;if(i)idx.push(n-2,n-1,n,n,n-1,n+1);
  });
  if(solid)K.groundSurface(K.root,pts,idx,color);else K.surface(K.root,pts,idx,color);
  if(edgeDepth){
    for(const side of [0,1]){
      const wall=[],tri=[];
      for(let i=side;i<pts.length;i+=2){
        const top=new K.E.Vector3().fromArray(pts[i]),bottom=top.clone().setLength(top.length()-edgeDepth);
        const j=wall.length;wall.push(top.toArray(),bottom.toArray());
        if(j)tri.push(...(side?[j-2,j,j-1,j-1,j,j+1]:[j-2,j-1,j,j-1,j+1,j]));
      }
      K.surface(K.root,wall,tri,'shade');
    }
  }
}
export function paths(K,gymApproach){
  parkPaths(K,gymApproach);
  const deck=[[1.3,-6.35,1.02],[1.3,-4.8,.60],[1.0,-3.5,.25],[.60,-2.46,.085]];
  ribbon(K,deck,1.80,.011,'shade',true);
  // Cut the planks on the grade itself, including their four corner heights.
  for(let i=1;i<deck.length;i++){
    const a=deck[i-1],b=deck[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.24);
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
    for(let j=0;j<n;j++){
      const vs=[];
      for(const t of [(j+.038)/n,(j+.955)/n])for(const side of [-.86,.86]){
        vs.push(K.point(a[0]+t*dx-dz/l*side,a[1]+t*dz+dx/l*side,a[2]+t*(b[2]-a[2])+.065).toArray());
      }
      K.surface(K.root,vs,[0,1,2,2,1,3],j%6===0?'stone':'cedar',true);
    }
  }
  for(const side of [-1,1]){
    const pts=[];
    for(const [x,z,h] of deck){
      const xx=x+side*.92,m=K.frame(xx,z,0,h);K.cylinder(m,[0,-.25,0],[0,.70,0],.057,.057,'iron',8,true);
      K.cylinder(m,[0,.50,0],[0,.64,0],.061,.061,'ivory',8);pts.push(K.point(xx,z,h+.60).toArray());
    }
    for(let i=1;i<pts.length;i++)K.cylinder(K.root,pts[i-1],pts[i],.035,.035,'cedar',8);
  }
}
export function shrub(K,p,x,y,z,w,h,paint,seed){
  const pts=[],idx=[],n=11;
  for(let band=0;band<4;band++)for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n+.12*band;
    const r=[.42,1,.81,.29][band]*(.87+noise(seed+j*1.65+band*2)*.24);
    pts.push([x+Math.cos(a)*w*r,y+h*([0,.27,.75,1][band]+(noise(seed+j)-.5)*.10),z+Math.sin(a)*w*.78*r]);
  }
  for(let k=0;k<3;k++)for(let j=0;j<n;j++){const a=k*n+j,b=k*n+(j+1)%n;idx.push(a,b+n,b,a,a+n,b+n);}
  for(let j=1;j<n-1;j++)idx.push(3*n,3*n+j+1,3*n+j);
  K.surface(p,pts,idx,paint);
}
export function pine(K,x,z,height,seed,elevation=0){
  const p=K.frame(x,z,seed,elevation),s=height/3.6;
  const scaled=a=>a.map(c=>c*s);
  const branch=(a,b,r,t)=>K.cylinder(p,scaled(a),scaled(b),r*s,t*s,'shade',7,r>.14);
  branch([0,-.22,0],[.11,1.42,-.1],.20,.135);branch([.11,1.42,-.1],[-.36,2.62,0],.135,.077);
  for(const [j,a] of [[0,[-.37,2.72,0]],[1,[.85,2.16,-.34]],[2,[-.92,2.02,.48]],[3,[.19,2.28,.85]]]){
    branch([-.04,1.5,0],a,.085,.046);
    p.updateWorldMatrix(true,false);
    const crown=p.localToWorld(new K.E.Vector3(a[0]*s,(a[1]+.26)*s,a[2]*s));
    K.crowns.push({crown,radius:(j===0?1.22:.90)*s,yaw:seed+j});
  }
}
export function furnishings(K){
  [[-15.60,6.4,3.9,1],[-14.89,8.4,3.1,2],[-11.97,11.15,3.4,3],[-7.40,12.26,3.0,7],
    [9.62,12.63,2.85,4],[17.34,6.88,2.42,5],[-14.18,-.66,2.7,6],[13.42,-.77,2.65,8],
    [3.07,5.84,2.89,9],[-5.20,7.90,2.42,10]].forEach(a=>pine(K,...a));
  for(let i=0;i<65;i++){
    const j=i%outline.length,a=outline[j],b=outline[(j+1)%outline.length],t=noise(i+6);
    const x=(a[0]+(b[0]-a[0])*t)*.94,z=center[1]+(a[1]+(b[1]-a[1])*t-center[1])*.94;
    if(z< -2 && x>-.5 && x<2.65)continue;
    const p=K.frame(x,z,i);shrub(K,p,0,-.08,0,.19+noise(i+71)*.28,.18+noise(i+4)*.31,i%3?'leaf':'sage',i*3);
    if(i%3===0)for(let k=0;k<3;k++){const a=k*2.2;K.cylinder(p,[.1*Math.cos(a),.15,.1*Math.sin(a)],[.13*Math.cos(a),.29,.13*Math.sin(a)],.046,.068,'honey',5);}
  }
  for(const [x,z,heading] of [[-10.9,10.38,-.41],[.98,14.12,.04],[13.18,11.32,-.24]]){
    const p=K.frame(x,z,heading,.06);
    for(const xx of [-.62,.62]){K.box(p,[xx,.21,0],[.095,.43,.51],'iron',true);K.timber(p,[xx,.36,.20],[xx,.81,.31],.056,.06,'iron');}
    for(const zz of [-.18,0,.18])K.box(p,[0,.43,zz],[1.62,.08,.15],'cedar',true);
    for(const y of [.64,.82])K.box(p,[0,y,.27],[1.62,.14,.062],'cedar');
  }
  const entry=K.frame(-2.72,-1.93,-.24);entry.scale.setScalar(.83);
  for(const x of [-.94,.94]){K.box(entry,[x,.97,0],[.145,2.0,.17],'marine',true);K.box(entry,[x,.10,0],[.25,.21,.29],'stone');}
  K.sign(entry,[0,1.72,-.095],2.44,.68,'club');
  K.sign(entry,[0,1.10,-.09],1.89,.36,'route');
  return entry.localToWorld(new K.E.Vector3(0,1.72,-.095));
}

export function rocks(K){
  for(const [k,[x,z,w,h,angle]] of [[-16.73,-.92,1.58,.67,.1],[-18.67,3.37,1.65,.78,.66],[-18.0,8.45,1.73,.59,1.4],
    [-14.01,12.88,1.51,.73,2],[-9.93,14.25,1.74,.82,.7],[-5.07,15.75,1.47,.64,1.12],
    [-.05,16.73,1.27,.53,2.3],[6.03,15.61,1.59,.85,1.6],[12.24,14.14,1.71,.68,.71],
    [16.57,11.74,1.43,.61,.38],[19.56,7.04,1.53,.82,1.5],[19.36,2.49,1.39,.53,.92],
    [16.65,-1.24,1.35,.57,1.12],[11.74,-3.55,1.35,.54,1.2],[5.84,-4.43,1.27,.41,2.02],
    [-7.78,-4.70,1.41,.60,.25]].entries()){
    const p=K.frame(x,z,angle,-1.19),pts=[],idx=[],n=8;
    for(let b=0;b<3;b++)for(let j=0;j<n;j++){
      const a=j*Math.PI*2/n,r=(.81+.28*noise(j+k*9))*[1,.91,.58][b];
      pts.push([Math.cos(a)*w*r+.09*b,[-.30,.16,h][b]+.11*noise(j+k),Math.sin(a)*w*.71*r]);
    }
    for(let r=0;r<2;r++)for(let j=0;j<n;j++){const a=r*n+j,b=r*n+(j+1)%n;idx.push(a,b+n,b,a,a+n,b+n);}
    for(let j=1;j<n-1;j++)idx.push(2*n,2*n+j+1,2*n+j);
    const m=K.surface(p,pts,idx,'stone',true);m.userData.rock=true;
  }
}
