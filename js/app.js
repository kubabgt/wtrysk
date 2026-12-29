import { openProject, recall, store } from './stan.js';
import { initEditor, startEditor } from './edytor.js';
import { initDyno, dynoShown } from './hamownia.js';
import { $ } from './okna.js';
import { initTutorial } from './samouczek.js';

function show(k) { const d = k === 'dyno'; $('#ed').hidden = d; $('#dy').hidden = !d; $('#t-ed').setAttribute('aria-pressed', !d); $('#t-dy').setAttribute('aria-pressed', d); document.title = d ? 'Hamownia | Wtrysk' : 'Wtrysk: symulator map do diesli'; store('okno', k); if (d) dynoShown(); }
initEditor(show); initDyno(); openProject(recall('silnik') || 'asz'); startEditor();
$('#t-ed').onclick = () => show('ed'); $('#t-dy').onclick = () => show('dyno'); addEventListener('keydown', e => { if (e.key === 'F8' && !$('dialog[open]') && !$('#dy').hidden) { e.preventDefault(); show('ed'); } });
if (recall('okno') === 'dyno') show('dyno');
initTutorial(show);
