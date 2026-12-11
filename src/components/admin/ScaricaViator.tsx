'use client';

/* IL PULSANTE GRANDE: «SCARICA RECENSIONI DA VIATOR».
 *
 * Chiesto dalla proprieta' il 26/11/2026, dopo aver scoperto che il
 * pannello era fermo al 23/10 con circa 130 recensioni mai entrate: il giro
 * partiva solo quando qualcuno lo chiedeva, e nessuno l'ha piu' chiesto.
 * Quindi due cose stanno in cima e in grande: QUANDO e' stato l'ultimo
 * scarico, e il pulsante per farne uno.
 *
 * Il giro, perche' il server non puo' leggere Viator da solo:
 *   1. il pulsante apre supplier.viator.com/reviews in una scheda nuova,
 *      con la data da cui leggere nel frammento (#pr-fino=...);
 *   2. li' si preme il segnalibro «Manda al pannello» (si trascina UNA
 *      volta nella barra dei preferiti), che legge tutto e lo rimanda qui
 *      con postMessage, o negli appunti se la scheda ha perso il legame;
 *   3. qui le recensioni entrano in coda e le risposte si scrivono una per
 *      una, con il contatore davanti.
 */
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Card, Group, Progress, Stack, Text } from '@mantine/core';
import { IconBookmark, IconClipboard, IconDownload, IconSend } from '@tabler/icons-react';
import {
  daPubblicareSuViator,
  escieAdessoTutte,
  esitoPubblicazioneViator,
  importaDaPortale,
  scriviRisposta,
  type DaPortale,
  type DaPubblicare,
  type EsitoViator,
} from '@/app/admin/recensioni/azioni';
import { SEGNALIBRO_VIATOR } from '@/lib/segnalibro-viator';
import { SEGNALIBRO_PUBBLICA } from '@/lib/segnalibro-pubblica';

const ORIGINE_VIATOR = 'https://supplier.viator.com';

function quandoLeggibile(iso: string | null): string {
  if (!iso) return 'mai';
  return new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

export function ScaricaViator({
  firmaApprovate,
  ultimoIngresso,
  recensionePiuRecente,
}: {
  /** id e orario di uscita delle approvate: quando cambia (approva, «Esci
      adesso», orario), il conto del pulsante PUBBLICA si rifa' SUBITO.
      Prima aspettava il giro dei 20 secondi: «come mai non si e'
      aggiornata?!» (30/11/2026) */
  firmaApprovate: string;
  /** quando e' entrata in coda l'ultima riga (colonna `creata`) */
  ultimoIngresso: string | null;
  /** la data della recensione piu' recente in coda, AAAA-MM-GG */
  recensionePiuRecente: string | null;
}) {
  const router = useRouter();
  const segnalibro = useRef<HTMLAnchorElement>(null);
  const [stato, setStato] = useState<string | null>(null);
  /* 🔴 L'ULTIMO CONTROLLO NON E' L'ULTIMO INGRESSO. «Ultimo scarico»
     leggeva la riga piu' recente entrata in coda: dopo uno scarico con
     zero novita' restava fermo all'ora vecchia, e sembrava che lo scarico
     non fosse avvenuto (30/11/2026). L'ora del controllo si tiene in
     questo browser: e' un promemoria per chi lavora qui, non un dato da
     condividere, e se il browser non la conserva si vede solo l'ingresso. */
  const [controllo, setControllo] = useState<string | null>(null);
  useEffect(() => {
    try {
      setControllo(localStorage.getItem('prestige-ultimo-controllo-viator'));
    } catch {
      /* niente: si mostra solo l'ultimo ingresso */
    }
  }, []);
  const segnaControllo = () => {
    const ora = new Date().toISOString();
    setControllo(ora);
    try {
      localStorage.setItem('prestige-ultimo-controllo-viator', ora);
    } catch {
      /* niente */
    }
  };
  const [errore, setErrore] = useState<string | null>(null);
  const [avanzamento, setAvanzamento] = useState<{ fatte: number; totale: number } | null>(null);
  const occupato = useRef(false);

  /* 🔴 React non scrive un href «javascript:» (lo blocca per sicurezza):
     lo si mette a mano sul nodo. E' un segnalibro che l'utente trascina,
     non un link che il pannello esegue. */
  const segnalibroPubblica = useRef<HTMLAnchorElement>(null);
  /* l'elenco da pubblicare si chiede al server APPENA si apre il pannello:
     al clic deve andare negli appunti subito, e il browser lascia scrivere
     negli appunti solo nell'istante del clic, non dopo un'attesa */
  const [pronte, setPronte] = useState<{ voci: DaPubblicare[]; perche?: string; dopo?: number } | null>(null);
  const pacco = useRef('');
  const ricarica = async () => {
    const r = await daPubblicareSuViator();
    if (!r.ok) return setPronte({ voci: [], perche: r.errore });
    const voci = r.voci ?? [];
    pacco.current = JSON.stringify({ prestige: 'pubblica-viator', voci });
    setPronte({ voci, perche: r.perche, dopo: r.dopo });
  };

  useEffect(() => {
    segnalibro.current?.setAttribute('href', SEGNALIBRO_VIATOR);
    segnalibroPubblica.current?.setAttribute('href', SEGNALIBRO_PUBBLICA);
    void ricarica();
    /* 🔴 l'elenco va tenuto fresco: chiesto una volta sola all'apertura,
       un «Esci adesso» premuto dopo non ci entrava (Tammy_G, 30/11/2026:
       il pulsante diceva 1 pronta, quella vecchia). Si richiede ogni 20
       secondi e ogni volta che si torna su questa scheda. */
    const t = setInterval(() => void ricarica(), 20_000);
    const f = () => void ricarica();
    window.addEventListener('focus', f);
    return () => {
      clearInterval(t);
      window.removeEventListener('focus', f);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void ricarica();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firmaApprovate]);

  const riceviEsito = async (e: EsitoViator) => {
    if (occupato.current) return;
    occupato.current = true;
    setErrore(null);
    const r = await esitoPubblicazioneViator(e);
    occupato.current = false;
    if (!r.ok) return setErrore(r.errore ?? 'Errore nel segnare le pubblicate.');
    const n = (e.errori ?? []).length;
    setStato(
      `Pubblicate su Viator: ${e.fatte.length}` +
        (e.giaFatte.length ? `, gia\` presenti ${e.giaFatte.length}` : '') +
        `. Segnate nel pannello: ${r.segnate}` +
        (r.segnate === 0 && e.fatte.length + e.giaFatte.length ? ' (erano gia` segnate: niente da aggiornare)' : '') +
        '.' +
        (e.nonTrovate.length ? ` Non trovate su Viator: ${e.nonTrovate.length} (restano approvate).` : '')
    );
    if (n) setErrore(`Il giro si e\` fermato: ${e.errori.map((x) => x.perche.replace(/&rsquo;/g, "'")).join('; ')}. La riga e\` nel filtro «Errore».`);
    await ricarica();
    router.refresh();
  };

  const pubblica = async () => {
    if (!pronte?.voci.length) {
      setErrore(pronte?.perche ?? 'Sto ancora chiedendo al server cosa c’e` da pubblicare: riprova fra un secondo.');
      return;
    }
    /* 🔴 PRIMA la scheda, POI gli appunti. Al contrario, l'attesa degli
       appunti consuma il «clic» e Chrome blocca la scheda come popup:
       successo alla prima prova, 30/11/2026 («non succede una mazza»). */
    window.open(ORIGINE_VIATOR + '/reviews', 'viator-pubblica');
    try {
      await navigator.clipboard.writeText(pacco.current);
    } catch {
      /* niente: la scheda aperta da qui lo riceve comunque con postMessage */
    }
    setStato(
      `Viator e\` aperto in un'altra scheda con ${pronte.voci.length} risposte pronte. Li\` premi il segnalibro «Pubblica approvate» nella barra dei preferiti.`
    );
  };

  const ricevi = async (grezzo: string) => {
    if (occupato.current) return;
    let voci: DaPortale[];
    try {
      const p = JSON.parse(grezzo);
      if (p?.prestige === 'esito-pubblica') {
        await riceviEsito(p as EsitoViator);
        return;
      }
      if (p?.prestige !== 'recensioni-viator' || !Array.isArray(p.voci)) throw new Error();
      voci = p.voci;
    } catch {
      setErrore('Quello che e` arrivato non sono le recensioni di Viator. Ripremi il segnalibro su Viator.');
      return;
    }
    occupato.current = true;
    setErrore(null);
    setStato(`Arrivate ${voci.length} recensioni da Viator. Le metto in coda...`);
    const esito = await importaDaPortale(voci);
    if (!esito.ok) {
      setErrore(esito.errore ?? 'Errore nel mettere in coda.');
      occupato.current = false;
      return;
    }
    const ids = esito.daScrivere ?? [];
    setStato(
      `Lette ${esito.lette}: ${esito.nuove} nuove, ${esito.completate} completate, le altre c'erano gia\`.` +
        (ids.length ? ' Ora scrivo le risposte.' : ' Nessuna risposta da scrivere.')
    );
    let saltate = 0;
    for (let k = 0; k < ids.length; k++) {
      setAvanzamento({ fatte: k, totale: ids.length });
      const r = await scriviRisposta(ids[k]);
      if (!r.ok) saltate++;
    }
    setAvanzamento(null);
    segnaControllo();
    setStato(
      !esito.nuove && !ids.length
        ? `Nessuna recensione nuova: il pannello e\` aggiornato (lette ${esito.lette} su Viator, c'erano gia\` tutte).`
        : `Fatto: ${esito.nuove} recensioni nuove, ${ids.length - saltate} risposte scritte` +
            (saltate ? `, ${saltate} da fare a mano (accuse gravi o errore: le trovi in «A mano» o in «Senza risposta»).` : '.') +
            ' Le trovi in «Da rispondere».'
    );
    occupato.current = false;
    router.refresh();
  };

  useEffect(() => {
    const ascolta = (e: MessageEvent) => {
      if (e.origin !== ORIGINE_VIATOR || typeof e.data !== 'string') return;
      /* il segnalibro «Pubblica approvate» chiede l'elenco: glielo si
         manda solo alla scheda che l'ha chiesto, e solo su Viator */
      if (e.data.includes('"pronto-pubblica"')) {
        if (pacco.current) (e.source as Window | null)?.postMessage(pacco.current, ORIGINE_VIATOR);
        return;
      }
      void ricevi(e.data);
    };
    window.addEventListener('message', ascolta);
    return () => window.removeEventListener('message', ascolta);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apri = () => {
    /* da tre giorni prima della recensione piu' recente: a parita' di data
       Viator non garantisce l'ordine, e i doppioni li scarta il server */
    let fino = '';
    if (recensionePiuRecente) {
      const d = new Date(recensionePiuRecente + 'T12:00:00Z');
      d.setUTCDate(d.getUTCDate() - 3);
      fino = '#pr-fino=' + d.toISOString().slice(0, 10);
    }
    window.open(ORIGINE_VIATOR + '/reviews' + fino, 'viator-recensioni');
    setStato('Viator e` aperto in un\'altra scheda. Li` premi il segnalibro «Manda al pannello» nella barra dei preferiti.');
  };

  /* 🔴 L'ESITO DI «INCOLLA» SI SCRIVE ACCANTO AL PULSANTE. Prima
     finiva in cima al riquadro, lontano da dove si era cliccato, e
     sembrava che il pulsante non facesse niente («quando premo incolla
     mi deve dire subito li' cosa ha aggiornato», 30/11/2026). */
  const [accanto, setAccanto] = useState(false);
  const incolla = async () => {
    setAccanto(true);
    setErrore(null);
    if (occupato.current) {
      setErrore('Sto gia` lavorando a un incolla precedente: aspetta che finisca.');
      return;
    }
    setStato('Leggo gli appunti...');
    try {
      const testo = await navigator.clipboard.readText();
      if (!testo.includes('"prestige"')) {
        setStato(null);
        setErrore('Negli appunti non c’e` niente che venga da Viator: su Viator premi prima il pulsante verde del segnalibro (SEGNA NEL PANNELLO o MANDA AL PANNELLO).');
        return;
      }
      await ricevi(testo);
    } catch {
      setErrore('Non riesco a leggere gli appunti: consenti l\'accesso quando il browser lo chiede.');
    }
  };

  const giorni = recensionePiuRecente
    ? Math.floor((Date.now() - Date.parse(recensionePiuRecente + 'T12:00:00Z')) / 864e5)
    : null;

  return (
    <Card withBorder radius="md" padding="lg" style={{ borderColor: 'var(--mantine-color-orange-6)', borderWidth: 3 }}>
      <Stack gap="sm">
        <Text size="lg" fw={700}>
          Ultimo controllo su Viator: {controllo ? quandoLeggibile(controllo) : 'non registrato su questo computer'}
        </Text>
        <Text size="sm" c="dimmed">
          Ultima volta che e` entrata una recensione nuova nel pannello: {quandoLeggibile(ultimoIngresso)}
        </Text>
        <Text size="sm" c={giorni !== null && giorni > 2 ? 'red' : 'dimmed'} fw={giorni !== null && giorni > 2 ? 700 : 400}>
          Data della recensione piu` recente (il giorno in cui il cliente l'ha scritta su Viator):{' '}
          {recensionePiuRecente ? recensionePiuRecente.split('-').reverse().join('/') : 'nessuna'}
          {giorni !== null && giorni > 2 ? ` — ${giorni} giorni fa: va scaricato` : ''}
        </Text>

        <Button size="xl" color="orange" leftSection={<IconDownload size={28} />} onClick={apri} disabled={!!avanzamento}>
          SCARICA RECENSIONI DA VIATOR
        </Button>

        <Button
          size="xl"
          color="green"
          leftSection={<IconSend size={28} />}
          onClick={pubblica}
          disabled={!!avanzamento}
        >
          PUBBLICA SU VIATOR{pronte ? ` (${pronte.voci.length} pronte)` : ''}
        </Button>

        {/* 🔴 IL TERZO PULSANTE, GRANDE COME GLI ALTRI DUE (30/11/2026: «quel
            pulsante INCOLLA DA VIATOR, fallo piu' visibile e piu' parlante»).
            Era un link minuscolo in fondo al riquadro. Serve dopo OGNI giro
            su Viator, scarico o pubblicazione, quando il pannello non si e'
            aggiornato da solo. */}
        <Button
          size="xl"
          color="blue"
          variant="filled"
          leftSection={<IconClipboard size={28} />}
          onClick={incolla}
          styles={{ label: { whiteSpace: 'normal', textAlign: 'center', lineHeight: 1.2 } }}
          h="auto"
          py="sm"
        >
          HO FINITO SU VIATOR: AGGIORNA IL PANNELLO
        </Button>
        <Text size="xs" c="dimmed" ta="center" mt={-6}>
          Premilo quando il riquadro su Viator ha finito (dopo «Manda al pannello» o «Segna nel pannello»):
          prende quello che il segnalibro ha copiato e lo registra qui.
        </Text>
        {accanto && (errore || stato) ? (
          <Alert color={errore ? 'red' : 'green'} variant="filled" p="sm">
            <Text size="md" fw={700}>
              {errore ?? stato}
            </Text>
          </Alert>
        ) : null}
        {pronte && !pronte.voci.length && pronte.perche ? (
          <Text size="sm" c="dimmed">
            {pronte.perche}
          </Text>
        ) : null}
        {pronte?.dopo ? (
          <Group gap="sm">
            <Text size="sm">
              Altre <b>{pronte.dopo}</b> approvate aspettano il loro orario.
            </Text>
            <Button
              size="sm"
              variant="light"
              color="green"
              leftSection={<IconSend size={16} />}
              onClick={async () => {
                const r = await escieAdessoTutte();
                if (!r.ok) return setErrore(r.errore ?? 'Non e` andata.');
                setErrore(null);
                setStato(`${r.quante} risposte pronte adesso: premi PUBBLICA SU VIATOR qui sopra.`);
                await ricarica();
                router.refresh();
              }}
            >
              Falle uscire tutte adesso ({pronte.dopo})
            </Button>
          </Group>
        ) : null}

        {avanzamento ? (
          <Stack gap={4}>
            <Text size="sm" fw={600}>
              Scrivo le risposte: {avanzamento.fatte + 1} di {avanzamento.totale}. Non chiudere la pagina.
            </Text>
            <Progress value={(avanzamento.fatte / avanzamento.totale) * 100} color="orange" animated />
          </Stack>
        ) : null}
        {stato ? <Text size="sm">{stato}</Text> : null}
        {errore ? (
          <Alert color="red" variant="light">
            <Text size="sm">{errore}</Text>
          </Alert>
        ) : null}

        <Text size="xs" c="dimmed">
          <b>Scaricare:</b> pulsante arancione → su Viator il segnalibro <b>«Manda al pannello»</b> → le
          recensioni nuove entrano qui e le bozze si scrivono da sole. <b>Pubblicare:</b> approva le bozze →
          pulsante verde → su Viator il segnalibro <b>«Pubblica approvate»</b> (massimo 5 per giro, 4-5
          minuti, la scheda di Viator resta aperta). I segnalibri si cliccano <b>sempre sulla pagina di
          Viator</b>, mai qui. Finito su Viator: il pulsante blu <b>HO FINITO SU VIATOR</b>.
        </Text>
        <Group gap="sm">
          <a
            ref={segnalibro}
            onClick={(e) => e.preventDefault()}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', border: '2px dashed var(--mantine-color-orange-6)',
              borderRadius: 8, fontWeight: 700, color: 'var(--mantine-color-orange-8)', textDecoration: 'none', cursor: 'grab',
            }}
            title="Trascinalo nella barra dei preferiti di Chrome (una volta sola)"
          >
            <IconBookmark size={16} /> Manda al pannello
          </a>
          <a
            ref={segnalibroPubblica}
            onClick={(e) => e.preventDefault()}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', border: '2px dashed var(--mantine-color-green-7)',
              borderRadius: 8, fontWeight: 700, color: 'var(--mantine-color-green-8)', textDecoration: 'none', cursor: 'grab',
            }}
            title="Trascinalo nella barra dei preferiti di Chrome (una volta sola)"
          >
            <IconBookmark size={16} /> Pubblica approvate
          </a>
          <Text size="xs" c="dimmed">
            ← la prima volta <b>trascinalo nella barra dei preferiti</b> (Ctrl+Maiusc+B se non la vedi).
          </Text>

        </Group>
      </Stack>
    </Card>
  );
}
