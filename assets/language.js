export const playerName='Tomori';

export function usesChinese(){
  const lang=new URLSearchParams(location.search).get('lang')?.toLowerCase();
  if(lang==='ch'||/^zh(?:-|$)/.test(lang))return true;
  if(/^en(?:-|$)/.test(lang))return false;
  return /^zh(?:-|$)/i.test(navigator.language);
}
