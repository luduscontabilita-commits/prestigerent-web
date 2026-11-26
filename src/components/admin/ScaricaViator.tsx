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
import { IconBookmark, IconClipboard, IconDownload } from '@tabler/icons-react';
import { importaDaPortale, scriviRisposta, type DaPortale } from '@/app/admin/recensioni/azioni';
import { SEGNALIBRO_VIATOR } from '@/lib/segnalibro-viator';

const ORIGINE_VIATOR = 'https://supplier.viator.com';

function quandoLeggibile(iso: string | null): string {
  if (!iso) return 'mai';
  return new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

export function ScaricaViator({
  ultimoIngresso,
  recensionePiuRecente,
}: {
  /** quando e' entrata in coda l'ultima riga (colonna `creata`) */
  ultimoIngresso: string | null;
  /** la data della recensione piu' recente in coda, AAAA-MM-GG */
  recensionePiuRecente: string | null;
}) {
  const router = useRouter();
  const segnalibro = useRef<HTMLAnchorElement>(null);
  const [stato, setStato] = useState<string | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [avanzamento, setAvanzamento] = useState<{ fatte: number; totale: number } | null>(null);
  const occupato = useRef(false);

  /* 🔴 React non scrive un href «javascript:» (lo blocca per sicurezza):
     lo si mette a mano sul nodo. E' un segnalibro che l'utente trascina,
     non un link che il pannello esegue. */
  useEffect(() => {
    segnalibro.current?.setAttribute('href', SEGNALIBRO_VIATOR);
  }, []);

  const ricevi = async (grezzo: string) => {
    if (occupato.current) return;
    let voci: DaPortale[];
    try {
      const p = JSON.parse(grezzo);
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
    setStato(
      `Fatto: ${esito.nuove} recensioni nuove, ${ids.length - saltate} risposte scritte` +
        (saltate ? `, ${saltate} da fare a mano (accuse gravi o errore: le trovi in «A mano» o in «Da fare»).` : '.') +
        ' Le trovi in «Bozze».'
    );
    occupato.current = false;
    router.refresh();
  };

  useEffect(() => {
    const ascolta = (e: MessageEvent) => {
      if (e.origin !== ORIGINE_VIATOR || typeof e.data !== 'string') return;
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

  const incolla = async () => {
    try {
      await ricevi(await navigator.clipboard.readText());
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
          Ultimo scarico: {quandoLeggibile(ultimoIngresso)}
        </Text>
        <Text size="sm" c={giorni !== null && giorni > 2 ? 'red' : 'dimmed'} fw={giorni !== null && giorni > 2 ? 700 : 400}>
          Recensione piu` recente in pannello:{' '}
          {recensionePiuRecente ? recensionePiuRecente.split('-').reverse().join('/') : 'nessuna'}
          {giorni !== null && giorni > 2 ? ` — ${giorni} giorni fa: va scaricato` : ''}
        </Text>

        <Button size="xl" color="orange" leftSection={<IconDownload size={28} />} onClick={apri} disabled={!!avanzamento}>
          SCARICA RECENSIONI DA VIATOR
        </Button>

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
          <b>Come funziona.</b> 1) Premi il pulsante: si apre Viator (devi essere entrato). 2) Li` premi il
          segnalibro <b>«Manda al pannello»</b>: legge le recensioni nuove e le rimanda qui. 3) Qui
          entrano in coda e le risposte si scrivono da sole. Niente viene pubblicato su Viator.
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
          <Text size="xs" c="dimmed">
            ← la prima volta <b>trascinalo nella barra dei preferiti</b> (Ctrl+Maiusc+B se non la vedi).
          </Text>
          <Button size="xs" variant="subtle" leftSection={<IconClipboard size={14} />} onClick={incolla}>
            Incolla da Viator
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
