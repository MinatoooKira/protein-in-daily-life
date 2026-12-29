import {sealCast} from './patrol-seal.js';
// Painted wood, canvas and a small mail-plane tail badge.
const ink='#434a4b',navy='#365061',teal='#55737d';
const gold='#d69555',lemon='#ffcf69',milk='#ebe6d9',white='#f3f5f2',red='#b36162';
const sides=[-1,1],pi=Math.PI,tau=2*pi;
function monogram(p,{line}){
  const stroke=points=>line(p,points.map(([x,y])=>[.36*x,.077+.36*y,.997]),.032,milk);
  stroke([[-.3,-.44],[-.3,.44]]);
  stroke([[-.3,.408],[.073,.408],[.197,.364],[.26,.236],[.233,.113],[.114,.023],[-.3,.023]]);
  stroke([[.024,.023],[.22,-.02],[.3,-.13],[.287,-.265],[.206,-.367],[.079,-.409],[-.3,-.409]]);
}
// The same heart identifies the protected cell, its health and the radar blip.
function cell(p,{patch,orb,at}){
  // Continuous softly lobed membrane with a cream window over the nucleus.
  patch(p,24,72,(i,j)=>{
    const a=pi*i/24,b=tau*j/72,s=Math.sin(a),r=s*(1+.054*Math.cos(9*b+.5)*s*s*s);
    return [r*Math.sin(b),-.935*r*Math.cos(b),-.864*Math.cos(a)];
  },'#70c7bf');
  orb(p,0,.014,.217,.88,'#9ae6d7',.808,.737,true);
  orb(p,0,-.035,.461,.754,milk,.647,.57,true);
  for(const s of sides){
    const blush=orb(p,.414*s,-.124,.92,.097,'#e6c0bb',.046,.022);
    blush.rotation.y=s*.47;blush.rotation.x=.16;
  }
  const heart=at(p,0,.357,.931);heart.rotation.x=-.53;
  patch(heart,12,40,(i,j)=>{
    const a=tau*j/40,b=pi*i/12,s=.0108*Math.sin(b);
    return [-16*s*Math.sin(a)**3,s*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2),-.082*Math.cos(b)];
  },'#d9835e');
  for(const a of [-1.97,-1.57,.71,1.04,1.45,3.42]){
    const r=.84+.024*Math.sin(5*a),size=.061+.029*Math.sin(3*a);
    orb(p,r*Math.sin(a),r*.927*Math.cos(a),.448,size,'#9ae6d7');
  }
}
function plane(p,kit){
  const {at,orb,loft,line}=kit;
  loft(p,'z',[[-1.22,.01,.01,.0,.04],[-1.12,.34,.19,0,.04],[-.92,.52,.306],[-.6,.635,.394],[-.23,.654,.431],
    [.12,.632,.401],[.5,.486,.326,0,.02],[.78,.342,.25,0,.063],[.924,.21,.2,0,.092],[.97,.01,.01,0,.092]],milk,.86);
  orb(p,0,.026,-1.054,.42,red,.255,.248);
  orb(p,0,.042,-1.237,.217,lemon,.127,.119);
  // One continuous windscreen with a slender centre post.
  orb(p,0,.286,-.193,.562,navy,.116,.62);
  orb(p,0,.302,-.2,.522,teal,.426,.579,true);
  line(p,[[0,.318,-.773],[0,.537,-.684],[0,.681,-.472],[0,.731,-.21],[0,.681,.062],[0,.516,.3],[0,.316,.376]],.032,milk);
  for(const side of sides){
    const w=at(p,0,0,0);w.scale.x=side;
    loft(w,'x',[[.32,.121,.45,-.014,-.078],[.65,.122,.449,-.008,.024],[1.18,.102,.321,.014,.251],
      [1.47,.082,.242,.105,.39],[1.623,.056,.142,.184,.464],[1.701,.005,.009,.244,.52]],milk,.81);
    loft(w,'x',[[1.392,.101,.271,.08,.356],[1.465,.101,.255,.1,.398],[1.575,.089,.206,.165,.435],
      [1.688,.064,.12,.25,.474],[1.736,.002,.002,.295,.499]],red,.83);
    const fin=at(w,1.597,.224,.43);fin.rotation.z=-.31;
    loft(fin,'y',[[-.089,.072,.183],[.03,.084,.205],[.225,.061,.145,.005,.048],[.315,.053,.086,0,.102],[.345,.001,.001,0,.113]],red,.78);
    const e=at(w,.864,.026,.056);
    loft(e,'z',[[-.65,.004,.004],[-.56,.206,.206],[-.273,.251,.251],[.27,.246,.239],[.542,.192,.192],[.555,.001,.001]],gold);
    orb(e,0,0,-.502,.229,red,.229,.181);
    orb(e,0,0,-.637,.126,navy,.126,.081);
    orb(e,0,0,.506,.219,navy,.219,.141);
    orb(e,0,0,.611,.127,lemon,.127,.066);
    const tail=at(w,.364,.09,.68);tail.rotation.z=.41;tail.rotation.y=-.21;
    orb(tail,0,0,0,.349,red,.064,.182);
  }
  loft(p,'y',[[.17,.115,.29,0,-.594],[.346,.094,.246,0,-.611],[.48,.068,.152,0,-.733],[.54,.05,.096,0,-.755],[.568,.001,.001,0,-.773]],red,.69);
  orb(p,0,.078,.914,.273,red,.265,.077,true);
  monogram(p,kit);
}
const skins=['#d9835e','#5cadd4','#9ecc9e'],pale=['#f1ad87','#9ae6d7','#9ecc9e'];
const toes=['#b36162','#55737d','#619e73'],rose='#e6c0bb';
function stamp(p,k,{orb,decal},s=1){
  p.scale.setScalar(s);
  if(k===0)orb(p,0,0,0,.145,milk,.145,.036);
  if(k===1)decal(p,[[0,.178],[-.169,0],[0,-.178],[.169,0]],[0,1,2,0,2,3],milk);
  if(k===2)decal(p,[[-.04,-.14],[.04,-.14],[.04,-.027],[.158,.084],[.098,.142],[0,.045],
    [-.098,.142],[-.158,.084],[-.04,-.027]],[0,1,2,0,2,8,8,2,5,2,3,4,2,4,5,5,6,7,5,7,8],milk);
}
function imp(p,k,kit){
  const {at,orb,loft,line}=kit;
  // Plump bean bodies, all sharing the same eye sockets and pivot points.
  loft(p,'y',[[-.865,.01,.01],[-.83,.49,.392],[-.73,.772,.597],[-.54,.932,.735],
    [-.28,1,.824],[.034,.977,.836],[.318,.892,.749],[.57,.729,.616],[.741,.504,.454],[.826,.231,.214],[.841,.001,.001]],skins[k],.94);
  const crest=at(p,0,.506,.672);crest.rotation.x=-.57;stamp(crest,k,kit,k===2?1.22:1);
  for(const s of sides){
    const half=at(p,0,0,0);half.scale.x=s;
    const cheek=at(half,.524,-.147,.726);cheek.rotation.y=.476;
    orb(cheek,0,0,0,.084,rose,.038,.02);
    orb(half,.421,-.756,.283,.276,toes[k],.218,.328,true).rotation.x=.207;
    if(!k){
      // Each ram horn curves out, back and up in a single sweep.
      const horn=at(half,.578,.514,0);
      loft(horn,'y',[[-.128,.224,.25],[.03,.267,.251,.1],[.22,.201,.211,.233,.027],[.38,.134,.138,.272,.056],
        [.536,.061,.07,.217,.05],[.58,.011,.012,.167,.029]],milk);
      orb(half,.824,.218,-.048,.32,'#b36162',.185,.19).rotation.z=.45;
    }else if(k===1){
      const ear=at(half,.512,.45,.011);ear.rotation.z=-.337;
      loft(ear,'y',[[-.24,.333,.23],[.091,.399,.248],[.482,.215,.155],[.694,.096,.091],[.761,.01,.01]],toes[k],.85);
      loft(ear,'y',[[.063,.24,.035,0,-.224],[.202,.231,.036,0,-.209],[.547,.05,.047,0,-.133],[.592,.002,.004,0,-.118]],'#e6c0bb');
      orb(half,.778,-.104,.0,.327,skins[k],.214,.254).rotation.z=.376;
    }else{
      // The leaf blades are swept and cambered rather than flat cutouts.
      const leaf=at(half,.021,.837,.04);leaf.rotation.z=s===1?-1.1:-.67;leaf.scale.setScalar(s===1?.93:.83);
      loft(leaf,'y',[[-.079,.043,.049],[.086,.182,.115],[.33,.267,.135],[.592,.207,.084],[.842,.079,.046],[.901,.01,.012]],'#619e73');
      line(leaf,[[0,0,.078],[0,.211,.131],[0,.435,.122],[0,.653,.065,.02]],.018,'#9ecc9e');
      orb(half,.83,.241,-.035,.254,'#7da488',.163,.165).rotation.z=.67;
    }
  }
  if(k===1){
    line(p,[[.3,-.632,-.397],[.75,-.78,-.46],[1.1,-.63,-.453],[1.267,-.37,-.32],[1.253,-.11,-.237]],.091,toes[1]);
    orb(p,1.251,-.06,-.22,.146,pale[1]);
  }else if(k===2){
    const flower=at(p,-.521,.57,.454);
    for(let j=0;j<5;j++)orb(flower,.154*Math.sin(tau*j/5),.154*Math.cos(tau*j/5),.0,.108,milk,.116,.072);
    orb(flower,0,0,.093,.094,gold,.094,.065);
  }
}
function paw(p,k,{orb,loft,at}){
  if(k===1){
    const flap=at(p,0,0,0);
    loft(flap,'x',[[-.17,.013,.02],[0,.124,.083],[.224,.215,.12,.15],[.383,.152,.079,.26],[.659,.018,.008,.346]],toes[1]);
    orb(flap,.204,.099,.043,.19,'#508dba',.094,.076).rotation.z=.74;
    orb(flap,.44,.217,.007,.17,toes[1],.104,.059).rotation.z=.55;
  }else{
    orb(p,.14,0,0,.304,skins[k],.175,.211,true);
    orb(p,.332,.018,.012,.164,pale[k],.164,.18);
  }
}
export function patrolCast(make,colours){
  const pilot=make(plane);
  const plumes=[make((p,{loft})=>{
    loft(p,'z',[[0,.074,.074],[.095,.104,.104],[.288,.085,.085],[.48,.035,.035],[.626,.002,.002]],'#ffcf69');
  }),make((p,{orb})=>orb(p,0,0,.118,.079,white,.079,.148))];
  const microbes=colours.map((_,k)=>make((p,kit)=>imp(p,k,kit)));
  const paws=colours.map((_,k)=>make((p,kit)=>paw(p,k,kit)));
  const patch=colours.map((col,k)=>make((p,kit)=>{
    const {orb,arc,at}=kit;
    orb(p,0,0,0,.601,gold,.601,.18,true);
    arc(p,0,0,.115,.467,.467,0,tau,.071,lemon,true);
    orb(p,0,0,.157,.386,col,.386,.084,true);
    stamp(at(p,0,0,.246),k,kit,1.63);
  }));
  const eye=make((p,{orb})=>{
    orb(p,0,0,0,.063,ink,.099,.043);
  });
  const wink=make((p,{line})=>line(p,[[-.11,-.012,0,.04],[-.081,.024,.009],[0,.052,.019],[.071,.025,.009],[.11,-.012,0,.05]],.031,ink));
  const grin=make((p,{line})=>line(p,[[-.111,.034,-.004,.16],[-.093,.016,0],[-.057,-.022,.012],[0,-.034,.014],[.057,-.022,.012],[.093,.016,0],[.111,.034,-.004,.16]],.023,ink));
  const gasp=make((p,{orb})=>{orb(p,0,0,0,.122,ink,.117,.038,true);orb(p,0,-.054,.029,.082,rose,.045,.014);});
  const star=make((p,{loft})=>{
    loft(p,'y',[[-1,.001,.001],[-.28,.202,.079],[0,.74,.106],[.28,.202,.079],[1,.001,.001]],lemon,.75);
  });
  return {pilot,plumes,microbes,paws,patch,eye,wink,grin,gasp,...sealCast(make),star,cell:make(cell)};
}
