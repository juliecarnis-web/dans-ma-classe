// Stylo du modelage : doigt, souris ou stylet du TNI. Les traits sont gardés en mm du cahier : ils suivent la taille du Seyès.
export const COULEURS = { bleu: '#1d3fa6', rouge: '#c62828', vert: '#1d7a3a', noir: '#141414' };
export const TRAITS = { fin: 0.45, moyen: 0.8, 'épais': 1.5 };
/** encre : { actes: [] } conservé par l'appelant pour retrouver les tracés. Un acte = un trait, ou { efface: true } (tout effacer). */
export function stylo(canvas, encre, outil, onChange) {
  const cx = canvas.getContext('2d');
  let k = 1; const enCours = new Map();
  const trait = (t) => {
    const p = t.p; cx.globalCompositeOperation = t.gomme ? 'destination-out' : 'source-over';
    cx.strokeStyle = cx.fillStyle = t.c; cx.lineWidth = t.w * k; cx.lineCap = cx.lineJoin = 'round';
    if (p.length === 1) { cx.beginPath(); cx.arc(p[0][0] * k, p[0][1] * k, t.w * k / 2, 0, 7); cx.fill(); return; }
    cx.beginPath(); cx.moveTo(p[0][0] * k, p[0][1] * k);
    for (let i = 1; i < p.length - 1; i++) cx.quadraticCurveTo(p[i][0] * k, p[i][1] * k, (p[i][0] + p[i + 1][0]) / 2 * k, (p[i][1] + p[i + 1][1]) / 2 * k);
    cx.lineTo(p.at(-1)[0] * k, p.at(-1)[1] * k); cx.stroke();
  };
  let prevu = 0;
  const dessiner = () => {
    prevu = 0; cx.clearRect(0, 0, canvas.width, canvas.height);
    let de = encre.actes.length; while (de && !encre.actes[de - 1].efface) de--; // sans findLastIndex : vieux navigateurs
    encre.actes.slice(de).forEach(trait);
    enCours.forEach(trait);
  };
  const bientot = () => { prevu ||= requestAnimationFrame(dessiner); };
  let mm = 1; // pixels CSS par mm du cahier
  const point = (e) => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / mm, (e.clientY - b.top) / mm]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 0 && e.button !== 5) return;
    e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { /* pointeur déjà levé */ }
    const gomme = outil.gomme || e.button === 5; // bouton 5 : la gomme du stylet
    enCours.set(e.pointerId, { c: COULEURS[outil.couleur], w: gomme ? 7 : TRAITS[outil.trait], gomme, p: [point(e)] }); bientot();
  });
  canvas.addEventListener('pointermove', (e) => {
    const t = enCours.get(e.pointerId); if (!t) return;
    const evs = e.getCoalescedEvents?.() ?? [];
    for (const x of evs.length ? evs : [e]) t.p.push(point(x));
    bientot();
  });
  const fin = (e) => { const t = enCours.get(e.pointerId); if (!t) return; enCours.delete(e.pointerId); encre.actes.push(t); dessiner(); onChange?.(); };
  canvas.addEventListener('pointerup', fin); canvas.addEventListener('pointercancel', fin);
  return {
    taille(w, h, mmPx) { const d = window.devicePixelRatio || 1; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; mm = mmPx; k = mmPx * d; dessiner(); },
    annuler() { encre.actes.pop(); dessiner(); onChange?.(); },
    effacer() { if (encre.actes.length && !encre.actes.at(-1).efface) encre.actes.push({ efface: true }); dessiner(); onChange?.(); },
  };
}
