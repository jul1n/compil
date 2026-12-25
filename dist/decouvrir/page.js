// Réglages, ticket, duel et récit. La règle est celle de l'application (gain et score, dist/app.js).
import CATALOGUE from "./catalogue.js";

const PLACES = ["0", "1", "2", "3"].map((id) => ({ id }));
const RAYONS = {
  Meubles: ["Maisons du Monde", "Ikea", "Conforama", "But"],
  Jardin: ["Jardiland", "Castorama", "Truffaut", "Leroy Merlin"],
  Enfants: ["Petit Bateau", "Orchestra", "Okaïdi", "Vertbaudet"],
  Beauté: ["Aroma-Zone", "Yves Rocher", "Clarins", "Marionnaud"],
  Loisirs: ["King Jouet", "Fnac", "Nature & Découvertes", "Decathlon"],
};
const $ = (s) => document.querySelector(s), racine = document.documentElement;
const reduit = matchMedia("(prefers-reduced-motion: reduce)");
const euros = (n) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(n);
const jour = (d) => d.split("-").reverse().join("/");
const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const aujourdhui = new Date().toLocaleDateString("sv-SE"), RELEVE = "2026-12-07", APRES = "2027-01-01";

const joli = (t) => (t === "ⓘ" ? "à vérifier" : t.replace(/^-(?=\d)/, "−").replace(/\s*%/g, " %").replace(/(\d)€/g, "$1 €"));
const ENSEIGNES = CATALOGUE.map(([nom, ...l]) => ({ nom, cle: norm(nom), offres: l.map(([v, t, fin]) => ({ valeur: v || null, taux: joli(t), fin })) }));
const enseigne = (nom) => ENSEIGNES.find((e) => e.cle === norm(nom));

// --- La règle
const expiree = (o, e) => Boolean(o.fin) && o.fin < e.date;
const gain = (o, e) => (o.valeur === null ? null : (Math.max(0, e.panier) * o.valeur) / 100);
const score = (o, e) => (expiree(o, e) ? -1 : gain(o, e) ?? -1);
const trier = (l, e) => [...l].sort((a, b) => expiree(a, e) - expiree(b, e) || score(b, e) - score(a, e));
// Une enseigne peut avoir plusieurs offres : la mieux classée va sur la balance.
const offresDe = (e) => PLACES.flatMap(({ id }) => { const x = e.cartes[id]; if (!x) return []; const l = trier(x.offres, e); return [{ ...l[0], p: id, autres: l.length - 1 }]; });
const offre = (id, e) => offresDe(e).find((o) => o.p === id);
const posable = (id, e) => { const o = offre(id, e); return Boolean(o) && !expiree(o, e) && !e.exclus.has(id); };
const nomDe = (id) => etat.cartes[id].nom;
const egal = (a, b) => Math.abs(a - b) < 0.005;
const pourScene = (e) => ({
  panier: e.panier, plateaux: [...e.plateaux],
  cartes: Object.fromEntries(PLACES.map(({ id }) => { const o = offre(id, e); return [id, { nom: e.cartes[id]?.nom || "", statut: !o ? "absente" : expiree(o, e) ? "expiree" : e.exclus.has(id) ? "exclue" : gain(o, e) === null ? "variable" : "calculable", taux: o?.taux || "", gain: o ? gain(o, e) : null }]; })),
});

const choisies = (noms) => noms.map(enseigne);
const etat = { titre: "Meubles", cartes: choisies(RAYONS.Meubles), panier: 500, date: aujourdhui < APRES ? aujourdhui : RELEVE, exclus: new Set(), plateaux: ["0", "1"] };
let scene = null, essai = null, rouleau = null, duel = 0;

// --- Ticket
const lignes = new Map(PLACES.map((p) => {
  const li = document.createElement("li");
  li.innerHTML = `<div class="ligne"><input type="checkbox" id="c-${p.id}" checked><label for="c-${p.id}"></label><strong></strong><span class="info"></span>
  <span class="plateaux">${["Gauche", "Droite"].map((c, i) => `<button type="button" data-cote="${i}">${c}</button>`).join("")}</span></div>`;
  li.querySelector("input").onchange = (e) => { arreter(); e.target.checked ? etat.exclus.delete(p.id) : etat.exclus.add(p.id); nettoyer(); maj(); };
  li.querySelectorAll("button").forEach((b) => (b.onclick = () => { const c = Number(b.dataset.cote); arreter(); etat.plateaux[c] === p.id ? retirer(p.id) : poser(p.id, c); }));
  return [p.id, li];
}));

function ticket() {
  const titre = $("#ticket-titre");
  if (titre.textContent !== etat.titre) { titre.textContent = etat.titre; const t = $("#ticket"); t.classList.remove("imprime"); void t.offsetWidth; t.classList.add("imprime"); }
  const ordre = trier(offresDe(etat), etat), pesables = ordre.filter((o) => posable(o.p, etat) && gain(o, etat) !== null);
  const actif = document.activeElement, ul = $("#lignes"), noeuds = ordre.map((o) => lignes.get(o.p));
  if (noeuds.length !== ul.children.length || noeuds.some((n, i) => ul.children[i] !== n)) { ul.replaceChildren(...noeuds); if (ul.contains(actif)) actif.focus({ preventScroll: true }); }
  for (const o of ordre) {
    const li = lignes.get(o.p), g = gain(o, etat), fini = expiree(o, etat);
    li.className = fini ? "hors expiree" : etat.exclus.has(o.p) ? "hors" : g !== null && pesables.length && egal(g, gain(pesables[0], etat)) ? "premiere" : "";
    li.querySelector("label").textContent = nomDe(o.p); li.querySelector("input").checked = !etat.exclus.has(o.p);
    li.querySelector("strong").textContent = fini ? "expirée" : g === null ? "à lire" : euros(g);
    li.querySelector(".info").textContent = [o.taux + (o.fin ? `, ${fini ? "finie" : "fin"} ${jour(o.fin).replace("/20", "/")}` : ""), o.autres ? `+ ${o.autres} autre${o.autres > 1 ? "s" : ""}` : ""].filter(Boolean).join(" ");
    li.querySelectorAll("button").forEach((b, i) => { b.disabled = !posable(o.p, etat); b.setAttribute("aria-label", `${b.textContent} : poser ${nomDe(o.p)} sur ce plateau`); b.setAttribute("aria-pressed", etat.plateaux[i] === o.p); });
  }
  $("#total").textContent = pesables.length > 1 ? `Écart : ${euros(gain(pesables[0], etat) - gain(pesables.at(-1), etat))}` : pesables.length ? "Une seule offre à peser." : "Aucune offre à peser.";
}

function verdict() {
  const [a, b] = etat.plateaux.map((id) => id && offre(id, etat));
  if (!a && !b) return offresDe(etat).every((o) => expiree(o, etat)) ? `Toutes ces offres ont pris fin au ${jour(etat.date)}.` : "Les plateaux sont vides. Posez-y une offre.";
  if (!a || !b) return `${nomDe((a || b).p)} attend une offre en face.`;
  const flou = [a, b].find((o) => gain(o, etat) === null);
  if (flou) return `Balance bloquée : l’offre ${nomDe(flou.p)} n’a pas de montant calculable. Lisez ses conditions.`;
  const d = gain(a, etat) - gain(b, etat);
  return egal(d, 0) ? `Égalité : ${euros(gain(a, etat))} des deux côtés.` : `${nomDe((d > 0 ? a : b).p)} l’emporte de ${euros(Math.abs(d))}.`;
}
const dire = (t) => { if ($("#message").textContent !== t) $("#message").textContent = t; };

function maj(texte) {
  $("#valeur").textContent = `${etat.panier} €`; $("#panier").setAttribute("aria-valuetext", `${etat.panier} euros`);
  document.querySelectorAll("#rapides button").forEach((b) => b.setAttribute("aria-pressed", b.textContent === etat.titre));
  ticket(); dire(texte || verdict()); scene?.maj(pourScene(etat));
}

// --- Plateaux
function poser(id, cote) { if (posable(id, etat)) { const p = etat.plateaux, autre = 1 - cote; if (p[autre] === id) p[autre] = p[cote]; p[cote] = id; } maj(); }
function retirer(id) { etat.plateaux = etat.plateaux.map((x) => (x === id ? null : x)); maj(); }
function nettoyer() { etat.plateaux = etat.plateaux.map((id) => (id && posable(id, etat) ? id : null)); }
function garnir() {
  nettoyer(); const libres = offresDe(etat).map((o) => o.p).filter((id) => posable(id, etat) && !etat.plateaux.includes(id));
  etat.plateaux = etat.plateaux.map((id) => id || libres.shift() || null);
}
function rayon(nom) { arreter(); Object.assign(etat, { titre: nom, cartes: choisies(RAYONS[nom]), plateaux: ["0", "1"] }); etat.exclus.clear(); $("#enseigne").value = ""; garnir(); maj(); }
// Une enseigne cherchée prend la place d'une carte libre, puis monte sur le plateau de droite.
function ajouter(e) {
  arreter(); let k = etat.cartes.indexOf(e);
  if (k < 0) { k = [3, 2, 1, 0].find((i) => !etat.plateaux.includes(String(i))) ?? 3; etat.cartes[k] = e; etat.titre = "Ma sélection"; etat.exclus.delete(String(k)); }
  $("#enseigne").value = e.nom; posable(String(k), etat) ? poser(String(k), 1) : maj(`${e.nom} : offre expirée ou mise de côté.`);
}

// --- Le duel : la gagnante reste, la suivante la défie
const arreter = () => { duel++; $("#peser").textContent = "Trouver la meilleure offre"; };
$("#peser").onclick = async () => {
  if ($("#peser").textContent === "Arrêter") { arreter(); return maj(); }
  arreter(); const moi = duel, file = offresDe(etat).filter((o) => posable(o.p, etat) && gain(o, etat) !== null);
  if (!file.length) return maj("Aucune offre à peser à cette date.");
  $("#peser").textContent = "Arrêter";
  let tenant = file[0], cote = 0; const exaequo = [tenant]; etat.plateaux = [tenant.p, file[1]?.p || null];
  for (let k = 1; k < file.length; k++) {
    const defi = file[k]; etat.plateaux[cote] = tenant.p; etat.plateaux[1 - cote] = defi.p;
    maj(`Pesée ${k} sur ${file.length - 1} : ${nomDe(tenant.p)} contre ${nomDe(defi.p)}.`);
    if (scene && !reduit.matches) await scene.calme(); if (moi !== duel) return;
    const d = gain(defi, etat) - gain(tenant, etat);
    if (egal(d, 0)) exaequo.push(defi); else if (d > 0) { tenant = defi; cote = 1 - cote; exaequo.splice(0, exaequo.length, defi); }
  }
  arreter();
  const noms = exaequo.map((o) => nomDe(o.p)), qui = noms.length > 1 ? `${noms.slice(0, -1).join(", ")} et ${noms.at(-1)} à égalité` : noms[0];
  maj(`Pour ${etat.panier} € : ${qui}, ${euros(gain(tenant, etat))} d’économie indicative.`);
  scene?.feter(exaequo.map((o) => o.p).filter((id) => etat.plateaux.includes(id)));
};

// --- Réglages
$("#liste").append(...ENSEIGNES.map((e) => { const o = document.createElement("option"); o.value = e.nom; return o; }));
for (const n of Object.keys(RAYONS)) { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.onclick = () => rayon(n); $("#rapides").append(b); }
const champ = $("#enseigne");
champ.onfocus = () => champ.select();
const valider = () => {
  const q = norm(champ.value), e = q && (enseigne(q) || ENSEIGNES.find((x) => x.cle.startsWith(q)) || ENSEIGNES.find((x) => x.cle.includes(q)));
  if (e) ajouter(e); else if (q) dire(`Aucune enseigne relevée pour « ${champ.value} ».`);
};
champ.onchange = valider; $(".caisse").onsubmit = (e) => { e.preventDefault(); valider(); };
champ.oninput = (e) => { if (!e.inputType || e.inputType === "insertReplacementText") valider(); };
$("#panier").oninput = (e) => { arreter(); etat.panier = Number(e.target.value); maj(); };
const dates = [[RELEVE, "07/12/2026"], [aujourdhui, "Aujourd’hui"]]; if (aujourdhui < APRES) dates.push([APRES, "01/01/2027"]);
for (const [d, t] of dates) {
  const l = document.createElement("label"); l.className = "choix"; l.innerHTML = '<input type="radio" name="date"><span></span>'; l.lastChild.textContent = t;
  l.firstChild.value = d; l.firstChild.checked = d === etat.date; l.firstChild.onchange = () => { arreter(); etat.date = d; garnir(); maj(); }; $("#dates").append(l);
}

const themer = () => { const s = racine.dataset.theme === "sombre"; $("#theme").textContent = s ? "Thème clair" : "Thème sombre"; $('meta[name="theme-color"]').content = s ? "#121212" : "#ffffff"; for (const x of [scene, essai, rouleau]) x?.theme(s); };
$("#theme").onclick = () => {
  const s = racine.dataset.theme !== "sombre"; if (s) racine.dataset.theme = "sombre"; else delete racine.dataset.theme;
  try { localStorage.setItem("compil-decouvrir-theme", s ? "sombre" : "clair"); } catch { /* choix non retenu */ } themer();
};

// --- Le récit au défilement
const E = (rayon, panier, plateaux, date = RELEVE) => ({ rayon, cartes: choisies(RAYONS[rayon]), panier, plateaux, date, exclus: new Set() });
function etatEssai(t) {
  if (t < 0.354) return E("Meubles", Math.round((50 + 950 * Math.min(1, Math.max(0, (t - 0.03) / 0.29))) / 10) * 10, ["0", "1"]);
  if (t < 0.604) return E("Beauté", 500, ["2", "3"]);
  if (t < 0.854) return t < 0.73 ? E("Jardin", 500, ["0", "2"]) : E("Jardin", 500, [null, null], APRES);
  return E("Loisirs", 500, ["2", "1"]);
}
let cleEssai = "";
function jouer(t) {
  if (!essai) return; const e = etatEssai(t), cle = [e.rayon, e.panier, e.plateaux, e.date].join();
  if (cle !== cleEssai) { cleEssai = cle; essai.maj(pourScene(e)); }
  essai.cadrer(reduit.matches ? 0 : -0.7 + 1.4 * t, 0.2 + 0.28 * Math.sin(t * Math.PI), 1.02 - 0.1 * Math.sin(t * Math.PI * 2) ** 2);
}
const avancee = (s) => { const r = s.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };
function defiler() { if (reduit.matches) return; rouleau?.avancer(avancee($("#rouleau"))); jouer(avancee($("#essais"))); }
addEventListener("scroll", defiler, { passive: true }); addEventListener("resize", defiler);
$("#derouler").oninput = (e) => rouleau?.avancer(e.target.value / 100);
document.querySelectorAll("[data-essai]").forEach((b) => (b.onclick = () => jouer(Number(b.dataset.essai))));

const meilleur = (e) => { const v = Math.max(0, ...e.offres.map((o) => o.valeur || 0)); return v ? `−${String(v).replace(".", ",")} %` : "à lire"; };
function vise(j, ev) {
  const b = $("#bulle"); b.hidden = j < 0 || !ev; if (b.hidden) return;
  const r = $("#toile-rouleau").getBoundingClientRect(); b.textContent = `Peser ${ENSEIGNES[j].nom}`;
  b.style.transform = `translate(${Math.min(ev.clientX - r.left + 18, r.width - 280)}px,${ev.clientY - r.top + 18}px)`;
}

$("#panier").value = 500; champ.value = ""; garnir(); themer(); maj();
try {
  const { creerBalance } = await import("./balance.js");
  let touche = false; const agir = () => { touche = true; arreter(); };
  scene = creerBalance($("#scene"), PLACES, {
    reduit, marge: () => (innerWidth > 1000 ? 340 : 0),
    surPose(id, cote) { agir(); cote === null ? retirer(id) : poser(id, cote); },
    surTouche(id) { agir(); const p = etat.plateaux; p.includes(id) ? retirer(id) : poser(id, p[0] === null ? 0 : 1); },
  });
  themer(); maj(); $("#scene").classList.add("prete"); racine.classList.add("avec3d");
  // La carte libre sautille deux fois pour inviter à la prendre.
  for (const t of [3200, 6500]) setTimeout(() => { if (!touche && $("#peser").textContent !== "Arrêter") scene.feter(offresDe(etat).map((o) => o.p).filter((id) => posable(id, etat) && !etat.plateaux.includes(id)).slice(0, 1)); }, t);

  // Les scènes du récit ne sont créées qu'à leur approche.
  const proche = (s, creer) => new IntersectionObserver((l, o) => { if (l.some((x) => x.isIntersecting)) { o.disconnect(); creer(); themer(); defiler(); } }, { rootMargin: "900px" }).observe($(s));
  proche("#rouleau", async () => {
    const { creerRouleau } = await import("./rouleau.js");
    const l = ENSEIGNES.map((e) => ({ nom: e.nom, n: e.offres.length, taux: meilleur(e) }));
    rouleau = creerRouleau($("#toile-rouleau"), l, { reduit, multi: ENSEIGNES.filter((e) => e.offres.some((o) => o.valeur)).length, surVise: vise, surChoix(j) { ajouter(ENSEIGNES[j]); $("#comptoir").scrollIntoView({ behavior: reduit.matches ? "auto" : "smooth" }); } });
    $("#toile-rouleau").classList.add("prete"); themer(); reduit.matches ? rouleau.avancer(0.12) : defiler();
  });
  proche("#essais", () => { essai = creerBalance($("#toile-essais"), PLACES, { reduit, lecture: true, marge: () => (innerWidth > 1000 && !reduit.matches ? 440 : 0) }); $("#toile-essais").classList.add("prete"); jouer(reduit.matches ? 0.32 : avancee($("#essais"))); });
} catch (e) {
  scene = null; racine.classList.add("sans3d"); $(".geste").hidden = true; $("#invite").hidden = true;
}
