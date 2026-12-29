// The two scales share an atlas, silhouette shader and contour weights with
// the island. All parts are baked once. The film only moves their pivots.
import {sculpt,pigment} from './patrol-models.js';
import {foldedProtein} from './whey-molecule.js';

const milk='#f3f5f2',cream='#ebe6d9',butter='#ffcf69',ochre='#d69555',
  kelp='#619e73',leaf='#9ecc9e',sage='#6fb29d',aqua='#70c7bf',foam='#9ae6d7',
  blue='#508dba',sky='#5cadd4',rose='#b36162',peach='#f1ad87',red='#d9835e';
const tau=2*Math.PI;
export function flowerSet(E,atlas,models,chain){
  const kit=sculpt(E,atlas),make=kit.piece;
  // A timothy spike consists of many short spikelets. Anthers hang on
  // slender filaments beyond the glumes. The head nods with the whole stem.
  const grass=make((p,{line,loft,at,orb})=>{
    line(p,[[-.42,-5,0,1.4],[-.25,-2.6,.1],[-.08,-1.2,0],[0,0,0],[.035,1.25,0,.28]],.036,kelp);
    loft(p,'y',[[-.8,.016,.016,-.035],[-.72,.11,.11,-.023],[-.53,.156,.15],[.45,.15,.145,.013],[.86,.105,.1,.03],[1,.01,.01,.04]],sage);
    for(let i=0;i<68;i++){
      const h=i/67,y=h*1.63-.73,a=i*2.39996,r=.105-.062*Math.pow(2*h-1,6);
      const bud=at(p,.039*y, y,0);bud.rotation.y=a;
      const tip=at(bud,r,0,0);tip.rotation.z=-.41+.14*Math.cos(i*6);
      loft(tip,'y',[[-.1,.012,.009],[0,.078,.072],[.066,.067,.068],[.194,.003,.001,.034]],i%5?leaf:kelp);
      if(i%3===0)line(tip,[[.04,.052,.02],[.076,.186,.024,.66],[.107,.271,.03,0]],.012,cream);
      if(i%2===1&&i<63){
        const y=.024+.093*Math.sin(i*3.82),d=.285+.046*Math.sin(i);
        line(bud,[[r,.04,0],[r+.09,.093+y,0],[d-.013,.087+y,0],[d,y,0]],.0085,cream);
        for(const j of [-1,1])orb(bud,d+.01,.002+y,j*.021,.03,i%3?butter:peach,.073,.026).rotation.z=.25;
      }
    }
    for(const s of [-1,1]){
      const stalk=at(p,-.1,-1.38+(s-1)*.28,0);stalk.rotation.y=s<0?3.64:-.25;
      loft(stalk,'x',[[0,.002,.003],[.13,.075,.11,.235],[.39,.099,.14,.59],[.7,.077,.13,.82],[1,.051,.083,.937],[1.45,.004,.001,1.016]],s>0?kelp:leaf);
    }
  });
  // Background plants use broad individual glumes and a single silhouette
  // for the anthers. Keep fine surface relief exclusive to the tracking shot.
  const distant=make((p,{loft,line,orb})=>{
    line(p,[[-.17,-5,0],[0,-1,0],[0,.41,0]],.036,kelp);
    loft(p,'y',[[-.82,.02,.02],[-.7,.14,.14],[.46,.16,.16],[.83,.117,.117],[1,.008,.008]],kelp);
    for(let i=0;i<22;i++){
      const s=i%2?1:-1,y=-.66+.073*i;
      orb(p,s*.101,y,.108,.086,i%3?leaf:sage,.157,.091).rotation.z=-s*.39;
      if(i%3===0)orb(p,s*.19,y-.016,.142,.047,butter,.097,.054).rotation.z=-s*.32;
    }
    loft(p,'x',[[0,.001,.001],[.21,.086,.071,.38],[.53,.093,.077,.59],[1.06,.001,.001,.81]],sage);
  });
  const dust=make((p,{orb})=>orb(p,0,0,0,.947,butter,1,.95));
  const hill=make((p,{orb})=>orb(p,0,0,0,1,sage,.8,1,true));
  const cloud=make((p,{orb})=>{
    orb(p,0,0,0,1,cream,.22,.4,true);
    orb(p,-.33,.16,.02,.42,cream,.36,.31,true);
    orb(p,.26,.09,.04,.38,cream,.22,.26,true);
  });
  const wind=make((p,{line})=>{
    for(const i of [0,1])line(p,Array.from({length:26},(_,j)=>{
      const u=j/25;return [u*(i?1.46:2.1),Math.sin(3.8*u)*.14-i*.08,.055*Math.sin(5*u),Math.sin(Math.PI*u)];
    }),.015,cream);
  });
  // One aperture with a raised annulus and cap. Shallow, irregular patches,
  // turned into the local tangent plane, keep the grain readable in profile.
  const seed=make((p,{at,orb,arc})=>{
    orb(p,0,0,0,.94,butter,1,.94,true);
    for(let i=0;i<133;i++){
      const u=1-2*(i+.5)/133,a=i*2.4,v=Math.sqrt(1-u*u),x=v*Math.sin(a),z=v*Math.cos(a);
      if(z>.875)continue;
      const d=at(p,.935*x,.996*u,.935*z);
      d.quaternion.setFromUnitVectors(new E.Vector3(0,0,1),new E.Vector3(x,u*.94,z).normalize());
      d.rotateZ(a);
      const r=.041+.046*(.5+.5*Math.sin(i*13.5));
      orb(d,0,0,0,r,i%4===0?ochre:butter,r*.77,.022);
    }
    orb(p,0,0,.886,.345,ochre,.342,.073,true);
    arc(p,0,0,.91,.327,.327,0,tau,.067,butter,true);
    arc(p,0,0,.957,.244,.244,0,tau,.032,peach,true);
    orb(p,0,.023,.933,.193,butter,.189,.063,true);
    arc(p,0,0,.988,.314,.314,.96,2.34,.019,cream);
  });
  const ripple=make((p,{arc})=>{
    for(const a of [0,2.74])arc(p,0,0,0,1,1,a,a+2.21,.023,milk);
  });
  const lining=make((p,{orb,box,arc})=>{
    box(p,0,-.51,0,.625,.7,.68,sage);
    orb(p,0,.15,.01,.605,aqua,.29,.681,true);
    arc(p,.01,.169,.29,.524,.24,.42,2.36,.022,foam);
  });
  const tuft=make((p,{line,orb})=>{
    for(let j=0;j<5;j++){
      const x=.132*j-.26,h=.43+Math.cos(j*1.16)*.056,z=.058*Math.sin(j*5);
      line(p,[[x,-.03,z],[x+.07,.22,z,.967],[x+.17,.35,z,.89],[x+.21,h,z,.69]],.032,foam);
      orb(p,x+.21,h,z,.022,foam);
    }
  });
  const glaze=make((p,{orb,arc})=>{
    orb(p,0,0,0,1,aqua,.135,.637,true);
    arc(p,0,.016,.22,.92,.113,.79,2.57,.016,milk);
  });
  // A convex patch of a mast cell. Granules sit beneath the membrane.
  const mast=make((p,{orb,arc})=>{
    orb(p,0,-3.25,0,4.13,sage,3.25,.652,true);
    for(let i=0;i<14;i++){
      const a=.16+.215*i,x=3.97*Math.cos(a),y=-3.25+3.15*Math.sin(a);
      orb(p,x,y,-.3,.61,aqua,.33,.87,true).rotation.z=a-Math.PI*.5;
    }
    arc(p,0,-3.25,.68,3.87,3.175,.174,3.02,.079,foam);
    arc(p,0,-3.25,.89,3.86,3.08,.12,3.04,.036,aqua);
  });
  const receptor=make((p,{loft,line})=>{
    loft(p,'y',[[-.14,.04,.057],[-.08,.111,.1],[.022,.135,.109],[.061,.076,.07],[.155,.063,.059]],blue);
    line(p,[[-.204,.26,0,.48],[-.17,.152,0],[-.12,.11,0],[0,.077,0],[.126,.115,0],[.17,.155,0],[.204,.26,0,.48]],.049,sky);
  });
  const packet=make((p,{orb,arc})=>{
    orb(p,0,0,0,1,sky,1,.56,true);
    arc(p,0,0,.284,.937,.937,0,tau,.074,foam,true);
    for(let j=0;j<7;j++){
      const a=j*tau/6;orb(p,j?.524*Math.cos(a):0,j?.524*Math.sin(a):0,j?.57:.754,.179,butter);
    }
  });
  const nerve=make((p,{line,orb})=>{
    // The three terminals merge into one afferent fibre.
    line(p,[[0,0,0,.6],[.35,.15,.12,.64],[.79,.1,.1,.73],[1.17,-.13,0,.87],[1.56,-.16,-.1],[2.22,.01,-.17],[2.76,.31,-.23],[4,.43,-.6]],.131,peach);
    line(p,[[.48,.89,-.18,.5],[.78,.83,-.18,.56],[1,.68,-.16,.7],[1.17,.29,-.08,.76],[1.56,-.16,-.1,.99]],.121,peach);
    line(p,[[.37,-.75,-.17,.52],[.61,-.73,-.2,.56],[.97,-.59,-.16,.67],[1.27,-.3,-.15,.82],[1.56,-.16,-.1,1]],.117,peach);
    for(const [x,y,z,a] of [[0,0,0,.36],[.48,.89,-.18,-.14],[.37,-.75,-.17,.08]]){
      orb(p,x,y,z,.204,red,.155,.157,true).rotation.z=a;
      orb(p,x-.047,y+.051,z+.138,.057,cream,.026,.02).rotation.z=a;
    }
  });
  const spark=make((p,{loft})=>{
    for(const a of [0,Math.PI*.5])loft(p,'y',[[-1,.002,.002],[-.22,.16,.16],[0,.29,.29],[.22,.16,.16],[1,.002,.002]],milk).rotation.z=a;
  });
  const signal=make((p,{orb})=>{
    orb(p,0,0,0,1,butter);orb(p,-.28,.27,.852,.235,cream,.182,.117);
  });
  const ribbon=foldedProtein(E,chain,x=>x),{ink,tag}=ribbon.geometry.attributes;
  // Alternate colours by strand, not by face. The two marked positions
  // illustrate cross-linking, not a prediction of an IgE epitope.
  for(let i=0;i<ink.count;i++){
    const n=Math.min(93,Math.max(0,Math.round(tag.getX(i))-1)),r=chain.residues[n];
    const col=r.ss==='sheet'?(r.ssEnd%3===1?rose:red):peach;
    ink.setXYZ(i,...pigment(col,901+(r.ssEnd||0)));
  }
  ribbon.geometry.setAttribute('dye',ink);ribbon.material.dispose();ribbon.material=models.paint;
  return {grass,distant,dust,hill,cloud,wind,seed,ripple,lining,tuft,glaze,mast,receptor,packet,nerve,
    spark,signal,ribbon,dispose(){ribbon.geometry.dispose();kit.dispose();}};
}
