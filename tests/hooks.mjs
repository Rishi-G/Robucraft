// Lets Node resolve the bare "three" import the way the browser's import map does.
import { registerHooks } from 'node:module';
const url = new URL('../vendor/three.min.js', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => s === 'three' ? { url, shortCircuit: true } : next(s, c) });
