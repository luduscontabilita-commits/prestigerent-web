/* IL SEGNALIBRO «MANDA AL PANNELLO».
 *
 * Gira DENTRO supplier.viator.com/reviews, nel browser di chi e' entrato
 * col suo account: e' l'unico posto dove le recensioni si possono leggere
 * (Viator non ha un'API e blocca i server con un 403). Legge l'elenco
 * pagina per pagina, dalla piu' recente, fino alla data passata nel
 * frammento `#pr-fino=AAAA-MM-GG` (lo mette il pulsante del pannello: la
 * recensione piu' recente gia' in coda, meno tre giorni) o, senza, fino a
 * 45 giorni fa. Poi mostra un riquadro con un pulsante: un clic copia
 * tutto negli appunti e lo manda alla scheda del pannello che l'ha aperta.
 *
 * 🔴 NON SCRIVE NIENTE SU VIATOR. Legge il testo della pagina e clicca
 * solo «Show all» (per avere il testo intero) e le frecce delle pagine.
 *
 * 🔴 DIPENDE DAI NOMI DELLE CLASSI DI VIATOR (`_reviewView_`,
 * `_reviewDate_`, ...): scritti il 26/11/2026 guardando la pagina vera. Se
 * Viator li cambia, il segnalibro trova zero recensioni e LO DICE, non
 * manda un elenco vuoto spacciandolo per «nessuna novita'».
 *
 * Le stelle: cinque cerchi, quelli pieni hanno un <circle> dentro.
 */
const sorgente = String.raw`(async()=>{
const S=ms=>new Promise(r=>setTimeout(r,ms));
const box=document.createElement('div');
box.style.cssText='position:fixed;z-index:999999;top:20px;right:20px;width:380px;padding:20px;background:#fff;border:3px solid #e8590c;border-radius:12px;font:16px Arial;box-shadow:0 8px 30px #0004';
document.body.appendChild(box);
const dì=t=>box.innerHTML='<b style="font-size:18px">Prestige Rent</b><br><br>'+t;
if(!/supplier\.viator\.com\/reviews/.test(location.href)){dì('Apri prima <b>supplier.viator.com/reviews</b>, poi premi di nuovo il segnalibro.');return;}
const m=/pr-fino=(\d{4}-\d{2}-\d{2})/.exec(location.hash);
const fino=m?new Date(m[1]+'T00:00:00'):new Date(Date.now()-45*864e5);
const btn=t=>[...document.querySelectorAll('button')].find(b=>b.innerText.trim()===t);
const card=()=>document.querySelector('[class*=_reviewView_]');
const leggi=async()=>{[...document.querySelectorAll('button')].filter(b=>b.innerText.trim()==='Show all').forEach(b=>b.click());await S(700);
return [...document.querySelectorAll('[class*=_reviewView_]')].map(v=>{const q=s=>v.querySelector(s)?.innerText.trim()||'';const ent=q('[class*=_reviewEntity_]');const r=v.querySelector('[class*=Rating__ratingIm]');const d=new Date(q('[class*=_reviewDate_]')+' 12:00');
return{data:isNaN(d)?'':d.toISOString().slice(0,10),autore:q('[class*=_reviewerAvatarName_]'),titolo:q('[class*=_reviewTitle_]'),fonte:/^Tripadvisor/i.test(ent)?'tripadvisor':'viator',prodotto:ent.replace(/^(Tripadvisor|Viator) review:\s*/i,''),testo:q('[class*=_reviewContent_]').replace(/\n?Show (all|less)$/,'').trim(),voto:r?[...r.querySelectorAll('svg')].filter(s=>s.querySelector('circle')).length||null:null}})};
if(!card()){dì('Non trovo nessuna recensione in questa pagina. Se la pagina è caricata, Viator ha cambiato il suo aspetto: avvisa Claude.');return;}
const p1=btn('<<');if(p1&&!p1.disabled){const f=card().innerText.slice(0,80);p1.click();for(let k=0;k<30;k++){await S(300);if(card()&&card().innerText.slice(0,80)!==f)break;}await S(400);}
const tutte=[];
for(let pag=1;pag<=60;pag++){dì('Leggo le recensioni... pagina '+pag+' ('+tutte.length+' finora)');
const x=await leggi();tutte.push(...x);const ult=x[x.length-1];
if(!ult||new Date(ult.data+'T12:00:00')<fino)break;
const nx=btn('>');if(!nx||nx.disabled)break;const f=card().innerText.slice(0,80);nx.click();
let cambiata=false;for(let k=0;k<40;k++){await S(300);if(card()&&card().innerText.slice(0,80)!==f){cambiata=true;break;}}if(!cambiata)break;await S(400);}
const voci=tutte.filter(v=>v.data&&new Date(v.data+'T12:00:00')>=fino);
const pacco=JSON.stringify({prestige:'recensioni-viator',voci});
dì('Lette <b>'+voci.length+'</b> recensioni (dal '+fino.toLocaleDateString('it-IT')+').<br><br><button id=prgo style="width:100%;padding:14px;font-size:18px;background:#e8590c;color:#fff;border:0;border-radius:8px;cursor:pointer">MANDA AL PANNELLO</button><div id=prok style="margin-top:10px;font-size:14px"></div>');
document.getElementById('prgo').onclick=async()=>{let ok='';const esito=document.getElementById('prok');esito.innerHTML='Copio...';
try{if(window.opener){window.opener.postMessage(pacco,'https://prestigerent.com');ok='Mandate alla scheda del pannello. ';}}catch(e){}
try{await Promise.race([navigator.clipboard.writeText(pacco),S(3000).then(()=>{throw 0})]);ok+='Copiate negli appunti. ';}catch(e){
try{const t=document.createElement('textarea');t.value=pacco;document.body.appendChild(t);t.select();if(document.execCommand('copy'))ok+='Copiate negli appunti. ';t.remove();}catch(e2){}}
esito.innerHTML=(ok||'Non sono riuscito a mandarle: riprova.')+'<br><b>Torna alla scheda del pannello.</b> Se non sono arrivate da sole, premi lì il pulsante blu HO FINITO SU VIATOR.';};
})()`;

/** L'indirizzo da trascinare nella barra dei preferiti. */
export const SEGNALIBRO_VIATOR = 'javascript:' + encodeURIComponent(sorgente);
