import { defineConfig, type Plugin } from 'vite';
import { contenu } from './src/contenu.ts';
import { rendreCorps, rendreMeta } from './src/rendu/page.ts';

/** Écrit le contenu dans le HTML au build : le site se lit sans JavaScript. */
function prerendu(): Plugin {
  return {
    name: 'prerendu',
    transformIndexHtml: {
      order: 'pre',
      handler: (page) =>
        page.replace('<!--meta-->', () => rendreMeta(contenu)).replace('<!--corps-->', () => rendreCorps(contenu)),
    },
  };
}

export default defineConfig({
  base: '/cv/',
  plugins: [prerendu()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
});
