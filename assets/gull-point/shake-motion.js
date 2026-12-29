import {ease} from '../muscle-model.js';

export const stationOrigin=[1.85,.94,1.14];
export const cupStart=[.055,.002,-.195],tap=[-.43,.535,-.207],trayY=.068;
export const tubAt=[.48,0,.105],cupScale=.74,scoopScale=.74;
const park=[.33,.031,-.319],overCup=[cupStart[0],.43,cupStart[2]];
const overTub=[tubAt[0],.55,tubAt[2]];
const scoopKeys=[
  [0,...park,0],[2.30,...park,0],[2.85,park[0],.55,park[2],.84],
  [3.42,...overTub,.88],[4.00,tubAt[0],.303,tubAt[2],.88],[4.24,tubAt[0],.303,tubAt[2],.88],
  [4.82,...overTub,.20],[5.44,...overCup,.04],[5.72,cupStart[0]+.020,.309,cupStart[2],.04],
  [6.20,cupStart[0]+.020,.309,cupStart[2],1.56],[6.55,cupStart[0]+.020,.309,cupStart[2],1.56],
  [6.87,...overCup,.22],[7.26,park[0],.43,park[2],0],[7.64,...park,0],
  [13.30,...park,0],[13.82,park[0],.41,park[2],1.19],[14.40,...overCup,1.23],
  [15.06,cupStart[0],.108,cupStart[2],1.23],[33.50,cupStart[0],.108,cupStart[2],1.23],
  [34.16,...overCup,1.23],[34.76,park[0],.43,park[2],.05],[35.25,...park,0]
];
const cupKeys=[
  [0,...cupStart],[7.65,...cupStart],[7.89,cupStart[0],.153,cupStart[2]],
  [8.32,tap[0],.153,tap[2]],[8.53,tap[0],trayY+.001,tap[2]],
  [11.99,tap[0],trayY+.001,tap[2]],[12.24,tap[0],.153,tap[2]],
  [12.76,cupStart[0],.153,cupStart[2]],[13.06,...cupStart]
];
const lidKeys=[[0,0,.360,0],[.43,0,.360,0],[1.03,0,.605,0],[1.69,.343,.605,-.242],[2.24,.343,.002,-.242]];
function sample(keys,time,out){
  let i=1;while(i<keys.length-1&&time>=keys[i][0])i++;
  const a=keys[i-1],b=keys[i],u=ease(time,a[0],b[0]);
  for(let j=0;j<a.length-1;j++)out[j]=a[j+1]+(b[j+1]-a[j+1])*u;
}
// Vertical clearance before sideways travel, in both directions. The loose
// lid has a separate landing pad; stirring happens in front of the dispenser.
export function toolMotion(t,pose){
  const {lid,cup,scoop}=pose;
  sample(lidKeys,t<40?t:Math.max(0,2.24*(43.55-t)/1.95),lid);
  sample(cupKeys,t,cup);sample(scoopKeys,t,scoop);
  const swirl=ease(t,15.06,15.8)*(1-ease(t,32.9,33.50));
  scoop[0]+=.009*swirl*Math.cos(t*5);scoop[2]+=.009*swirl*Math.sin(t*5);
}
