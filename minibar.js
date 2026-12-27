
/* FORTIFY 2.0 - Apple Music Inspired YouTube Player */
(() => {
const css = document.createElement('style');

css.textContent = `
#mini {
  gap:0;
  padding:8px 6px;
  background:#141218f2;
  border-color:#a78bfa55;
}
#mini .meta {gap:8px}
#mini .meta img {
  width:42px;
  height:42px;
  flex:none;
}
#mini .meta b {font-size:13px}
#mini .meta small {font-size:11px}
#mini .ic {
  width:34px;
  height:44px;
  font-size:16px;
}
#mini .main {
  color:#a78bfa;
  font-size:20px;
}
#mini .ic:disabled {opacity:.35}
#yt.min {bottom:var(--dock,140px)}
#yt.min>div {display:block}
#yt.min>div>:not(#ytbox) {
  display:none!important;
}
#vid.mini {bottom:var(--dock,140px)}

/* Full Player */
#yt:not(.min) {
  background:#09090b;
  padding:calc(env(safe-area-inset-top,0px) + 12px)
          20px
          calc(env(safe-area-inset-bottom,0px) + 30px);
}
#yt:not(.min)>div {
  max-width:460px;
  display:flex;
  flex-direction:column;
  gap:12px;
}
#yt:not(.min) .x:first-child {
  order:0;
  padding:0;
}
#yt:not(.min)>div>p:first-of-type {
  display:none;
}
#yt:not(.min) #ytthumb {
  display:block;
  order:1;
  width:min(72vw,280px);
  height:auto;
  aspect-ratio:1;
  object-fit:cover;
  border-radius:16px;
  margin:8px auto;
  box-shadow:0 18px 45px #0009;
}
#yt:not(.min) #ytbox {
  order:2;
  width:100%;
  max-width:440px;
  height:220px;
  min-height:200px;
  aspect-ratio:16/9;
  margin:0 auto;
  border-radius:14px;
  overflow:hidden;
}
#yt:not(.min) #ytname {
  order:3;
  display:block;
  width:100%;
  text-align:left;
  padding:4px 0;
}
#yt:not(.min) #ytname b {
  display:block;
  font-size:22px;
  font-weight:800;
  white-space:normal;
}
#yt:not(.min) #ytname small {
  display:block;
  font-size:13px;
  margin-top:5px;
}
#yt:not(.min) #ytbar {
  order:4;
  display:flex;
  justify-content:space-around;
  align-items:center;
  padding:8px 0;
  gap:12px;
}
#yt:not(.min) #ytbar .ic {
  width:52px;
  height:54px;
  font-size:23px;
}
#yt:not(.min) #ytbar .main {
  width:66px;
  height:66px;
  border-radius:50%;
  background:#f4f4f6;
  color:#09090b;
  font-size:26px;
}
#yt:not(.min) .x:last-child {
  order:5;
  padding:0;
}
#yt:not(.min) #ytt {
  display:none;
}
#yt:not(.min) #yterr {
  font-size:12px;
}
#yt:not(.min) #ylyrics {
  max-height:260px;
  padding:8px 0;
}
#yt:not(.min) #ylyrics p {
  font-size:21px;
  line-height:1.5;
}
#fortify-yt-progress {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:4px;
  margin:4px 0 10px;
}
#fortify-yt-progress input {
  flex:1;
  min-width:100%;
  accent-color:#a78bfa;
}
#fortify-yt-progress span {
  color:#9d9da8;
  font-size:11px;
}
#fortify-yt-queue {
  margin-top:16px;
}
#fortify-yt-queue button {
  display:block;
  width:100%;
  text-align:left;
  padding:10px;
  border-bottom:1px solid #ffffff15;
}
#fortify-yt-queue small {
  display:block;
}
`;

document.head.append(css);

const dock = document.querySelector('.dock');
const measure = () => {
  if (dock) {
    document.documentElement.style.setProperty(
      '--dock',
      dock.offsetHeight + 'px'
    );
  }
};
if (dock) new ResizeObserver(measure).observe(dock);

let dismissed = false;

const ytOpen = () => !$('#yt').hidden;
const ytPlaying = () =>
  ytReady && ytp && ytp.getPlayerState() === 1;

const icon = on => on ? '❚❚' : '▶\uFE0E';

function btn(text,label,fn,cls) {
  const b = el('button','ic' + (cls ? ' ' + cls : ''),text,fn);
  b.setAttribute('aria-label',label);
  return b;
}

function close() {
  dismissed = true;

  if (ytOpen()) {
    closeYT();
    lastYT = null;
  } else {
    if (playing) toggle();
    if (video) {
      video = false;
      place('inline');
    }
  }

  miniBar();
}

/* Mini Bar */
miniBar = function() {
  const bar = $('#mini');
  const yt = ytOpen() && lastYT;

  if (playing || yt) dismissed = false;

  const full = yt && !$('#yt').classList.contains('min');

  if (full || dismissed || (!yt && cur < 0)) {
    bar.hidden = true;
    return;
  }

  const s = yt ? null : S[cur];

  const expand = () => {
    if (yt) {
      ytMin(false);
      return;
    }

    $('#np').classList.add('open');
    if (video) place('inline');
  };

  const info = el('button','meta',null,expand);
  const img = el('img');
  const text = el('span');

  img.src = yt
    ? lastYT.thumb || `https://i.ytimg.com/vi/${lastYT.id}/mqdefault.jpg`
    : s.art;

  img.alt = '';

  text.append(
    el('b',null,yt ? lastYT.title || 'YouTube video' : s.title),
    el('small',null,yt ? lastYT.channel || 'YouTube' : s.artist)
  );

  info.append(img,text);

  const prev = btn(
    '⏮\uFE0E',
    'Previous',
    () => yt ? ytStep(-1) : $('#prev').click()
  );

  const play = btn(
    icon(yt ? ytPlaying() : playing),
    'Play or pause',
    () => yt ? $('#ytplay').click() : toggle(),
    'main'
  );

  play.id = 'mplay';

  const next = btn(
    '⏭\uFE0E',
    'Next',
    () => yt ? ytStep(1) : step(1)
  );

  if (yt && ytQ.length < 2) next.disabled = true;

  bar.replaceChildren(
    info,
    prev,
    play,
    next,
    btn('⤢','Open Full Player',expand),
    btn('✕','Close player',close)
  );

  bar.hidden = false;
  measure();
};

/* Keep existing YouTube controls */
const baseMin = ytMin;

ytMin = function(min) {
  baseMin(min);
  miniBar();
};

const baseButtons = ytButtons;

ytButtons = function() {
  baseButtons();

  const play = $('#mplay');

  if (play && ytOpen()) {
    play.textContent = icon(ytPlaying());
  }

  updateProgress();
};

/* Full Player progress bar */
function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';

  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);

  return m + ':' + String(s).padStart(2,'0');
}

function setupProgress() {
  const area = document.querySelectorAll('#yt .x')[1];

  if (!area || $('#fortify-yt-progress')) return;

  const box = el('div');
  box.id = 'fortify-yt-progress';

  const current = el('span',null,'0:00');
  const range = el('input');
  const total = el('span',null,'0:00');

  range.type = 'range';
  range.min = 0;
  range.max = 1000;
  range.value = 0;
  range.setAttribute('aria-label','Song progress');

  range.onchange = () => {
    if (!ytReady || !ytp) return;

    const duration = ytp.getDuration();

    if (duration > 0) {
      ytp.seekTo(duration * Number(range.value) / 1000,true);
    }
  };

  box.append(current,range,total);

  const before = $('#yterr');

  if (before) area.insertBefore(box,before);
  else area.append(box);
}

function updateProgress() {
  if (!ytReady || !ytp || !ytOpen()) return;

  try {
    setupProgress();

    const duration = ytp.getDuration();
    const current = ytp.getCurrentTime();

    if (!duration || !Number.isFinite(duration)) return;

    const range = $('#fortify-yt-progress input');

    if (range && document.activeElement !== range) {
      range.value = Math.round(current / duration * 1000);
    }

    const labels = $('#fortify-yt-progress')?.children;

    if (labels) {
      labels[0].textContent = formatTime(current);
      labels[2].textContent = formatTime(duration);
    }
  } catch(e) {}
}

/* Upcoming YouTube songs */
function updateQueue() {
  const area = document.querySelectorAll('#yt .x')[1];

  if (!area) return;

  let box = $('#fortify-yt-queue');

  if (!box) {
    box = el('div');
    box.id = 'fortify-yt-queue';
    area.append(box);
  }

  box.replaceChildren(el('h2',null,'Up Next'));

  const index = ytIndex();

  ytQ.slice(index + 1).forEach(v => {
    const b = el('button',null,null,() => openYT(v,ytQ));

    b.append(
      el('b',null,v.title || 'YouTube video'),
      el('small',null,v.channel || 'YouTube')
    );

    box.append(b);
  });

  if (index < 0 || index >= ytQ.length - 1) {
    box.append(el('small',null,'No upcoming songs.'));
  }
}

/* Refresh the Full Player when a new video opens */
const originalOpenYT = openYT;

openYT = async function(v,list) {
  const result = await originalOpenYT(v,list);

  if (lastYT && lastYT.id === v.id) {
    setupProgress();
    updateQueue();
    updateProgress();
  }

  return result;
};

miniBar();

setInterval(() => {
  if (ytOpen()) {
    updateProgress();
    if (!$('#yt').classList.contains('min')) updateQueue();
  }
},500);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js');
}

})();
