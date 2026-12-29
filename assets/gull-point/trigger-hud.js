import {goal} from './trigger-set.js';
import {pad} from '../dualsense.js';

export function triggerHud(root,t){
  root.dataset.device='triggers';
  const heading=root.querySelector('.lift-heading');
  const controls=root.querySelector('.lift-controls');
  const caption=controls.querySelector('p');
  const info=document.createElement('div');info.className='lift-feedback';info.setAttribute('role','status');controls.prepend(info);
  const bars=['L2','R2'].map(key=>{
    const bar=document.createElement('aside');bar.className='trigger-gauge';bar.dataset.hand=key;
    bar.innerHTML='<b>'+key+'</b><div><i></i><em></em></div><span></span>';
    root.append(bar);
    return {bar,fill:bar.querySelector('i'),label:bar.lastChild};
  });
  const names={
    curl:t('交替锤式弯举','Hammer curls'),bench:t('哑铃卧推','Bench press'),
    raise:t('前举与侧平举','Split raises'),press:t('弯举接推举','Curl to press')
  };
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  return s=>{
    const target=goal(s),failed=s.phase==='failed',ready=s.phase==='ready';
    const high=target[0]+target[1];
    root.classList.toggle('over-speed',failed);
    root.classList.toggle('near-speed',s.warning);
    let cue;
    if(failed){
      const key=s.side?'R2':'L2';
      cue=key+(s.reason==='fastUp'?t(' 举得太快！',' went up too fast!'):t(' 放得太快！',' came down too fast!'));
    }else if(ready)cue=t('松开两侧扳机，准备起步。','Release both triggers to start.');
    else if(s.held>0)cue=t('稳住…','Hold steady…');
    else if(!high)cue=t('慢慢松开，放回起点。','Ease off slowly, all the way down.');
    else if(s.exercise==='raise')cue=s.reps===2?t('同时慢压。左手向前，右手向外。','Press slowly. Left forward, right out.'):t('同时慢压。右手向前，左手向外。','Press slowly. Right forward, left out.');
    else if(s.exercise==='press')cue=t('慢压过半到肩前，再压到底举过头。','Halfway to the shoulders, then press fully overhead.');
    else if(high===2&&s.step===1)cue=t('稳住高侧，另一手慢慢跟上。','Keep one up. Slowly press the other.');
    else if(high===2)cue=t('慢慢压下两侧扳机，一起推起。','Squeeze both triggers slowly together.');
    else if(s.step===2)cue=target[0]?t('稳住 L2，慢松 R2。','Hold L2. Ease off R2.'):t('稳住 R2，慢松 L2。','Hold R2. Ease off L2.');
    else cue=target[0]?t('只慢压 L2，右手放低。','Slowly press L2. Keep the right down.'):t('只慢压 R2，左手放低。','Slowly press R2. Keep the left down.');
    write(heading.querySelector('h2'),names[s.exercise]);
    write(heading.querySelector('p'),cue);
    write(heading.querySelector('.lift-set-count'),t('已完成 ','Completed ')+s.reps+' / '+(s.bench?4:5));
    const caution=s.reason==='fastUp'?t('哎呀，别猛抬！小心拉伤。','Easy on the way up! Don’t strain a muscle.'):
      t('哎呀，慢慢放！小心拉伤。','Lower it gently! Don’t strain a muscle.');
    write(info,failed?caution:
      s.warning?t('再慢一点','Slow down'):pad.feedback?t('自适应阻力','Adaptive resistance'):pad.link==='Gamepad'?t('普通扳机 · 无硬件阻力','Standard triggers · No hardware resistance'):t('扳机深度','Trigger travel'));
    write(caption,failed?t('这次不计，松开两侧扳机再试一次。','Rep missed. Release both triggers and retry.'):t('按到金线停稳 · 举起、放下各约 1 秒','Hold at the gold mark · 1 second up, 1 down'));
    bars.forEach(({bar,fill,label},i)=>{
      const v=pad.depth[i],up=target[i],ok=up?v>=.90:v<.075;
      const fault=failed&&s.side===i;
      bar.classList.toggle('rushed',fault);
      bar.classList.toggle('up',!!up);bar.classList.toggle('aligned',ok);
      fill.style.transform='scaleY('+v+')';
      write(label,fault?t('太快！','Too fast!'):ok?(up?t('稳住','Hold'):t('放松','Rest')):up?t('慢压','Lift'):t('慢松','Lower'));
    });
  };
}
