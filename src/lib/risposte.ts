import { esempiPer, FATTI_SAVERIO } from './stile-saverio.ts';
/* COME SI RISPONDE A UNA RECENSIONE.
 *
 * Questo file e' l'unica fonte dei criteri: li usa il modello (finiscono
 * nel prompt), li mostra la schermata (si leggono accanto al testo) e li
 * controlla il codice (le prove qui sotto non chiedono niente a nessuno).
 * Tre usi, una sola scrittura: se un criterio cambia, cambia in tutti e
 * tre i posti insieme.
 *
 * ── 🔴 PERCHE' I CRITERI SONO GENERICI ────────────────────────────────
 * Regola della proprieta', ripetuta fino a diventare legge: «devono
 * essere CRITERI GENERICI CHE VALGONO SEMPRE». Non «ringrazia per la
 * visita a San Gimignano»: quello e' un caso. «Nomina la cosa concreta
 * che ha scritto lui» e' un criterio -- vale per San Gimignano, per il
 * pranzo, per l'autista e per il tour che non c'entra niente.
 *
 * Un criterio scritto sul caso particolare funziona dieci volte e poi
 * produce una risposta assurda sull'undicesima. Un criterio generico non
 * va mai aggiornato.
 *
 * ── PERCHE' IL CODICE CONTROLLA, INVECE DI FIDARSI ────────────────────
 * Il modello sbaglia in modi prevedibili: allunga, promette rimborsi che
 * non puo' promettere, infila le frasi da ufficio stampa, dimentica il
 * nome. Sono tutte cose che si misurano senza AI, e misurarle costa zero.
 * Quello che si puo' controllare non si spera.
 *
 * ── 🔴 LA COSA CHE NON SI FA MAI ──────────────────────────────────────
 * Una risposta pubblica non smentisce il cliente. Non si dice a qualcuno,
 * davanti a tutti, che si sbaglia -- anche quando si sbaglia. Chi legge
 * non e' chi ha scritto: e' il prossimo che deve prenotare, e quello
 * guarda come reagisci, non chi ha ragione.
 */

/** Una recensione, come serve qui: il minimo per poter rispondere. */
export type Recensione = {
  id: number;
  fonte: string;
  autore: string | null;
  voto: number | null;
  titolo: string | null;
  testo: string;
  lingua: string | null;
  tour_slug: string | null;
  data: string | null;
};

/* ─────────────────────────────────────────────────────────────────────
   I CRITERI, UNA RIGA PER REGOLA.

   Scritti per essere LETTI da una persona in interfaccia, non solo
   infilati in un prompt: per questo sono frasi intere e non sigle, e per
   questo l'ordine conta -- i primi tre sono quelli che distinguono una
   risposta vera da un modulo prestampato.
   ───────────────────────────────────────────────────────────────────── */

export const CRITERI: readonly string[] = [
  'LA LINGUA DI CHI HA SCRITTO. Si risponde nella sua lingua, sempre: chi legge la risposta è lui, non noi.',
  'LA COSA CONCRETA CHE HA NOMINATO LUI. Un posto, una persona, un piatto, un momento: è la prova che la recensione è stata letta davvero. Senza questo, qualunque risposta sembra prestampata — perché lo è.',
  'IL SUO NOME, se c’è. Costa niente e cambia tutto.',
  'LA LUNGHEZZA LA DECIDE LA RECENSIONE, NON UN MODELLO FISSO. Se è una CRITICA: lunga e circostanziata, i punti che ha nominato lui uno per uno, ciascuno con qualcosa di concreto — cosa si fa in quel momento del giro, perché si va in quella cantina, com’è fatta quella giornata; da 120 a 250 parole, tre o quattro capoversi. Se è POSITIVA: si risponde come a una persona contenta, e la misura la detta lei — ha scritto due righe? due righe calde; ha raccontato la giornata? tre o quattro capoversi che entrano nel merito di quello che ha raccontato; una o due emoji se il tono le regge, mai di più. E LE RISPOSTE NON DEVONO SOMIGLIARSI FRA LORO: stessa apertura, stessa lunghezza e stessa chiusura su venti risposte in fila sono la firma di un programma.',
  'UMILTA’: NON CI SI LODA MAI DA SOLI. Il complimento l’ha fatto il cliente, e ripeterlo da parte nostra lo svuota. Vietato dire che le nostre guide sono fantastiche, che il servizio è eccellente, che siamo i migliori, che siamo orgogliosi di qualcosa. Si ringrazia, si gira il merito alla persona che c’era quel giorno, e si parla di quello che è SUCCESSO — non di quanto siamo bravi.',
  'LA VOCE È QUELLA DI SAVERIO (gli esempi qui sotto): saluto col nome («Hello Anna!»), grazie per la recensione, il merito girato alla guida e all’autista per nome, «I’ll forward your message to Leo», l’invito per un altro wine tour. Le sue formule si usano; quello che non si fa è COPIARE un esempio tale e quale, o aprire due risposte di fila con la stessa frase. Restano fuori solo «ci scusiamo per il disagio» e «la vostra soddisfazione è la nostra priorità».',
  'NON SI INVENTA NIENTE. Nessun dettaglio che non stia nella recensione o nei fatti noti del servizio. Mai un prezzo, mai un orario, mai il nome di una persona non citata.',
  'NON SI PROMETTE QUELLO CHE NON SI PUÒ DECIDERE. Rimborsi, sconti, omaggi: chi scrive la risposta non li decide, e una promessa pubblica non si ritira.',
  'SULLE CRITICHE: si riconosce il fatto, non si giustifica, e si sposta il seguito in privato una volta sola. Non si smentisce il cliente in pubblico, nemmeno quando ha torto: chi legge è il prossimo cliente, e guarda come reagisci.',
  'L’INVITO A TORNARE SOLO SE LA RECENSIONE È BUONA. Dopo una critica suona falso, e peggiora quello che era solo un problema.',
  'FIRMA COL NOME DELL’AZIENDA, non «il team». Una risposta è di qualcuno.',
  'NIENTE PAROLE CHIAVE INFILATE PER GOOGLE. Le risposte non posizionano, e si vede subito quando una frase è scritta per un motore invece che per una persona.',
];

/* Le frasi che tradiscono il modulo prestampato. Si controllano in
   italiano e in inglese perche' sono le due lingue in cui il modello
   ricade quando non ha niente da dire. L'elenco e' volutamente corto:
   sono le formule, non le parole comuni. */
const FRASI_VUOTE: readonly { frase: RegExp; perche: string }[] = [
  { frase: /ci scusiamo per (il|ogni) disagi/i, perche: 'formula da ufficio stampa' },
  { frase: /we (sincerely )?apologi[sz]e for (any|the) inconvenience/i, perche: 'formula da ufficio stampa' },
  { frase: /la (vostra|sua) soddisfazione [eè]'? (la nostra|il nostro)/i, perche: 'formula da ufficio stampa' },
  { frase: /your satisfaction is our (top )?priority/i, perche: 'formula da ufficio stampa' },
  /* 🔴 Trovata il 22/10/2026 su una recensione da una stella: il modello
     non usa la formula vietata, la RIGIRA -- «your feedback about X is
     very valuable». Dice la stessa cosa, cioe' niente, e suona peggio
     perche' sembra che si stia archiviando una pratica. La regola vale
     per la formula in qualunque ordine, non per la frase esatta. */
  { frase: /(feedback|suggerimento)[^.!?]{0,40}\b(valuable|preziosi|molto utile|very useful|important)/i, perche: 'il feedback «preziosissimo»: formula da ufficio stampa rigirata' },
  { frase: /\b(prendere|terro|terremo|take) .{0,25}(in considerazione|into account)\b/i, perche: 'promessa generica di «tenerne conto»: non dice cosa cambia' },
  /* solo in FIRMA: «our team» / «the whole team» nel corpo li usa anche
     Saverio (30/11/2026); e' la firma «The Prestige team» che non va */
  { frase: /(^|\n)\s*(il team di\b.*|the .{0,20}team)\s*$/i, perche: 'firma impersonale: si firma col nome dell’azienda' },
];

/* 🔴 L'AUTOELOGIO, vietato dalla proprieta' il 23/10/2026: «evita
   assolutamente di autolodarsi, umilta'».
   Non e' una questione di buon gusto, e' di efficacia: il complimento
   l'ha gia' fatto il cliente, e ripeterlo da parte dell'azienda lo
   svuota. «Our guides are fantastic» scritto da noi sotto una recensione
   che dice «the guide was fantastic» toglie valore proprio a quella
   frase. E chi legge dopo lo sente subito.
   Si pesa, non si blocca: una frase puo' sembrare autoelogio e non
   esserlo, e chi approva deve poter decidere. */
const AUTOELOGIO: readonly { frase: RegExp; perche: string }[] = [
  {
    frase: /\bour\s+(?:\w+\s+){0,2}(amazing|wonderful|fantastic|excellent|exceptional|outstanding|incredible|best|passionate|expert|professional|dedicated)\b/i,
    perche: 'autoelogio: parla delle nostre cose con un aggettivo di lode',
  },
  {
    frase: /\b(we|our team)\s+(are|is)\s+(the\s+)?(best|proud|passionate|committed|dedicated)\b/i,
    perche: 'autoelogio: dice quanto siamo bravi',
  },
  { frase: /\bwe (take |)pride\b/i, perche: 'autoelogio: «we take pride»' },
  { frase: /\bcommitment to (excellence|quality)\b/i, perche: 'autoelogio da brochure' },
  { frase: /\bwe always (strive|aim|try) to\b/i, perche: 'autoelogio: promessa generica su noi stessi' },
  { frase: /\bsiamo (orgogliosi|fieri|i migliori)\b/i, perche: 'autoelogio: dice quanto siamo bravi' },
  {
    frase: /\bl[ae] nostr[ae]\s+(?:\w+\s+){0,2}(fantastic|eccellent|eccezional|migliori|straordinari)/i,
    perche: 'autoelogio: parla delle nostre cose con un aggettivo di lode',
  },
  { frase: /\bil nostro (impegno|obiettivo)\b/i, perche: 'autoelogio da brochure' },
];

/* Le promesse che chi scrive la risposta non puo' prendere. Qui non si
   pesa: si blocca. Una di queste, pubblicata, e' un impegno dell'azienda. */
const PROMESSE: readonly { frase: RegExp; perche: string }[] = [
  { frase: /\brimbors/i, perche: 'promette un rimborso' },
  { frase: /\brefund/i, perche: 'promette un rimborso' },
  { frase: /\bsconto\b|\bscontat/i, perche: 'promette uno sconto' },
  { frase: /\bdiscount\b|\bvoucher\b|\bfree of charge\b/i, perche: 'promette uno sconto o un omaggio' },
  { frase: /\bgratis\b|\bgratuit/i, perche: 'promette un omaggio' },
];

export type Guaio = {
  /** `blocca`: non si pubblica. `pesa`: si pubblica, ma si sa. */
  gravita: 'blocca' | 'pesa';
  perche: string;
};

/* ─────────────────────────────────────────────────────────────────────
   IL NOME DI CHI HA SCRITTO -- QUANDO C'E'

   🔴 SUI PORTALI SPESSO NON C'E'. Provato sulle dieci recensioni vere
   del 22/10/2026: cinque autori su dieci sono nomi utente e basta --
   `lisaaX4327EU`, `732lauraleee`, `Picker2014`, `I7324OL_`,
   `peterpV19AV`. Il modello, a cui era stato chiesto di chiamare le
   persone per nome, ha scritto «Dear 732lauraleee» e «Hi Picker2014».
   Si legge malissimo: sembra un modulo compilato da una macchina, che
   e' esattamente l'impressione che una risposta deve evitare.

   E gli stessi nomi utente facevano scattare un altro controllo: quello
   sui numeri inventati vedeva il 4327 di `lisaaX4327EU` e bloccava la
   risposta. Tre su dieci ferme per un numero che nessuno aveva
   inventato.

   La regola che risolve tutti e due i casi, ed e' generale: UN NOME
   UTENTE CON DEI NUMERI DENTRO NON E' UN NOME. Gli altri (`Kristin_D`,
   `Monica_B`, `lori_c`) lo sono, e basta togliere l'iniziale del
   cognome. Quando non c'e' un nome usabile non se ne inventa uno: si
   apre senza.
   ───────────────────────────────────────────────────────────────────── */

/** Il nome di battesimo utilizzabile, o null se quello che c'e' e' un
 *  nome utente e non un nome. */
export function nomeDi(autore: string | null): string | null {
  const primo = (autore ?? '').trim().split(/[_\s.]/)[0];
  if (!primo) return null;
  /* numeri dentro: e' un identificativo, non un nome */
  if (/\d/.test(primo)) return null;
  if (primo.length < 3 || primo.length > 20) return null;
  if (!/^[\p{L}'’-]+$/u.test(primo)) return null;
  /* TUTTO MAIUSCOLO o tuttominuscolo vanno bene (la gente scrive cosi'),
     ma si restituisce con l'iniziale grande: «lori» -> «Lori» */
  return primo[0].toUpperCase() + primo.slice(1).toLowerCase();
}

/* ─────────────────────────────────────────────────────────────────────
   IN CHE LINGUA E' SCRITTA UNA RISPOSTA

   🔴 PERCHE' SERVE: il 22/10/2026, alla prima prova su recensioni vere,
   una recensione francese ha ricevuto una risposta che cominciava in
   francese («Merci beaucoup, Nancy!») e continuava in ITALIANO. Il
   criterio numero uno saltato in pieno, e nessun controllo se n'era
   accorto. Chi legge quella risposta e' una cliente francese: vede che
   le si risponde in una lingua che non ha usato.
   La causa non era il modello distratto: le istruzioni di sistema sono
   tutte in italiano, e trascinano. Si e' corretto il prompt E messo
   questo controllo -- perche' il prompt si puo' sempre riperdere, il
   controllo no.

   PERCHE' NON UNA LIBRERIA: ne servirebbe una da megabyte per
   distinguere sette lingue europee su duecento parole. Le parole
   funzionali (articoli, preposizioni, congiunzioni) bastano: sono le
   piu' frequenti di ogni lingua e non si traducono mai da sole. Si
   contano, e vince chi ne ha piu'.
   ───────────────────────────────────────────────────────────────────── */

const SPIE: Record<string, RegExp> = {
  it: /\b(il|lo|la|gli|che|di|per|con|sono|siamo|della|anche|molto|grazie|nostro|vostra)\b/gi,
  en: /\b(the|and|you|your|was|were|with|that|for|our|very|glad|thank|about|have)\b/gi,
  fr: /\b(le|la|les|des|une|vous|votre|nous|avec|que|pour|tr[eè]s|merci|bient[oô]t|avons)\b/gi,
  de: /\b(der|die|das|und|sie|ihr|wir|mit|sehr|dass|f[uü]r|haben|danke|freut|uns)\b/gi,
  es: /\b(el|la|los|las|una|usted|vuestro|nosotros|con|que|para|muy|gracias|hemos)\b/gi,
  pt: /\b(o|a|os|as|uma|voc[eê]|vosso|n[oó]s|com|que|para|muito|obrigado|temos)\b/gi,
  nl: /\b(de|het|een|en|wij|jullie|uw|met|dat|voor|zeer|dank|hebben)\b/gi,
};

/** La lingua di un testo, o null se non si distingue (testo troppo corto
 *  o troppo poche parole funzionali: in quel caso non si inventa). */
export function linguaDi(testo: string): string | null {
  const punti = Object.entries(SPIE)
    .map(([l, re]) => [l, (testo.match(re) ?? []).length] as const)
    .sort((a, b) => b[1] - a[1]);
  const [primo, secondo] = punti;
  /* serve un minimo di prove e un margine sul secondo: due lingue vicine
     (portoghese e spagnolo) altrimenti si scambiano al primo accento */
  if (!primo || primo[1] < 3) return null;
  if (secondo && primo[1] - secondo[1] < 2) return null;
  return primo[0];
}

const NOME_LINGUA: Record<string, string> = {
  it: 'italiano', en: 'inglese', fr: 'francese', de: 'tedesco',
  es: 'spagnolo', pt: 'portoghese', nl: 'olandese',
};

/** Quanto deve essere lunga: misurata in frasi, non in caratteri, perche'
 *  e' la cosa che conta per chi legge. Il minimo serve contro la risposta
 *  di una riga, che sembra sbrigativa. */
/* 🔴 LE MISURE LE DECIDE LA PROPRIETA', E IL 23/10/2026 LE HA RIBALTATE.
   Fino a quel giorno il criterio diceva «corta, dalle due alle quattro
   frasi» e il controllo bloccava tutto sopra i 700 caratteri. La regola
   vera e' l'opposto -- «DEVONO essere lunghe e CIRCOSTANZIATE» -- ed e'
   il modo in cui l'azienda ha sempre risposto.
   Quindi adesso si pesa il contrario: corta e' un difetto, lunga e'
   giusta. Il blocco resta solo contro il muro di testo. */
const FRASI_MIN = 5;
const FRASI_MAX = 22;
/** sotto questa misura la risposta e' una cortesia, non una risposta */
const CARATTERI_MIN = 450;
/** Oltre questo nessuno la legge, in nessuna lingua. */
/** il blocco serve ancora, ma contro il muro di testo: 2.400 caratteri
 *  sono circa 380 parole, ben oltre le 250 chieste */
const CARATTERI_MAX = 2400;

function frasi(t: string): number {
  return t.split(/[.!?]+(?:\s|$)/).filter((p) => p.trim().length > 3).length;
}

/** Le parole della recensione che valgono come «cosa concreta»: si
 *  scartano quelle che ci sono in ogni frase. Non e' un vocabolario di
 *  lingua -- e' una soglia di lunghezza, che vale in tutte. */
const COMUNISSIME =
  /^(grazie|thank|thanks|really|wonderful|beautiful|experience|esperienza|molto|tutto|very|were|been|which|would|their|there|about|great|amazing|everything)$/;

function parolePiene(t: string): string[] {
  return (t.toLowerCase().match(/[\p{L}]{5,}/gu) ?? []).filter((p) => !COMUNISSIME.test(p));
}

/**
 * I guai di una risposta, misurati senza chiedere niente a nessuno.
 *
 * Torna un elenco vuoto quando va bene. L'ordine e' quello con cui si
 * mostrano: prima quello che blocca.
 */
export function guaiDi(risposta: string, rec: Recensione): Guaio[] {
  const g: Guaio[] = [];
  const t = risposta.trim();

  if (!t) return [{ gravita: 'blocca', perche: 'non c’è testo' }];

  for (const p of PROMESSE) {
    if (p.frase.test(t)) g.push({ gravita: 'blocca', perche: p.perche });
  }

  /* 🔴 LA LINGUA, E BLOCCA. Non e' una sfumatura di tono: e' una cliente
     francese che legge una risposta in italiano. Si confronta con la
     lingua della recensione solo quando entrambe si riconoscono -- se il
     testo e' troppo corto per dirlo, non si inventa un guaio. */
  const attesa = (rec.lingua ?? '').slice(0, 2).toLowerCase();
  const scritta = linguaDi(t);
  if (attesa && scritta && SPIE[attesa] && scritta !== attesa) {
    g.push({
      gravita: 'blocca',
      perche: `risposta in ${NOME_LINGUA[scritta] ?? scritta} a una recensione in ${NOME_LINGUA[attesa] ?? attesa}`,
    });
  }

  /* Sulle critiche il seguito si sposta in privato, una volta. Senza,
     la risposta resta un dispiacere pubblico senza nessuna via d'uscita
     -- e chi legge non vede nessuno che si prende il problema. */
  if ((rec.voto ?? 5) <= 3 && !/\b(email|e-mail|write|scriv|contact|contatt|chiam|phone|telefon|get in touch|direttamente)\b/i.test(t)) {
    g.push({ gravita: 'pesa', perche: 'non offre nessun modo di continuare in privato' });
  }

  /* ── LA MISURA GIUSTA DIPENDE DA DUE COSE ──────────────────────────
     Regola della proprieta', 23/10/2026: «per le positive varia, a volte
     una riga a volte affettuoso con piu' righe... dipende anche da quello
     che uno scrive». E sulle critiche: «DEVONO essere lunghe e
     CIRCOSTANZIATE».

     Quindi non esiste UNA lunghezza giusta: esistono due regole diverse,
     e per le positive la misura la detta il cliente. Chi scrive due righe
     riceve due righe calde; chi racconta la giornata riceve una risposta
     che entra nel merito. Rispondere con un paragrafo a «Leo is a
     legend» e' goffo quanto liquidare con una riga chi ha scritto
     trecento parole. */
  const critica = rec.voto !== null && rec.voto <= 3;
  const quantoHaScritto = (rec.testo ?? '').trim().length;

  if (t.length > CARATTERI_MAX) {
    g.push({
      gravita: 'blocca',
      perche: `muro di testo: ${t.length} caratteri, il massimo è ${CARATTERI_MAX}`,
    });
  }

  const n = frasi(t);

  if (critica) {
    if (t.length < CARATTERI_MIN) {
      g.push({
        gravita: 'pesa',
        perche: `su una critica ${t.length} caratteri sono pochi: va argomentata, non sbrigata`,
      });
    }
    if (n < FRASI_MIN) {
      g.push({ gravita: 'pesa', perche: `solo ${n} frasi su una critica: non entra nel merito` });
    }
    /* un capoverso solo, per quanto lungo, non sta rispondendo punto per
       punto: e' il modo piu' facile di allungare senza argomentare */
    const capoversi = t.split(/\n\s*\n/).filter((p) => p.trim().length > 40).length;
    if (t.length >= CARATTERI_MIN && capoversi < 2) {
      g.push({
        gravita: 'pesa',
        perche: 'un blocco unico: una risposta argomentata si divide in capoversi, uno per punto',
      });
    }
  } else if (quantoHaScritto >= 350 && t.length < quantoHaScritto / 3) {
    /* 🔴 LA SPROPORZIONE, non la lunghezza in se'. Qualcuno che scrive
       300 parole entusiaste e si vede rispondere «Thanks!» si accorge di
       non essere stato letto -- e se ne accorge anche chi legge dopo. */
    g.push({
      gravita: 'pesa',
      perche: `ha scritto ${quantoHaScritto} caratteri e la risposta ne ha ${t.length}: sproporzionata, sembra liquidata`,
    });
  }

  if (n > FRASI_MAX) g.push({ gravita: 'pesa', perche: `${n} frasi: qui si esagera dall'altra parte` });

  /* ── 🔴 CHI HA SCRITTO E` IL CLIENTE, NON UN DIPENDENTE ────────────
     Trovato il 23/10/2026 su una recensione di Maurice_W: la risposta
     diceva «Maurice will be thrilled to read this». E` la formula che
     si usa per girare un complimento alla guida -- applicata a chi quel
     complimento l'ha fatto. Nasce da un'istruzione giusta («chiamalo per
     nome») presa alla lettera nel modo sbagliato: il nome finisce come
     SOGGETTO di una frase in terza persona invece che come vocativo.
     Letta dal cliente e` goffa, e dice a chiunque legga che la risposta
     non l'ha riletta nessuno. Si blocca: il nome di chi scrive serve per
     rivolgersi a lui, mai per parlarne. */
  const suoNome = nomeDi(rec.autore);
  if (suoNome) {
    const terzaPersona = new RegExp(
      /* 🔴 `\\s` e `\\p` dentro un template literal: in JavaScript una
         sequenza di escape sconosciuta in una stringa viene MANGIATA
         (`\s` diventa `s`), e la regola non trovava piu' niente. Nel
         sorgente della regex ci vuole il doppio. */
      `(^|[^\\p{L}])${suoNome}\\s+(will|would|is|was|has|had|must|sar[aà]|[eè]|era|ha|aveva)([^\\p{L}]|$)`,
      'iu'
    );
    if (terzaPersona.test(t)) {
      g.push({
        gravita: 'blocca',
        perche: `parla di ${suoNome} in terza persona, ma ${suoNome} è IL CLIENTE: ci si rivolge a lui, non si parla di lui`,
      });
    }
  }

  /* ── LE EMOJI ──────────────────────────────────────────────────────
     Una o due su una recensione contenta rendono la risposta umana.
     Su una critica sono fuori luogo, e tre o piu' su qualunque cosa
     sembrano un volantino. */
  const emoji = [...t].filter((c) => /\p{Extended_Pictographic}/u.test(c)).length;
  if (emoji > 2) {
    g.push({ gravita: 'pesa', perche: `${emoji} emoji: una o due bastano, oltre sembra un volantino` });
  }
  if (critica && emoji > 0) {
    g.push({ gravita: 'pesa', perche: 'emoji su una recensione critica: stonano' });
  }

  for (const f of FRASI_VUOTE) {
    if (f.frase.test(t)) g.push({ gravita: 'pesa', perche: f.perche });
  }

  for (const f of AUTOELOGIO) {
    if (f.frase.test(t)) g.push({ gravita: 'pesa', perche: f.perche });
  }

  /* Il nome, se la recensione ce l'ha. `Matthew_R` -> `Matthew`: le fonti
     attaccano l'iniziale del cognome, e cercare la stringa intera non la
     troverebbe mai.
     🔴 E NON SI USA `\b`: in JavaScript il confine di parola e' ASCII,
     quindi `\bIldikó\b` NON trova «Ildikó» -- la `ó` non conta come
     lettera e il confine finale non si chiude. Trovato il 22/10/2026:
     il controllo diceva «non la chiama per nome» su una risposta che
     cominciava col suo nome. Qui il confine e' «non una lettera», con la
     bandiera `u`, e vale in tutte le lingue. */
  const nome = nomeDi(rec.autore);
  if (nome && !new RegExp(`(^|[^\\p{L}])${nome}([^\\p{L}]|$)`, 'iu').test(t)) {
    g.push({ gravita: 'pesa', perche: `non lo chiama per nome (${nome})` });
  }

  /* 🔴 E quando il nome NON e' un nome, usarlo e' un guaio a se':
     «Dear 732lauraleee» e' la firma di una macchina, non di una persona.
     Qui blocca, perche' si vede da fuori e non si corregge dopo. */
  const utente = (rec.autore ?? '').trim();
  if (utente.length >= 4 && !nome && t.includes(utente)) {
    g.push({
      gravita: 'blocca',
      perche: `usa il nome utente della piattaforma (${utente}): non è un nome`,
    });
  }

  /* La cosa concreta: almeno una parola piena della recensione deve
     ricomparire nella risposta. E' il criterio numero due, ed e' l'unico
     modo automatico di distinguere una risposta letta da una prestampata. */
  const sue = new Set(parolePiene(rec.testo + ' ' + (rec.titolo ?? '')));
  const mie = new Set(parolePiene(t));
  const comuni = [...mie].filter((p) => sue.has(p));
  if (sue.size >= 3 && comuni.length === 0) {
    g.push({
      gravita: 'pesa',
      perche: 'non riprende niente di quello che ha scritto lui: sembra prestampata',
    });
  }

  /* Una domanda sola. Due domande in una risposta pubblica mettono il
     cliente sotto interrogatorio. */
  const domande = (t.match(/\?/g) ?? []).length;
  if (domande > 1) g.push({ gravita: 'pesa', perche: `${domande} domande: ne basta una` });

  /* Cifre che nella recensione non c'erano: e' il modo in cui il modello
     inventa prezzi e orari. Si guardano solo i numeri di due cifre o piu',
     perche' «2 ore» puo' venire dal testo suo. */
  /* 🔴 I numeri del NOME UTENTE non sono inventati: `lisaaX4327EU`,
     `732lauraleee`, `Picker2014`. Il 22/10/2026 questo controllo ha
     bloccato tre risposte su dieci proprio per quello -- e tre falsi
     allarmi su dieci bastano a far smettere di guardare gli allarmi. */
  const sueCifre = new Set([
    ...(rec.testo.match(/\d{2,}/g) ?? []),
    ...((rec.autore ?? '').match(/\d{2,}/g) ?? []),
  ]);
  for (const c of t.match(/\d{2,}/g) ?? []) {
    if (!sueCifre.has(c)) {
      g.push({
        gravita: 'blocca',
        perche: `c’è un numero che lui non ha scritto (${c}): può essere inventato`,
      });
      break;
    }
  }

  return g.sort((a, b) => (a.gravita === b.gravita ? 0 : a.gravita === 'blocca' ? -1 : 1));
}

/** Se si puo' pubblicare. */
export function siPuoPubblicare(guai: readonly Guaio[]): boolean {
  return !guai.some((g) => g.gravita === 'blocca');
}

/* ─────────────────────────────────────────────────────────────────────
   🔴 LE RECENSIONI CHE UN MODELLO NON DEVE TOCCARE

   Nata il 23/10/2026, leggendo le 60 recensioni senza risposta del
   portale. Una di quelle (John_S, 19/10, «Tour Guide Problems») accusa
   una guida di essere ubriaca e di averlo toccato ripetutamente, e si
   chiude con «I felt borderline sexually harassed».

   Il rischio non e' teorico: la coda ne mostra sessanta in fila, e il
   modo naturale di lavorarle e' premere i pulsanti uno dopo l'altro.
   Su una cosa cosi' il modello scriverebbe la frase che scrive sempre --
   «ci dispiace che si sia sentito cosi'» -- che in un'accusa di molestia
   sposta la colpa su chi l'ha subita, e che resta pubblica per sempre
   sotto il nome dell'azienda.

   Qui non serve una risposta migliore: serve che non la scriva una
   macchina. Il pannello la segna e si ferma.

   ── PERCHE' ALCUNE PAROLE CHIEDONO UN CONTESTO ───────────────────────
   `drunk` da solo su un tour di cantine e' falso allarme garantito: meta'
   dei clienti contenti scrive che si e' ubriacata. Conta solo se e'
   vicino a chi lavorava -- la guida, l'autista. Un controllo che grida
   sempre viene spento dopo tre giorni, e allora non protegge piu'.
   ───────────────────────────────────────────────────────────────────── */

export type Grave = { motivo: string; spia: string };

/** parole che da sole bastano: in una recensione di un tour non
 *  compaiono per caso */
const GRAVI_SECCHE: { motivo: string; parole: string[] }[] = [
  {
    motivo: 'accusa di molestia o contatto fisico non voluto',
    parole: [
      'harass', 'harassed', 'harassment', 'molest', 'molested', 'groped', 'grope',
      'sexually', 'sexual', 'inappropriately touched', 'touched my body', 'touched me',
      'grabbed my', 'molestia', 'molestie', 'molestat*', 'palpeggi*', 'toccata', 'toccato',
    ],
  },
  {
    motivo: 'accusa di aggressione o violenza',
    parole: ['assault', 'assaulted', 'attacked me', 'punched', 'aggredit*', 'aggressione', 'violenza'],
  },
  {
    motivo: 'accusa di furto',
    parole: ['stole', 'stolen', 'theft', 'robbed', 'rubato', 'rubata', 'derubat*', 'furto'],
  },
  {
    motivo: 'accusa di discriminazione',
    parole: ['racist', 'racism', 'homophobic', 'discriminated', 'discriminatory', 'razzist*', 'omofob*', 'discriminat*'],
  },
  {
    motivo: 'infortunio o emergenza sanitaria',
    parole: ['hospital', 'ambulance', 'injured', 'injury', 'ospedale', 'ambulanza', 'ferito', 'ferita', 'ferite', 'infortun*', 'ricoverat*'],
  },
  {
    motivo: 'minaccia legale o intervento delle autorita’',
    parole: ['lawsuit', 'legal action', 'sue you', 'sued', 'police', 'avvocato', 'denuncia', 'denunciat*', 'polizia', 'carabinieri'],
  },
];

/** parole che valgono solo se parlano di CHI LAVORAVA */
const GRAVI_CON_CONTESTO: { motivo: string; parole: string[]; vicino: string[] }[] = [
  {
    motivo: 'personale accusato di essere ubriaco',
    parole: ['drunk', 'intoxicated', 'ubriaco', 'ubriaca', 'alticcio'],
    vicino: ['guide', 'driver', 'host', 'staff', 'guida', 'autista', 'accompagnatore'],
  },
];

/** La distanza entro cui due parole si considerano «vicine». Una frase
 *  intera: «the tour guide, Jason, was ... He was very drunk». */
const VICINANZA = 120;

/**
 * Dove comincia `parola` dentro `testo`, oppure -1.
 *
 * 🔴 I DUE CONFINI SERVONO ENTRAMBI, e averne messo uno solo e' costato
 * un falso allarme al primo giro vero. Il 23/10/2026, caricando le 60
 * recensioni del portale, il controllo ha fermato una recensione da
 * CINQUE STELLE -- «we were welcomed with such hospitality» -- perche'
 * «hospitality» comincia con «hospital». Il confine iniziale c'era,
 * quello finale no.
 *
 * Alcune voci pero' sono RADICI apposta: «infortun» deve prendere
 * infortunio e infortunata, «molestat» molestato e molestata. Quelle si
 * scrivono con un `*` in fondo e non chiedono il confine finale.
 *
 * E i confini non sono `\b`: in JavaScript `\b` e' ASCII e non riconosce
 * «toccò» o «ferì» (stessa trappola di nomeDi).
 */
function doveSta(testo: string, parola: string): number {
  const radice = parola.endsWith('*');
  const nuda = (radice ? parola.slice(0, -1) : parola).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(^|[^\\p{L}])${nuda}${radice ? '' : '([^\\p{L}]|$)'}`, 'iu');
  const m = re.exec(testo);
  return m ? m.index : -1;
}

/**
 * Se questa recensione e' troppo seria perche' risponda un programma.
 *
 * Torna il motivo e la parola che l'ha fatta scattare -- la spia si
 * mostra in pannello, perche' un allarme che non dice cosa ha visto non
 * si puo' valutare e finisce ignorato.
 */
export function graveDi(testo: string | null): Grave | null {
  const t = (testo ?? '').toLowerCase();
  if (!t.trim()) return null;

  for (const g of GRAVI_SECCHE) {
    for (const p of g.parole) {
      if (doveSta(t, p) >= 0) return { motivo: g.motivo, spia: p };
    }
  }

  for (const g of GRAVI_CON_CONTESTO) {
    for (const p of g.parole) {
      const dove = doveSta(t, p);
      if (dove < 0) continue;
      const intorno = t.slice(Math.max(0, dove - VICINANZA), dove + VICINANZA);
      const chi = g.vicino.find((v) => doveSta(intorno, v) >= 0);
      if (chi) return { motivo: g.motivo, spia: `${p} (vicino a «${chi}»)` };
    }
  }

  return null;
}

/* ─────────────────────────────────────────────────────────────────────
   LE ISTRUZIONI PER IL MODELLO
   ───────────────────────────────────────────────────────────────────── */

const LINGUE: Record<string, string> = {
  en: 'inglese', it: 'italiano', de: 'tedesco', fr: 'francese', es: 'spagnolo',
  pt: 'portoghese', nl: 'olandese', ru: 'russo', ja: 'giapponese', zh: 'cinese',
  pl: 'polacco', sv: 'svedese', da: 'danese', no: 'norvegese', fi: 'finlandese',
};

/* 🔴 COME SI FIRMA, DECISO DALLA PROPRIETA' IL 23/10/2026.
 *
 * Firma col nome di una persona, non con quello dell'azienda: chi legge
 * vede qualcuno che risponde invece di un ufficio. Il nome e' quello del
 * titolare, e la scelta e' sua -- non si cambia da qui.
 *
 * ⚠️ Su Viator la firma NON basta: il portale mette sopra la risposta il
 * nome dell'ACCOUNT (oggi `PR_Guest_Relations`) e il ruolo scelto nel
 * modulo. Finche' quel nome resta cosi', sulla stessa risposta si leggono
 * due nomi diversi. Va cambiato nelle impostazioni Viator. */
/* 30/11/2026, la proprieta': «Saverio: mettici Michele come firma fissa». */
export const FIRMA = 'Michele';

export function sistemaDi(azienda: string, firma: string = FIRMA): string {
  return [
    `Scrivi le risposte pubbliche alle recensioni di ${azienda}, operatore di tour ed escursioni in Toscana.`,
    'Scrivi come il titolare che ha accompagnato quelle persone, non come un ufficio.',
    '',
    'I criteri, tutti obbligatori:',
    ...CRITERI.map((c, i) => `${i + 1}. ${c}`),
    '',
    `Chiudi SEMPRE con la firma su una riga a se': ${firma}. Non firmare col nome dell'azienda.`,
    /* 🔴 L'APERTURA E' LA COSA CHE SI RIPETE DI PIU'. Misurato il
       22/10/2026: «I'm so glad» apriva 7 risposte su 10, e il 23/10 anche
       Haiku ha fatto lo stesso. Una pagina di prodotto le mostra in fila:
       venti risposte che cominciano uguale dicono a chiunque guardi che
       dall'altra parte c'e' un programma. */
    /* 🔴 30/11/2026: prima qui si VIETAVANO le aperture di Saverio
       («Thank you for your kind words»). La proprieta': «non dovevi certo
       vietarle». Si apre come apre lui; si varia, non si vieta. */
    'APRI COME SAVERIO: «Hello <nome>!» se il nome c’è, poi un grazie («Thank you for the lovely review and the 5-star rating!», «Thank you for your kind words!»...). Varia la formula da una risposta all’altra, e subito dopo entra in quello che ha scritto LUI: la guida, l’autista, le cantine, un momento.',
    '',
    'Rispondi SOLO col testo della risposta: niente virgolette intorno, niente spiegazioni, niente titolo, niente oggetto.',
  ].join('\n');
}

/**
 * Quanto deve essere lunga QUESTA risposta.
 *
 * Regola della proprieta' del 23/10/2026, in due parti:
 *  - sulle critiche «DEVONO essere lunghe e CIRCOSTANZIATE»;
 *  - sulle positive «varia, a volte una riga a volte affettuoso con piu'
 *    righe... dipende anche da quello che uno scrive».
 *
 * Quindi la misura la detta il cliente, e si calcola qui invece di
 * sperare che il modello la indovini.
 */
function misuraDi(rec: Recensione): string {
  if (rec.voto !== null && rec.voto <= 3) {
    return [
      '📏 MISURA: questa e` una CRITICA, quindi la risposta va LUNGA E ARGOMENTATA.',
      'Prendi i suoi appunti uno per uno e rispondi a ciascuno con qualcosa di concreto.',
      'Da 120 a 250 parole, tre o quattro capoversi separati da una riga vuota. Niente emoji.',
    ].join(' ');
  }
  const quanto = (rec.testo ?? '').trim().length;
  if (quanto < 120) {
    return '📏 MISURA: ha scritto poche parole, quindi rispondi BREVE e caldo — una o due frasi, non di piu`. Una emoji ci sta, se il tono la regge. Una risposta lunga a una riga sola sembra scritta da una macchina.';
  }
  if (quanto < 350) {
    return '📏 MISURA: ha scritto qualche riga. Rispondi con due o tre frasi che riprendono quello che ha nominato lui. Una o due emoji se il tono le regge.';
  }
  return '📏 MISURA: si e` dilungato e ha raccontato la giornata. Rendigli il favore: tre o quattro capoversi, entrando nel merito di quello che ha raccontato — i posti, le persone, i momenti che nomina. Una o due emoji, non di piu`.';
}

export function compitoDi(rec: Recensione, fatti?: string): string {
  const lingua = LINGUE[(rec.lingua ?? 'en').slice(0, 2)] ?? 'la stessa lingua della recensione';
  const righe: (string | null)[] = [
    /* 🔴 LA LINGUA SI DICE PRIMA E DOPO, E NON E' RIDONDANZA.
       Il 22/10/2026 una recensione francese ha ricevuto meta' risposta in
       italiano: queste istruzioni sono tutte in italiano e il modello si
       lascia trascinare dalla lingua in cui gli si parla. Detta solo in
       fondo, l'indicazione si perde; ripetuta in apertura e in chiusura,
       in maiuscolo e con «ogni parola», ha tenuto. */
    `⚠️ LINGUA DELLA RISPOSTA: ${lingua.toUpperCase()}. Ogni parola in ${lingua}, anche la firma. Non una sillaba in un'altra lingua.`,
    '',
    `Piattaforma: ${rec.fonte}`,
    `Voto: ${rec.voto ?? '?'} su 5`,
    /* 🔴 Il nome si passa solo se e' un nome. Sui portali meta' degli
       autori sono nomi utente, e il modello a cui si chiede «chiamalo per
       nome» scrive «Dear 732lauraleee»: peggio che non salutare. */
    nomeDi(rec.autore)
      ? `Si chiama ${nomeDi(rec.autore)}, ed e' IL CLIENTE. Il suo nome serve per RIVOLGERTI a lui («${nomeDi(rec.autore)}, grazie...»), MAI per parlare di lui in terza persona: «${nomeDi(rec.autore)} will be thrilled» e' sbagliato, perche' e' la frase che si usa per girare un complimento a un dipendente.`
      : '⚠️ Di chi ha scritto NON si conosce il nome (sulla piattaforma c\'e\' solo un nome utente). Non usare nessun nome e non inventarne uno: apri senza.',
    rec.tour_slug ? `Servizio: ${rec.tour_slug.replace(/-/g, ' ')}` : null,
    rec.data ? `Data: ${rec.data}` : null,
    '',
    rec.titolo ? `Titolo della recensione: ${rec.titolo}` : null,
    'Testo della recensione:',
    rec.testo,
    '',
    /* 🔴 LA MISURA SI DICE QUI, NON NEI CRITERI, perche' cambia a ogni
       recensione. I criteri valgono sempre; questa riga vale per QUESTA.
       Senza, il modello produce sempre la stessa lunghezza -- ed e'
       esattamente quello che fa sembrare venti risposte in fila uscite
       da una macchina. */
    misuraDi(rec),
    `Scrivi la risposta in ${lingua.toUpperCase()}, dalla prima all'ultima parola.`,
  ];
  /* gli esempi di Saverio: quattro, scelti per questa recensione */
  const appunto =
    (rec.voto !== null && rec.voto <= 4) ||
    /\b(but|however|unfortunately|disappoint|only thing|wish)\b|\b(però|peccato|purtroppo)\b/i.test(rec.testo ?? '');
  righe.push(
    '',
    'COME RISPONDE SAVERIO — quattro sue risposte vere. Prendi la voce, il tono, la struttura; NON copiarle e non riusarne i dettagli (nomi, cantine, episodi) se non stanno nella recensione:',
    ...esempiPer(rec.id, appunto).map((e, i) => `--- esempio ${i + 1} ---\n${e}`),
    '--- fine esempi ---',
    '',
    'Fatti che Saverio usa nelle risposte, SOLO se la recensione tocca quell’argomento:',
    FATTI_SAVERIO
  );
  if (fatti) {
    righe.push('', 'Fatti noti del servizio, da usare SOLO se servono e senza aggiungerne altri:', fatti);
  }
  return righe.filter((r): r is string => r !== null).join('\n');
}
