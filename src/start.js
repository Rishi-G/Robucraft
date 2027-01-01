// Opens the game. On an Android phone, a room link first tries the installed app, and offers the download if it isn't there.
const q = new URLSearchParams(location.search), code = (location.hash.match(/^#room=([2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4})$/i) || [])[1]?.toUpperCase(), play = () => import('./main.js');
if (code && /Android/.test(navigator.userAgent) && !window.RCApp && !window.claude) gate(); else play();
function gate() {
  const back = `${location.origin}${location.pathname}?app=no#room=${code}`, open = `intent://room/${code}#Intent;scheme=robucraft;package=com.robucraft.game;S.browser_fallback_url=${encodeURIComponent(back)};end`, missing = q.get('app') === 'no';
  const el = (t, o, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; };
  const get = el('a', { className: 'btn ' + (missing ? 'go' : 'teal'), href: 'apk/robucraft.apk', textContent: 'Download the app' }), g = el('div', { id: 'gate' }, el('h1', { textContent: 'Robucraft' }), el('p', { textContent: missing ? 'Get the app, then open this link again or type the code.' : 'Your friend invited you to a room.' }), el('b', { textContent: code }), ...(missing ? [get, el('a', { className: 'btn teal', href: open, textContent: 'Open in the app' })] : [el('a', { className: 'btn go', href: open, textContent: 'Open in the app' }), get]), el('button', { className: 'btn', textContent: 'Play in the browser', onclick: () => { g.remove(); play(); } }));
  document.body.append(g); fetch('apk/latest.json').then(r => r.json()).then(r => { get.textContent = `Download the app (${r.version}, ${r.mb} MB)`; }).catch(() => { });
  if (!missing) setTimeout(() => { location.href = open; }, 250);
}
