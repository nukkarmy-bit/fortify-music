/* FORTIFY 2.0 Mini Bar. Load after the main script in index.html. */
(() => {
const css = document.createElement('style');
css.textContent = `
#mini{gap:0;padding:8px 6px;background:#141218f2;border-color:#a78bfa55}
#mini .meta{gap:8px}
#mini .meta img{width:42px;height:42px;flex:none}
#mini .meta b{font-size:13px}#mini .meta small{font-size:11px}
#mini .ic{width:34px;height:44px;font-size:16px}
#mini .main{color:#a78bfa;font-size:20px}
#mini .ic:disabled{opacity:.35}
#yt.min{bottom:var(--dock,140px)}
#yt.min>div{display:block}
#yt.min>div>:not(#ytbox){display:none!important}
#vid.mini{bottom:var(--dock,140px)}
`;
document.head.append(css);

const dock = document.querySelector('.dock');
const measure = () => document.documentElement.style.setProperty('--dock', dock.offsetHeight + 'px');
new ResizeObserver(measure).observe(dock);

let dismissed = false;
const ytOpen = () => !$('#yt').hidden;
const ytPlaying = () => ytReady && ytp.getPlayerState() == 1;
const icon = on => on ? '❚❚' : '▶\uFE0E';

function btn(text, label, fn, cls) {
  const b = el('button', 'ic' + (cls ? ' ' + cls : ''), text, fn);
  b.setAttribute('aria-label', label);
  return b;
}

function close() {
  dismissed = true;
  if (ytOpen()) { closeYT(); lastYT = null; }
  else {
    if (playing) toggle();
    if (video) { video = false; place('inline'); }
  }
  miniBar();
}

miniBar = function () {
  const bar = $('#mini'), yt = ytOpen() && lastYT;
  if (playing || yt) dismissed = false;
  const full = yt && !$('#yt').classList.contains('min');
  if (full || dismissed || (!yt && cur < 0)) { bar.hidden = true; return; }

  const s = yt ? null : S[cur];
  const expand = () => {
    if (yt) return ytMin(false);
    $('#np').classList.add('open');
    if (video) place('inline');
  };
  const info = el('button', 'meta', null, expand), img = el('img'), text = el('span');
  img.src = yt ? lastYT.thumb || `https://i.ytimg.com/vi/${lastYT.id}/mqdefault.jpg` : s.art;
  img.alt = '';
  text.append(el('b', null, yt ? lastYT.title || 'YouTube video' : s.title),
              el('small', null, yt ? lastYT.channel || 'YouTube' : s.artist));
  info.append(img, text);

  const prev = btn('⏮\uFE0E', 'Previous', () => yt ? ytStep(-1) : $('#prev').click());
  const play = btn(icon(yt ? ytPlaying() : playing), 'Play or pause',
                   () => yt ? $('#ytplay').click() : toggle(), 'main');
  play.id = 'mplay';
  const next = btn('⏭\uFE0E', 'Next', () => yt ? ytStep(1) : step(1));
  if (yt && ytQ.length < 2) next.disabled = true;

  bar.replaceChildren(info, prev, play, next,
    btn('⤢', 'Expand player', expand), btn('✕', 'Close player', close));
  bar.hidden = false;
  if (yt) bar.style.setProperty('--m', 0);
  measure();
};

const baseMin = ytMin;
ytMin = function (min) { baseMin(min); miniBar(); };

const baseButtons = ytButtons;
ytButtons = function () {
  baseButtons();
  const play = $('#mplay');
  if (play && ytOpen()) play.textContent = icon(ytPlaying());
};

miniBar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
})();
