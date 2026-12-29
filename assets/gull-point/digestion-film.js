import {playerName} from '../language.js';
import {ease} from '../muscle-model.js';
import {waterLight} from '../science-art.js';
import {digestionStructures} from './digestion-structures.js';
import {drawDigestion} from './digestion-art.js';

const cues=[
  [0,'胃','Stomach',`${playerName} 咽下这口蛋白饮。它沿着食管，流进了胃里。`,`${playerName} takes a sip. The shake travels down the oesophagus into the stomach.`],
  [5.15,'胃','Stomach','找到那枚金色的丝氨酸。它还连在刚喝下的乳清蛋白里。',`There’s the gold serine, still part of the whey protein ${playerName} just drank.`],
  [9,'胃','Stomach','把折起的一段展开看。丝氨酸和左右两侧的氨基酸，都由肽键连着。','Follow this stretch as it opens out. Peptide bonds join serine to the amino acids on either side.'],
  [14.2,'胃','Stomach','看标出的肽键。在胃蛋白酶的帮助下，水参与反应，这处连接就断开了。','Watch the marked peptide bond. With help from pepsin, water reacts here and the bond breaks.'],
  [18.95,'胃','Stomach','链断成了更短的肽段。仔细看，金色的丝氨酸还连在其中一段上。','The chain separates into shorter peptides. The gold serine is still attached to one of them.'],
  [22.05,'小肠','Small intestine','到了小肠，其他消化酶继续切开肽键。看丝氨酸的两侧，先断开一边，再断开另一边。','In the small intestine, other digestive enzymes keep cutting. Watch the bonds on either side of serine break, one after the other.'],
  [27,'小肠','Small intestine','现在，它是一枚游离的丝氨酸了。接下来，就用这颗金色小点跟着它走。','Serine is free. Follow the gold dot to see where this amino acid goes.'],
  [32.15,'小肠','Small intestine','小肠内壁排着一层细胞。转运蛋白像一道门，让丝氨酸穿过细胞膜。','Cells line the small intestine. A transport protein acts like a gate, helping serine cross the membrane.'],
  [38.25,'小肠 → 血液','Intestine → blood','丝氨酸从细胞另一侧出来，进入毛细血管。血液把氨基酸运往全身。','Serine leaves through the other side and enters a capillary. The blood carries amino acids around the body.'],
  [44.55,'肌肉细胞','Muscle cell',`还记得 ${playerName} 刚用过的肌肉吗？在肌肉细胞里，丝氨酸遇到了甘氨酸、丙氨酸和亮氨酸。`,`Remember the muscles ${playerName} just used? In a muscle cell, serine joins a pool of amino acids, including glycine, alanine and leucine.`],
  [50.1,'肌肉细胞','Muscle cell','肌肉细胞用这些原料，按一定顺序连成新链。链再折叠，形成能工作的蛋白质。','The cell joins these building blocks in a particular order. The new chain folds into a working protein.'],
  [55.9,'肌肉','Muscle',`从刚才的锻炼，到下一次迈步，${playerName} 的肌肉一直在更新蛋白质。氨基酸就是它需要的原料。`,`From this workout to the next step, ${playerName}’s muscles keep renewing their proteins. Amino acids are the raw materials they need.`]
];
export const digestionDuration=62;

export function digestionFilm(E,zh,{review=false}={}){
  const tr=(cn,en)=>zh?cn:en,panel=document.createElement('section');
  panel.className='counter-film digestion-film';panel.lang=zh?'zh':'en';
  panel.innerHTML='<canvas aria-hidden="true"></canvas><span class="digestion-place"></span><p class="sam-caption" aria-live="polite"></p><button type="button" class="sam-skip"></button>';
  const [canvas,place,caption,skip]=panel.children,ctx=canvas.getContext('2d');
  skip.textContent=tr('跳过','Skip')+' ›';panel.setAttribute('aria-label',tr('跟着丝氨酸去旅行','Follow serine through the body'));
  const models=digestionStructures(E);let current=-1,paper,leavingAt=null;
  let time=0;
  function leave(){if(leavingAt===null)leavingAt=time;}
  function key(e){if(e.key==='Escape'){e.preventDefault();leave();}}
  skip.hidden=review;
  if(!review){skip.onclick=leave;window.addEventListener('keydown',key);}
  document.body.append(panel);
  return {
    ready:models.ready,
    draw(t){
      time=t;
      const w=panel.clientWidth,h=panel.clientHeight;
      const dpr=Math.min(devicePixelRatio,1.65,1800/Math.max(1,w,h));
      if(w&&h){
        const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
        if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
        if(!paper||paper.width!==w||paper.height!==h)paper=waterLight(w,h);
        ctx.setTransform(dpr,0,0,dpr,0,0);drawDigestion(ctx,t,w,h,tr,models,paper);
      }
      const end=leavingAt===null?digestionDuration:Math.min(digestionDuration,leavingAt+.48);
      const index=cues.findLastIndex(cue=>t>=cue[0]);
      if(index!==current){
        const cue=cues[index];place.textContent=cue[zh?1:2];caption.textContent=cue[zh?3:4];current=index;
      }
      const next=cues[index+1]?.[0]??digestionDuration;
      caption.style.opacity=ease(t,cues[index][0],cues[index][0]+.25)*(review&&index===cues.length-1?1:1-ease(t,next-.18,next));
      panel.style.opacity=review?1:1-ease(t,end-.47,end);
      return t>=end;
    },
    dispose(){window.removeEventListener('keydown',key);models.dispose();panel.remove();}
  };
}
