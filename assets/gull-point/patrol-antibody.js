// One silhouette at two scales. Flight uses a single baked mesh. In the
// close-up the same arms pivot independently at the two hinge anchors.
const gold='#ffcf69',honey='#d69555',ivory='#f3f5f2';
export const hinge={x:.06,y:-.052,spread:.68};
const sides=[-1,1];
function trunk(p,{at,loft,line}){
  for(const side of sides){
    const half=at(p,0,0,0);half.scale.x=side;
    loft(half,'y',[
      [-.554,.001,.001,.064],[-.545,.046,.051,.065],[-.517,.076,.078,.066],
      [-.478,.085,.09,.073],[-.406,.081,.088,.082],[-.362,.069,.078,.084],
      [-.333,.054,.057,.085],[-.323,.012,.013,.086]
    ],gold,.84);
    loft(half,'y',[
      [-.36,.001,.001,.082],[-.341,.049,.054,.089],[-.311,.076,.081,.101],
      [-.251,.081,.087,.112],[-.197,.077,.082,.108],[-.158,.067,.073,.093],
      [-.13,.044,.049,.071],[-.112,.003,.003,.063]
    ],gold,.88);
    line(half,[[.092,-.194,0],[.067,-.141,0,.92],[.054,-.1,0,.78],
      [.06,-.052,0],[.082,-.023,0,.85]],.04,honey);
  }
  for(const y of [-.114,-.067])line(p,[[-.057,y,0],[.057,y,0]],.015,gold);
}
function arm(p,{loft,at},side,col){
  const g=at(p,0,0,0);g.scale.x=side;
  // The inner chain continues from the stem. The shorter outer chain
  // follows the bend of the arm and turns very slightly towards the viewer.
  loft(g,'y',[
    [-.035,.001,.001],[-.018,.038,.05],[.048,.048,.063,.005],[.113,.077,.089,.008],
    [.19,.079,.095,.002],[.256,.072,.087,-.007],[.297,.055,.059,-.012],[.322,.03,.04,-.01]
  ],gold,.86);
  loft(g,'y',[
    [.046,.002,.002,.123],[.063,.042,.055,.127,-.005],[.095,.065,.082,.132,-.009],
    [.155,.075,.092,.142,-.012],[.223,.073,.085,.14,-.009],[.279,.061,.067,.121],
    [.305,.042,.051,.109],[.317,.01,.01,.103]
  ],ivory,.87);
  for(const outer of [false,true]){
    const d=at(g,.056,0,0);d.scale.x=outer?1:-1;
    const z=outer?.012:-.012;
    loft(d,'y',[
      [.279,.009,.009,.064],[.298,.047,.056,.063],[.339,.071,.083,.067,z],
      [.427,.079,.09,.071,z*1.3],[.49,.076,.085,.068,z],[.545,.065,.077,.066],
      [.564,.014,.018,.067]
    ],outer?ivory:gold,.86);
    // Paired coloured lobes form a shallow saddle at each binding tip.
    loft(d,'y',[
      [.501,.003,.003,.063],[.514,.065,.078,.064],[.535,.081,.092,.069],
      [.574,.08,.092,.072],[.602,.067,.08,.085],[.627,.048,.059,.1],
      [.643,.024,.035,.106],[.647,.001,.001,.105]
    ],col,.77);
  }
}
export function wholeAntibody(p,kit,col='#d9835e'){
  trunk(p,kit);
  for(const s of sides){
    const base=kit.at(p,s*hinge.x,hinge.y,0);
    base.rotation.z=-s*hinge.spread;
    arm(base,kit,s,col);
  }
}
export function antibodyRig(make,col){
  return {trunk:make(trunk),arms:sides.map(s=>make((p,kit)=>arm(p,kit,s,col)))};
}
