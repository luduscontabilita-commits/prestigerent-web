'use server';

import { revalidatePath } from 'next/cache';
import { chiAgisce, supabaseServer } from '@/lib/auth';
import { chiedi, ErroreModello, MODELLO_PREDEFINITO, modelloValido } from '@/lib/modello';
import { compitoDi, graveDi, guaiDi, siPuoPubblicare, sistemaDi, type Recensione } from '@/lib/risposte';
import { invia } from '@/lib/posta';
import { quandoPubblicare } from '@/lib/attesa';
import { daRiepilogoViator } from '@/lib/posta-recensioni';
import { testoDaPubblicare, type RigaCoda } from '@/lib/pubblicazione';

/* LE AZIONI DELLA CODA DELLE RECENSIONI.
 *
 * ── 🔴 QUI NON SI PUBBLICA NIENTE SU NESSUN PORTALE ───────────────────
 * Non per prudenza: perche' non si puo'. Ne' Viator, ne' Tripadvisor, ne'
 * GetYourGuide hanno un'API per SCRIVERE una risposta (verificato il
 * 22/10/2026; l'unica che ce l'ha e' Google, con
 * `accounts.locations.reviews.updateReply`). La risposta si incolla a
 * mano nel portale, e `segnaPubblicata()` serve a dire alla coda che e'
 * stato fatto -- e' un registro, non un invio.
 *
 * Quindi lo stato `pubblicata` in questa tabella significa «una persona
 * l'ha incollata nel portale», non «il nostro codice l'ha spedita». Se un
 * giorno si confondessero le due cose, la coda direbbe «fatto» su risposte
 * che nessuno ha mai pubblicato.
 *
 * ── PERCHE' SERVER ACTION E NON CHIAMATE DAL BROWSER ──────────────────
 * `coda_recensioni` ha RLS accesa e NESSUNA policy per `anon`: la chiave
 * pubblicabile che sta nel browser non legge e non scrive nemmeno una
 * riga. Qui il client Supabase nasce dai cookie di sessione, quindi il
 * database vede un admin. E la chiave di OpenRouter non esce mai da
 * questo lato: una chiamata al modello dal browser la esporrebbe a
 * chiunque apra gli strumenti di sviluppo.
 *
 * ── IL TESTO DELLA RECENSIONE ARRIVA A MANO, ED E' NORMALE ────────────
 * Le email dei portali contengono prodotto, titolo, voto e il link per
 * rispondere, ma NON il testo della recensione (misurato sulle email vere
 * a usa@prestigerent.com). Senza il testo non si puo' scrivere niente che
 * non sia prestampato, quindi `scriviRisposta()` si rifiuta di partire e
 * lo dice. `salvaTestoRecensione()` e' il modo per metterlo dentro dopo
 * averlo letto nel portale.
 */

export type Esito = { ok: boolean; errore?: string };

/** L'esito dell'importazione: quante righe aveva l'email e quante erano
 *  nuove. Due numeri e non uno, perche' «trovate 11, nuove 0» non e' un
 *  guasto -- e' il riepilogo di Viator che ripete le stesse recensioni
 *  ogni giorno finche' non si risponde, e va detto invece di sembrare
 *  che l'importazione non abbia funzionato. */
export type EsitoImporto = Esito & { trovate?: number; nuove?: number };

/**
 * Legge il riepilogo di Viator incollato a mano e riempie la coda.
 *
 * ── 🔴 PERCHE' SI INCOLLA, INVECE DI LEGGERE LA POSTA DA SOLI ─────────
 * Leggere `usa@prestigerent.com` dal server vorrebbe dire registrare
 * un'applicazione su Microsoft 365, chiedere il permesso `Mail.Read` e
 * farlo approvare da un amministratore: mezza giornata di lavoro e un
 * consenso, per risparmiare un «copia e incolla» al giorno. Si incolla.
 *
 * Funziona sia col testo dell'email sia con l'HTML grezzo: il lettore
 * (src/lib/posta-recensioni.ts) ripulisce stili e caratteri invisibili
 * prima di cercare.
 *
 * ── NON SOVRASCRIVE NIENTE ────────────────────────────────────────────
 * `ignoreDuplicates`: una riga che c'e' gia' si salta. Se ci fosse sopra
 * una bozza approvata, reimportare l'email del giorno dopo la
 * cancellerebbe -- e il riepilogo di Viator ripete le stesse recensioni
 * per giorni.
 *
 * ── IL TESTO DELLA RECENSIONE NON C'E' ───────────────────────────────
 * Nell'email non c'e' (verificato sulle email vere). Le righe nascono
 * come `nuova` col testo vuoto, e il pannello lo chiede.
 */
export async function importaRiepilogo(html: string): Promise<EsitoImporto> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const voci = daRiepilogoViator(html);
  if (!voci.length) {
    return {
      ok: false,
      errore:
        'Nel testo incollato non ho trovato nessuna recensione. Serve il riepilogo di Viator («You have N new reviews»): incolla tutta l’email, anche l’HTML.',
    };
  }

  const sb = await supabaseServer();

  /* 🔴 NON SI PUO' USARE L'INDICE UNICO PER RICONOSCERE I DOPPIONI, e
     costa caro scoprirlo tardi. L'indice e'
     `(portale, prodotto, titolo, autore)`, ma NELL'EMAIL L'AUTORE NON
     C'E': le righe che arrivano di qui hanno `autore = ''`, quelle lette
     dal portale hanno `Kristin_D`. Per il database sono due recensioni
     diverse, quindi `upsert` le inseriva ENTRAMBE.
     Misurato il 23/10/2026 usando il pannello dal browser: importando il
     riepilogo del giorno, 3 recensioni su 4 sono finite in coda due
     volte -- una con la bozza gia' scritta e una vuota. Ogni giorno
     avrebbe raddoppiato la coda, e la seconda copia sarebbe sembrata
     lavoro ancora da fare.

     Quindi il confronto si fa QUI, su `portale + prodotto + titolo`, che
     e' tutto quello che l'email garantisce. Se la riga c'e' gia' non si
     tocca il suo contenuto -- si aggiunge solo il link per rispondere,
     che e' l'unica cosa che l'email sa e il portale no. */
  const { data: gia, error: errLettura } = await sb
    .from('coda_recensioni')
    .select('id,portale,prodotto,titolo,link_risposta,voto')
    .in(
      'titolo',
      voci.map((v) => v.titolo)
    );
  if (errLettura) return { ok: false, errore: errLettura.message };

  const chiave = (p: string, pr: string | null, t: string) => `${p}\u0000${pr ?? ''}\u0000${t}`;
  const mappa = new Map(
    (gia ?? []).map((r) => [
      chiave(r.portale as string, r.prodotto as string, r.titolo as string),
      r,
    ])
  );

  const daInserire = [];
  const daCompletare: { id: number; campi: Record<string, unknown> }[] = [];
  for (const v of voci) {
    const trovata = mappa.get(chiave(v.portale, v.prodotto, v.titolo));
    if (trovata) {
      /* 🔴 SI COMPLETA, NON SI SALTA. La prima versione saltava e basta,
         e il 23/10/2026 e' costato una riga rimasta vuota in pannello:
         la recensione era entrata dall'email (che il testo non ce
         l'ha), e quando e' arrivata la stessa riga dal portale -- col
         testo -- e' stata scartata come doppione. Risultato: tenuta
         quella vuota, buttata quella piena.
         Regola: di una riga che c'e' gia' non si tocca NIENTE di quello
         che ha, ma si riempie quello che le MANCA. */
      const campi: Record<string, unknown> = {};
      if (!trovata.link_risposta && v.link_risposta) campi.link_risposta = v.link_risposta;
      if (trovata.voto === null && v.voto !== null) campi.voto = v.voto;
      if (Object.keys(campi).length) daCompletare.push({ id: trovata.id as number, campi });
      continue;
    }
    daInserire.push({
      fonte: v.fonte,
      portale: v.portale,
      /* le tre colonne dell'indice unico sono NOT NULL con predefinito
         vuoto: un null qui farebbe fallire l'inserimento */
      prodotto: v.prodotto ?? '',
      titolo: v.titolo,
      autore: '',
      voto: v.voto,
      link_risposta: v.link_risposta,
      id_esterno: v.id_esterno,
      stato: 'nuova',
    });
  }

  let nuove = 0;
  if (daInserire.length) {
    const { data, error } = await sb
      .from('coda_recensioni')
      .upsert(daInserire, {
        onConflict: 'portale,prodotto,titolo,autore',
        ignoreDuplicates: true,
      })
      .select('id');
    if (error) return { ok: false, errore: error.message };
    nuove = (data ?? []).length;
  }

  for (const c of daCompletare) {
    await sb.from('coda_recensioni').update(c.campi).eq('id', c.id);
  }

  revalidatePath('/admin/recensioni/');
  return { ok: true, trovate: voci.length, nuove };
}

/** Le colonne che servono per far scrivere una risposta. */
const CAMPI_RECENSIONE =
  'id,fonte,portale,prodotto,titolo,autore,voto,lingua,testo,stato,risposta,corretto';

/** Il testo che vale davvero: quello corretto a mano se c'e', altrimenti
 *  quello del modello. La colonna `risposta` NON si sovrascrive quando si
 *  corregge -- cosi' si puo' sempre confrontare la correzione con
 *  l'originale, ed e' l'unico modo per accorgersi che un criterio sbaglia
 *  sempre nello stesso punto. */
function testoBuono(r: { risposta: string | null; corretto: string | null }): string {
  return (r.corretto ?? r.risposta ?? '').trim();
}

/**
 * Fa scrivere la bozza al modello e le assegna l'ora di uscita.
 *
 * Rifare la chiamata su una riga che ha gia' una bozza e' lecito e
 * previsto: e' il modo di riprovare dopo aver cambiato i criteri. La
 * correzione a mano, invece, non si perde (resta in `corretto`).
 */
export async function scriviRisposta(id: number, modelloId?: string): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  /* 🔴 IL MODELLO ARRIVA DAL BROWSER, QUINDI SI CONTROLLA. Senza questa
     riga basterebbe cambiare una stringa negli strumenti di sviluppo per
     far chiamare il modello piu' caro del listino -- che costa 150 volte
     Haiku -- e la spesa la pagherebbe la proprieta'. La lista chiusa sta
     in src/lib/modello.ts, accanto ai prezzi. */
  const modello = modelloId && modelloValido(modelloId) ? modelloId : MODELLO_PREDEFINITO;

  const sb = await supabaseServer();
  const { data: r, error } = await sb
    .from('coda_recensioni')
    .select(CAMPI_RECENSIONE)
    .eq('id', id)
    .maybeSingle();
  if (error) return { ok: false, errore: error.message };
  if (!r) return { ok: false, errore: 'Recensione non trovata.' };

  /* 🔴 Senza il testo non si scrive. Una risposta costruita su titolo e
     voto puo' solo essere generica, cioe' esattamente la cosa che i
     criteri vietano al punto 2. Meglio un messaggio che una bozza
     inutile da buttare. */
  if (!r.testo || !r.testo.trim()) {
    return {
      ok: false,
      errore: 'Manca il testo della recensione: aprilo nel portale e incollalo qui sopra.',
    };
  }

  /* 🔴 IL CANCELLO. Certe recensioni non le scrive una macchina, e questo
     e' il punto in cui si impedisce -- non un avviso che si puo'
     ignorare premendo lo stesso il pulsante.
     Nata dalla recensione di John_S del 19/10/2026, trovata il 23/10 in
     mezzo ad altre 59: accusa una guida di essere ubriaca e di averlo
     toccato ripetutamente. Su sessanta righe in fila il modo naturale di
     lavorare e' premere i pulsanti uno dopo l'altro, e quella sarebbe
     passata come le altre. */
  const grave = graveDi(r.testo as string);
  if (grave) {
    return {
      ok: false,
      errore: `Questa recensione contiene ${grave.motivo} («${grave.spia}»). Non la scrive un programma: la risposta pubblica va scritta a mano, dopo aver parlato con chi c'era.`,
    };
  }

  /* Gli orari gia' assegnati alle altre, per rispettare distanza minima e
     tetto per ora SUL GRUPPO e non su questa riga da sola. Si guardano
     solo quelle ancora da pubblicare: una risposta uscita ieri non occupa
     un posto oggi. */
  const { data: altre } = await sb
    .from('coda_recensioni')
    .select('pubblicare_il')
    .in('stato', ['bozza', 'approvata'])
    .not('pubblicare_il', 'is', null)
    .neq('id', id);
  const gia = (altre ?? [])
    .map((x) => new Date(x.pubblicare_il as string))
    .filter((d) => !Number.isNaN(d.getTime()));

  const rec: Recensione = {
    id: r.id as number,
    fonte: r.fonte as string,
    autore: r.autore as string | null,
    voto: r.voto as number | null,
    titolo: r.titolo as string | null,
    testo: r.testo as string,
    lingua: r.lingua as string | null,
    tour_slug: r.prodotto as string | null,
    data: null,
  };

  let out;
  try {
    out = await chiedi(sistemaDi('Prestige Rent'), compitoDi(rec), { modello });
  } catch (e) {
    /* L'errore del modello si mostra per quello che e'. Il caso piu'
       probabile e' la chiave assente fra le variabili del progetto su
       Vercel: va detto, non nascosto dietro un «riprova». */
    const perche = e instanceof ErroreModello ? e.message : 'Il modello non ha risposto.';
    return { ok: false, errore: perche };
  }

  const quando = quandoPubblicare(new Date(), gia);

  const { error: errScrittura } = await sb
    .from('coda_recensioni')
    .update({
      risposta: out.testo,
      modello: out.modello,
      costo: out.costo,
      stato: 'bozza',
      pubblicare_il: quando.toISOString(),
      chi: chi.io.id,
    })
    .eq('id', id);
  if (errScrittura) return { ok: false, errore: errScrittura.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/** Il testo della recensione, letto nel portale e incollato qui. Porta la
 *  riga da `nuova` a `letta`: da quel momento si puo' far scrivere. */
export async function salvaTestoRecensione(id: number, testo: string): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };
  const pulito = testo.trim();
  if (!pulito) return { ok: false, errore: 'Il testo e` vuoto.' };

  const sb = await supabaseServer();
  const { data: r } = await sb
    .from('coda_recensioni')
    .select('stato,fonte,voto,autore,titolo,prodotto,link_risposta')
    .eq('id', id)
    .maybeSingle();
  const { error } = await sb
    .from('coda_recensioni')
    .update({
      testo: pulito,
      /* lo stato avanza solo se era indietro: non si riporta a `letta`
         una riga che ha gia' una bozza approvata */
      ...(r?.stato === 'nuova' ? { stato: 'letta' } : {}),
    })
    .eq('id', id);
  if (error) return { ok: false, errore: error.message };

  /* 🔴 LA SEGNALAZIONE, SUBITO. Richiesta della proprieta' il 23/10/2026
     dopo aver visto che una recensione con un'accusa di molestia era
     rimasta pubblica e senza risposta per QUATTRO GIORNI: nessuno
     l'aveva letta perche' nessuno legge sessanta recensioni in fila.
     Il testo arriva qui -- e' l'unico momento in cui il sito lo vede per
     la prima volta -- quindi e' qui che parte l'email. Non blocca il
     salvataggio: se la posta non parte, la riga e' comunque salvata e
     il pannello la segna lo stesso in rosso. */
  const grave = graveDi(pulito);
  if (grave && process.env.RICHIESTE_A) {
    const dove = `${r?.fonte ?? 'portale'} — ${r?.prodotto ?? ''}`;
    await invia({
      a: process.env.RICHIESTE_A,
      oggetto: `⚠ Recensione da trattare a mano: ${grave.motivo}`,
      testo: [
        `Una recensione appena entrata in coda contiene ${grave.motivo}.`,
        `Parola che ha fatto scattare il controllo: ${grave.spia}`,
        '',
        `Dove: ${dove}`,
        `Voto: ${r?.voto ?? '?'} — Autore: ${r?.autore || 'senza nome'}`,
        `Titolo: ${r?.titolo ?? ''}`,
        '',
        'Testo della recensione:',
        pulito,
        '',
        r?.link_risposta ? `Rispondi nel portale: ${r.link_risposta}` : '',
        'In pannello: https://prestigerent.com/admin/recensioni/',
        '',
        'Il pannello NON scrivera` una risposta automatica a questa: la risposta pubblica va scritta a mano, dopo aver parlato con chi c’era.',
      ].join('\n'),
    }).catch(() => false);
  }

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/** La correzione a mano della risposta. Non tocca `risposta`: vedi
 *  `testoBuono()`. */
export async function salvaCorrezione(id: number, testo: string): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const sb = await supabaseServer();
  const { error } = await sb
    .from('coda_recensioni')
    .update({ corretto: testo.trim() || null, chi: chi.io.id })
    .eq('id', id);
  if (error) return { ok: false, errore: error.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/**
 * Approva: da qui la risposta e' pronta da incollare nel portale.
 *
 * 🔴 I controlli di `guaiDi()` NON si rifanno qui, e non e' una
 * dimenticanza: chi approva li ha letti accanto al testo e puo' decidere
 * di pubblicare comunque -- un controllo che pesa e' un avviso, non un
 * divieto. Quello che si controlla qui e' che ci sia un testo: approvare
 * il vuoto non vuol dire niente.
 */
export async function approva(id: number): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const sb = await supabaseServer();
  const { data: r } = await sb
    .from('coda_recensioni')
    .select('risposta,corretto')
    .eq('id', id)
    .maybeSingle();
  if (!r) return { ok: false, errore: 'Recensione non trovata.' };
  if (!testoBuono(r as { risposta: string | null; corretto: string | null })) {
    return { ok: false, errore: 'Non c’e` ancora una risposta da approvare.' };
  }

  const { error } = await sb
    .from('coda_recensioni')
    .update({ stato: 'approvata', chi: chi.io.id })
    .eq('id', id);
  if (error) return { ok: false, errore: error.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/**
 * «Esci adesso»: sposta l'orario di uscita a questo momento.
 *
 * 🔴 PERCHE' UN COMANDO E NON UNA RICHIESTA A VOCE. Il giro automatico
 * pubblica quello che ha l'orario scaduto, e quell'orario lo decide il
 * calcolo del ritardo (mai di notte, mai piu' di sei all'ora). Va bene
 * quasi sempre -- ma non sempre: una risposta puo' essere urgente, o
 * semplicemente la si vuole fuori adesso.
 * Senza questo pulsante l'unico modo di anticipare era chiederlo a voce
 * a chi guida il giro, e la decisione finiva fuori dal pannello.
 * Regola della proprieta', 23/10/2026: «voglio che decidiamo dal
 * pannello che cazzo facciamo».
 *
 * Non pubblica niente da solo: mette la riga in cima alla fila. A
 * pubblicare e' sempre il giro, con il browser.
 */
export async function escieAdesso(ids: number[]): Promise<Esito & { quante?: number }> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };
  if (!ids.length) return { ok: false, errore: 'Nessuna risposta selezionata.' };

  const sb = await supabaseServer();
  const { data, error } = await sb
    .from('coda_recensioni')
    .update({ pubblicare_il: new Date().toISOString(), chi: chi.io.id })
    .in('id', ids)
    .eq('stato', 'approvata')
    .select('id');
  if (error) return { ok: false, errore: error.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true, quante: (data ?? []).length };
}

/**
 * L'orario scelto A MANO per una risposta.
 *
 * Il calcolo propone, la persona dispone: «decidere un orario di
 * pubblicazione post per post, con precalcolo e conferma» (proprieta',
 * 23/10/2026). L'orario che arriva qui e' quello confermato nel pannello,
 * e si rispetta ALLA LETTERA -- anche se cade di notte, anche se e' in
 * punto. Chi lo ha scelto lo sa; il calcolo automatico serve a chi non
 * vuole scegliere, non a correggere chi ha scelto.
 *
 * Arriva come ISO dal browser, che l'ha costruito nel fuso di chi guarda:
 * qui si controlla solo che sia una data vera e non nel passato remoto.
 */
export async function fissaOrario(id: number, iso: string): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { ok: false, errore: 'Orario non valido.' };
  if (d.getTime() < Date.now() - 24 * 60 * 60 * 1000) {
    return { ok: false, errore: 'Quell’orario e` gia` passato da piu` di un giorno.' };
  }

  const sb = await supabaseServer();
  const { error } = await sb
    .from('coda_recensioni')
    .update({ pubblicare_il: d.toISOString(), chi: chi.io.id })
    .eq('id', id);
  if (error) return { ok: false, errore: error.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/**
 * L'INTERRUTTORE DELLA PUBBLICAZIONE AUTOMATICA, e il tetto giornaliero.
 *
 * 🔴 Nasce SPENTO e si accende solo da qui, con un utente che ha fatto
 * l'accesso al pannello. Finche' e' spento il giro automatico legge la
 * coda e non incolla niente, qualunque cosa ci sia dentro: e' il freno
 * che la proprieta' ha chiesto esplicitamente («non voglio processi che
 * vanno a compromettermi Viator»). Si registra chi l'ha toccato e
 * quando: se un giorno la pubblicazione «parte da sola», qui si vede chi
 * l'ha accesa.
 */
export async function impostaAutomatico(
  acceso: boolean,
  maxAlGiorno: number
): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };
  const tetto = Math.round(Number(maxAlGiorno));
  if (!Number.isFinite(tetto) || tetto < 1 || tetto > 100) {
    return { ok: false, errore: 'Il tetto giornaliero va da 1 a 100.' };
  }

  const sb = await supabaseServer();
  const { error } = await sb
    .from('impostazioni_recensioni')
    .update({
      automatico: acceso,
      max_al_giorno: tetto,
      cambiato_il: new Date().toISOString(),
      cambiato_da: chi.io.id,
    })
    .eq('id', true);
  if (error) return { ok: false, errore: error.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/**
 * «Rimanda a domani»: ributta l'orario dentro la finestra buona del
 * giorno dopo, rispettando distanza minima e tetto orario come fa il
 * calcolo normale.
 */
export async function rimandaADomani(id: number): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const sb = await supabaseServer();
  const { data: altre } = await sb
    .from('coda_recensioni')
    .select('pubblicare_il')
    .in('stato', ['bozza', 'approvata'])
    .not('pubblicare_il', 'is', null)
    .neq('id', id);
  const gia = (altre ?? [])
    .map((x) => new Date(x.pubblicare_il as string))
    .filter((d) => !Number.isNaN(d.getTime()));

  /* si riparte da domani mattina: il calcolo sposta da solo dentro la
     finestra e trova un posto libero */
  const domani = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const quando = quandoPubblicare(domani, gia);

  const { error } = await sb
    .from('coda_recensioni')
    .update({ pubblicare_il: quando.toISOString(), chi: chi.io.id })
    .eq('id', id);
  if (error) return { ok: false, errore: error.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/** Rimette una riga approvata fra le bozze, per cambiarla ancora. */
export async function riapri(id: number): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const sb = await supabaseServer();
  const { error } = await sb
    .from('coda_recensioni')
    .update({ stato: 'bozza', chi: chi.io.id })
    .eq('id', id);
  if (error) return { ok: false, errore: error.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/** A questa non si risponde. Resta in tabella -- serve a non riproporla
 *  ogni volta che il riepilogo di Viator la ripete. */
export async function scarta(id: number): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const sb = await supabaseServer();
  const { error } = await sb
    .from('coda_recensioni')
    .update({ stato: 'saltata', chi: chi.io.id })
    .eq('id', id);
  if (error) return { ok: false, errore: error.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/**
 * «L'ho incollata nel portale»: il registro, non un invio.
 *
 * 🔴 Si chiama dopo aver incollato a mano, perche' nessuno dei tre
 * portali ha un'API di scrittura. L'ora segnata e' quella vera del clic,
 * non `pubblicare_il`: cosi' si puo' confrontare quando sarebbe dovuta
 * uscire con quando e' uscita davvero, e vedere se la finestra del
 * ritardo e' tarata bene.
 */
export async function segnaPubblicata(id: number): Promise<Esito> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const sb = await supabaseServer();
  const { error } = await sb
    .from('coda_recensioni')
    .update({ stato: 'pubblicata', pubblicata_il: new Date().toISOString(), chi: chi.io.id })
    .eq('id', id);
  if (error) return { ok: false, errore: error.message };

  revalidatePath('/admin/recensioni/');
  return { ok: true };
}

/* ─────────────────────────────────────────────────────────────────────
   SCARICA DA VIATOR: le recensioni lette dal portale fornitori, col testo.

   Le legge il segnalibro «Manda al pannello» (src/lib/segnalibro-viator.ts)
   DAL BROWSER di chi e' entrato su supplier.viator.com: il server non puo'
   farlo, Viator risponde 403 e vuole il login col codice. Qui arrivano gia'
   lette, e si mettono in coda come `letta`; le bozze le fa scrivere il
   pannello UNA ALLA VOLTA chiamando `scriviRisposta()`, perche' 140 chiamate
   al modello in una sola azione supererebbero il tetto di 60 secondi.

   Doppioni: il confronto e' su prodotto + titolo, come in importaRiepilogo.
   Una riga che c'e' gia' col testo non si tocca; una che c'e' senza testo
   (entrata dall'email) si COMPLETA. Provato il 26/11/2026 su 160 recensioni
   dal 20/10: 141 nuove, 19 gia' presenti, zero doppioni, e il totale dal
   24/10 (132) coincide con la somma dei riepiloghi email di Viator.
   ───────────────────────────────────────────────────────────────────── */
export type DaPortale = {
  data: string; autore: string; fonte: 'viator' | 'tripadvisor';
  voto: number | null; prodotto: string; titolo: string; testo: string;
};

export async function importaDaPortale(
  voci: DaPortale[]
): Promise<Esito & { lette?: number; nuove?: number; completate?: number; daScrivere?: number[] }> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };
  if (!Array.isArray(voci) || !voci.length) return { ok: false, errore: 'Nessuna recensione ricevuta.' };
  if (voci.length > 1000) return { ok: false, errore: 'Troppe recensioni in un colpo solo.' };

  const pulita = (v: DaPortale) => ({
    data: /^\d{4}-\d{2}-\d{2}$/.test(String(v.data)) ? String(v.data) : null,
    autore: String(v.autore ?? '').slice(0, 200),
    fonte: v.fonte === 'tripadvisor' ? 'tripadvisor' : 'viator',
    voto: Number.isInteger(v.voto) && (v.voto as number) >= 1 && (v.voto as number) <= 5 ? v.voto : null,
    prodotto: String(v.prodotto ?? '').slice(0, 500),
    titolo: String(v.titolo ?? '').slice(0, 500),
    testo: String(v.testo ?? '').slice(0, 20000),
  });
  const lista = voci.map(pulita).filter((v) => v.titolo && v.testo);

  const sb = await supabaseServer();
  const { data: gia, error } = await sb
    .from('coda_recensioni')
    .select('id,prodotto,titolo,testo')
    .in('titolo', [...new Set(lista.map((v) => v.titolo))]);
  if (error) return { ok: false, errore: error.message };

  const norm = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  let nuove = 0, completate = 0;
  const daScrivere: number[] = [];
  for (const v of lista) {
    const stessi = (gia ?? []).filter((r) => norm(r.prodotto as string) === norm(v.prodotto) && norm(r.titolo as string) === norm(v.titolo));
    if (stessi.some((r) => (r.testo as string | null)?.trim())) continue;
    const campi = { autore: v.autore, testo: v.testo, voto: v.voto, data_recensione: v.data, lingua: 'en', stato: 'letta' };
    if (stessi.length) {
      const { error: e } = await sb.from('coda_recensioni').update(campi).eq('id', stessi[0].id);
      if (e) return { ok: false, errore: e.message };
      completate++; daScrivere.push(stessi[0].id as number);
    } else {
      const { data: n, error: e } = await sb
        .from('coda_recensioni')
        .insert({ ...campi, fonte: v.fonte, portale: 'viator', prodotto: v.prodotto, titolo: v.titolo })
        .select('id')
        .single();
      if (e) return { ok: false, errore: e.message };
      nuove++; daScrivere.push(n.id as number);
    }
  }
  revalidatePath('/admin/recensioni/');
  return { ok: true, lette: lista.length, nuove, completate, daScrivere };
}

/* ─────────────────────────────────────────────────────────────────────
   PUBBLICA SU VIATOR: il pulsante del pannello + il segnalibro.

   Chiesto dalla proprieta' il 30/11/2026: «mi serve un pulsante pubblica
   che pubblica quelle approvate». Viator non ha un'API di scrittura,
   quindi a incollare e' il segnalibro «Pubblica approvate»
   (src/lib/segnalibro-pubblica.ts) DENTRO supplier.viator.com, nel
   browser di chi e' entrato. Qui ci sono le due meta' lato server:

   1. `daPubblicareSuViator()`: l'elenco di cosa puo' uscire ADESSO.
      Stessi freni del giro (src/lib/pubblicazione.ts), tranne due:
      - l'interruttore no: quello governa il giro AUTOMATICO, e qui c'e'
        una persona che preme il pulsante;
      - «una per giro» no: il segnalibro le distanzia da solo (25-50
        secondi a caso fra una e l'altra, massimo 5 e 4-5 minuti a giro).
      Restano: niente se c'e' una riga in errore, il tetto giornaliero,
      solo approvate con l'orario scaduto, i controlli d'uscita rifatti,
      niente gravi.
   2. `esitoPubblicazioneViator()`: il registro di cosa e' uscito davvero.
      Il segnalibro segna «fatta» solo dopo aver RILETTO la risposta
      sotto la recensione giusta; «errore» se qualcosa non combaciava.
   ───────────────────────────────────────────────────────────────────── */
export type DaPubblicare = { id: number; autore: string; titolo: string; data: string | null; testo: string };

export async function daPubblicareSuViator(): Promise<Esito & { voci?: DaPubblicare[]; perche?: string; dopo?: number }> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const sb = await supabaseServer();
  const [{ data, error }, { data: imp }] = await Promise.all([
    sb
      .from('coda_recensioni')
      .select('id,fonte,portale,autore,voto,titolo,testo,lingua,prodotto,stato,risposta,corretto,pubblicare_il,pubblicata_il,data_recensione')
      .in('stato', ['approvata', 'errore', 'pubblicata']),
    sb.from('impostazioni_recensioni').select('max_al_giorno').eq('id', true).maybeSingle(),
  ]);
  if (error) return { ok: false, errore: error.message };
  const righe = (data ?? []) as (RigaCoda & { portale: string | null })[];

  const inErrore = righe.filter((r) => r.stato === 'errore');
  if (inErrore.length) {
    return {
      ok: true,
      voci: [],
      perche: `${inErrore.length} risposta/e in ERRORE (filtro «Errore»): guardale e sbloccale prima di pubblicare altro.`,
    };
  }

  const adesso = Date.now();
  const oggi = righe.filter(
    (r) => r.stato === 'pubblicata' && r.pubblicata_il && adesso - Date.parse(r.pubblicata_il) < 864e5
  ).length;
  /* 🔴 30/11/2026, la proprieta': «leva sto tetto». Niente piu' limite
     giornaliero: restano il massimo di 5 per giro e le pause del
     segnalibro. `oggi` e `imp` restano letti per chi volesse rimetterlo. */
  void oggi;
  void imp;
  const tetto = Number.POSITIVE_INFINITY;

  const approvate = righe.filter((r) => r.stato === 'approvata' && (r.portale ?? 'viator') === 'viator');
  const dopo = approvate.filter((r) => !r.pubblicare_il || Date.parse(r.pubblicare_il) > adesso).length;
  const voci: DaPubblicare[] = [];
  for (const r of approvate
    .filter((r) => r.pubblicare_il && Date.parse(r.pubblicare_il) <= adesso)
    .sort((a, b) => (a.pubblicare_il ?? '').localeCompare(b.pubblicare_il ?? ''))) {
    const testo = testoDaPubblicare(r);
    if (!testo || !r.testo || graveDi(r.testo)) continue;
    const rec: Recensione = {
      id: r.id, fonte: r.fonte, autore: r.autore, voto: r.voto, titolo: r.titolo, testo: r.testo,
      lingua: r.lingua, tour_slug: r.prodotto, data: r.data_recensione,
    };
    if (!siPuoPubblicare(guaiDi(testo, rec))) continue;
    voci.push({ id: r.id, autore: r.autore ?? '', titolo: r.titolo ?? '', data: r.data_recensione, testo });
    if (voci.length >= tetto) break;
  }
  return {
    ok: true,
    voci,
    dopo,
    perche: voci.length ? undefined : 'Nessuna approvata con l’orario scaduto. Per farne uscire una prima, «Esci adesso» sulla sua riga.',
  };
}

export type EsitoViator = {
  fatte: number[];
  /** gia' con la nostra risposta sul portale: si segnano pubblicate */
  giaFatte: number[];
  errori: { id: number; perche: string }[];
  nonTrovate: number[];
};

export async function esitoPubblicazioneViator(e: EsitoViator): Promise<Esito & { segnate?: number }> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };

  const numeri = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x)) : []);
  const ok = [...numeri(e?.fatte), ...numeri(e?.giaFatte)];
  const sb = await supabaseServer();
  let segnate = 0;
  if (ok.length) {
    const { data, error } = await sb
      .from('coda_recensioni')
      .update({
        stato: 'pubblicata',
        pubblicata_il: new Date().toISOString(),
        chi: chi.io.id,
        /* il pannello distingue cosi' «pubblicata su Viator» (dal
           segnalibro, riletta sotto la recensione) da «incollata a mano» */
        nota: 'Pubblicata su Viator dal segnalibro, risposta riletta sotto la recensione.',
      })
      .in('id', ok)
      .eq('stato', 'approvata')
      .select('id');
    if (error) return { ok: false, errore: error.message };
    segnate = (data ?? []).length;
  }
  for (const x of Array.isArray(e?.errori) ? e.errori.slice(0, 50) : []) {
    if (!Number.isInteger(x?.id)) continue;
    await sb
      .from('coda_recensioni')
      .update({ stato: 'errore', nota: `Pubblicazione su Viator: ${String(x.perche ?? '').replace(/&rsquo;/g, "'").slice(0, 300)}`, chi: chi.io.id })
      .eq('id', x.id)
      .eq('stato', 'approvata');
  }
  revalidatePath('/admin/recensioni/');
  return { ok: true, segnate };
}

/**
 * «Falle uscire tutte adesso», dal riquadro in cima: rende pronte SUBITO
 * tutte le approvate che aspettano il loro orario. Non pubblica niente:
 * dopo serve sempre PUBBLICA SU VIATOR e il segnalibro.
 * Messo in cima il 30/11/2026: stava solo dentro il filtro «Approvate» e
 * non lo trovava nessuno.
 */
export async function escieAdessoTutte(): Promise<Esito & { quante?: number }> {
  const chi = await chiAgisce();
  if (!chi.io) return { ok: false, errore: chi.errore ?? 'Non autorizzato.' };
  const sb = await supabaseServer();
  const ora = new Date().toISOString();
  const { data, error } = await sb
    .from('coda_recensioni')
    .update({ pubblicare_il: ora, chi: chi.io.id })
    .eq('stato', 'approvata')
    .gt('pubblicare_il', ora)
    .select('id');
  if (error) return { ok: false, errore: error.message };
  revalidatePath('/admin/recensioni/');
  return { ok: true, quante: (data ?? []).length };
}
