import {ease} from '../muscle-model.js';
import {waterLight} from '../science-art.js';
import {lensChapters} from './crystallin.js';
import {lensModels} from './crystallin-model.js';
import {drawCrystallin} from './crystallin-art.js';

export function crystallinFilm(E,id,zh,{review=false}={}){
  const tr=(cn,en)=>zh?cn:en,{duration,cues}=lensChapters[id];
  const models=lensModels(E),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const panel=document.createElement('section'),plate=document.createElement('canvas');
  panel.className='counter-film digestion-film eye-film';panel.lang=zh?'zh':'en';
  panel.setAttribute('aria-label',tr('晶状体蛋白','Lens crystallins'));
  panel.innerHTML='<canvas aria-hidden="true"></canvas><span class="digestion-place"></span><p class="sam-caption" aria-live="polite"></p><button type="button" class="sam-skip"></button>';
  const [canvas,place,caption,skip]=panel.children,c=canvas.getContext('2d');
  let field,index=-1,skipped=null,now=0;
  function leave(){skipped??=now;}
  skip.hidden=review;skip.textContent=tr('跳过','Skip')+' ›';skip.onclick=leave;
  document.body.append(panel);
  return {
    ready:models.loaded,leave,
    draw(t){
      now=t;
      const w=panel.clientWidth,h=panel.clientHeight,dpr=Math.min(devicePixelRatio,1.65,1800/Math.max(1,w,h));
      const end=skipped===null?duration:Math.min(duration,skipped+.42);
      if(w&&h){
        if(!field||field.width!==w||field.height!==h){
          field=waterLight(w,h);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
        }
        c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
        drawCrystallin(c,w,h,t,id,tr,models,field,plate,reduced.matches);
      }
      const i=cues.findLastIndex(row=>t>=row[0]);
      if(i!==index){
        index=i;const cue=cues[i];place.textContent=cue[zh?1:2];caption.textContent=cue[zh?3:4];
      }
      const next=cues[i+1]?.[0]??duration;
      caption.style.opacity=ease(t,cues[i][0],cues[i][0]+.24)*(review&&i===cues.length-1?1:1-ease(t,next-.2,next));
      if(!review){
        if(t<.71&&!reduced.matches)panel.style.clipPath='circle('+ease(t,0,.71)*74+'vmax at 50% 46%)';
        else panel.style.clipPath='none';
        panel.style.opacity=ease(t,0,.25)*(1-ease(t,end-.42,end));
      }
      return t>=end;
    },
    dispose(){models.dispose();panel.remove();}
  };
}
