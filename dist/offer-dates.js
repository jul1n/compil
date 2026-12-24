// Dates écrites dans les conditions d'une offre. Les relevés IEG n'ont pas de champ « fin de validité » :
// on la lit dans le texte quand elle est annoncée clairement, sans rien déduire dans les autres cas.
const STALE_DAYS = 30;
const MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const DATE = String.raw`(\d{1,2})(?:er)?(?:\/(\d{1,2})\/| ([a-z]+) )(20\d\d)`;
const offerDates = new WeakMap();

function isoDate([, day, month, name, year]) {
  const m = month ? Number(month) : MONTHS.indexOf(name) + 1;
  return m >= 1 && m <= 12 ? `${year}-${String(m).padStart(2, '0')}-${day.padStart(2, '0')}` : null;
}

function writtenDates(o) {
  if (offerDates.has(o)) return offerDates.get(o);
  const text = `${o.title || ''} ${o.conditions || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/’/g, "'")
    // Date du relevé, et non de l'offre.
    .replace(new RegExp(String.raw`(?:releve|connecte|controle|verifie|delivree?|fournie?)[^.;]{0,60}? le ${DATE}`, 'g'), ' ');
  const ends = [...text.matchAll(new RegExp(String.raw`(?:valables?|profitez-en|offre valable du [^.;]{4,25}) (?:jusqu'au|avant le|au) ${DATE}`, 'g'))].map(isoDate).filter(Boolean);
  const all = [...text.matchAll(new RegExp(DATE, 'g'))].map(isoDate).filter(Boolean);
  const result = { end: ends.sort().at(-1) || '', last: all.sort().at(-1) || '' };
  offerDates.set(o, result);
  return result;
}

const daysSince = date => Math.floor((Date.parse(today()) - Date.parse(date)) / 86400000);
// Toutes les dates citées sont passées depuis moins d'un an : l'offre est sans doute finie, sans certitude.
const datesPassed = o => { const { last } = writtenDates(o); return !expired(o) && Boolean(last) && last < today() && daysSince(last) < 365; };
const stale = o => Boolean(o.checked) && daysSince(o.checked) > STALE_DAYS;
const frenchDate = date => date.split('-').reverse().join('/');

function offerStatus(o) {
  const end = o.expires || writtenDates(o).end;
  if (expired(o)) return `<p class="expired">Offre expirée depuis le ${frenchDate(end)} — à actualiser</p>`;
  if (datesPassed(o)) return `<p class="expired">Les dates citées sont passées (dernière : ${frenchDate(writtenDates(o).last)}) — à vérifier</p>`;
  if (stale(o)) return `<p class="stale">Relevé il y a ${daysSince(o.checked)} jours — à vérifier</p>`;
  return '';
}

function groupStatus(rows) {
  if (rows.every(expired)) return '<span class="badge-expired">Offre expirée</span>';
  if (rows.every(o => expired(o) || datesPassed(o))) return '<span class="badge-expired">Dates passées</span>';
  return '';
}

function freshnessNotice(offers) {
  const dates = offers.map(o => o.checked).filter(Boolean).sort();
  if (!dates.length) return '';
  const age = daysSince(dates[0]), ended = offers.filter(expired).length, doubtful = offers.filter(datesPassed).length;
  const parts = [`Données relevées il y a ${age} jour${age > 1 ? 's' : ''}${age > STALE_DAYS ? ', à actualiser' : ''}.`];
  if (ended) parts.push(`${ended} offre${ended > 1 ? 's' : ''} expirée${ended > 1 ? 's' : ''}.`);
  if (doubtful) parts.push(`${doubtful} offre${doubtful > 1 ? 's' : ''} dont les dates sont passées.`);
  return `<br><strong>${parts.join(' ')}</strong>`;
}
