function globalSave() {
  const crew = JSON.parse(localStorage.getItem('ftj:crew') || '[]');
  const captain = crew.find(c => c.captain);
  const warn = document.getElementById('global-save-warn');
  if (!captain) {
    warn.textContent = '⚠ No captain set — go to Ship->Crew tab and assign one.';
    return;
  }
  warn.textContent = '';
  const keys = ['ftj:qd','ftj:supply','ftj:hexnotes','ftj:log','ftj:threads','ftj:ship','ftj:crew','ftj:cargo','ftj:derelicts','ftj:activehex'];
  const bundle = {};
  keys.forEach(k => { const v = localStorage.getItem(k); if (v !== null) bundle[k] = JSON.parse(v); });
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = captain.name + '.ftj.json';
  a.click();
}

function globalLoad() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const bundle = JSON.parse(ev.target.result);
        Object.entries(bundle).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
        location.reload();
      } catch {
        document.getElementById('global-save-warn').textContent = '⚠ Invalid save file.';
      }
    };
    reader.readAsText(file);
  };
  input.click();
}
