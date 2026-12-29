// The seal swims nose-first along +Z. A continuous cross section runs from
// the paired hind flippers to the muzzle, including the two-tone coat.
const fur='#6fb29d',fin='#55737d',cream='#ebe6d9',white='#f3f5f2',ink='#434a4b';
const navy='#365061',rose='#e6c0bb',red='#b36162',sides=[-1,1];
const {sin,cos,PI}=Math;

// Z, half-width, half-height, lateral and vertical centre, bib boundary.
// The belly narrows along the spine and broadens into a pale facial mask.
const rings=[
  [-2.53,.005,.009,.92,-.14,.6],
  [-2.46,.124,.109,.862,-.165,.7],
  [-2.29,.222,.181,.73,-.245,.79],
  [-2.05,.326,.316,.566,-.34,.94],
  [-1.74,.485,.477,.367,-.403,1.02],
  [-1.38,.64,.606,.197,-.414,1.07],
  [-1.01,.707,.668,.085,-.36,1.11],
  [-.75,.728,.677,.025,-.283,1.19],
  [-.53,.729,.666,0,-.168,1.34],
  [-.31,.768,.676,0,-.068,1.46],
  [-.06,.824,.71,0,-.019,1.62],
  [.19,.814,.699,0,-.011,1.85],
  [.412,.757,.601,0,-.027,2.21],
  [.59,.647,.485,0,-.047,2.72],
  [.721,.483,.344,0,-.065,3.1],
  [.805,.282,.225,0,-.074,PI],
  [.853,.135,.126,0,-.077,PI],
  [.875,.001,.001,0,-.078,PI]
];
function section(u){
  const i=Math.min(rings.length-2,Math.floor(u)),f=u-i;
  const a=rings[Math.max(0,i-1)],b=rings[i],c=rings[i+1],d=rings[Math.min(rings.length-1,i+2)];
  return b.map((v,k)=>.5*(2*v+(c[k]-a[k])*f+(2*a[k]-5*v+4*c[k]-d[k])*f*f+
    (3*(v-c[k])+d[k]-a[k])*f*f*f));
}
function skin(row,theta,lift=0){
  const [z,w,h,x,y]=row;
  return [x+(w+lift)*sin(theta),y-(h+lift)*cos(theta),z];
}
function coat(p,{patch,at,orb,loft}){
  const rows=Array.from({length:(rings.length-1)*3+1},(_,i)=>section(i/3));
  // Both panels reuse the boundary positions, so the cream cheek has
  // a clean transition into the shoulder even in a profile close-up.
  const columns=40;
  for(const pale of [false,true]){
    patch(p,pale?rows.length-1:rows.findIndex(row=>row[5]>=PI),columns,(i,j)=>{
      const row=rows[i],angle=Math.min(PI,row[5]);
      return skin(row,pale?(2*j/columns-1)*angle:angle+(2*PI-2*angle)*j/columns);
    },pale?cream:fur);
  }
  for(const s of sides){
    // Three harbour-seal markings follow the curvature of each flank.
    for(const [v,theta,width,height] of [[6.85,2.11,.34,.155],[5.96,1.91,.27,.132],[5.78,2.42,.35,.144]]){
      patch(p,3,16,(i,j)=>{
        const r=(i+.001)/3,a=j*PI/8;
        return skin(section(v+width*r*cos(a)),s*theta-height*r*sin(a),.012);
      },fin);
    }
  }
  // Keep the little sailor cap from the island, with its turned-up brim.
  const cap=at(p,-.135,.625,-.128);
  cap.rotation.set(-.095,-.1,.185);
  loft(cap,'y',[[-.05,.321,.32],[.069,.322,.326],[.165,.382,.367],
    [.228,.363,.348],[.27,.227,.23],[.289,.002,.002]],white);
  loft(cap,'y',[[-.038,.317,.309],[-.02,.352,.333],[.062,.35,.337],[.071,.323,.324]],navy);
  orb(cap,0,-.012,.233,.357,fin,.054,.227,true);
  orb(cap,0,.168,.36,.064,red,.064,.023);
}
function muzzle(p,{loft,orb,line}){
  for(const s of sides){
    // A separate pair of whisker pads under the nose projects in profile.
    const pad=orb(p,.13*s,-.056,0,.168,white,.123,.124,true);
    pad.rotation.z=-s*.14;
    for(const [x,y] of [[.119,-.03],[.153,-.073],[.203,-.037]]){
      const z=.124*Math.sqrt(1-((x-.13)/.168)**2-((y+.056)/.123)**2);
      orb(p,x*s,y,z,.0115,fin,.0115,.008);
    }
    for(let i=0;i<3;i++){
      const h=.008-i*.045,fan=(1-i)*.122;
      const pts=Array.from({length:9},(_,j)=>{
        const f=j/8;
        return [s*(.236+(.448-i*.031)*f),h-.046+fan*f-.055*f*f,
          .077-.105*f-.08*f*f,1-.88*f*f];
      });
      line(p,pts,.0115,ink);
    }
  }
  loft(p,'y',[[-.039,.008,.012,0,-.11],[-.025,.045,.043,0,-.111],[.024,.106,.071,0,-.091],
    [.063,.123,.072,0,-.081],[.093,.092,.048,0,-.079],[.104,.009,.007,0,-.073]],ink,.82);
  line(p,[[0,-.009,.137],[0,-.059,.122],[0,-.097,.099]],.012,ink);
  for(const s of sides)line(p,[[0,-.088,.111],[s*.032,-.121,.094],[s*.079,-.15,.078],
    [s*.134,-.16,.065],[s*.175,-.153,.059],[s*.214,-.133,.05,.09]],.012,ink);
}
function paddle(p,{loft,line}){
  // The shoulder stays inside the coat. The wrist broadens then tapers
  // towards the long outer digit. Local +X points along the flipper.
  loft(p,'x',[[-.124,.013,.018],[0,.128,.137],[.143,.15,.144,-.018],
    [.265,.132,.12,-.076,.008],[.43,.142,.104,-.139,.042],
    [.595,.163,.082,-.184,.075],[.727,.153,.07,-.227,.114],
    [.806,.116,.055,-.258,.136],[.873,.065,.032,-.312,.154],[.905,.004,.004,-.345,.16]],fur,.87);
  for(let j=0;j<2;j++){
    const y=-.167-j*.067;
    line(p,[[.56,y+.018,.165,.04],[.647,y-.024,.17],[.733,y-.055,.187],[.797,y-.087,.192,.04]],.009,fin);
  }
}
function hind(p,{loft,line}){
  // Two independent webbed feet fan out and flex on the recovery stroke.
  loft(p,'z',[[-.707,.003,.004,.21,.042],[-.68,.104,.063,.197,.039],[-.627,.163,.098,.164,.025],
    [-.516,.194,.133,.117,.012],[-.374,.207,.117,.095,0],[-.225,.157,.091,.049,-.013],
    [-.068,.108,.098,.006,-.017],[.067,.069,.066],[.092,.004,.004]],fin,.79);
  for(const s of sides){
    line(p,[[.051+s*.032,.082,-.25,.02],[.116+s*.054,.127,-.43],
      [.129+s*.071,.14,-.515],[.173+s*.081,.11,-.64,.05]],.012,fur);
  }
}
export function sealCast(make){
  const sealBody=make(coat),whiskers=make(muzzle),flipper=make(paddle),rear=make(hind);
  const sealEye=make((p,{orb})=>{
    orb(p,0,0,0,.072,ink,.088,.041,true);
    orb(p,-.018,.028,.039,.014,white,.017,.007);
  });
  const sealMouth=make((p,{orb})=>{
    orb(p,0,0,0,.358,ink,.261,.115,true);
    orb(p,0,-.134,.089,.218,rose,.087,.033,true);
  });
  return {sealBody,sealEye,whiskers,flipper,rear,sealMouth};
}
