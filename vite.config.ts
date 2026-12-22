import { defineConfig, type Plugin } from 'vite';
import { base, contenu } from './scripts/hebergement.ts';
import { rendreCorps, rendreMeta } from './src/rendu/page.ts';

/**
 * Écrit le contenu dans le HTML au build : le site se lit sans JavaScript.
 * Ce qui est entre les repères ne sert que si `index.html` est mis en ligne sans être construit.
 */
function prerendu(): Plugin {
  return {
    name: 'prerendu',
    transformIndexHtml: {
      order: 'pre',
      handler: (brut) => {
        const page = brut
          .replace(/<!--meta-->.*?<!--fin-->/s, () => rendreMeta(contenu))
          .replace(/<!--corps-->.*?<!--fin-->/s, () => rendreCorps(contenu));
        if (page.includes('<!--fin-->')) throw new Error('index.html : un repère <!--meta--> ou <!--corps--> manque.');
        return page;
      },
    },
  };
}

export default defineConfig({
  base,
  plugins: [prerendu()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
});
