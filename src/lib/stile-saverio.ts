/* LE RISPOSTE DI SAVERIO: IL MODELLO DELLA CASA.
 *
 * Dal file «REVIEWS 4-5 star template.docx» che Saverio usa per rispondere
 * a mano alle recensioni da 4 e 5 stelle (consegnato dalla proprieta' il
 * 30/11/2026). Sono 34 risposte vere, copiate alla lettera.
 *
 * 🔴 DECISIONE DELLA PROPRIETA', 30/11/2026: la voce e' QUELLA DI SAVERIO,
 * con le sue formule («Thank you for your kind words!», «Hello Anna!»,
 * «It means a great deal to our team», l'invito per un altro wine tour).
 * Prima il prompt le VIETAVA come «frasi fatte»: «non dovevi certo
 * vietarle». Quello che resta vietato e' solo la COPIA: due risposte di
 * fila uguali, o un esempio incollato tale e quale.
 *
 * Al modello non si passano tutte (sarebbero ~3.500 parole in piu' a ogni
 * risposta): se ne passano QUATTRO, scelte in base alla recensione --
 * quelle con un «ma» se la recensione ha un appunto -- e ruotate col
 * numero della recensione, cosi' due risposte vicine non copiano dagli
 * stessi esempi.
 */
export const ESEMPI_SAVERIO: readonly string[] = [
  "Thank you so much for your kind words!\nWe’re thrilled to hear that you had a great experience with us. Your feedback means a lot to our team and motivates us to keep providing the best service possible. We truly appreciate your support and look forward to seeing you again soon!",
  "Thanks so much for the awesome review!\nWe’re really glad you had a great experience — it means a lot to us. We appreciate you taking the time to share, and we hope to see you again soon!",
  "Thank you for your kind words!\nWe’re so happy to hear you had a great experience with us. Your feedback really encourages our team to keep doing our best every day. We truly appreciate your support and can’t wait to welcome you back soon!",
  "Thank you for taking the time to share your feedback.\nWe’re delighted to hear that your experience with us was a positive one. Your kind words are greatly appreciated and serve as a valued reminder of why we do what we do. We sincerely thank you for your support and look forward to the opportunity to serve you again in the future.",
  "Thank you for your wonderful feedback!\nWe’re so pleased to hear that you enjoyed your tour experience with us. It means a great deal to our team to know that our efforts made your time with us memorable. Your support is truly appreciated, and we hope to welcome you on another adventure soon!",
  "Thanks so much for your lovely review!\nWe’re really glad to hear you had a great time on the tour. It means a lot to our team to know you enjoyed the experience — that’s exactly what we aim for! We truly appreciate your support and hope to see you on another adventure soon.",
  "Thanks for the review!\nWe’re glad you had a great experience! We appreciate you taking the time to share, and we hope to see you again soon!",
  "Thank you so much for your kind words!\nWe’re thrilled to hear you had a great time on our wine tour. It’s always our goal to create a fun, memorable, and relaxing experience while showcasing the best our local wineries have to offer. We truly appreciate you taking the time to share your feedback, and we hope to welcome you back for another tour soon—there’s always more wine to discover!",
  "Thanks so much for the awesome review!\nWe’re so glad you had a great time on the wine tour. It means a lot to hear you enjoyed the experience—and the wine, of course! Hope to see you again soon for another round of good vibes and great pours.",
  "Thanks so much for the great review!\nWe’re glad you had a fun time—hope to see you again for another glass soon!",
  "Thank you for the positive review!\nIt's always a pleasure hearing that the experience was wonderful! We're glad you had a lovely day with your guide and at the winery for lunch. We hope to see you again soon!",
  "Thank you for your kind words!\nWe’re so happy to hear you had a great experience with Jonathan. Your feedback really encourages our team to keep doing our best every day. We truly appreciate you joining us and can’t wait to welcome you back soon!",
  "Thank you for taking the time to share your experience!\nWe’re delighted to hear that your experience with our guide and driver, Francesco, was a positive one! Your kind words are greatly appreciated. Thank you for your support and we hope to see you again soon!",
  "Thank you for taking the time to share your feedback.\nWe’re delighted to hear that your experience with our guides was a positive one. I'm sorry to hear that you didn't enjoy the wineries as much or the lunch. We sincerely thank you for your support and look forward to the opportunity to see you again in the future!",
  "Thank you for your kind words!\nWe’re so happy to hear you had a great experience with Leo. Your feedback is really appreciated. We can’t wait to welcome you back soon!",
  "Hello!\nThank you for your wonderful feedback! We’re so pleased to hear that you enjoyed your tour experience with us! It means a great deal to our team, and Jason, to know that his efforts made your time with us memorable. I'm glad you enjoyed the wines that you tasted and the vineyards you went too! We hope to welcome you on another adventure soon!",
  "Hello Anthony!\nThank you for the 5-star rating and the positive review! It's always a pleasure hearing that the experience was fun, interesting and highlight of your time here in Italy! It means a great deal to us and we're glad you had a lovely day with Daniele and Alex, and we hope to see you again soon!",
  "Hello Lorenzo!\nThank you for your kind words! We're so glad you enjoyed the tour, the wineries, local products and even the playlist! It's great to know the guide made the experience so memorable for you! We'll be sure to share your experience with the team. We hope to welcome you back for another unforgettable tour in the future!",
  "Hello Kristan,\nThank you for taking the time to share your feedback with us!\nWe’re delighted to hear that your experience with our guide and at the first winery was a positive one! I'm sorry to hear that you didn't enjoy the second winery as much. We're very sorry about that and we sincerely thank you for having brought this to our attention. It is something we will definitely look into for future tours. Thank you once again for all your support and we look forward to the opportunity to see you again in the future!",
  "Hello Monika,\nThank you for taking the time to share your feedback with us!\nWe’re delighted to hear that you enjoyed your time at the wineries that you visited! I'm sorry to hear that you didn't enjoy the ride back and that checkin was confusing. We're very sorry about that.\nEating or drinking, aside from water, is not permitted on the bus for safety reasons and out of respect for the other clients and driver. The roads are windy, so it's best to avoid eating and drinking at least while in the bus.\nWe've taken note about clearer signage. It is something we will definitely look into for future tours. Thank you once again for all your support and we look forward to the opportunity to see you again in the future!",
  "Hello Cambria!\nWe’re so pleased to hear that you enjoyed your tour experience with us! It means a great deal to our team to know that our efforts made your time with us memorable. I'm glad you really enjoyed the second winery - it is a beautiful place!\nThank you as well for sharing your tip of eating a meal before doing the tour! We also recommend that because the wineries only provide little snacks to accompany the wine and not enough to be a meal.\nThank you once again for taking the time to write about your experience - it's truly appreciated, and we hope to welcome you on another adventure soon!",
  "Hello Fiona!\nFirst of all, thank you for having chosen to join us on our tour! Thank you as well for taking the time to share your experience!\nWe’re delighted to hear that your experience with us, your guide Leo and the wineries you visited was a positive one! Your kind words are greatly appreciated and serve as a valued reminder of why we do what we do.\nWe thank you for your support and look forward to the opportunity to see you again in the future for another wine tour!",
  "Hello Carly!\nThank you for the amazing review and the 5-star rating! We're so glad to hear you had a fun experience thanks to Jason and Alex! We're glad you enjoyed the wineries and wines you tried too! We hope you take back beautiful memories of your day, and we hope to see you again for another wine tour!",
  "Hello!\nFirst of all, thank you for the lovely review and for taking the time to share your experience with us!\nWe’re delighted to hear that your tour with Jason was memorable and fun! It means a great deal to our team, especially Jason, to know that his efforts made your time with us special. We're glad to hear you enjoyed the wineries you visited, the wines you tasted and the local products accompanying them!",
  "Your kind words are greatly appreciated and serve as a valued reminder of why we do what we do. We thank you for your support and look forward to the opportunity to see you again in the future for another wine tour!",
  "Hello Sage!\nFirst of all, thank you for having chosen to join us on our tour! And thank you as well for taking the time to share your experience!\nWe’re delighted to hear that your tour with us, your guide Matteo, driver Irene and the wineries you visited was a positive one! We're glad everyone was accommodating and you felt that there was enough vegan food provided for you as well!\nYour kind words are greatly appreciated and serve as a valued reminder of why we do what we do! We'll be sure to forward your beautiful review to everyone - I'm sure they will really appreciate it!\nThank you for your support and we look forward to the opportunity to see you again in the future for another wine tour!",
  "Hello Arman!\nThank you for the lovely review and the 5-star rating! We're so glad to hear you loved all aspects of the Chianti region from the history to the wines! It always gives us great pleasure to hear our guides were a big part in making the experience memorable. I'll forward your message to Leo - I'm sure he'd love to know!\nThank you once again for having chosen us and we hope to see you again in the future for another wine tour!",
  "Hello Anna!\nThank you for the positive review and the 5-star rating!\nIt's always a pleasure hearing that the experience was great! We're glad you had a lovely day with your guide Matteo and driver Sergio! We hope you take back beautiful memories of your trip to Florence and of our tour in Chianti! We hope to see you again soon!",
  "Hello! Thank you so much for your kind words!\nWe’re thrilled to hear you had a great time on our wine tour. It’s always our goal to create a fun and memorable experience, and we're glad Leo provided just that for you, even as a non-drinker! We truly appreciate you taking the time to share your feedback, and we hope to welcome you back for another tour soon—there’s always more to discover!",
  "Hello Regina!\nThank you for taking the time to share your feedback with us!\nWe’re delighted to hear that your experience with your guide Jonathan and at the wineries was a positive one!\nI'm sorry to hear that you didn't enjoy the stop in Greve as much. We're very sorry about that and we thank you for sharing your thoughts on this!\nGreve-in-Chianti is a small but important little town in Chianti because it is the birthplace of Giovanni da Verrazzano, an explorer who was one of the first European to describe parts of the eastern seaboard of the U.S., and his reports heped create the first maps in Europe of the Atlantic coast of North America. It has also been a market center for wineyards, olive groves and farms since the Middle Ages.\nThank you once again for having joined us and we look forward to the opportunity to see you again in the future!",
  "Hello Jennifer!\nFirst of all, thank you for having chosen to join us on our tour! And thank you as well for taking the time to share your experience!\nWe’re delighted to hear that your tour with us, your guide Valentina, driver Alessio/ Alex and the wineries you visited was a positive one! We're glad you felt that there was enough local products provided to accompany the tasting, and that Valentina and Alex were able to provide beautiful photos to remember your day by!\nYour kind words are greatly appreciated and serve as a valued reminder of why we do what we do! We'll be sure to forward your beautiful review to everyone - I'm sure they will really appreciate it!\nThank you for your support and we look forward to the opportunity to see you again in the future for another wine tour!",
  "Hello Doug!\nThank you so much for your detailed and lovely review! We’re thrilled to hear that the tour exceeded your expectations and that you enjoyed the stunning countryside and charming towns along the way. Leonardo will be overjoyed to hear your kind words—he truly loves sharing his knowledge and making each experience memorable.\nWe hope your friends and family get the chance to meet him too and enjoy the same wonderful day in the Tuscan wine country!",
  "Hello Jannee!\nThank you for your amazing review and 5-star rating! We’re thrilled to hear the experience exceeded your expectations and that you enjoyed the vineyards and wine. Valentina will be delighted to know her knowledge and humor made such a great impression! We truly appreciate your recommendation and hope to welcome you back for another unforgettable day!",
  "Hello Kjerstin!\nThank you so much for your wonderful review! We're delighted to hear that you found the experience tasty, enjoyable, and educational — that’s exactly what we aim for. The accompanying local products/ pairings are such an important part of showcasing Tuscan flavours, and we’re glad you enjoyed them.\nIt’s great to know the hosts made you feel welcome at both locations. We truly appreciate your kind words and hope to host you again on your next visit to Tuscany!"
];

/** gli esempi in cui Saverio risponde a un appunto («I'm sorry to hear...») */
export const CON_APPUNTO: readonly number[] = [13, 18, 19, 29];

/* I FATTI CHE SAVERIO SCRIVE NELLE RISPOSTE. Vanno usati SOLO se la
   recensione tocca quell'argomento. */
export const FATTI_SAVERIO = [
  'Sul bus non si mangia e non si beve (acqua a parte), per sicurezza e per rispetto degli altri clienti e dell’autista: le strade sono piene di curve.',
  'Alle cantine con la degustazione ci sono solo piccoli assaggi di prodotti locali, non un pasto: consigliamo di mangiare prima del tour (la versione con pranzo è un’altra cosa).',
  'Greve in Chianti: paese natale di Giovanni da Verrazzano, uno dei primi europei a descrivere la costa orientale degli Stati Uniti; dal Medioevo è il mercato di vigne, oliveti e fattorie della zona.',
  'Se un cliente segnala un problema pratico (insegne poco chiare, check-in confuso), Saverio ringrazia e dice che se ne terrà conto per i prossimi tour, senza promettere altro.',
].join('\n');

/** Quattro esempi per questa recensione: se c'e' un appunto, due di quelli
    che rispondono a un appunto; il resto ruota col numero della recensione. */
export function esempiPer(id: number | undefined, conAppunto: boolean): string[] {
  const n = ESEMPI_SAVERIO.length;
  const base = Math.abs(id ?? 0);
  const scelti: number[] = [];
  if (conAppunto) {
    for (let k = 0; k < 2; k++) scelti.push(CON_APPUNTO[(base + k) % CON_APPUNTO.length]);
  }
  for (let k = 0; scelti.length < 4 && k < n; k++) {
    const i = (base * 7 + k * 5) % n;
    if (!scelti.includes(i) && !(!conAppunto && CON_APPUNTO.includes(i))) scelti.push(i);
  }
  return scelti.map((i) => ESEMPI_SAVERIO[i]);
}
