export function golfHud(zh,selectStage){
  const t=(cn,en)=>zh?cn:en;
  const prompt=document.createElement('button');prompt.className='egg-talk golf-enter';prompt.hidden=true;
  const touch=matchMedia('(pointer: coarse)').matches;
  prompt.innerHTML=(touch?'':'<kbd>E</kbd>')+'<span></span>';
  const root=document.createElement('section');root.className='golf-play';root.hidden=true;root.lang=zh?'zh':'en';
  root.setAttribute('aria-label',t('迷你高尔夫','Mini golf'));
  root.innerHTML=`<canvas class="golf-view" tabindex="-1" aria-label="${t('推杆球场','Putting green')}"></canvas>
    <header class="golf-card golf-heading"><div class="golf-kicker"></div><h2></h2><p class="golf-hint"></p>
      <div class="golf-score-key">${t('各关最佳杆数','Best strokes by stage')}</div>
      <nav class="golf-rounds" aria-label="${t('关卡','Stages')}"></nav></header>
    <div class="golf-actions"><button class="golf-retry">${t('重开','Restart')}</button><button class="golf-exit">${t('离开','Leave')}</button></div>
    <div class="golf-card golf-meter"><div class="golf-line"><span class="golf-count"></span><span class="golf-best"></span></div>
      <label>${t('力度','Power')} <output></output></label><div class="golf-track"><i></i></div></div>
    <p class="golf-card golf-keys">${touch?t('向后拖动蓄力，松开击球','Pull back to aim and set power. Release to putt.'):t('鼠标向后拖，松开击球 · A/D 或 ←/→ 瞄准 · W/S 或 ↑/↓ 调力度 · 空格击球','Drag back and release · A/D or ←/→ to aim · W/S or ↑/↓ for power · Space to putt')}</p>
    <div class="golf-notice" role="status"></div>
    <div class="golf-card golf-score" hidden><div class="golf-result-tag"></div><h2></h2><p></p><button></button></div>`;
  const q=selector=>root.querySelector(selector);
  const nav=q('.golf-rounds');
  function updateCard(index,records){
    if(nav.childElementCount!==records.length){
      nav.replaceChildren(...records.map((_,i)=>{
        const cell=document.createElement('div'),button=document.createElement('button'),score=document.createElement('small');
        button.type='button';button.textContent=i+1;button.onclick=()=>selectStage(i);
        score.setAttribute('aria-hidden','true');score.append(document.createTextNode(''),document.createElement('span'));
        cell.append(button,score);return cell;
      }));
    }
    records.forEach((n,i)=>{
      const cell=nav.children[i],button=cell.firstElementChild;
      const label=t('第 '+(i+1)+' 关','Stage '+(i+1));
      const unit=t(' 杆',n===1?' stroke':' strokes');
      const bestLabel=n?t('最佳 ','Best ')+n+unit:t('未通关','Not completed');
      const score=cell.lastElementChild;
      score.firstChild.nodeValue=n||'—';score.lastChild.textContent=n?unit:'';
      button.disabled=i>0&&!records[i-1];button.setAttribute('aria-current',i===index?'step':'false');
      button.setAttribute('aria-label',label+' · '+bestLabel);cell.title=bestLabel;
    });
    best.textContent=records[index]?t('最佳 ','Best ')+records[index]:'';
  }
  document.body.append(prompt,root);
  const result=q('.golf-score'),next=result.querySelector('button'),notice=q('.golf-notice');
  const count=q('.golf-count'),best=q('.golf-best'),fill=q('.golf-track i'),output=q('output');
  return {root,prompt,canvas:q('canvas'),retry:q('.golf-retry'),exit:q('.golf-exit'),next,notice,result,
    approach(name){prompt.lastChild.textContent=t('玩迷你高尔夫 · ','Play mini golf · ')+name;},
    stage(course,stage,index,records){
      const progress=(index+1)+' / '+records.length;
      q('.golf-kicker').textContent=course+'  ·  '+t('第 '+progress+' 关','Stage '+progress)+'  ·  '+t('标准杆 ','Par ')+stage.par;
      q('.golf-heading h2').textContent=stage.title[zh?0:1];q('.golf-hint').textContent=stage.hint[zh?0:1];
      updateCard(index,records);
      result.hidden=true;notice.textContent='';
    },
    strokes(n){count.textContent=t('杆数 ','Strokes ')+n;},
    power(value){const percent=Math.round(value*100)+'%';if(output.textContent!==percent){output.textContent=percent;fill.style.width=percent;}},
    score(course,stage,index,strokes,records){
      result.firstChild.textContent=course+'  ·  '+t('第 '+(index+1)+' 关','Stage '+(index+1));
      result.querySelector('h2').textContent=strokes===1?t('一杆进洞！','Hole in one!'):t('进洞！','In the cup!');
      updateCard(index,records);
      const last=index===records.length-1;
      const line=t(strokes+' 杆完成，标准杆 '+stage.par,strokes+(strokes===1?' stroke':' strokes')+' · Par '+stage.par);
      result.querySelector('p').textContent=last?line+t('。全场最佳合计 ',' · Best card ')+records.reduce((a,b)=>a+b,0)+t(' 杆',' strokes'):line;
      next.textContent=last?t('返回公园','Back to the park'):t('布置下一关','Set up next stage');
      notice.textContent='';result.hidden=false;next.focus({preventScroll:true});
    }
  };
}
