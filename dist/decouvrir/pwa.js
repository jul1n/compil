// Secours, non chargé par cette page. Un visiteur qui garde l'ancienne version de l'application en mémoire
// reçoit l'application à cette adresse ; elle demande alors « pwa.js » ici, et ce fichier affiche la bonne page.
addEventListener("load", async () => {
  const page = await fetch("./index.html", { cache: "no-cache" });
  if (!page.ok) return;
  const texte = await page.text();
  document.open(); document.write(texte); document.close();
});
