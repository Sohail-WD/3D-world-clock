import { defineConfig } from 'vite';

// `--mode demo` builds a small, readable bundle for hosts that only allow scripts from CDNs:
// libraries are left as bare imports and resolved from jsDelivr through an import map.
const CDN: Record<string, string> = {
  'three': 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',
  'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/',
  'd3-geo': 'https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/+esm',
  'topojson-client': 'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm',
};

export default defineConfig(({ mode }) => mode !== 'demo' ? { base: './' } : {
  base: './',
  build: {
    outDir: 'dist-demo',
    minify: false,
    rollupOptions: { external: id => Object.keys(CDN).some(k => id === k || (k.endsWith('/') && id.startsWith(k))) },
  },
  plugins: [{
    name: 'cdn-importmap',
    transformIndexHtml: () => [{
      tag: 'script', attrs: { type: 'importmap' }, children: JSON.stringify({ imports: CDN }), injectTo: 'head-prepend',
    }],
  }],
});
