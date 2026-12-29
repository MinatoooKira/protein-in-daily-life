import {readBackboneA} from '../ovalbumin.js';
import {ribbonTrace} from '../protein-cartoon.js';

// 1HK0 uses X in the deposited PDB. Residue numbering ends at 174,
// but only 173 alpha carbons are present. Keep the deposited numbers.
export function readCrystallin(pdb){
  const residues=readBackboneA(pdb,173,'1HK0','X');
  return {residues,frames:ribbonTrace(residues)};
}
let fold;
export function loadCrystallin(){
  return fold??=fetch(new URL('../structures/1HK0.pdb',import.meta.url))
    .then(r=>{if(!r.ok)throw Error('Missing 1HK0');return r.text();})
    .then(readCrystallin).catch(error=>{fold=null;throw error;});
}

// Both films stand alone. Keep this state on the fair instance for this day.
export const lensChapters={
  rings:{
    duration:31.5,
    touch:[[1.83,'catch',.55],[6.94,'focus'],[10.8,'focus',.68],[18.68,'tick'],[24.42,'pull',.53],[27.64,'focus']],
    cues:[
      [0,'渔港套圈','Harbour ring toss','视线从手里的圈移到远处的木桩，眼睛是怎么对焦的？','Look at the ring in your hand, then at the distant post. How do your eyes switch focus?'],
      [5.1,'眼睛','The eye','从桩顶反射来的光，经过角膜和晶状体的折射，聚在视网膜上。','Light from the tip of the post bends as it passes through the cornea and lens. It comes to a focus on the retina.'],
      [10.35,'晶状体','The lens','放大晶状体，里面挤满了蛋白质。这是其中一种，叫 γD 晶状体蛋白。','Zoom into the lens. It’s packed with proteins. Here’s one of them, γD-crystallin.'],
      [15.35,'晶状体蛋白','Crystallins','这里的蛋白质浓度很高，能提高晶状体的折射率，让光线弯得更多。','This high concentration of dissolved proteins raises the lens’s refractive index, helping it bend light.'],
      [21.1,'看近处','Near focus','再看近处的圈。睫状肌收缩，拉着晶状体的纤维就松了，晶状体变得更鼓。','Look back at the nearby ring. The ciliary muscle contracts, the fibres relax and the lens rounds up.'],
      [26.7,'看近处','Near focus','更鼓的晶状体让光线弯得更多。来自圈上这一点的光，又聚在了视网膜上。','The rounder lens bends light more. Rays from this spot on the ring now meet on the retina.']
    ]
  },
  shells:{
    duration:32,
    touch:[[2.31,'tick'],[6.48,'focus',.6],[10.2,'focus'],[16.81,'tick',.55],[22.36,'pull',.48],[24.05,'tick',.53]],
    cues:[
      [0,'赶海接贝','Shell cove','看这枚金贝壳，连壳面上的一道道细纹都看得清。','Look at the golden shell. You can make out each ridge on its surface.'],
      [4.3,'眼睛','The eye','贝壳反射的光要穿过晶状体。晶状体里挤满了蛋白质，为什么还这么透明？','Light from the shell passes through your lens. How can a lens so full of proteins be transparent?'],
      [10,'晶状体','The lens','这是人眼里的 γD 晶状体蛋白。拉远一点，看看周围还有什么。','Here’s a single molecule of γD-crystallin. Pull back to see its neighbours.'],
      [14.8,'晶状体蛋白','Crystallins','相邻的蛋白质排列有一定规律。在可见光的尺度上，它们分布得很均匀，光很少被散射。','Neighbouring proteins have some local order. On the scale of light waves the mixture is uniform, so very little light scatters.'],
      [21.35,'光的散射','Light scattering','如果一些蛋白质聚成大团，分布就不均匀了。更多的光会散向不同方向。','If proteins form large clumps, the mixture becomes uneven. More light scatters in different directions.'],
      [26.85,'光的散射','Light scattering','再看同一枚贝壳，细纹像蒙上了一层雾。这是白内障让人看不清的一个原因。','The same ridges now look hazy. This scattering is one reason cataracts can cloud our vision.']
    ]
  }
};
export function firstLensExit(){
  const seen=new Set();
  return id=>{
    if(!Object.hasOwn(lensChapters,id)||seen.has(id))return false;
    seen.add(id);return true;
  };
}
