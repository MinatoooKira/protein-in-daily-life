export const designs=[
  {x:7.35,z:.22,yaw:2.20,tee:[-.15,-1.86],cup:[.32,2.12],outline:[[-.93,-2.53],[.91,-2.53],[1.18,-2.22],[1.10,-.81],[.65,-.10],[1.15,.78],[1.31,1.80],[1.04,2.53],[.45,2.76],[-.60,2.75],[-1.12,2.29],[-1.26,1.41],[-.81,.40],[-.72,-.30],[-1.16,-1.32],[-1.17,-2.21]]},
  {x:12.30,z:6.44,yaw:-1.30,tee:[0,-2.05],cup:[.26,2.12],outline:[[-.83,-2.75],[.85,-2.75],[1.10,-2.41],[1.07,-.80],[.84,-.32],[.86,.58],[1.35,1.20],[1.32,2.08],[.88,2.65],[-.45,2.77],[-1.18,2.29],[-1.27,1.30],[-.88,.52],[-.85,-.50],[-1.08,-1.1],[-1.08,-2.40]]},
  {x:4.32,z:11.62,yaw:-1.02,tee:[0,-1.78],cup:[-.16,2.02],outline:[[-.80,-2.37],[.81,-2.37],[1.12,-2.02],[1.04,-1.05],[.63,-.57],[.63,.55],[1.06,.95],[1.27,1.71],[1.03,2.39],[.32,2.68],[-.59,2.49],[-1.12,1.91],[-1.05,1.05],[-.66,.48],[-.66,-.57],[-1.10,-1.17],[-1.03,-2.03]]}
];

export const inletFins=[[-.77,-.31,-.23,.10,.14],[.47,.33,.76,.59,.14]];
function level(title,name,par,hint,tip,extras={}){
  return {title:[title,name],par,hint:[hint,tip],rails:[],posts:[],marks:[],...extras};
}
// The real perimeter and recessed cup stay in place as the greenkeeper changes the layout.
export const rounds=[
  {name:['海湾','Inlet'],levels:[
    level('两道石堤','Between the fins',2,'穿过两道石堤之间的空隙，轻轻推球入洞。','Thread the stone fins. Leave a gentle finish at the cup.'),
    level('借岸转弯','Bank the inlet',3,'斜挡板封住中线。借木边反弹，或绕到挡板左侧。','A slanted breakwater closes the middle. Bank off the timber or play to its left.',
      {tee:[.46,-1.86],rails:[[-.20,.79,1.02,1.18,.12]],posts:[[-.83,1.66,.13]]}),
    level('浮标航线','Buoy to buoy',4,'按顺序压过两处金环，再推向旗杆。','Roll over each gold ring in order, then putt for the flag.',
      {tee:[-.57,-1.94],marks:[[-.60,-.69,.23],[.69,1.12,.24]],rails:[[.14,-.98,.48,-.56,.11],[-.65,1.07,-.23,.79,.11]],posts:[[.08,1.65,.14]]}),
    level('内港短推','Harbour pocket',2,'旗杆就在对岸。绕过短堤的一端，留一杆轻推。','The flag is close. Slip around either end of the jetty and leave a short putt.',
      {tee:[-.66,1.54],rails:[[-.18,1.49,-.02,2.28,.10]],posts:[[.64,1.56,.12]]}),
    level('之字航道','Channel slalom',3,'先从第一道栅栏右侧过，再向左切过上游的金环。','Pass the first boom on the right, then cut left to collect the upstream ring.',
      {tee:[-.42,-2.05],rails:[[-.95,-1.12,.16,-1.03,.10],[.09,.94,.94,.76,.11]],marks:[[-.55,1.43,.22]]}),
    level('捎回浮标','Buoy retrieval',4,'从内港出发，到湾底取环，回程从石堤的空隙穿过去。','Start in the inner harbour. Fetch the ring at the far end, then come back between the fins.',
      {tee:[.46,1.52],marks:[[-.48,-1.81,.23]],rails:[[-.87,.92,-.30,1.25,.10]],posts:[[.39,-1.14,.14]]}),
    level('三桩分流','Three-pile fork',3,'三根木桩把球道分成两路。选好缺口，瞄向洞前的金环。','Three piles split the approach. Pick a gap and line up the ring short of the cup.',
      {tee:[.40,-1.98],marks:[[.24,1.47,.20]],posts:[[-.56,.84,.14],[.02,.85,.14],[.62,.94,.14]],rails:[[.18,-1.11,.68,-.85,.10]]}),
    level('两岸串门','Cross-harbour ferry',4,'先到右岸，再横渡到左岸。第二个环后留意指向旗杆的斜挡板。','Visit the starboard ring, cross to the port ring, then play past the angled boom to the flag.',
      {tee:[-.40,-1.92],marks:[[.67,-1.04,.20],[-.69,1.57,.21]],rails:[[-.49,2.04,.01,1.69,.10]],posts:[[.20,.77,.13]]}),
    level('回头湾','The switchback',4,'先向旗杆一侧推球，再折返湾口取环。两道短堤给回程留下借边的机会。','Play up to the first ring, double back to the inlet mouth, then bank past the short jetties on the return.',
      {tee:[-.42,-1.95],marks:[[.57,1.33,.21],[.51,-1.58,.21]],rails:[[-.83,.94,-.35,.72,.11],[.12,1.75,.61,1.90,.10]]}),
    level('海图终章','The pilot’s chart',5,'按顺序连起左岸、右岸和旗杆后的三枚金环。最后一杆要往回推。','Chart a course from the left bank to the right, then round the ring beyond the flag and putt back.',
      {tee:[.43,-2.04],marks:[[-.67,-1.15,.21],[.73,1.03,.21],[-.26,2.38,.19]],rails:[[.15,-1.57,.62,-1.38,.10],[-.70,.94,-.40,1.25,.10]],posts:[[.21,1.60,.13]]})
  ]},
  {name:['风车','Windmill'],levels:[
    level('风车拱廊','Through the arch',2,'从风车门洞里穿过金环，再收杆入洞。','Send the ball through the ring in the arch, then finish at the cup.',
      {mill:true,marks:[[0,.42,.195]]}),
    level('闸门空当','Time the gate',3,'红白闸板会横移。等门洞露出，再送球过环。','The striped shutter slides across the arch. Time your putt through the ring.',
      {mill:true,marks:[[0,.42,.195]],gate:{travel:.37,rate:1.65,half:.17,z:-.19},rails:[[-.79,-1.02,-.32,-.49,.095],[.79,-1.02,.32,-.49,.095]]}),
    level('侧翼进场','Side approach',4,'先去左翼金环，再切入快闸后的第二个环。','Collect the left ring, then cut back through the quicker shutter to the second ring.',
      {tee:[.47,-2.04],mill:true,marks:[[-.62,-.89,.23],[0,.42,.195]],gate:{travel:.40,rate:2.35,half:.19,z:-.19},
        rails:[[.05,-1.37,.54,-1.08,.13]],posts:[[-.61,1.42,.15],[.68,1.73,.13]]}),
    level('出门再等','Exit shutter',3,'穿过拱门后还有一道闸。等闸板移开，再去右侧取环。','The shutter is beyond the arch. Watch the exit before committing to the right-hand ring.',
      {mill:true,marks:[[0,.42,.195],[.64,1.58,.21]],gate:{travel:.43,rate:1.36,half:.18,z:1.03}}),
    level('磨坊后门','The back door',4,'从磨坊后院反向穿拱，在前院取环，再折返旗杆。','Start in the mill yard. Roll backwards through the arch, visit the forecourt ring, then return to the flag.',
      {mill:true,tee:[-.40,1.70],marks:[[0,.42,.195],[.38,-1.37,.22]],rails:[[-.81,-1.11,-.30,-.79,.10]]}),
    level('绕塔巡检','Around the tower',3,'两个金环都在塔外。贴右岸出发，绕到塔后向左换线。','Both rings are outside the tower. Follow the right bank, then change lanes behind the mill.',
      {mill:true,tee:[.42,-1.98],marks:[[.77,-.87,.18],[-.65,1.42,.21]],posts:[[.19,1.27,.14],[-.30,-1.26,.13]]}),
    level('候闸区','Holding bay',4,'在闸门前向左进候闸区，再对准拱门。近距离起杆更容易抓住开门的瞬间。','Visit the holding bay on the left. Set up close to the shutter and putt through the arch when it opens.',
      {mill:true,tee:[.34,-2.05],marks:[[-.40,-.65,.18],[0,.42,.195]],gate:{travel:.41,rate:2.75,half:.20,z:-.26},rails:[[-.76,-1.42,-.19,-1.10,.10]],posts:[[.58,1.45,.14]]}),
    level('回收磨盘','Millstone run',4,'在后院取第一环，掉头穿拱取第二环，再从前院返回洞口。','Pick up the yard ring, turn back through the arch to the forecourt, then bring the ball home.',
      {mill:true,tee:[.45,1.54],marks:[[-.63,1.76,.21],[0,.42,.195],[-.50,-1.51,.22]],gate:{travel:.38,rate:1.62,half:.16,z:1.03}}),
    level('窄窗穿行','The narrow window',4,'先到右侧起杆位。宽闸移到最边上时，沿中线送球，再避开洞前的双桩。','Set up at the right-hand ring. Send the ball down the centre at full gate travel, then split the two finishing posts.',
      {mill:true,tee:[-.40,-2.08],marks:[[.51,-1.14,.22],[0,.42,.195]],gate:{travel:.42,rate:2.20,half:.23,z:-.23},posts:[[-.18,1.66,.13],[.62,1.64,.13]]}),
    level('磨坊交班','The miller’s rounds',5,'走完前院、拱门和左后院三个站点。闸在出口，过环后看清时机再走。','Call at the forecourt, the arch and the far-left yard in order. Time the exit shutter after the arch ring.',
      {mill:true,tee:[.42,-2.03],marks:[[-.64,-1.26,.20],[0,.42,.195],[-.67,1.67,.20]],gate:{travel:.43,rate:2.65,half:.20,z:1.05},rails:[[.05,-1.58,.49,-1.31,.10],[.08,1.61,.52,1.34,.10]]})
  ]},
  {name:['防波堤','Breakwater'],levels:[
    level('桥背轻推','Over the crest',2,'桥面上坡会减速，下坡会加速。也可以从桥边绕行。','The bridge slows the climb and speeds the descent. The outside lane stays dry.',
      {bridge:true}),
    level('涨潮','High tide',3,'海水漫过两侧。对准桥面穿越水道，落水回到上一杆的位置。','The tide covers the side lanes. Cross on the bridge. A splash returns you to your last lie.',
      {bridge:true,water:.89,tee:[-.49,-1.84],posts:[[.64,1.24,.13],[-.64,1.48,.125]]}),
    level('往返灯塔','Lighthouse return',4,'从旗杆这侧出发，过桥点亮对岸金环，再过桥回来收杆。','Start beside the flag. Cross the bridge to light the far ring, then come back to finish.',
      {bridge:true,water:1.01,tee:[.44,1.40],marks:[[-.18,-1.74,.26]],rails:[[-.97,-1.22,-.58,-1.46,.105]],posts:[[.57,-1.78,.13]]}),
    level('退潮小径','Low-water path',3,'退潮露出了桥右侧的小径。沿小径压过金环，再转向旗杆。','The tide has left a narrow path beside the right rail. Take its ring and turn towards the flag.',
      {bridge:true,tee:[.46,-1.74],marks:[[.50,.10,.09]],posts:[[.32,1.27,.14]]}),
    level('引桥对线','Line up the span',3,'从左侧出发，先在桥头取环对线。过桥后把球留在斜堤左侧。','Collect the approach ring to line up the crossing. On the far bank, leave the ball to the left of the slanted wall.',
      {bridge:true,water:.82,tee:[-.48,-1.89],marks:[[.08,-1.13,.20]],rails:[[.02,1.32,.72,1.62,.11]]}),
    level('泊位短打','Berth to berth',3,'这一关从桥对岸开球。沿着泊位横向过两环，再绕过桩头收杆。','Start on the far bank. Putt across two berths, then round the mooring post for the cup.',
      {bridge:true,tee:[-.53,1.55],marks:[[.69,1.37,.20],[.45,2.14,.18]],posts:[[.07,1.65,.13]]}),
    level('入海弯','Estuary bend',4,'先在左岸取环，再回到桥面过水。出桥向右拐，取第二个环。','Take the left-bank ring, return to the bridge and cross the water. Turn right on landing for the second ring.',
      {bridge:true,water:.94,tee:[.35,-1.90],marks:[[-.64,-1.42,.19],[.67,1.43,.21]],posts:[[.42,-1.20,.12],[-.40,1.28,.11]]}),
    level('双岸接力','Bank relay',4,'从旗杆旁出发，到对岸从左向右收两环，再上桥返航。','Leave the flag behind, cross to the far bank and sweep its two rings from left to right before returning.',
      {bridge:true,water:.86,tee:[.44,1.72],marks:[[-.59,-1.44,.19],[.53,-1.75,.19]],rails:[[-.14,-1.40,.12,-1.69,.09]]}),
    level('堤外一圈','Round the seawall',4,'退潮时顺左边小径取环，从旗杆一侧回桥头，再上桥走最后一程。','Use the exposed left path, visit the flag-side ring, then return to the near bridgehead before the final crossing.',
      {bridge:true,tee:[-.46,-1.79],marks:[[-.51,-.12,.10],[.53,1.64,.20],[.03,-1.16,.19]],rails:[[-.76,1.32,-.37,1.51,.10]]}),
    level('守灯人巡堤','Lighthouse keeper',5,'从桥头到对岸右侧，再绕到旗杆背后的最后一环。桥头的挡板和洞前的桩都要留出转向空间。','Link the bridgehead, the far-right bank and the ring behind the flag. Leave room to turn past the approach wall and the last post.',
      {bridge:true,water:1.02,tee:[-.48,-1.88],marks:[[.19,-1.30,.19],[.67,1.40,.19],[.20,2.36,.17]],rails:[[-.72,-1.27,-.34,-1.09,.09],[.29,1.73,.61,1.87,.09]],posts:[[-.45,1.62,.12]]})
  ]}
];
export function courseLevel(course,index){
  const stage=rounds[course].levels[index];
  return {...stage,tee:stage.tee||designs[course].tee,rails:course===0?[...inletFins,...stage.rails]:stage.rails};
}
