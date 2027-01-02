export const playerName='Tomori';

export function usesChinese(search=location.search){
  const lang=new URLSearchParams(search).get('lang')?.toLowerCase();
  return lang==='ch'||/^zh(?:-|$)/.test(lang);
}

if(typeof document!=='undefined')document.documentElement.lang=usesChinese()?'zh-CN':'en';
