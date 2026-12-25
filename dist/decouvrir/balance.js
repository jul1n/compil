// La balance de commerce. Une image n'est calculée que si quelque chose bouge et si la scène est visible.
import * as THREE from "./vendor/three.module.min.js";

const BRAS = 2.5, PIVOT = 2.02, POLICE = '"Cascadia Mono","SF Mono",Consolas,"Roboto Mono",monospace';
const JETONS = [
  { v: 10000, r: 0.29, h: 0.17, x: -0.8, teinte: "#151515", metal: 0.1 },
  { v: 1000, r: 0.25, h: 0.105, x: -0.22, teinte: "#fbfbf8", metal: 0 },
  { v: 100, r: 0.215, h: 0.09, x: 0.3, teinte: "#c9c9c6", metal: 1 },
  { v: 10, r: 0.16, h: 0.075, x: 0.73, teinte: "#6f6f6c", metal: 1 },
];
const PAR_PILE = 5, borne = (x, a, b) => Math.min(b, Math.max(a, x));

const toile = (l, h) => { const c = document.createElement("canvas"); c.width = l; c.height = h; return c; };
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
function ecrire(x, texte, px, py, taille, large, gras = 700) {
  do x.font = `${gras} ${taille--}px ${POLICE}`; while (x.measureText(texte).width > large && taille > 10);
  x.fillText(texte, px, py);
}

// Quatre impressions en noir et blanc pour distinguer les cartes sans logo.
const TRAMES = [
  { fond: "#141414", encre: "#ffffff" },
  { fond: "#ffffff", encre: "#111111", trame: (x) => { for (let k = 0; k < 768; k += 32) x.fillRect(k, 420, 16, 92); } },
  { fond: "#5c5c59", encre: "#ffffff", trame: (x) => { for (let k = 0; k < 90; k++) { x.beginPath(); x.arc(20 + (k % 30) * 25.5, 438 + Math.floor(k / 30) * 26, 7, 0, 7); x.fill(); } } },
  { fond: "#d3d3cf", encre: "#111111", trame: (x) => { for (let k = -60; k < 800; k += 44) { x.beginPath(); x.moveTo(k, 512); x.lineTo(k + 60, 420); x.lineTo(k + 78, 420); x.lineTo(k + 18, 512); x.fill(); } } },
];
function dessinerCarte(c, i, { statut, taux, nom }) {
  const x = c.getContext("2d"), t = TRAMES[i], vide = statut === "absente", terne = vide || statut === "expiree" || statut === "exclue";
  x.globalAlpha = 1; x.textAlign = "left"; x.textBaseline = "alphabetic";
  x.fillStyle = terne ? "#e6e6e3" : t.fond; x.fillRect(0, 0, 768, 512);
  x.fillStyle = terne ? "#6a6a67" : t.encre; if (!terne) t.trame?.(x);
  ecrire(x, nom, 44, 112, 96, 680);
  if (vide) return ecrire(x, "rien de relevé", 44, 300, 74, 680, 400);
  x.globalAlpha = statut === "expiree" ? 0.3 : 1; ecrire(x, taux, 36, 335, 215, 696, 700); x.globalAlpha = 1;
  if (statut === "expiree") { x.save(); x.translate(400, 330); x.rotate(-0.16); x.strokeStyle = x.fillStyle = "#b81d0c"; x.lineWidth = 14; x.strokeRect(-285, -78, 570, 156); x.textAlign = "center"; x.textBaseline = "middle"; ecrire(x, "EXPIRÉE", 0, 8, 120, 500); x.restore(); }
  else if (statut === "variable" || statut === "exclue") { x.fillStyle = terne ? "#e6e6e3" : t.fond; x.fillRect(0, 418, 768, 94); x.fillStyle = terne ? "#6a6a67" : t.encre; ecrire(x, statut === "exclue" ? "mise de côté" : "voir conditions", 44, 470, 58, 680, 400); }
}

export function creerBalance(hote, programmes, { reduit, surPose, surTouche, marge = () => 0, lecture = false }) {
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
  rendu.toneMapping = THREE.NeutralToneMapping; rendu.toneMappingExposure = 0.8;
  const el = rendu.domElement;
  const monde = new THREE.Scene(), camera = new THREE.PerspectiveCamera(27, 1, 0.1, 80);

  // Reflets : une petite pièce avec trois panneaux lumineux, calculée une fois.
  const piece = new THREE.Scene(); piece.background = new THREE.Color("#bdbdba");
  for (const [l, h, x, y, z, f] of [[7, 3, 0, 6, 3, 9], [2, 6, -7, 2, 3, 5], [2, 5, 7, 2, 1, 4], [20, 20, 0, -5, 0, 0.35]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffffff").multiplyScalar(f), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); piece.add(m);
  }
  const pm = new THREE.PMREMGenerator(rendu); monde.environment = pm.fromScene(piece, 0.03).texture; pm.dispose();

  const lampe = new THREE.DirectionalLight("#ffffff", 2.3);
  lampe.position.set(-4.5, 9, 6.5); lampe.castShadow = true; lampe.shadow.mapSize.set(2048, 2048); lampe.shadow.bias = -0.0004; lampe.shadow.normalBias = 0.025; lampe.shadow.radius = 4;
  Object.assign(lampe.shadow.camera, { left: -6, right: 6, top: 6, bottom: -5, near: 1, far: 26 }); monde.add(lampe);

  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, ...o });
  const email = mat("#101010", { roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }), fonce = mat("#161616", { clearcoat: 0.6 });
  const laiton = mat("#f4f4f2", { metalness: 1, roughness: 0.17 }), pierre = mat("#ffffff", { roughness: 0.55 }), creme = mat("#ffffff", { roughness: 0.6 });
  const ajouter = (g, m, x, y, z, parent = monde) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const plaque = (l, h, r) => { const s = new THREE.Shape(), a = l / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const bloc = (l, h, p, r, biseau = 0.05) => { const g = new THREE.ExtrudeGeometry(plaque(l - 2 * biseau, h - 2 * biseau, r), { depth: p - 2 * biseau, bevelSize: biseau, bevelThickness: biseau, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -(p - 2 * biseau) / 2); return g; };
  const couche = (g) => g.rotateX(-Math.PI / 2);

  // Comptoir, porte-cartes, socle
  ajouter(couche(bloc(7.95, 5.3, 0.3, 0.35, 0.07)), pierre, 0, -0.15, 0.75);
  ajouter(bloc(7.35, 0.24, 0.62, 0.08, 0.05), fonce, 0, 0.12, 2.62);
  ajouter(couche(bloc(3.3, 1.9, 0.2, 0.25, 0.05)), fonce, 0, 0.1, 0);
  const s = new THREE.Shape(); s.moveTo(-1.35, 0); s.quadraticCurveTo(-0.62, 0.5, -0.5, 1.75); s.lineTo(0.5, 1.75); s.quadraticCurveTo(0.62, 0.5, 1.35, 0); s.lineTo(-1.35, 0);
  const corps = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 20 }); corps.translate(0, 0.2, -0.4); ajouter(corps, email, 0, 0, 0);

  // Cadran rond : graduations, aiguille, montant du panier
  const TETE = 3.05, rond = (r, h, m, z) => { const o = ajouter(new THREE.CylinderGeometry(r, r, h, 72), m, 0, TETE, z); o.rotation.x = Math.PI / 2; return o; };
  rond(1.02, 0.42, email, 0); ajouter(new THREE.TorusGeometry(0.96, 0.055, 16, 90), laiton, 0, TETE, 0.22);
  const cCadran = toile(640, 640), tCadran = texture(cCadran);
  const cadran = ajouter(new THREE.CircleGeometry(0.93, 72), new THREE.MeshStandardMaterial({ map: tCadran, roughness: 0.7 }), 0, TETE, 0.225); cadran.castShadow = false;
  const aiguille = new THREE.Group(); aiguille.position.set(0, TETE - 0.12, 0.26); monde.add(aiguille);
  const flecheS = new THREE.Shape(); flecheS.moveTo(-0.035, -0.16); flecheS.lineTo(0.035, -0.16); flecheS.lineTo(0.012, 0.74); flecheS.lineTo(-0.012, 0.74);
  ajouter(new THREE.ExtrudeGeometry(flecheS, { depth: 0.02, bevelEnabled: false }), mat("#c3210f"), 0, 0, 0, aiguille);
  const moyeu = ajouter(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 32), laiton, 0, 0, 0.02, aiguille); moyeu.rotation.x = Math.PI / 2;
  function dessinerCadran(panier, bloquee) {
    const x = cCadran.getContext("2d"); x.fillStyle = "#ffffff"; x.fillRect(0, 0, 640, 640); x.strokeStyle = x.fillStyle = "#111111"; x.lineCap = "round";
    for (let k = -10; k <= 10; k++) { const a = (k / 10) * 1.05 - Math.PI / 2, g = k % 5 === 0, y = 361; x.lineWidth = g ? 9 : 4; x.beginPath(); x.moveTo(320 + Math.cos(a) * (g ? 222 : 240), y + Math.sin(a) * (g ? 222 : 240)); x.lineTo(320 + Math.cos(a) * 268, y + Math.sin(a) * 268); x.stroke(); }
    x.textAlign = "center"; ecrire(x, bloquee ? "incalculable" : "panier", 320, 462, 40, 300, 500); ecrire(x, `${panier} €`, 320, 550, 84, 330, 700);
    tCadran.needsUpdate = true;
  }

  // Fléau et plateaux (balance Roberval : les tiges restent verticales)
  const fleau = new THREE.Group(); fleau.position.set(0, PIVOT, 0.0); monde.add(fleau);
  const fs = new THREE.Shape(); fs.moveTo(-BRAS - 0.12, -0.06); fs.quadraticCurveTo(-1, -0.18, 0, -0.2); fs.quadraticCurveTo(1, -0.18, BRAS + 0.12, -0.06); fs.lineTo(BRAS + 0.12, 0.06); fs.quadraticCurveTo(1, 0.1, 0, 0.12); fs.quadraticCurveTo(-1, 0.1, -BRAS - 0.12, 0.06);
  for (const z of [-0.62, 0.52]) ajouter(new THREE.ExtrudeGeometry(fs, { depth: 0.1, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 20 }), laiton, 0, 0, z, fleau);
  const axe = ajouter(new THREE.CylinderGeometry(0.13, 0.13, 1.5, 32), laiton, 0, 0, 0, fleau); axe.rotation.x = Math.PI / 2;
  const profil = [[0, 0], [0.9, 0], [1.18, 0.05], [1.31, 0.17], [1.35, 0.17], [1.35, 0.13], [1.2, -0.02], [0.9, -0.07], [0, -0.07]].map(([a, b]) => new THREE.Vector2(a, b));
  const plateaux = [-1, 1].map((cote) => {
    const g = new THREE.Group(); monde.add(g);
    const plat = ajouter(new THREE.LatheGeometry(profil, 80), laiton.clone(), 0, 0.62, 0, g);
    ajouter(new THREE.CylinderGeometry(0.075, 0.1, 0.62, 24), laiton, 0, 0.27, 0, g); const t = ajouter(new THREE.CylinderGeometry(0.06, 0.06, 1.34, 20), laiton, 0, 0, 0, g); t.rotation.x = Math.PI / 2;
    const c = toile(512, 216), map = texture(c), pend = new THREE.Group(); pend.position.set(0, 0.7, 1.36); g.add(pend);
    const e = ajouter(new THREE.PlaneGeometry(1.36, 0.574), new THREE.MeshStandardMaterial({ map, roughness: 0.8, side: THREE.DoubleSide, transparent: true }), 0, -0.4, 0, pend);
    return { cote, g, plat, pend, c, map, texte: null, carte: null, gain: null, jetons: [], pose: 0 };
  });
  function dessinerEtiquette(p, texte, gagne) {
    if (p.texte === texte + gagne) return; p.texte = texte + gagne;
    const x = p.c.getContext("2d"); x.clearRect(0, 0, 512, 216); x.fillStyle = gagne ? "#111111" : "#ffffff"; x.beginPath(); x.roundRect(6, 6, 500, 204, 30); x.fill();
    x.fillStyle = gagne ? "#fff" : "#111"; x.textAlign = "center"; x.textBaseline = "middle"; ecrire(x, texte, 256, 114, 118, 440, 700); p.map.needsUpdate = true;
  }

  // Cartes
  const geoCarte = bloc(1.56, 1.04, 0.075, 0.11, 0.018);
  { const p = geoCarte.attributes.position, u = geoCarte.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 1.56 + 0.5, p.getY(i) / 1.04 + 0.5); }
  const cartes = programmes.map((p, i) => {
    const c = toile(768, 512), map = texture(c);
    const m = ajouter(geoCarte, [new THREE.MeshPhysicalMaterial({ map, color: "#f2f2f2", roughness: 0.6, envMapIntensity: 0.55, clearcoat: 0.25 }), creme], 0, 0, 0); m.userData.i = i;
    const fente = new THREE.Vector3(-2.7 + i * 1.8, 0.72, 2.62);
    m.position.copy(fente).add(new THREE.Vector3(0, 5 + i * 0.7, 0));
    return { p, i, m, c, map, fente, statut: "", cle: "", vit: new THREE.Vector3(), incl: -0.2, saut: 0, retard: reduit.matches ? 0 : 0.1 * i };
  });

  // Jetons : un par pièce de l'économie, 100 €, 10 €, 1 € et 10 centimes
  const geoJ = JETONS.map(({ r, h }) => { const b = 0.016; return new THREE.LatheGeometry([[0, 0], [r - b, 0], [r, b], [r, h - b], [r - b, h], [r * 0.78, h], [r * 0.74, h - 0.012], [0, h - 0.012]].map(([a, c]) => new THREE.Vector2(a, c)), 44); });
  const matJ = JETONS.map((j) => mat(j.teinte, { metalness: j.metal, roughness: 0.34, clearcoat: j.metal < 0.5 ? 0.7 : 0 }));
  const compter = (g) => { let c = Math.round((g || 0) * 100); return JETONS.map(({ v }) => { const n = Math.floor(c / v); c -= n * v; return n; }); };
  function garnir(p) {
    const veut = compter(p.pose ? p.gain : 0); let attente = 0;
    JETONS.forEach((type, d) => {
      const ici = p.jetons.filter((j) => j.d === d && !j.part);
      for (const j of ici.slice(veut[d])) j.part = 1;
      for (let k = ici.length; k < veut[d]; k++) {
        const m = ajouter(geoJ[d], matJ[d], 0, 0, 0, p.g), pile = Math.floor(k / PAR_PILE), rang = k % PAR_PILE;
        m.position.set(type.x + Math.sin(k * 7 + d) * 0.018, 0, 0.12 + pile * 0.56 + Math.cos(k * 5) * 0.018); m.rotation.y = k * 1.7;
        const j = { m, d, repos: 0.62 + rang * type.h, y: 0.62 + 2.6 + rang * 0.2, v: 0, attente: 0.045 * attente++, part: 0, pose: false };
        if (reduit.matches) { j.y = j.repos; j.pose = true; j.attente = 0; }
        m.position.y = j.y; m.visible = j.attente <= 0; p.jetons.push(j);
      }
    });
  }

  // --- État animé
  let theta = 0, vTheta = 0, visible = false, image = 0, avant = 0, tenue = null, attentes = [];
  const vue = { lacet: reduit.matches ? 0 : -0.55, cLacet: 0, haut: reduit.matches ? 0.27 : 0.5, cHaut: 0.27, px: 0, py: 0, zoom: 1 }; let recul = 16;
  const cible = new THREE.Vector3(), tmp = new THREE.Vector3();
  const placeSur = (p, v) => v.copy(p.g.position).add(tmp.set(0, 1.18, -0.52));

  function placerPlateaux() {
    fleau.rotation.z = -theta; aiguille.rotation.z = -theta * 5.4;
    for (const p of plateaux) { p.g.position.set(p.cote * BRAS * Math.cos(theta), PIVOT - p.cote * BRAS * Math.sin(theta), 0); p.pend.rotation.x = borne(-vTheta * p.cote * 0.35, -0.5, 0.5); }
  }
  const bloquee = () => plateaux.every((p) => p.carte !== null) && plateaux.some((p) => p.gain === null);
  function viseTheta() {
    if (bloquee()) return 0;
    const [g, d] = plateaux.map((p) => { const n = p.jetons.filter((j) => !j.part); return n.length && p.pose ? p.gain * (n.filter((j) => j.pose).length / n.length) : 0; }), max = Math.max(g, d);
    return max ? 0.18 * Math.tanh((6 * (d - g)) / max) : 0;
  }

  function avancer(dt) {
    let actif = false;
    for (const c of cartes) {
      if (c.retard > 0) { c.retard -= dt; actif = true; continue; }
      const p = plateaux.find((q) => q.carte === c.i);
      let incl = -0.2;
      if (tenue?.c === c) { cible.copy(tenue.point); incl = -0.05; }
      else if (p) { placeSur(p, cible); incl = -0.16; }
      else { cible.copy(c.fente); if (c.statut === "expiree") { cible.y -= 0.1; incl = -0.62; } else if (c.statut === "absente" || c.statut === "exclue") cible.y -= 0.22; }
      const large = Math.hypot(cible.x - c.m.position.x, cible.z - c.m.position.z);
      if (tenue?.c !== c) cible.y += Math.min(1.3, large * 0.42);
      if (c.saut > 0) { c.saut = Math.max(0, c.saut - dt); cible.y += Math.abs(Math.sin(c.saut * Math.PI * 2)) * 0.4; actif = true; }
      const k = tenue?.c === c ? 260 : 75, f = tenue?.c === c ? 28 : 13.5;
      if (reduit.matches && !tenue) { c.m.position.copy(cible); if (large) c.m.position.y -= Math.min(1.3, large * 0.42); c.vit.set(0, 0, 0); c.incl = incl; }
      else { tmp.copy(cible).sub(c.m.position).multiplyScalar(k).addScaledVector(c.vit, -f); c.vit.addScaledVector(tmp, dt); c.m.position.addScaledVector(c.vit, dt); c.incl += (incl - c.incl) * Math.min(1, dt * 9); }
      c.m.rotation.set(c.incl, borne(c.vit.x * 0.05, -0.5, 0.5), borne(-c.vit.x * 0.03, -0.35, 0.35));
      if (c.vit.lengthSq() > 0.0004 || c.m.position.distanceToSquared(cible) > 0.00004 || Math.abs(incl - c.incl) > 0.004) actif = true;
      if (p && !p.pose && tenue?.c !== c && c.m.position.distanceTo(placeSur(p, cible)) < 0.35) { p.pose = 1; garnir(p); actif = true; }
    }
    for (const p of plateaux) {
      for (const j of p.jetons) {
        if (j.part) { j.part -= dt * 5; if (reduit.matches) j.part = 0; if (j.part <= 0) { p.g.remove(j.m); j.mort = true; } else { j.m.scale.setScalar(Math.max(0.01, j.part)); j.m.position.y += dt * 1.5; } actif = true; continue; }
        if (j.attente > 0) { j.attente -= dt; j.m.visible = j.attente <= 0; actif = true; continue; }
        if (j.y !== j.repos || j.v) { j.v -= 24 * dt; j.y += j.v * dt; if (j.y <= j.repos) { j.y = j.repos; if (!j.pose) vTheta += p.cote * 0.035; j.pose = true; j.v = j.v < -1.4 ? -j.v * 0.24 : 0; } j.m.position.y = j.y; actif = true; }
      }
      p.jetons = p.jetons.filter((j) => !j.mort);
    }
    const but = viseTheta();
    if (reduit.matches) { theta = but; vTheta = 0; }
    else { vTheta += ((but - theta) * 42 - vTheta * 3.4) * dt; theta += vTheta * dt; }
    const penche = Math.abs(but - theta) > 0.0006 || Math.abs(vTheta) > 0.0015; actif ||= penche;
    placerPlateaux();
    if (attentes.length && !tenue && plateaux.every((p) => p.carte === null || (p.pose && p.jetons.every((j) => !j.part && j.pose))) && Math.abs(but - theta) < 0.02 && Math.abs(vTheta) < 0.09) { attentes.forEach((f) => f()); attentes = []; }
    const lacet = vue.cLacet + vue.px * 0.07, haut = vue.cHaut - vue.py * 0.03, a = reduit.matches ? 1 : Math.min(1, dt * 4.5);
    if (Math.abs(lacet - vue.lacet) > 0.0008 || Math.abs(haut - vue.haut) > 0.0008) actif = true;
    vue.lacet += (lacet - vue.lacet) * a; vue.haut += (haut - vue.haut) * a;
    return actif;
  }
  function placerCamera() {
    const h = 1.98, dist = recul * vue.zoom * (1 + 0.16 * Math.abs(vue.lacet)); camera.position.set(Math.sin(vue.lacet) * Math.cos(vue.haut) * dist, h + Math.sin(vue.haut) * dist, 0.6 + Math.cos(vue.lacet) * Math.cos(vue.haut) * dist); camera.lookAt(0, h, 0.6);
  }
  function boucle(t) {
    image = 0; if (!visible || document.hidden) { avant = 0; return; }
    const dt = Math.min(0.034, avant ? (t - avant) / 1000 : 0.016); avant = t;
    let actif = avancer(dt / 2); actif = avancer(dt / 2) || actif;
    placerCamera(); rendu.render(monde, camera);
    if (actif || tenue) image = requestAnimationFrame(boucle); else avant = 0;
  }
  const reveiller = () => { if (!image && visible && !document.hidden) image = requestAnimationFrame(boucle); };

  function taille() {
    const l = hote.clientWidth, h = hote.clientHeight; if (!l || !h) return;
    rendu.setSize(l, h, false); camera.aspect = l / h; const m = marge(); camera.setViewOffset(l, h, m / 2, 0, l, h);
    const demi = Math.tan((camera.fov * Math.PI) / 360); recul = Math.max(6.1 / 2 / demi, 8.3 / 2 / demi / ((l - m) / h)) + 2; reveiller();
  }

  // --- Gestes
  const viseur = new THREE.Raycaster(), souris = new THREE.Vector2(), plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const viser = (e) => { const r = el.getBoundingClientRect(); souris.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); viseur.setFromCamera(souris, camera); };
  const carteSous = (e) => { viser(e); const t = viseur.intersectObjects(cartes.map((c) => c.m))[0]; const c = t && cartes[t.object.userData.i]; return c && ["calculable", "variable"].includes(c.statut) ? c : null; };
  const surPlan = (e, v) => { viser(e); plan.constant = -2.7; viseur.ray.intersectPlane(plan, v); const z = 2.7 - 2.2 * borne((v.y - 0.7) / 1.6, 0, 1); plan.constant = -z; viseur.ray.intersectPlane(plan, v); return v; };
  let tourne = null;
  if (!lecture) {
  el.addEventListener("touchstart", (e) => { if (carteSous(e.touches[0])) e.preventDefault(); }, { passive: false });
  el.addEventListener("pointerdown", (e) => {
    if (e.button) return; const c = carteSous(e); el.setPointerCapture(e.pointerId); hote.classList.add("prise");
    if (c) tenue = { c, point: surPlan(e, new THREE.Vector3()), x: e.clientX, y: e.clientY, bouge: false }; else tourne = { x: e.clientX, y: e.clientY, l: vue.cLacet, h: vue.cHaut };
    reveiller();
  });
  const coteVise = () => (tenue?.bouge && tenue.point.y > 1.7 ? (tenue.point.x < 0 ? 0 : 1) : null);
  const eclairer = (c) => plateaux.forEach((p, i) => p.plat.material.emissive.set(i === c ? "#5a5a5a" : "#000"));
  el.addEventListener("pointermove", (e) => {
    if (tenue) { if (Math.hypot(e.clientX - tenue.x, e.clientY - tenue.y) > 7) tenue.bouge = true; surPlan(e, tenue.point); eclairer(coteVise()); }
    else if (tourne) { vue.cLacet = borne(tourne.l - (e.clientX - tourne.x) * 0.006, -0.8, 0.8); if (e.pointerType === "mouse") vue.cHaut = borne(tourne.h + (e.clientY - tourne.y) * 0.004, 0.08, 0.75); }
    else if (e.pointerType === "mouse") { hote.classList.toggle("carte", Boolean(carteSous(e))); vue.px = souris.x; vue.py = souris.y; if (reduit.matches) vue.px = vue.py = 0; }
    reveiller();
  });
  const lacher = (e) => {
    hote.classList.remove("prise"); tourne = null; if (!tenue) return;
    const { c, bouge } = tenue, cote = coteVise(); tenue = null; eclairer(null);
    if (e.type === "pointerup") { if (bouge) surPose(c.p.id, cote); else surTouche(c.p.id); }
    reveiller();
  };
  el.addEventListener("pointerup", lacher); el.addEventListener("pointercancel", lacher);
  el.addEventListener("pointerleave", () => { vue.px = vue.py = 0; reveiller(); });
  hote.tabIndex = 0; hote.setAttribute("role", "group");
  hote.setAttribute("aria-label", "Balance en 3D. Touches 1 à 4 : poser ou retirer une carte. Flèches : tourner autour. Le ticket donne les mêmes commandes.");
  hote.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const c = cartes[Number(e.key) - 1], f = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (c) { if (["calculable", "variable"].includes(c.statut)) surTouche(c.p.id); } else if (f) { vue.cLacet = borne(vue.cLacet + f[0], -0.8, 0.8); vue.cHaut = borne(vue.cHaut + f[1], 0.08, 0.75); } else return;
    e.preventDefault(); reveiller();
  });
  }

  el.setAttribute("aria-hidden", "true"); hote.append(el);
  new ResizeObserver(taille).observe(hote);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; reveiller(); }).observe(hote);
  document.addEventListener("visibilitychange", reveiller);
  placerPlateaux(); taille();

  return {
    maj(d) {

      for (const c of cartes) { const v = d.cartes[c.p.id], cle = v.nom + v.statut + v.taux; c.statut = v.statut; if (cle !== c.cle) { c.cle = cle; dessinerCarte(c.c, c.i, v); c.map.needsUpdate = true; } }
      plateaux.forEach((p, k) => {
        const id = d.plateaux[k], i = id ? cartes.findIndex((c) => c.p.id === id) : null;
        p.gain = id ? d.cartes[id].gain : null;
        if (i !== p.carte) { p.carte = i; p.pose = 0; }
        garnir(p);
      });
      const g = plateaux.map((p) => p.gain ?? -1), libre = !bloquee() && plateaux.every((p) => p.carte !== null);
      plateaux.forEach((p, k) => { p.pend.visible = p.carte !== null; dessinerEtiquette(p, p.gain === null ? "à lire" : `${p.gain.toFixed(2).replace(".", ",")} €`, libre && g[k] - g[1 - k] > 0.004); });
      dessinerCadran(d.panier, bloquee()); reveiller();
    },
    calme: () => new Promise((ok) => { let fini = false; const f = () => { if (!fini) { fini = true; setTimeout(ok, 550); } }; attentes.push(f); setTimeout(f, 4200); reveiller(); }),
    cadrer(lacet, haut, zoom) { vue.cLacet = lacet; vue.cHaut = haut; vue.zoom = zoom; if (Math.abs(lacet - vue.lacet) > 0.0008) reveiller(); },
    feter(ids) { if (!reduit.matches) for (const c of cartes) if (ids.includes(c.p.id)) c.saut = 1; reveiller(); },
    theme(sombre) { pierre.color.set(sombre ? "#4a4a48" : "#ffffff"); lampe.intensity = sombre ? 1.7 : 2.3; monde.environmentIntensity = sombre ? 0.62 : 1; email.color.set(sombre ? "#2c2c2b" : "#101010"); reveiller(); },
  };
}
