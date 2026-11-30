/* IL SEGNALIBRO «PUBBLICA APPROVATE».
 *
 * Gira DENTRO supplier.viator.com/reviews, nel browser di chi e' entrato.
 * Riceve dal pannello l'elenco delle risposte approvate e pronte (dalla
 * scheda che l'ha aperto, o dagli appunti se il login ha rotto il legame),
 * e per ognuna:
 *   1. cerca la recensione pagina per pagina, dalla piu' recente;
 *   2. la CONFRONTA: autore uguale, titolo uguale (o uno inizio
 *      dell'altro, il portale tronca), data uguale. Un «quasi» non basta:
 *      incollare sotto la recensione sbagliata non si ripara;
 *   3. se sotto c'e' gia' una risposta nostra, non la rifa': «gia' fatta»;
 *   4. «Respond to review», incolla, ruolo «Guest relations manager»,
 *      Submit UNA volta;
 *   5. RILEGGE la scheda: il nostro testo deve comparire li' sotto. Solo
 *      allora e' «fatta». Se no e' «errore» e il giro SI FERMA: uno che
 *      sbaglia una volta e continua ne sbaglia dieci.
 * IL RITMO, deciso dalla proprieta' il 30/11/2026 («qualche secondo
 * random, al centesimo»; «4-5 minuti IN TOTALE, non di piu'»):
 *  - dentro ogni risposta pause a caso al centesimo: lettura 1,5-4 s,
 *    dopo Respond 1-3 s, dopo l'incolla 2-5 s, dopo il ruolo 1-3 s;
 *  - fra una risposta e l'altra 25-50 s;
 *  - al massimo 5 per giro, e il giro si chiude entro 4 minuti e mezzo:
 *    le altre restano approvate per il giro dopo.
 * Niente digitazione lettera per lettera: chi risponde incolla, e un
 * tasto premuto da un programma il browser lo marca comunque come tale.
 * Alla fine un pulsante rimanda l'esito al pannello, che segna le
 * pubblicate.
 *
 * 🔴 DIPENDE DAI NOMI DELLE CLASSI DI VIATOR e dalla finestra di risposta
 * vista il 28/11/2026 (textarea, select «Your business role», «Submit»).
 * Se cambiano, il confronto o la rilettura falliscono e il segnalibro
 * si ferma dicendo perche', senza segnare niente come pubblicato.
 *
 * Il testo sta in un template String.raw: niente apici inversi dentro.
 */
const sorgente = String.raw`(async()=>{
const S=ms=>new Promise(r=>setTimeout(r,ms));
const P=(a,b)=>S(Math.round((a+Math.random()*(b-a))*100)*10);
const T0=Date.now();const MAXGIRO=270e3;const MAXVOCI=5;
const box=document.createElement('div');
box.style.cssText='position:fixed;z-index:999999;top:20px;right:20px;width:400px;max-height:80vh;overflow:auto;padding:20px;background:#fff;border:3px solid #2f9e44;border-radius:12px;font:16px Arial;box-shadow:0 8px 30px #0004';
document.body.appendChild(box);
const dì=t=>box.innerHTML='<b style="font-size:18px">Prestige Rent: pubblico le approvate</b><br><br>'+t;
if(!/supplier\.viator\.com\/reviews/.test(location.href)){dì('Apri prima <b>supplier.viator.com/reviews</b>, poi premi di nuovo il segnalibro.');return;}
const leggiPacco=t=>{try{const p=JSON.parse(t);if(p&&p.prestige==='pubblica-viator'&&Array.isArray(p.voci))return p.voci;}catch(e){}return null;};
let voci=null;
if(window.opener){dì('Chiedo l&rsquo;elenco al pannello...');
voci=await new Promise(res=>{const h=e=>{if(e.origin!=='https://prestigerent.com')return;const v=leggiPacco(e.data);if(v){removeEventListener('message',h);res(v);}};addEventListener('message',h);try{window.opener.postMessage(JSON.stringify({prestige:'pronto-pubblica'}),'https://prestigerent.com');}catch(e){}setTimeout(()=>{removeEventListener('message',h);res(null);},2500);});}
if(!voci){try{voci=leggiPacco(await navigator.clipboard.readText());}catch(e){}}
if(!voci){dì('Non trovo l&rsquo;elenco. Nel pannello premi di nuovo <b>PUBBLICA SU VIATOR</b>, poi torna qui e incollalo qui sotto (Ctrl+V):<br><textarea id=prin style="width:100%;height:80px;margin-top:8px"></textarea>');
voci=await new Promise(res=>{document.getElementById('prin').addEventListener('input',e=>{const v=leggiPacco(e.target.value);if(v)res(v);});});}
if(!voci.length){dì('Nessuna risposta da pubblicare.');return;}
const rinviate=voci.length>MAXVOCI?voci.length-MAXVOCI:0;voci=voci.slice(0,MAXVOCI);
const esc=s=>String(s||'').replace(/[<>&"]/g,c=>'&#'+c.charCodeAt(0)+';');
const pulisci=s=>(s||'').toLowerCase().replace(/\s+/g,' ').replace(/[.…]+$/g,'').trim();
const z=n=>String(n).padStart(2,'0');
const giornoDi=s=>{const d=new Date(s);return isNaN(d)?'':d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());};
const btn=(t,dove)=>[...(dove||document).querySelectorAll('button')].find(b=>b.innerText.trim()===t);
const schede=()=>[...document.querySelectorAll('[class*=_reviewView_]')];
const q=(v,s)=>(v.querySelector(s)&&v.querySelector(s).innerText.trim())||'';
const visto=v=>({autore:q(v,'[class*=_reviewerAvatarName_]'),titolo:q(v,'[class*=_reviewTitle_]'),data:q(v,'[class*=_reviewDate_]')});
const combacia=(r,v)=>{const w=visto(v);if(pulisci(w.autore)!==pulisci(r.autore))return false;const a=pulisci(r.titolo),b=pulisci(w.titolo);if(a&&b&&!a.startsWith(b)&&!b.startsWith(a))return false;if(r.data&&w.data&&giornoDi(w.data)!==r.data)return false;return true;};
const inizio=t=>pulisci(t).slice(0,40);
const haNostra=(v,r)=>pulisci(v.innerText).includes(inizio(r.testo));
const giaRisposta=v=>!btn('Respond to review',v)&&/PR_Guest_Relations|Response pending/i.test(v.innerText);
const firma=()=>{const c=schede()[0];return c?c.innerText.slice(0,80):'';};
const aspettaCambio=async f=>{for(let k=0;k<40;k++){await S(300);if(schede().length&&firma()!==f)return true;}return false;};
const primaPagina=async()=>{const p=btn('<<');if(p&&!p.disabled){const f=firma();p.click();await aspettaCambio(f);await S(400);}};
const esito={prestige:'esito-pubblica',fatte:[],giaFatte:[],errori:[],nonTrovate:[]};
const restano=[...voci];
const piuVecchia=voci.map(r=>r.data).filter(Boolean).sort()[0];
const limite=piuVecchia?new Date(new Date(piuVecchia+'T12:00:00').getTime()-4*864e5):null;
let fermo=false;
const stato=t=>dì(t+'<br><br><small>Fatte '+esito.fatte.length+' di '+voci.length+(esito.giaFatte.length?', gia&rsquo; fatte '+esito.giaFatte.length:'')+'. Non chiudere questa scheda.</small>');
const pubblica=async(r,v)=>{
v.scrollIntoView({behavior:'smooth',block:'center'});await P(1.5,4);
const rb=btn('Respond to review',v);if(!rb)return 'non trovo il pulsante Respond to review';
rb.click();await P(1,3);let ta=null;for(let k=0;k<30&&!ta;k++){await S(300);ta=document.querySelector('textarea');}
if(!ta)return 'la finestra di risposta non si e&rsquo; aperta';
let dlg=ta;while(dlg&&dlg!==document.body&&!(dlg.innerText||'').includes(r.autore))dlg=dlg.parentElement;
if(!dlg||dlg===document.body){const c=btn('Cancel');if(c)c.click();return 'la finestra aperta non e&rsquo; quella di '+r.autore;}
Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(ta,r.testo);
ta.dispatchEvent(new Event('input',{bubbles:true}));ta.dispatchEvent(new Event('change',{bubbles:true}));
await P(2,5);
const sel=[...document.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.value==='GUEST_RELATIONS_MANAGER'));
if(sel){Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(sel,'GUEST_RELATIONS_MANAGER');sel.dispatchEvent(new Event('change',{bubbles:true}));}
await P(1,3);
if(ta.value.trim()!==r.testo.trim()){const c=btn('Cancel');if(c)c.click();return 'il testo non e&rsquo; entrato nella casella';}
const sb=btn('Submit');if(!sb||sb.disabled){const c=btn('Cancel');if(c)c.click();return 'il pulsante Submit non e&rsquo; attivo';}
sb.click();
for(let k=0;k<50;k++){await S(300);if(!document.querySelector('textarea'))break;}
if(document.querySelector('textarea'))return 'dopo Submit la finestra e&rsquo; rimasta aperta: guarda tu cosa dice Viator';
for(let k=0;k<20;k++){await S(500);const c=schede().find(x=>combacia(r,x));if(c&&haNostra(c,r))return null;}
return 'dopo Submit non vedo la risposta sotto la recensione: controlla a mano su Viator prima di riprovare';};
await primaPagina();
for(let giro=0;giro<3&&restano.length&&!fermo;giro++){
for(let pag=1;pag<=60&&restano.length&&!fermo;pag++){
stato('Cerco le recensioni... pagina '+pag);
let trovata=true;
while(trovata&&!fermo){trovata=false;
for(const v of schede()){const r=restano.find(x=>combacia(x,v));if(!r)continue;trovata=true;
restano.splice(restano.indexOf(r),1);
if(haNostra(v,r)||giaRisposta(v)){if(haNostra(v,r))esito.giaFatte.push(r.id);else esito.errori.push({id:r.id,perche:'su Viator c&rsquo;e&rsquo; gia&rsquo; una risposta diversa'});break;}
if(esito.fatte.length){const att=Math.round((25+Math.random()*25)*100)*10;if(Date.now()-T0+att+20e3>MAXGIRO){restano.push(r);fermo=true;esito.tempo=true;break;}const fine=Date.now()+att;while(Date.now()<fine){stato('Prossima: '+esc(r.autore)+' fra '+Math.ceil((fine-Date.now())/1000)+' secondi');await S(250);}}
stato('Pubblico la risposta a <b>'+esc(r.autore)+'</b>...');
const f0=firma();
const err=await pubblica(r,v);
if(err){esito.errori.push({id:r.id,perche:err});fermo=true;break;}
esito.fatte.push(r.id);
if(firma()!==f0){await primaPagina();pag=0;}
break;}}
if(!restano.length||fermo)break;
const ul=schede().slice(-1)[0];
if(ul&&limite){const d=new Date(visto(ul).data);if(!isNaN(d)&&d<limite)break;}
const nx=btn('>');if(!nx||nx.disabled)break;const f=firma();nx.click();if(!await aspettaCambio(f))break;await S(400);}
if(restano.length&&!fermo)await primaPagina();else break;}
const dopo=rinviate+(esito.tempo?restano.length:0);
esito.nonTrovate=esito.tempo?[]:restano.map(r=>r.id);delete esito.tempo;
const pacco=JSON.stringify(esito);
const err=esito.errori.length?'<br><span style="color:#c92a2a"><b>Fermato:</b> '+esito.errori.map(e=>e.perche).join('; ')+'</span>':'';
dì('Pubblicate <b>'+esito.fatte.length+'</b> di '+voci.length+'.'+(esito.giaFatte.length?' Gia&rsquo; presenti: '+esito.giaFatte.length+'.':'')+(esito.nonTrovate.length?' Non trovate: '+esito.nonTrovate.length+' (restano approvate).':'')+(dopo?'<br>Altre <b>'+dopo+'</b> al prossimo giro: un giro dura al massimo 4-5 minuti.':'')+err+'<br><br><button id=prgo style="width:100%;padding:14px;font-size:18px;background:#2f9e44;color:#fff;border:0;border-radius:8px;cursor:pointer">SEGNA NEL PANNELLO</button><div id=prok style="margin-top:10px;font-size:14px"></div>');
try{if(window.opener){window.opener.postMessage(pacco,'https://prestigerent.com');document.getElementById('prok').innerHTML='<b>Gia&rsquo; mandato al pannello.</b> Il pulsante serve solo se il pannello non si e&rsquo; aggiornato.';}}catch(e){}
document.getElementById('prgo').onclick=async()=>{let ok='';const o=document.getElementById('prok');o.innerHTML='Mando...';
try{if(window.opener){window.opener.postMessage(pacco,'https://prestigerent.com');ok='Mandato alla scheda del pannello. ';}}catch(e){}
try{await Promise.race([navigator.clipboard.writeText(pacco),S(3000).then(()=>{throw 0})]);ok+='Copiato negli appunti. ';}catch(e){
try{const t=document.createElement('textarea');t.value=pacco;document.body.appendChild(t);t.select();if(document.execCommand('copy'))ok+='Copiato negli appunti. ';t.remove();}catch(e2){}}
o.innerHTML=(ok||'Non sono riuscito a mandarlo: riprova.')+'<br><b>Torna alla scheda del pannello.</b> Se non si e&rsquo; aggiornato da solo, premi li&rsquo; il pulsante blu HO FINITO SU VIATOR.';};
})()`;

/** L'indirizzo da trascinare nella barra dei preferiti. */
export const SEGNALIBRO_PUBBLICA = 'javascript:' + encodeURIComponent(sorgente);
