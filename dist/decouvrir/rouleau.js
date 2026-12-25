// Le catalogue imprimé sur un ruban de papier qui se déroule avec le défilement.
import * as THREE from "./vendor/three.module.min.js";

const PAR_PAGE = 60, LIGNE = 1 / 30, PAGE = PAR_PAGE * LIGNE, EPAIS = 0.006, COEUR = 0.13, RANGS = 50;
const MONO = '"Cascadia Mono","SF Mono",Consolas,"Roboto Mono",monospace';
const borne = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, doux = (t) => t * t * (3 - 2 * t);

export function creerRouleau(hote, lignes, { reduit, multi, surVise, surChoix }) {
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
  const el = rendu.domElement; el.setAttribute("aria-hidden", "true");
  const monde = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 90);
  monde.fog = new THREE.Fog("#ededeb", 12, 40);
  const ciel = new THREE.HemisphereLight("#ffffff", "#c8c8c4", 1.75), lampe = new THREE.DirectionalLight("#ffffff", 1.9);
  lampe.castShadow = true; lampe.shadow.mapSize.set(1024, 1024); lampe.shadow.bias = -0.0008; lampe.shadow.normalBias = 0.01;
  Object.assign(lampe.shadow.camera, { left: -3, right: 3, top: 4, bottom: -4, near: 0.5, far: 14 }); monde.add(ciel, lampe, lampe.target);
  const LONG = lignes.length * LIGNE, sol = new THREE.Mesh(new THREE.PlaneGeometry(60, LONG + 80), new THREE.ShadowMaterial({ opacity: 0.22 }));
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, -0.012, LONG / 2); sol.receiveShadow = true; monde.add(sol);

  const LARGE = innerWidth < 700 ? 512 : 768, dos = new THREE.MeshLambertMaterial({ color: "#f4f4f1", side: THREE.BackSide });
  const pages = [];
  for (let k = 0; k * PAR_PAGE < lignes.length; k++) {
    const n = Math.min(PAR_PAGE, lignes.length - k * PAR_PAGE), g = new THREE.BufferGeometry(), pos = new Float32Array((RANGS + 1) * 6), uv = [], idx = [];
    for (let r = 0; r <= RANGS; r++) { uv.push(0, 1 - r / RANGS, 1, 1 - r / RANGS); if (r < RANGS) { const a = r * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length), 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const mat = new THREE.MeshLambertMaterial({ color: "#ffffff" }), m = new THREE.Mesh(g, mat), v = new THREE.Mesh(g, dos);
    m.frustumCulled = v.frustumCulled = false; m.castShadow = v.castShadow = m.receiveShadow = true; m.userData.k = k; monde.add(m, v);
    pages.push({ k, n, g, m, v, mat, pret: false });
  }
  const trait = new THREE.Mesh(new THREE.PlaneGeometry(1, LIGNE), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.2, depthWrite: false })); trait.rotation.x = -Math.PI / 2; trait.visible = false; monde.add(trait);

  function imprimer(p) {
    p.pret = true; const e = LARGE / 768, c = document.createElement("canvas"); c.width = LARGE; c.height = Math.round(p.n * 25.6 * e); const x = c.getContext("2d");
    x.scale(e, e); x.fillStyle = "#fff"; x.fillRect(0, 0, 768, 1600); x.fillStyle = "#111"; x.textBaseline = "middle";
    for (let i = 0; i < p.n; i++) {
      const j = p.k * PAR_PAGE + i, l = lignes[j], y = (i + 0.5) * 25.6 + 1; x.font = `${j < multi ? 700 : 400} 20px ${MONO}`;
      let nom = l.nom; while (x.measureText(nom).width > 440) nom = nom.slice(0, -2).trimEnd() + "…";
      x.textAlign = "left"; x.fillText(nom, 34, y); const a = 34 + x.measureText(nom).width + 12;
      x.textAlign = "right"; x.fillText(l.taux, 734, y); x.fillText(l.n > 1 ? `${l.n} offres` : "1 offre", 612, y);
      for (let q = a; q < 512; q += 12) x.fillRect(q, y + 5, 2, 2);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; p.mat.map = t; p.mat.needsUpdate = true;
  }

  let but = 0, p = 0, S = 0, visible = false, image = 0, avant = 0, dessus = -1;
  function plier() {
    const R = Math.sqrt((Math.max(0, LONG - S) * EPAIS) / Math.PI + COEUR * COEUR);
    for (const q of pages) {
      const P = q.g.attributes.position.array, N = q.g.attributes.normal.array, d = q.k * PAGE, long = q.n * LIGNE;
      for (let r = 0; r <= RANGS; r++) {
        const s = d + (long * r) / RANGS, u = s - S; let y, z, ny = 1, nz = 0;
        if (u <= 0) { z = s; y = 0; }
        else { const ray = Math.sqrt(Math.max(COEUR * COEUR, R * R - (u * EPAIS) / Math.PI)), phi = ((R - ray) * 2 * Math.PI) / EPAIS; z = S + ray * Math.sin(phi); y = R - ray * Math.cos(phi); ny = Math.cos(phi); nz = -Math.sin(phi); }
        const o = r * 6; P[o] = -0.5; P[o + 3] = 0.5; P[o + 1] = P[o + 4] = y; P[o + 2] = P[o + 5] = z; N[o + 1] = N[o + 4] = ny; N[o + 2] = N[o + 5] = nz; N[o] = N[o + 3] = 0;
      }
      q.g.attributes.position.needsUpdate = q.g.attributes.normal.needsUpdate = true;
    }
    return R;
  }
  const depart = 1.5, borneMulti = multi * LIGNE;
  const etendue = (t) => (t < 0.08 ? depart : t < 0.46 ? mix(depart, borneMulti, (t - 0.08) / 0.38) : mix(borneMulti, LONG, borne((t - 0.46) / 0.38, 0, 1)));
  function dessiner() {
    S = etendue(p); const R = plier(), fin = doux(borne((p - 0.84) / 0.16, 0, 1)), debut = 1 - doux(borne(p / 0.1, 0, 1)), etroit = camera.aspect < 0.8;
    const d = Math.max(etroit ? 0 : 3.7, 1.14 / (2 * Math.tan(Math.PI / 12) * camera.aspect));
    const angle = mix(mix(0.98, 0.8, debut), 0.3, fin), loin = d * mix(1, etroit ? 1.25 : 1.7, fin), cz = S - mix(etroit ? 0.62 : 0.8, etroit ? 1 : 2.2, fin);
    camera.position.set(mix(debut * 0.9, 0.9, fin), Math.sin(angle) * loin + R * 0.3, cz + Math.cos(angle) * loin); camera.lookAt(0, etroit ? -0.25 : 0.1, cz);
    lampe.position.set(-2.4, 5, S + 1.6); lampe.target.position.set(0, 0, S - 0.6);
    let reste = 2, manque = false; const vus = [...pages].sort((a, b) => Math.abs(a.k * PAGE - cz) - Math.abs(b.k * PAGE - cz));
    for (const q of vus) if (!q.pret && (q.k * PAGE - S < 3 || fin)) { if (reste-- > 0) imprimer(q); else manque = true; }
    trait.visible = dessus >= 0 && (dessus + 1) * LIGNE < S; if (trait.visible) trait.position.set(0, 0.004, (dessus + 0.5) * LIGNE);
    rendu.render(monde, camera); return manque;
  }
  function boucle(t) {
    image = 0; if (!visible || document.hidden) { avant = 0; return; }
    const dt = Math.min(0.05, avant ? (t - avant) / 1000 : 0.016); avant = t; p += (but - p) * (reduit.matches ? 1 : Math.min(1, dt * 9)); if (Math.abs(but - p) < 0.00004) p = but;
    if (dessiner() || p !== but) image = requestAnimationFrame(boucle); else avant = 0;
  }
  const reveiller = () => { if (!image && visible && !document.hidden) image = requestAnimationFrame(boucle); };
  function taille() { const l = hote.clientWidth, h = hote.clientHeight; if (!l || !h) return; rendu.setSize(l, h, false); camera.aspect = l / h; const m = l > 900 ? 300 : 0; camera.setViewOffset(l, h, -m / 2, 0, l, h); reveiller(); }

  const viseur = new THREE.Raycaster(), pt = new THREE.Vector2();
  function sous(e) {
    const r = el.getBoundingClientRect(); pt.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); viseur.setFromCamera(pt, camera);
    // Sur la partie à plat, un simple calcul d'intersection avec le comptoir suffit.
    const o = viseur.ray.origin, d = viseur.ray.direction; if (d.y >= 0) return -1; const k = -o.y / d.y, x = o.x + d.x * k, z = o.z + d.z * k;
    return Math.abs(x) <= 0.5 && z >= 0 && z < S ? Math.floor(z / LIGNE) : -1;
  }
  const viser = (j, e) => { if (j !== dessus) { dessus = j; reveiller(); } hote.classList.toggle("vise", j >= 0); surVise(j, e); };
  let appui = null;
  el.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") viser(sous(e), e); });
  el.addEventListener("pointerleave", (e) => viser(-1, e));
  el.addEventListener("pointerdown", (e) => { appui = { x: e.clientX, y: e.clientY }; });
  el.addEventListener("click", (e) => { if (appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return; const j = sous(e); if (j >= 0) { viser(-1, e); surChoix(j); } });

  hote.append(el); new ResizeObserver(taille).observe(hote);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; reveiller(); }).observe(hote);
  document.addEventListener("visibilitychange", reveiller); taille();
  return {
    avancer(t) { t = borne(t, 0, 1); if (t !== but) { but = t; if (dessus >= 0) viser(-1); reveiller(); } },
    theme(sombre) { monde.fog.color.set(sombre ? "#1d1d1c" : "#ededeb"); ciel.intensity = sombre ? 1.2 : 1.75; lampe.intensity = sombre ? 1.5 : 1.9; reveiller(); },
  };
}
