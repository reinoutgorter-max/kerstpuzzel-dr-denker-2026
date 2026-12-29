// Haalt de reacties live op bij roderik.net en ordent ze per rebusnummer.
const HINTS=(()=>{
const PAGINA='https://roderik.net/dr-denker-kerstpuzzel-2026/';
const API='https://roderik.net/wp-json/wp/v2/comments?post=4500&per_page=100&order=asc&orderby=date_gmt&_fields=id,parent,author_name,date,content';
const SLEUTEL='drdenker2026-hints', UUR=36e5;
const label={};
for(const [n,ids] of Object.entries(REBUSNUMMERS))for(const id of ids)label[id]=+n;

const geldig=l=>[...new Set(l.map(Number).filter(n=>n>=1&&n<=40))];
function nummersIn(t,ruim){
  const woord=ruim?'rebus\\w*|puzzel|nummer|numner|nrs?|voor|bij|hint|tip|opdracht|met|ad':'rebus\\w*|puzzel|nummer|nrs?';
  const uit=[];
  for(const m of t.matchAll(new RegExp(`\\b(?:${woord})[.:]?\\s*(\\d{1,2}(?:\\s*(?:,|en)\\s*\\d{1,2})*)\\b(?!\\s*(?:%|letter|x\\b|keer))`,'gi')))uit.push(...m[1].match(/\d+/g));
  const begin=t.match(/^\s*(\d{1,2})\s*[:.]/);
  if(begin)uit.push(begin[1]);
  return geldig(uit);
}
// Zinnen die alleen om een hint vragen, bedanken of zeggen dat iemand vastzit
const RUIS=[
  /\b(hints?|hit|tips?|hulp|helpen|helpt|idee)\b.*\b(graag|gaarne|s\.?v\.?p|aub|gezien|welkom|nodig|geven)\b/i,
  /\b(graag|gaarne|iemand|wie|mag ik|zoek|weet|kan|heb je|nog|geen)\b.*\b(hints?|hit|tips?|hulp|helpen|helpt|help|idee)\b/i,
  /^(een |nog een |goede )?(hints?|tips?)( graag| nodig)?( (voor|bij))?( (rebus\w*|puzzel|nummer|nr))?\s*\d*( graag)?$/i,
  /\b(dank|bedankt|dankjewel|dankje|thanks|top|gelukt|gevonden|opgelost)\b/i,
  /\b(heb|weet) (je |ik |jij )?('?m|hem)\b(?! niet)|^(ha|aha|ja|nee|ok|oke|sorry|haha\w*|goede (hint|tip)|goeie (hint|tip))$/i,
  /\b(kom|kwam) (ik )?er\b.*\b(niet|uit)\b|\bkom niet (verder|uit)\b|\bsnap (ik )?(het|er|hem|'?m|deze|t)\b.*\b(niet|niks|niets)\b/i,
  /^(rebus\w*|puzzel|nummer|nr)?\s*\d*$/i];
function isHint(t){
  return t.replace(/\bnr\./gi,'nr').split(/[.!?…\n]+/).map(z=>z.replace(/^[\s,:;-]+|[\s,:;-]+$/g,'').replace(/^(rebus\w*|puzzel|nummer|nr)?\s*\d+\s*[:,]?\s*(?=\D)/i,''))
    .some(z=>/[a-z0-9]/i.test(z)&&!RUIS.some(r=>r.test(z)));
}
function orden(ruw){
  const op=new Map(),alle=ruw.map(c=>{
    const d=new DOMParser().parseFromString(c.content.rendered.replace(/<br\s*\/?>|<\/p>/gi,'$&\n'),'text/html');
    const n=new DOMParser().parseFromString(c.author_name||'','text/html').body.textContent.trim();
    const x={id:c.id,ouder:c.parent,naam:n||'Anoniem',datum:c.date,tekst:d.body.textContent.replace(/\n\s*\n+/g,'\n').trim()};
    op.set(x.id,x);return x});
  const nrs=x=>{
    if(x.nrs)return x.nrs;
    x.nrs=[];                       // beschermt tegen kringen
    const o=op.get(x.ouder);
    x.nrs=label[x.id]?geldig([label[x.id],...nummersIn(x.tekst,false)]):nummersIn(x.tekst,true);
    if(!x.nrs.length&&o)x.nrs=nrs(o).slice(0,1);
    return x.nrs};
  for(const x of alle){nrs(x);x.hint=isHint(x.tekst);x.op=op.get(x.ouder)}
  return alle.sort((a,b)=>a.datum<b.datum?-1:1);
}
let geheugen=null,bezig=null;
async function haal(){
  const pak=async p=>{const r=await fetch(`${API}&page=${p}`,{credentials:'omit',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return[await r.json(),+r.headers.get('X-WP-TotalPages')]};
  const [een,n]=await pak(1);
  const rest=await Promise.all(Array.from({length:Math.max(0,n-1)},(_,i)=>pak(i+2)));
  const ruw=[een,...rest.map(r=>r[0])].flat();
  try{localStorage.setItem(SLEUTEL,JSON.stringify({tijd:Date.now(),ruw}))}catch{}
  return{tijd:Date.now(),alle:orden(ruw)};
}
// Reacties worden een uur bewaard, zodat roderik.net niet bij elke hint wordt belast
function laad(vers){
  if(bezig)return bezig;
  if(!geheugen)try{const b=JSON.parse(localStorage.getItem(SLEUTEL));if(b)geheugen={tijd:b.tijd,alle:orden(b.ruw)}}catch{}
  if(!vers&&geheugen&&Date.now()-geheugen.tijd<UUR)return Promise.resolve(geheugen);
  return bezig=haal().then(g=>geheugen=g).catch(e=>{if(geheugen)return{...geheugen,oud:true};throw e}).finally(()=>bezig=null);
}
return{laad,orden,PAGINA};
})();
