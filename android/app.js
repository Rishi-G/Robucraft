// Runs first inside the Android app: the share sheet and the back button.
(() => {
  const b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
  if (window.RCApp) { navigator.canShare = () => true; navigator.share = async o => { if (o.files?.length) RCApp.photo(await b64(o.files[0])); else RCApp.share([o.text, o.url].filter(Boolean).join(' ')); }; }
  // true: something was closed or a page went back. false: the player is at the front door and may leave.
  window.RCback = () => {
    const R = window.RC, q = s => document.querySelector(s); if (!R?.G?.mode) return false; const x = q('.modal .x'); if (x) { x.click(); return true; } if (q('.modal')) return true; const f = q('#finder .chp'); if (f) { f.click(); return true; }
    if (R.dash.isOpen()) { const b = q('#dash [title=Back]'); if (b) { b.click(); return true; } if (q('#dash').dataset.p !== 'home') { R.dash.show('home'); return true; } return false; } R.ui.pause(); return true;
  };
})();
