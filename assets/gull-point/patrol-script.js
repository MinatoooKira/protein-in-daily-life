// Cue times are in scene seconds. Each scene can be skipped independently.
export const fabCut=4.9;
export const narration={
  photo:[
    [0,'灯塔合影','A photo at the light','靠近一点！准备好了吗？','A little closer! Ready?'],
    [3.7,'游客','Visitor','阿……阿嚏！','Ah… achoo!'],
    [5.1,'游客','Visitor','抱歉，我对草花粉过敏。一刮风就忍不住打喷嚏。','Sorry! I’m allergic to grass pollen. One little breeze and there I go.'],
    [9.6,'Tomori','Tomori','我们吹的是同一阵风，怎么只有你打喷嚏？','We felt the same breeze. Why did only you sneeze?']
  ],
  pollen:[
    [0,'风里的花粉','On the breeze','看，风吹动了梯牧草的花穗。一粒花粉飘进了游客的鼻子。','The breeze shakes a timothy grass flower. A grain of pollen drifts into our visitor’s nose.'],
    [4.6,'花粉落在哪里？','A damp landing','花粉落在湿润的鼻黏膜上，里面的一些蛋白质溶了出来。','The grain lands on the moist lining of the nose. Some of its proteins dissolve into the fluid.'],
    [9.2,'花粉里的蛋白质','Inside the grain','这条折叠的链就是其中一种蛋白质，叫 Phl p 2。它能引起过敏，是一种过敏原。','This folded protein is called Phl p 2. It can trigger an allergy, so we call it an allergen.'],
    [14.4,'身体记得它','A familiar shape','这位游客以前接触过这种花粉，身体已经产生了能认出它的抗体，叫 IgE。','Our visitor became sensitised to this pollen earlier. Their body made antibodies called IgE that recognise it.'],
    [19.4,'等在细胞表面的抗体','Antibodies on watch','这些 Y 形的 IgE 也是蛋白质。它们的尾部固定在肥大细胞表面，两臂朝外。','These Y-shaped IgE antibodies are proteins too. Their tails anchor to a mast cell, leaving the arms free.'],
    [24.4,'两只手，抓住同一个蛋白','One protein, two antibodies','看中间的两个尖端。它们各自认出花粉蛋白的一处，把相邻的抗体连了起来。','Watch the two inner tips. Each recognises a different spot on the same protein, linking the antibodies.'],
    [29.4,'释放组胺','Histamine release','抗体被连在一起，给了肥大细胞一个信号。细胞里的小颗粒随即释放出组胺等物质。','Linking the antibodies signals the mast cell. Tiny packets inside release histamine and other substances.'],
    [34.4,'鼻子怎么痒了？','A tickle in the nose','组胺刺激鼻子里的感觉神经。鼻子一痒，就可能引发喷嚏反射……','Histamine stimulates sensory nerves in the nose. That tickle can trigger a sneeze…'],
    [39,'阿嚏！','Achoo!','同一阵风，游客的免疫系统却把通常无害的花粉蛋白当成了威胁。这就是过敏。','Same breeze, different reaction. Our visitor’s immune system treats a usually harmless protein as a threat. That’s an allergy.'],
    [44,'如果遇到病毒呢？','What about a virus?','抗体能认出的物质叫抗原。病毒表面也有抗原。换一批抗体，看看它们怎样保护我们。','An antibody recognises an antigen. Viruses carry antigens too. Let’s see how other antibodies help protect us.']
  ],
  birth:[
    [0,'B 细胞','B cell','这艘小飞船代表 B 细胞。顶上的受体，刚好认出了这个抗原。','This ship represents a B cell. Its receptor recognises the approaching antigen.'],
    [3.1,'浆细胞','Plasma cell','得到激活信号后，一些 B 细胞会分化成浆细胞，大量分泌抗体。','After activation, some B cells become plasma cells that secrete many antibodies.'],
    [7.2,'准备巡航','Ready to fly','巡航时，小怪兽代表病毒。现实中，抗体随体液扩散，遇到匹配的抗原就能结合。','The creatures represent viruses. Antibodies spread through body fluids and bind matching antigens.']
  ],
  binding:[
    [0,'第一次命中','First contact','看 Y 形抗体的两条臂。每条臂的末端都能识别并结合抗原。','Look at the two arms of the Y. Each tip can recognise and bind an antigen.'],
    [fabCut,'PDB  1FDL','PDB  1FDL','换一个真实的例子。金色是抗体的一条臂，青色是蛋清里的溶菌酶。','Here’s a real example. Gold is one arm of an antibody. Teal is lysozyme from egg white.'],
    [fabCut+4.8,'抗原决定簇','Epitope','抗原上被抗体识别和结合的部位，叫抗原决定簇。形状和化学性质都要匹配。','The part of the antigen an antibody recognises and binds to is called an epitope. Both shape and chemistry matter.']
  ],
  neutral:[
    [0,'中和','Neutralisation','这些抗体挡住了病毒用来接触细胞的部位。病毒进不去了，这叫中和。','These antibodies block sites the virus needs to enter a cell. This is neutralisation.'],
    [5.4,'清除','Clearance','这只小海豹代表巨噬细胞。它能认出病毒身上的抗体，把病毒吞进去。','The seal represents a macrophage. It recognises attached antibodies and engulfs the virus.']
  ],
  album:[[0,'游客','Visitor','再拍一张？','One more try?'],[2.1,'Tomori','Tomori','这张别删！','Keep this one!']]
};
