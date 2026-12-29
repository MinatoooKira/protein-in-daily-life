function fixture(K,parent,x,y,z,yaw=0){
  const group=new K.E.Group();
  group.position.set(x,y,z);group.rotation.y=yaw;parent.add(group);
  return group;
}

function native(K,parent,geometry,x,y,z,yaw=0,solid=true){
  const mesh=K.part(parent,geometry,'ivory',solid);
  mesh.userData.nativeAtlas=true;mesh.position.set(x,y,z);mesh.rotation.y=yaw;
  return mesh;
}

// A folded sheet of coachwork with a real opening around the rear tyre.
function wheelSkirt(K,truck,z){
  const axle=2.06,r=.49,outline=[[-1.68,.31],[axle-r,.31]];
  for(let i=0;i<=8;i++){
    const angle=Math.PI*(1-i/8);
    outline.push([axle+r*Math.cos(angle),.42+r*Math.sin(angle)]);
  }
  outline.push([axle+r,.31],[2.95,.31],[2.95,1.02],[-1.68,1.02]);
  const panel=fixture(K,truck,0,0,z);
  panel.rotation.x=Math.sign(z)*Math.PI/2;
  K.plate(panel,outline.map(([x,y])=>[x,-Math.sign(z)*y]),.038,-.038,'coral','red',true);
  for(let i=0;i<8;i++){
    const angle=Math.PI*i/8,next=Math.PI*(i+1)/8;
    const trim=a=>[axle+(r+.018)*Math.cos(a),.42+(r+.018)*Math.sin(a),z+Math.sign(z)*.046];
    K.cylinder(truck,trim(angle),trim(next),.027,.027,'ivory',6);
  }
}

function wheel(K,truck,x,z){
  const side=Math.sign(z),axial=(from,to,r0,r1,paint,n=12)=>
    K.cylinder(truck,[x,.42,z+from*side],[x,.42,z+to*side],r0,r1,paint,n);
  axial(-.115,.083,.39,.42,'black');
  axial(.083,.13,.42,.368,'black');axial(.13,.141,.249,.249,'ivory');
  axial(.142,.159,.195,.188,'steel');axial(.159,.177,.098,.084,'iron',8);
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5,px=x+.139*Math.cos(a),py=.42+.139*Math.sin(a);
    K.cylinder(truck,[px,py,z+side*.159],[px,py,z+side*.172],.021,.020,'tin',6);
  }
}

// An enamel egg with an uneven white, a toasted edge and a domed yolk.
// Model it face-up, then mount it on the vertical panels of the truck.
function eggEmblem(K,truck,x,y,z,size){
  const egg=fixture(K,truck,x,y,z);
  egg.rotation.x=Math.PI/2;egg.scale.setScalar(size);
  const white=[[-1,.02],[-.94,-.29],[-.70,-.53],[-.38,-.57],[-.09,-.69],[.28,-.78],
    [.61,-.73],[.83,-.54],[.93,-.24],[.89,.11],[.73,.32],[.61,.55],[.32,.67],
    [.02,.61],[-.27,.70],[-.58,.65],[-.83,.46],[-.98,.27]];
  K.plate(egg,white,.070,0,'ivory','cedar');
  const dome=K.part(egg,new K.E.SphereGeometry(1,12,4,0,Math.PI*2,0,Math.PI/2),'honey');
  dome.position.set(.13,.070,-.075);dome.scale.set(.38,.18,.37);
}

function coachwork(K,truck,cab){
  const front=native(K,truck,cab,-2.52,.30,0);
  front.scale.setScalar(1.36);
  // Refit lenses behind the openings in the native headlight surrounds.
  for(const z of [-.269,.505]){
    const pos=[-3.353,1.134,z*1.36];
    K.cylinder(truck,pos,[pos[0]-.049,pos[1],pos[2]],.119,.104,'ivory',9);
  }
  K.box(truck,[-.21,.43,0],[5.67,.18,1.58],'iron',true);
  K.slab(truck,.61,0,4.69,2.12,.56,.44,'shade','iron',.09,true);
  // Keep the central aisle clear between the wheel wells.
  for(const z of [-1.03,1.03]){
    wheelSkirt(K,truck,z);
    for(const x of [-2.50,2.06])wheel(K,truck,x,z*.91);
    const outside=z+Math.sign(z)*.048;
    K.box(truck,[.63,.948,outside],[4.59,.067,.015],'marine');
    K.box(truck,[.63,.893,outside],[4.59,.024,.014],'ivory');
    for(const x of [-1.48,-1.33,-1.18,-1.03]){
      const louver=K.box(truck,[x,.598,outside],[.046,.20,.021],'red');
      louver.rotation.z=-.15;
    }
    for(const x of [-.78,1.36,2.75])for(const y of [.42,.83])
      K.cylinder(truck,[x,y,outside],[x,y,outside+.012*Math.sign(z)],.019,.019,'tin',7);
  }
  for(const x of [-1.63,2.90]){
    K.box(truck,[x,1.53,0],[.11,1.95,2.08],'ivory',true);
    for(const z of [-1.04,1.04])K.box(truck,[x,1.75,z],[.084,1.50,.077],'peach');
  }
  K.box(truck,[.63,1.70,-1.034],[4.57,1.51,.09],'ivory',true);
  K.box(truck,[.62,1.004,1.041],[4.56,.10,.080],'ivory',true);
  for(const [x,w] of [[-1.48,.25],[2.61,.54]])K.box(truck,[x,1.71,1.026],[w,1.46,.10],'ivory',true);
  K.box(truck,[.61,2.38,1.026],[4.57,.20,.10],'ivory',true);
  K.slab(truck,.62,0,4.76,2.26,2.51,2.425,'coral','red',.15,true);
  K.slab(truck,.62,0,4.68,2.20,2.57,2.51,'ivory','peach',.18);
  // Roof extractor with downward-facing louvres and a separate rain cap.
  K.slab(truck,1.96,-.36,.70,.56,2.76,2.57,'steel','tin',.05);
  for(let i=0;i<4;i++)K.box(truck,[1.74+i*.145,2.67,-.069],[.077,.063,.018],'iron');
  K.slab(truck,1.96,-.36,.81,.67,2.80,2.755,'tin','steel',.065);
  for(const x of [-1.37,2.34]){
    K.timber(truck,[x,1.67,1.077],[x,2.25,1.74],.029,.029,'steel');
    K.box(truck,[x,2.31,1.073],[.15,.056,.08],'iron');
  }
  const hatch=fixture(K,truck,.485,2.32,1.063);
  hatch.rotation.x=-.055;
  const w=3.88/11;
  for(let i=0;i<11;i++){
    const x=-1.94+w*(i+.5),color=i%2?'ivory':'red';
    K.box(hatch,[x,0,.435],[w,.062,.87],color);
    // Small scallops along the outer edge of the canvas cover.
    const hem=fixture(K,hatch,x,-.021,.863);
    hem.rotation.x=Math.PI/2;
    K.plate(hem,[[-w/2,0],[-w/2,.06],[-w*.26,.105],[w*.26,.105],[w/2,.06],[w/2,0]],.017,-.017,color,color);
  }
  K.box(truck,[.49,1.064,1.25],[3.84,.09,.49],'cedar',true);
  K.box(truck,[.49,1.096,1.255],[3.89,.042,.51],'ivory');
  for(const x of [-1.12,2.05])K.timber(truck,[x,.77,1.08],[x,1.025,1.43],.046,.046,'steel');
  for(const x of [-.35,1.47])K.box(truck,[x,2.67,.674],[.09,.34,.075],'iron');
  K.sign(truck,[.56,2.92,.78],2.56,.62,'eggStop',Math.PI);
  eggEmblem(K,truck,-.47,2.94,.794,.47);

  // Short tapered coach stripes frame a smaller egg below the serving sill.
  for(const direction of [-1,1]){
    const stripe=fixture(K,truck,.29,.62,1.078);
    stripe.rotation.x=Math.PI/2;
    for(const [height,length] of [[-.055,.78],[.035,.60]]){
      K.plate(stripe,[[direction*.23,height],[direction*length,height+.008],
        [direction*(length-.10),height+.030],[direction*.23,height+.040]],.006,0,'ivory','ivory');
    }
  }
  eggEmblem(K,truck,.29,.62,1.081,.215);
  K.box(truck,[3.01,.40,0],[.19,.13,2.19],'steel',true);
  for(const z of [-.88,.88]){
    K.box(truck,[2.973,.76,z],[.048,.20,.127],'red');
    K.box(truck,[3.003,.79,z],[.017,.082,.088],'honey');
  }
  // Rear service doors, gasket, grab handles and small hinge plates.
  for(const z of [-.46,.46]){
    K.box(truck,[2.97,1.67,z],[.038,1.48,.87],'sand');
    K.box(truck,[2.994,1.67,z],[.022,1.39,.79],'ivory');
    K.box(truck,[3.018,1.51,.13*Math.sign(z)],[.035,.16,.038],'steel');
    for(const y of [1.16,2.15])K.box(truck,[3.013,y,.83*Math.sign(z)],[.035,.05,.16],'steel');
  }
}

function fryingPan(K,p){
  // Profile revolved through twelve equal sectors. The outer lip, bevel,
  // sloping inner wall and cooking surface all remain visible from above.
  const profile=[[.191,.00],[.248,.024],[.302,.093],[.307,.102],[.288,.105],[.239,.043],[.190,.026]];
  for(let j=0;j<profile.length-1;j++){
    const vertices=[],faces=[];
    for(let i=0;i<12;i++){
      const k=vertices.length;
      for(const [a,b] of [[i,j],[i,j+1],[i+1,j+1],[i+1,j]]){
        const [radius,y]=profile[b],angle=a*Math.PI/6;
        vertices.push([radius*Math.cos(angle),y,radius*Math.sin(angle)]);
      }
      faces.push(k,k+1,k+2,k,k+2,k+3);
    }
    K.surface(p,vertices,faces,j===3?'tin':j>3?'iron':'black');
  }
  K.plate(p,K.circle(0,0,.192,12),.026,.0,'iron','black');
  K.timber(p,[.242,.061,-.06],[.409,.097,-.111],.066,.040,'steel');
  K.timber(p,[.389,.095,-.104],[.659,.122,-.186],.084,.056,'black');
}

function crockery(K,p,x,y,z,n){
  for(let i=0;i<n;i++)K.cylinder(p,[x,y+i*.021,z],[x,y+i*.021+.022,z],.101,.115,'ivory',10);
}

function choppingBlock(K,truck){
  // The rear corners extend under the full wipe. A shallow recess in the
  // back edge clears the apron as the chef leans across the counter.
  const rim=[[.19,.88],[.24,.83],[.33,.83],[.42,.87],[.53,.919],[.66,.969],[.76,.992],
    [.93,.994],[1.05,.967],[1.18,.921],[1.32,.86],[1.51,.825],[1.58,.825],[1.63,.875],
    [1.63,1.40],[1.585,1.445],[.235,1.445],[.19,1.40]];
  // The base sits flat. The slight fall across the worn top matches the
  // downward sweep of the native animation.
  const top=rim.map(([x,z])=>[x,1.1814-.010*(x-.95)-.040*(z-1.21),z]);
  const cap=K.E.ShapeUtils.triangulateShape(rim.map(([x,z])=>new K.E.Vector2(x,z)),[]).flatMap(([a,b,c])=>[a,c,b]);
  const sides=[],edges=[];
  for(let i=0;i<rim.length;i++){
    const a=top[i],b=top[(i+1)%rim.length],j=sides.length;
    sides.push([a[0],1.141,a[2]],a,b,[b[0],1.141,b[2]]);
    edges.push(j,j+1,j+2,j,j+2,j+3);
  }
  K.surface(truck,sides,edges,'cedar',true);K.surface(truck,top,cap,'rope',true);
  const underside=rim.map(([x,z])=>[x,1.141,z]);
  K.surface(truck,underside,[...cap].reverse(),'cedar',true);
}

function galley(K,truck,market){
  const hob=fixture(K,truck,-.43,1.119,1.125);
  hob.scale.set(.88,.92,.91);
  K.slab(hob,0,0,.92,.56,.095,0,'steel','iron',.047);
  K.slab(hob,0,0,.81,.485,.106,.095,'ink','steel',.037);
  K.cylinder(hob,[0,.105,0],[0,.136,0],.167,.153,'black',10);
  for(const yaw of [0,Math.PI/2]){
    const grate=fixture(K,hob,0,.134,0,yaw);
    K.box(grate,[0,0,0],[.50,.032,.033],'iron');
  }
  for(const x of [-.29,.30]){
    K.cylinder(hob,[x,.044,.276],[x,.044,.309],.042,.038,'black',8);
    K.box(hob,[x,.054,.312],[.010,.023,.005],'ivory');
  }
  const skillet=fixture(K,hob,0,.152,0);
  skillet.scale.setScalar(.88);fryingPan(K,skillet);
  const eggs=fixture(K,truck,-1.00,1.118,1.25,.10);
  eggs.scale.setScalar(.86);
  K.slab(eggs,0,0,.39,.258,.042,.006,'sand','shade',.029);
  const eggGeometry=new K.E.SphereGeometry(1,9,7);
  let stockEgg;
  for(const x of [-.119,0,.119])for(const z of [-.063,.063]){
    K.cylinder(eggs,[x,.023,z],[x,.052,z],.049,.059,'stone',7);
    const egg=K.part(eggs,eggGeometry,z<0?'peach':'ivory');egg.position.set(x,.082,z);
    egg.scale.set(.046,.063,.046);egg.rotation.z=x*.9;
    if(x>0&&z>0)stockEgg=egg;
  }
  // The cold worktop runs across the back, below the keeper's shoulders.
  K.box(truck,[.63,.839,-.710],[4.19,.55,.56],'marine');
  K.slab(truck,.63,-.710,4.27,.62,1.162,1.107,'ivory','steel',.04);
  for(const x of [-.87,.12,1.11,2.10]){
    K.box(truck,[x,.849,-.410],[.92,.43,.025],'mint');
    K.box(truck,[x,1.01,-.387],[.18,.022,.027],'steel');
  }
  K.box(truck,[.58,1.71,-.813],[3.72,.044,.32],'cedar');
  for(const x of [-.84,1.93])K.timber(truck,[x,1.49,-.966],[x,1.69,-.696],.025,.028,'steel');
  for(const [i,x] of [-.72,-.49,-.26,.02].entries()){
    K.cylinder(truck,[x,1.736,-.80],[x,1.885,-.80],.065,.078,i%2?'ivory':'teal',10);
    K.cylinder(truck,[x,1.885,-.80],[x,1.89,-.80],.059,.059,'ink',10);
  }
  for(const [i,x] of [1.29,1.51,1.73].entries()){
    K.cylinder(truck,[x,1.735,-.80],[x,1.93,-.8],.080,.079,['peach','ivory','honey'][i],8);
    K.cylinder(truck,[x,1.931,-.8],[x,1.957,-.8],.081,.081,'steel',8);
  }
  K.sign(truck,[-.37,2.085,-.90],1.14,.30,'eggTiles',Math.PI);
  const kettle=fixture(K,truck,-.87,1.163,-.67);
  K.cylinder(kettle,[0,0,0],[0,.22,0],.14,.127,'teal',10);
  K.cylinder(kettle,[0,.22,0],[0,.25,0],.135,.077,'ivory',10);
  K.cylinder(kettle,[0,.24,0],[0,.28,0],.034,.033,'black',8);
  K.cylinder(kettle,[-.10,.09,0],[-.21,.195,0],.062,.031,'teal',8);
  for(const z of [-.09,.09])K.timber(kettle,[.104,.18,z],[.13,.33,z],.029,.029,'black');
  K.timber(kettle,[.13,.33,-.09],[.13,.33,.09],.035,.035,'black');
  // Rest the board on the serving ledge, clear of the apron at full reach.
  const prep=fixture(K,truck,.91,1.117,1.25);
  K.box(prep,[0,.008,0],[1.13,.016,.37],'marine');
  K.slab(prep,.04,-.003,1.38,.516,.024,.016,'ivory','tin',.041);
  choppingBlock(K,truck);
  crockery(K,truck,1.98,1.118,1.20,5);
  const cup=fixture(K,truck,1.71,1.118,1.14);
  native(K,cup,market.pot,0,0,0,0,false).scale.set(.49,.59,.34);
  for(const [x,z,h] of [[-.037,.012,.34],[.034,-.014,.28]]){
    K.timber(cup,[0,.05,0],[x,h,z],.016,.016,'cedar');
    const blade=K.box(cup,[x,h+.037,z],[.060,.085,.015],'tin');blade.rotation.z=.13;
  }
  skillet.updateWorldMatrix(true,false);
  return {panFloor:skillet.localToWorld(new K.E.Vector3(0,.028,0)),stockEgg};
}

function bench(K,set,x,z,width,yaw){
  const seat=fixture(K,set,x,0,z,yaw);
  for(const dx of [-width*.37,width*.37]){
    K.box(seat,[dx,.206,0],[.071,.412,.31],'marine',true);
    K.timber(seat,[dx,.34,-.14],[dx,.70,-.21],.043,.047,'marine');
  }
  for(const dz of [-.096,.064])K.box(seat,[0,.417,dz],[width,.070,.144],'cedar',true);
  const slat=K.box(seat,[0,.647,-.185],[width,.141,.043],'cedar');
  slat.rotation.x=-.13;
}

function parasol(K,set){
  // Eight sewn panels share the same centre and dropped eaves.
  const x=.20,z=.14;
  K.cylinder(set,[x,.77,z],[x,2.03,z],.026,.023,'cedar',8);
  for(let i=0;i<8;i++){
    const a=Math.PI*i/4,b=Math.PI*(i+1)/4;
    const edge=(r,y,t)=>[x+r*Math.cos(t),y,z+r*Math.sin(t)];
    const v=[[x,2.16,z],edge(.40,2.055,a),edge(.40,2.055,b),edge(1.10,1.79,a),edge(1.10,1.79,b),
      edge(1.10,1.726,a),edge(1.10,1.726,b)];
    const canvas=i%2?'ivory':'white';
    K.surface(set,v,[0,2,1],'honey');
    K.surface(set,v,[1,2,3,3,2,4],canvas);
    K.surface(set,v,[3,4,5,5,4,6],'marine');
    K.surface(set,v.slice(0,5),[0,1,2,1,3,2,3,4,2],canvas);
    K.timber(set,[x,1.94,z],edge(1.086,1.78,a),.015,.021,'shade');
  }
  K.cylinder(set,[x,2.157,z],[x,2.19,z],.044,.027,'cedar',7);
}

function boiledEgg(K,set,x,z){
  const place=fixture(K,set,x,.785,z);
  K.cylinder(place,[0,0,0],[0,.018,0],.118,.135,'ivory',12);
  K.cylinder(place,[0,.018,0],[0,.033,0],.052,.048,'marine',10);
  K.cylinder(place,[0,.033,0],[0,.103,0],.028,.066,'teal',10);
  // A lengthwise half rests in the cup with its oval cut face toward the diner.
  const half=fixture(K,place,0,.147,0);
  half.rotation.x=.82;
  const sections=14,curve=new K.E.SphereGeometry(1,sections,6,0,Math.PI*2,Math.PI/2,Math.PI/2);
  const skin=K.part(half,curve,'ivory');skin.scale.set(.061,.061,.091);
  const rim=K.circle(0,0,1,sections).map(([u,v])=>[u*.061,v*.091]);
  K.plate(half,rim,.0005,0,'ivory','ivory');
  K.cylinder(half,[0,.0005,-.011],[0,.002,-.011],.040,.040,'honey',12);
  const spoon=fixture(K,place,.170,.010,.025,-.31);
  K.timber(spoon,[0,0,-.035],[0,.002,.098],.012,.008,'steel');
  const bowl=K.part(spoon,new K.E.SphereGeometry(1,9,5),'tin');
  bowl.position.set(0,.001,-.051);bowl.scale.set(.025,.007,.037);
}

function patioTables(K,terrace,{table,stool,pot,herbs}){
  const place=(x,z,yaw)=>fixture(K,terrace,x,.006,z,yaw);
  // Leave the arrival lane and the entire strip in front of the hotplate open.
  const sets=[place(-4.16,.87,Math.PI*.46),place(3.85,.55,-Math.PI*.43),place(1.55,2.41,.055)];
  for(const [i,set] of sets.entries()){
    const top=native(K,set,table,0,0,0);top.scale.y=.88;
    for(const [j,dx] of [-.47,.45].entries()){
      native(K,set,stool,dx,0,.77+(j%2)*.055,.18+i*.7+j*.45);
    }
    if(i===1){
      for(const dx of [-.48,.48])native(K,set,stool,dx,0,-.76,dx*1.2);
    }else bench(K,set,0,-.75,1.53,0);
    crockery(K,set,-.58,.785,-.17,1);
    K.cylinder(set,[-.64,.806,-.16],[-.64,.90,-.16],.038,.047,i%2?'peach':'ivory',8);
    if(i===1)parasol(K,set);
    else boiledEgg(K,set,-.12,.17);
  }
  for(const [x,z,scale,yaw] of [[-4.85,2.34,1.37,1.1],[4.43,-2.24,1.53,-.6],[2.20,2.36,.48,.25]]){
    const herbPot=fixture(K,terrace,x,scale<1?.790:.006,z,yaw);
    herbPot.scale.setScalar(scale);
    native(K,herbPot,pot,0,0,0,0,scale>=1);
    native(K,herbPot,herbs,0,0,0,0,false);
  }
  // A backrest faces the water at the quiet end of the jetty.
  bench(K,terrace,-4.80,-1.28,1.55,Math.PI*.54);
}

function pierSteps(K,pier,left,right,deckEdge){
  const count=4,depth=.32;
  // The lawn at the foot is .90 below the deck on the left and .71 on the
  // right. Spread that crossfall over the five rises to meet the hillside.
  const edge=(z,level,drop=0)=>[
    [left,-.90*level/(count+1)-drop,z],[right,-.71*level/(count+1)-drop,z]
  ];
  const quad=(a,b,c,d,paint)=>K.surface(pier,[a,b,c,d],[0,1,2,0,2,3],paint,true);
  for(let i=1;i<=count;i++){
    const back=deckEdge+(i-1)*depth,front=deckEdge+i*depth;
    const [backL,backR]=edge(back,i),[frontL,frontR]=edge(front,i);
    const [lowL,lowR]=edge(front,i+1,i===count?.08:0);
    quad(backL,frontL,frontR,backR,'sand');
    quad(frontL,lowL,lowR,frontR,'shade');
    // Close only the outside cheeks. Their lower edges sit under the grass.
    const [baseBackL,baseBackR]=edge(back,count+1,.08);
    const [baseFrontL,baseFrontR]=edge(front,count+1,.08);
    quad(backL,baseBackL,baseFrontL,frontL,'shade');
    quad(frontR,baseFrontR,baseBackR,backR,'shade');
  }
}

function breakfastPier(K){
  const pier=K.frame(4.25,-22,-.10,1.17);
  const outline=[[-4.84,-3.5],[4.64,-3.5],[5.18,-2.96],[5.18,2.89],[4.60,3.47],
    [-4.57,3.47],[-5.25,2.79],[-5.25,-3.09]];
  K.plate(pier,outline,-.013,-.255,'sand','shade',true);
  // Run the deck boards across the jetty, cut to the same bevels as the fascia.
  const step=.305;
  for(let left=-5.25;left<5.18;left+=step){
    const end=Math.min(left+step-.012,5.18);
    if(end<=left)continue;
    const front=x=>Math.min(3.47,3.47+(x+4.57),3.47-(x-4.60));
    const back=x=>Math.max(-3.5,-3.5-(x+4.84),-3.5+(x-4.64));
    K.plate(pier,[[left,back(left)],[end,back(end)],[end,front(end)],[left,front(left)]],0,-.015,'sand','shade');
  }
  const post=(x,z,top)=>{
    K.cylinder(pier,[x,-5.85,z],[x,top,z],.105,.095,'cedar',7,top>0);
    if(top>0)K.cylinder(pier,[x,top-.049,z],[x,top+.012,z],.105,.102,'ivory',7);
  };
  const rail=(points)=>{
    for(const [x,z] of points)post(x,z,.70);
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i];
      for(const y of [.29,.63])K.timber(pier,[x,y,z],[u,y,v],.048,.049,'marine',true);
      K.timber(pier,[x,-1.12,z],[u,-.27,v],.097,.11,'shade');
    }
  };
  const stairLeft=-3.40,stairRight=-1.46;
  rail([[stairLeft,3.30],[-4.49,3.30],[-5.12,2.66],[-5.12,.15],[-5.12,-2.86],[-4.68,-3.36],[-2.35,-3.36],[0,-3.36],
    [2.34,-3.36],[4.51,-3.36],[5.01,-2.84],[5.01,-.53],[5.01,1.75],[5.01,2.78],[4.52,3.30],[2.92,3.30],[.92,3.30],[stairRight,3.30]]);

  for(const x of [-4.46,-2.2])post(x,3.30,-.09);
  pierSteps(K,pier,stairLeft,stairRight,3.47);
  return pier;
}

export function breakfastTruck(K,truck,market){
  coachwork(K,truck,market.cab);
  return galley(K,truck,market);
}

export function breakfastStop(K,market){
  const pier=breakfastPier(K),truck=fixture(K,pier,0,0,-1.73);
  const cooking=breakfastTruck(K,truck,market);patioTables(K,pier,market);
  const keeper=fixture(K,truck,.74,.565,.46,-.10);
  keeper.updateWorldMatrix(true,false);
  const pose=new K.E.Group();keeper.matrixWorld.decompose(pose.position,pose.quaternion,pose.scale);
  return {...cooking,position:pose.position.toArray(),rotation:pose.rotation.toArray(),truckFrame:truck.matrixWorld.clone()};
}

export function placeCook(scene,WorldNPC,{position,rotation}){
  const folder='npcs/present/chef/chef';
  return new WorldNPC(scene,{id:'breakfast-truck-cook',modelURL:folder+'.drc',bonesURL:folder+'-bones.drc',
    animations:Array(4).fill(folder+'-idle.drc'),animationsOptions:Array.from({length:4},()=>({speed:1})),
    position,rotation,talkEnabled:false,icon:false,hoverCursor:false,visibilityThreshold:35,extraData:{name:'Shop Keeper'}});
}
