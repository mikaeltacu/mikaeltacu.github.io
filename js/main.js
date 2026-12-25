import { trap } from './trap.js?v=412ed4da';
import { md } from './md.js?v=2149efd0';
import { magic } from './magic.js?v=e1564a3f';
const kinds = { trap, md, magic };
for (const el of document.querySelectorAll('[data-sim]')) try { kinds[el.dataset.sim](el); } catch (e) { console.error(el.dataset.sim, e); }
