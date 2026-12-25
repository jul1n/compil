// Écrit dist/decouvrir/catalogue.js, copie abrégée du catalogue pour la page de présentation.
// Liste blanche : seules les offres lues sur des pages publiques sont reprises. Celles relevées dans un espace
// réservé (compte client, salarié ou membre) ne doivent pas figurer sur la page de présentation.
// À relancer à la main après un nouveau relevé, puis revoir les dates et les nombres cités dans la page.
import fs from 'node:fs';
import vm from 'node:vm';
const PUBLICS = ['maaf'];
const nodes = {};
const node = s => nodes[s] ??= { value: s === '#amount' ? '100' : s === '#category' ? 'all' : s === '#sort' ? 'programs' : '', innerHTML: '', textContent: '', style: {}, classList: { toggle() {} } };
const c = vm.createContext({ document: { querySelector: node }, localStorage: { getItem() { return null; } }, Intl, Date, Map, Set, URL, setTimeout });
for (const [, f] of fs.readFileSync('dist/index.html', 'utf8').matchAll(/<script src="([^"]+)"/g)) vm.runInContext(fs.readFileSync('dist/' + f, 'utf8'), c);
const groupes = JSON.parse(vm.runInContext(`(() => {
  const g = new Map(), publics = ${JSON.stringify(PUBLICS)};
  for (const o of allImportedOffers.filter(o => publics.includes(o.program))) { const k = norm(o.merchant); g.has(k) || g.set(k, []); g.get(k).push(o); }
  const best = l => Math.max(...l.map(o => gain(o) ?? -1));
  return JSON.stringify([...g.values()].sort((a, b) => best(b) - best(a) || a[0].merchant.localeCompare(b[0].merchant, 'fr'))
    .map(l => [l[0].merchant, ...l.map(o => [gain(o) === null ? 0 : o.value, offerRate(o), o.expires || writtenDates(o).end || ''])]));
})()`, c));
fs.writeFileSync('dist/decouvrir/catalogue.js', '// Écrit par scripts/extraire-decouvrir.mjs. Offres lues sur les pages publiques de MAAF Privilèges le 7 décembre 2026.\n// [enseigne, [pourcentage calculable ou 0, libellé, fin annoncée], …], par économie estimée.\nexport default [\n' + groupes.map(g => JSON.stringify(g)).join(',\n') + '\n];\n');
console.log(groupes.length + ' enseignes, ' + groupes.reduce((n, g) => n + g.length - 1, 0) + ' offres.');
