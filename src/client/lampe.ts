/** Mode nuit : la carte s'assombrit et une frontale éclaire ce qu'on regarde. */
import { aChaqueImage, amortir, reveiller } from './boucle.ts';

const CLE = 'lampe';

export function allumer(bouton: HTMLButtonElement, halo: HTMLElement): void {
  const racine = document.documentElement;
  const systeme = matchMedia('(prefers-color-scheme: dark)');
  const souris = matchMedia('(hover: hover) and (pointer: fine)');
  const nuit = () => (racine.dataset.lampe ? racine.dataset.lampe === 'nuit' : systeme.matches);

  const accorder = () => {
    bouton.setAttribute('aria-pressed', String(nuit()));
    halo.toggleAttribute('data-allume', nuit());
    const ciel = getComputedStyle(racine).getPropertyValue('--mer').trim();
    for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      if (racine.dataset.lampe) m.content = ciel || m.content;
    }
  };
  bouton.hidden = false;
  bouton.addEventListener('click', () => {
    racine.dataset.lampe = nuit() ? 'jour' : 'nuit';
    try {
      // Seul le réglage choisi à la main est retenu, sur l'appareil du visiteur.
      localStorage.setItem(CLE, racine.dataset.lampe);
    } catch {
      /* navigation privée : le choix vaut pour cette page */
    }
    accorder();
  });
  systeme.addEventListener('change', accorder);
  accorder();

  // Avec une souris, le halo suit le pointeur. Sinon il reste fixe, à hauteur de lecture.
  let [x, y] = [window.innerWidth * 0.6, window.innerHeight * 0.55];
  let [cx, cy] = [x, y];
  const poser = () => {
    halo.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  };
  poser();
  window.addEventListener('pointermove', (e) => {
    if (!souris.matches || e.pointerType !== 'mouse') return;
    [cx, cy] = [e.clientX, e.clientY];
    if (nuit()) reveiller();
  }, { passive: true });
  aChaqueImage((_, delta) => {
    if (!nuit() || (x === cx && y === cy)) return false;
    x = amortir(x, cx, delta, 60);
    y = amortir(y, cy, delta, 60);
    if (Math.hypot(cx - x, cy - y) < 0.3) [x, y] = [cx, cy];
    poser();
    return x !== cx || y !== cy;
  });
}
