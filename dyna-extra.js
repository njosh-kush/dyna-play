/* DYNA PLAYER - PLAYLISTS + THEMES (load after dyna.js) */

var playlists = [];
var openPlaylist = null;
var addingSongs = false;

function loadPlaylists() {
  dbGetAll('playlists', function (rows) {
    playlists = rows;
    drawPlaylists();
  });
}

function playlistItems(p) {
  return (p.items || [])
    .map(function (id) { return allFiles.find(function (f) { return f.id === id; }); })
    .filter(Boolean);
}

function drawPlaylists() {
  function btn(action, value, label) {
    return '<button class="icon-btn" data-pa="' + action + '" data-v="' + value + '">' + label + '</button>';
  }
  function row(title, sub, buttons) {
    return '<div class="card"><div class="card-info"><b>' + escapeHtml(title) +
      '</b><small>' + escapeHtml(sub) + '</small></div>' + buttons + '</div>';
  }

  $('playlistList').innerHTML = playlists.map(function (p) {
    var items = playlistItems(p);
    var open = openPlaylist === p.id;
    var html = row('📋 ' + p.name, items.length + ' items',
      btn('play', p.id, '▶') + btn('open', p.id, open ? '▲' : '▼') + btn('remove', p.id, '🗑'));

    if (!open) return html;

    html += items.map(function (f, i) {
      return row((i + 1) + '. ' + f.title, f.type, btn('one', i, '▶') + btn('toggle', f.id, '✕'));
    }).join('');

    html += '<button class="local-btn" data-pa="adding">' + (addingSongs ? 'Done' : '＋ Add songs / videos') + '</button>';

    if (addingSongs) {
      html += allFiles.map(function (f) {
        var inside = (p.items || []).indexOf(f.id) >= 0;
        return row(f.title, f.type, btn('toggle', f.id, inside ? '✓' : '＋'));
      }).join('') || '<p class="small">Add some music or video first.</p>';
    }
    return html;
  }).join('') || '<p class="small">No playlists yet</p>';
}

function playlistClick(e) {
  var el = e.target.closest('[data-pa]');
  if (!el) return;

  var action = el.dataset.pa;
  var value = Number(el.dataset.v);
  var current = playlists.find(function (p) { return p.id === openPlaylist; });
  var chosen = playlists.find(function (p) { return p.id === value; });

  if (action === 'open') {
    openPlaylist = openPlaylist === value ? null : value;
    addingSongs = false;
  } else if (action === 'adding') {
    addingSongs = !addingSongs;
  } else if (action === 'play') {
    playAt(0, playlistItems(chosen));
  } else if (action === 'one') {
    playAt(value, playlistItems(current));
  } else if (action === 'remove') {
    if (confirm('Delete playlist "' + chosen.name + '"?')) dbDelete('playlists', value, loadPlaylists);
  } else if (action === 'toggle') {
    var items = current.items || [];
    var at = items.indexOf(value);
    if (at >= 0) items.splice(at, 1);
    else items.push(value);
    current.items = items;
    dbPut('playlists', current);
  }
  drawPlaylists();
}

/* THEMES: [main, second, highlight, dark background] */
var THEMES = {
  Green: ['#1DB954', '#e91e63', '#00e5ff', '#0b0b0f'],
  Ocean: ['#3b82f6', '#06b6d4', '#67e8f9', '#07111f'],
  Sunset: ['#ff7a18', '#ff3d77', '#ffd166', '#160b10'],
  Purple: ['#a855f7', '#ec4899', '#c4b5fd', '#100a1a'],
  Gold: ['#eab308', '#f97316', '#fde68a', '#12100a'],
  AMOLED: ['#1DB954', '#e91e63', '#00e5ff', '#000000']
};

function applyAccent() {
  var name = THEMES[settings.accent] ? settings.accent : 'Green';
  ['--green', '--pink', '--cyan', '--bg'].forEach(function (key, i) {
    document.body.style.setProperty(key, THEMES[name][i]);
  });
  $('setAccent').value = name;
}

/* hook into the main app */
var baseRender = render;
render = function () { baseRender(); loadPlaylists(); };

var baseApply = applySettings;
applySettings = function () { baseApply(); applyAccent(); };

document.addEventListener('DOMContentLoaded', function () {
  var row = document.createElement('div');
  row.className = 'set-row';
  row.innerHTML = '<div><b>Colour Theme</b></div><select id="setAccent" class="set-select">' +
    Object.keys(THEMES).map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select>';
  $('settingsTab').insertBefore(row, $('settingsTab').children[1]);

  $('setAccent').addEventListener('change', function (e) {
    saveAppSetting('accent', e.target.value);
    applyAccent();
  });

  $('createPlaylistBtn').addEventListener('click', function () {
    var name = $('newPlaylistName').value.trim();
    if (!name) return alert('Type a playlist name first.');
    dbAdd('playlists', { name: name, items: [] }, function (id) {
      $('newPlaylistName').value = '';
      openPlaylist = id;
      addingSongs = true;
      loadPlaylists();
    });
  });

  $('playlistList').addEventListener('click', playlistClick);

  document.querySelectorAll('.pill').forEach(function (pill) {
    if (pill.textContent.indexOf('Playlists') >= 0) {
      pill.addEventListener('click', function () { showTab('library'); showLibSub('pl'); });
    }
  });
});
/* Download from a direct link */
document.addEventListener('DOMContentLoaded', function () {
  var pill = Array.from(document.querySelectorAll('.pill')).find(function (p) {
    return p.textContent.indexOf('Stream') >= 0;
  });
  var label = pill.textContent;
  var busy = false;

  pill.addEventListener('click', async function () {
    if (busy) return;
    var link = prompt('Paste a direct audio or video link:');
    if (!link) return;
    busy = true;

    try {
      var res = await fetch(link.trim());
      if (!res.ok) throw new Error('Server replied ' + res.status);

      var name = decodeURIComponent(new URL(res.url).pathname.split('/').pop()) || 'download';
      var mime = (res.headers.get('content-type') || '').split(';')[0];
      var isVideo = mime.startsWith('video/') || /\.(mp4|webm|mkv|mov)$/i.test(name);
      var isAudio = mime.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|flac)$/i.test(name);
      if (!isVideo && !isAudio) throw new Error('That link is a web page, not a media file.');

      var reader = res.body.getReader(), chunks = [], got = 0;
      while (true) {
        var part = await reader.read();
        if (part.done) break;
        chunks.push(part.value);
        got += part.value.length;
        pill.textContent = '⬇ ' + (got / 1048576).toFixed(1) + ' MB';
      }

      dbAdd('files', {
        type: isVideo ? 'video' : 'music',
        title: name.replace(/\.[^.]+$/, ''),
        artist: 'Downloads',
        fav: false,
        blob: new Blob(chunks, { type: mime })
      }, function (id) {
        alert(id === null ? 'Could not save. Storage may be full.' : 'Saved to your library!');
        loadAll();
      });
    } catch (error) {
      alert('Download failed: ' + (error.message || 'blocked by the site'));
    }

    pill.textContent = label;
    busy = false;
  });
});
/* Slide-out side menu */
document.addEventListener('DOMContentLoaded', function () {
  var style = document.createElement('style');
  style.textContent =
    '#shade{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:2000;opacity:0;visibility:hidden;transition:.25s}' +
    '#drawer{position:fixed;top:0;bottom:0;left:0;width:min(78vw,300px);background:var(--bg);color:#fff;z-index:2001;padding:24px 14px;overflow:auto;transform:translateX(-100%);transition:transform .25s;box-sizing:border-box}' +
    'body.light #drawer{background:#fff;color:#111}' +
    'body.menu-open #shade{opacity:1;visibility:visible}' +
    'body.menu-open #drawer{transform:none}' +
    '#drawer h2{margin:0 8px 4px}#drawer p{margin:0 8px 18px;opacity:.6;font-size:13px}' +
    '#drawer button{display:block;width:100%;text-align:left;background:none;border:0;color:inherit;font-size:17px;padding:15px 12px;border-radius:14px}' +
    '#drawer button:active{background:var(--green)}' +
    '#menuBtn{background:none;border:0;color:inherit;font-size:26px;padding:4px 12px 4px 0}';
  document.head.appendChild(style);

  var shade = document.createElement('div');
  shade.id = 'shade';
  var drawer = document.createElement('nav');
  drawer.id = 'drawer';
  drawer.innerHTML = '<h2>DynaPlayer</h2><p id="drawerStats"></p>';
  document.body.append(shade, drawer);

  function close() { document.body.classList.remove('menu-open'); }
  shade.addEventListener('click', close);

  [['🏠 Home', 'home'], ['🎵 Music', 'library', 'music'], ['🎬 Videos', 'library', 'video'],
   ['❤️ Favourites', 'library', 'fav'], ['📋 Playlists', 'library', 'pl'],
   ['🗄️ Storage', 'library', 'db'], ['⚙️ Settings', 'settings']].forEach(function (item) {
    var b = document.createElement('button');
    b.textContent = item[0];
    b.addEventListener('click', function () {
      showTab(item[1]);
      if (item[2]) showLibSub(item[2]);
      close();
    });
    drawer.appendChild(b);
  });

  var menu = document.createElement('button');
  menu.id = 'menuBtn';
  menu.textContent = '☰';
  menu.addEventListener('click', function () {
    $('drawerStats').textContent = $('homeStats').textContent;
    document.body.classList.add('menu-open');
  });
  var header = document.querySelector('.app-header');
  header.insertBefore(menu, header.firstChild);
  header.style.justifyContent = 'flex-start';
  header.lastElementChild.style.marginLeft = 'auto';
});
/* Dyna logo theme */
THEMES.Dyna = ['#12b347', '#e0182d', '#4ade80', '#02150a'];
settings.accent = 'Dyna';

var dynaStyle = document.createElement('style');
dynaStyle.textContent =
  'body.dyna:not(.light){background:linear-gradient(170deg,#0a4a22 0,#02150a 45%,#010a05) fixed}' +
  'body.dyna:not(.light) .bottom-nav, body.dyna:not(.light) #drawer{background:#03200f}' +
  'body.dyna:not(.light) .pill, body.dyna:not(.light) .set-row, body.dyna:not(.light) .set-box,' +
  'body.dyna:not(.light) .db-box, body.dyna:not(.light) .search{background:#0a2e18}' +
  'body.dyna:not(.light) #nowScreen{background:linear-gradient(180deg,#0b5a2a,#010f08)}' +
  'body.dyna .logo span, body.dyna .nav-item.active{color:#12b347}' +
  'body.dyna .pill.active{background:#e0182d;color:#fff}';
document.head.appendChild(dynaStyle);

var oldAccent = applyAccent;
applyAccent = function () {
  oldAccent();
  document.body.classList.toggle('dyna', $('setAccent').value === 'Dyna');
};
/* Media notification banner */
if ('mediaSession' in navigator) {
  document.addEventListener('DOMContentLoaded', function () {
    var session = navigator.mediaSession;

    function set(action, handler) {
      try { session.setActionHandler(action, handler); } catch (e) {}
    }
    set('play', function () { currentMedia().play(); });
    set('pause', function () { currentMedia().pause(); });
    set('previoustrack', playPrev);
    set('nexttrack', playNext);
    set('seekbackward', function () { seekBy(-seekTime); });
    set('seekforward', function () { seekBy(seekTime); });
    set('seekto', function (d) { currentMedia().currentTime = d.seekTime; });

    ['audioPlayer', 'videoPlayer'].forEach(function (id) {
      var media = $(id);
      media.addEventListener('playing', function () {
        var file = getCurrentFile();
        if (!file) return;
        session.metadata = new MediaMetadata({
          title: file.title || 'Unknown',
          artist: file.artist || 'Unknown Artist',
          album: 'Dyna Play',
          artwork: [{ src: new URL('logo.jpg', location.href).href, sizes: '600x609', type: 'image/jpeg' }]
        });
        session.playbackState = 'playing';
      });
      media.addEventListener('pause', function () {
        if (media === currentMedia()) session.playbackState = 'paused';
      });
    });
  });
}
/* Bottom bar: Home and Library */
document.addEventListener('DOMContentLoaded', function () {
  $('homeTabBtn').innerHTML = '🏠<span>Home</span>';
  $('libraryTabBtn').innerHTML = '📚<span>Library</span>';
});

/* Storage permission in Settings */
document.addEventListener('DOMContentLoaded', function () {
  if (!navigator.storage || !navigator.storage.persist) return;

  var row = document.createElement('div');
  row.className = 'set-row';
  row.innerHTML = '<div><b>Protect my library</b><br><small id="permState"></small></div>' +
    '<button id="permBtn" class="local-btn">Allow</button>';
  $('settingsTab').appendChild(row);

  function show(ok) {
    $('permState').textContent = ok ? 'Protected ✅' : 'Not protected yet';
    $('permBtn').style.display = ok ? 'none' : '';
  }
  navigator.storage.persisted().then(show);

  $('permBtn').addEventListener('click', function () {
    navigator.storage.persist().then(function (ok) {
      show(ok);
      if (!ok) alert('The browser declined. Try again after installing the app, and keep a backup.');
    });
  });
});
/* Equaliser page: faders, presets, knobs */
document.addEventListener('DOMContentLoaded', function () {
  var freqs = [60, 230, 910, 3600, 14000];
  var presets = { Flat: [0,0,0,0,0], Rock: [5,3,-1,3,5], Pop: [-1,3,5,2,-1],
    Jazz: [4,2,-2,2,4], Vocal: [-2,0,4,3,0], Party: [6,3,-1,3,5] };
  var gains = (settings.eq || presets.Flat).slice();
  var knobs = { bass: settings.bass || 0, boost: settings.boost || 0 };
  var ctx, filters, bass, volume;

  var style = document.createElement('style');
  style.textContent =
    '#eqPage{position:fixed;inset:0;z-index:1500;display:none;overflow:auto;padding:16px 12px 40px;box-sizing:border-box;color:#eee;background:linear-gradient(160deg,#24272c,#090a0c)}' +
    '.eqRow{display:flex;justify-content:space-around;gap:6px;margin-bottom:18px;padding:16px 6px;border-radius:20px;background:rgba(0,0,0,.35);box-shadow:inset 0 2px 10px #000}' +
    '.eqS{display:flex;flex-direction:column;align-items:center;font-size:11px;color:#9ca3af}' +
    '.eqS div{position:relative;width:40px;height:170px}' +
    '.eqS input{position:absolute;left:50%;top:50%;width:160px;margin:0;transform:translate(-50%,-50%) rotate(-90deg);accent-color:var(--green)}' +
    '#eqKeys{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}' +
    '.eqKey,.kBtn{border:0;color:#ddd;border-radius:10px;background:linear-gradient(#4a4e55,#202328);box-shadow:0 4px 0 #050506,inset 0 1px 0 #777}' +
    '.eqKey{padding:13px 0;font-size:14px}.eqKey.on{color:#fff;transform:translateY(3px);box-shadow:0 1px 0 #050506,0 0 12px var(--green)}' +
    '.kBox{text-align:center;font-size:12px;letter-spacing:1px}' +
    '.knob{width:112px;height:112px;margin:10px auto;border-radius:50%;padding:9px;box-sizing:border-box;touch-action:none}' +
    '.cap{width:100%;height:100%;border-radius:50%;position:relative;background:radial-gradient(circle at 35% 30%,#f4f4f4,#8b9097 45%,#33373d);box-shadow:0 8px 16px #000}' +
    '.cap:after{content:"";position:absolute;left:calc(50% - 3px);top:7px;width:6px;height:22px;border-radius:3px;background:#e0182d}' +
    '.kBtn{width:44px;height:36px;font-size:20px;margin:0 4px}';
  document.head.appendChild(style);

  var page = document.createElement('div');
  page.id = 'eqPage';
  page.innerHTML = '<button id="eqBack" class="kBtn">←</button><h3>EQUALISER</h3>' +
    '<div class="eqRow">' + freqs.map(function (f, i) {
      return '<label class="eqS"><div><input type="range" data-i="' + i + '" min="-12" max="12"></div>' +
        (f < 1000 ? f : f / 1000 + 'k') + ' Hz</label>';
    }).join('') + '</div><div class="eqRow" id="eqKeys">' + Object.keys(presets).map(function (n) {
      return '<button class="eqKey">' + n + '</button>';
    }).join('') + '</div><div class="eqRow">' + [['bass', 'BASS BOOST'], ['boost', 'VOLUME BOOST']].map(function (k) {
      return '<div class="kBox" data-k="' + k[0] + '"><b>' + k[1] + '</b><div class="knob"><div class="cap"></div></div>' +
        '<div class="kVal"></div><button class="kBtn" data-step="-10">−</button><button class="kBtn" data-step="10">+</button></div>';
    }).join('') + '</div>';
  document.body.appendChild(page);
  var sliders = page.querySelectorAll('.eqS input');

  function start() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!ctx) {
      ctx = new Ctx();
      filters = freqs.map(function (f, i) {
        var n = ctx.createBiquadFilter();
        n.type = i === 0 ? 'lowshelf' : i === 4 ? 'highshelf' : 'peaking';
        n.frequency.value = f;
        return n;
      });
      bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf';
      bass.frequency.value = 100;
      volume = ctx.createGain();
      var limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -3;
      limit.ratio.value = 20;
      filters.concat(bass, volume, limit).reduce(function (a, b) { a.connect(b); return b; }).connect(ctx.destination);
      ['audioPlayer', 'videoPlayer'].forEach(function (id) {
        ctx.createMediaElementSource($(id)).connect(filters[0]);
      });
    }
    ctx.resume();
    filters.forEach(function (n, i) { n.gain.value = gains[i]; });
    bass.gain.value = knobs.bass * 0.12;
    volume.gain.value = 1 + knobs.boost / 100;
  }

  function draw() {
    sliders.forEach(function (s, i) { s.value = gains[i]; });
    page.querySelectorAll('.eqKey').forEach(function (b) {
      b.classList.toggle('on', String(presets[b.textContent]) === String(gains));
    });
    page.querySelectorAll('.kBox').forEach(function (box) {
      var v = knobs[box.dataset.k];
      box.querySelector('.kVal').textContent = v + '%';
      box.querySelector('.cap').style.transform = 'rotate(' + (v * 2.7 - 135) + 'deg)';
      box.querySelector('.knob').style.background = 'conic-gradient(from 225deg,var(--green) ' +
        v * 2.7 + 'deg,#111 0 270deg,transparent 0)';
    });
  }

  function update() {
    saveAppSetting('eq', gains.slice());
    saveAppSetting('bass', knobs.bass);
    saveAppSetting('boost', knobs.boost);
    start();
    draw();
  }

  function turn(name, value) {
    knobs[name] = Math.round(Math.max(0, Math.min(100, value)));
    update();
  }

  sliders.forEach(function (s) {
    s.addEventListener('input', function () { gains[s.dataset.i] = Number(s.value); update(); });
  });

  page.addEventListener('click', function (e) {
    if (e.target.classList.contains('eqKey')) { gains = presets[e.target.textContent].slice(); update(); }
    if (e.target.dataset.step) {
      var name = e.target.parentNode.dataset.k;
      turn(name, knobs[name] + Number(e.target.dataset.step));
    }
  });

  page.querySelectorAll('.knob').forEach(function (k) {
    var name = k.parentNode.dataset.k, from = null;
    k.addEventListener('pointerdown', function (e) {
      from = { y: e.clientY, v: knobs[name] };
      k.setPointerCapture(e.pointerId);
    });
    k.addEventListener('pointermove', function (e) { if (from) turn(name, from.v + (from.y - e.clientY) / 1.5); });
    k.addEventListener('pointerup', function () { from = null; });
    k.addEventListener('pointercancel', function () { from = null; });
  });

  var open = document.createElement('button');
  open.className = 'local-btn';
  open.textContent = '🎚️ Equaliser';
  open.style.cssText = 'display:block;width:100%;margin:12px 0';
  $('settingsTab').appendChild(open);
  open.addEventListener('click', function () {
    page.style.display = 'block';
    history.pushState({ eq: true }, '');
    draw();
  });
  $('eqBack').addEventListener('click', function () { history.back(); });
  window.addEventListener('popstate', function () { page.style.display = 'none'; });

  /* restore saved sound on the first tap */
  document.addEventListener('click', function () {
    if (ctx) ctx.resume();
    else if (gains.some(Boolean) || knobs.bass || knobs.boost) start();
  }, true);
});

/* Video to MP3 converter */
document.addEventListener('DOMContentLoaded', function () {
  var busy = false;
  var btn = document.createElement('button');
  btn.className = 'local-btn';
  btn.textContent = '🎵 Video to MP3';
  $('videoList').parentNode.insertBefore(btn, $('videoList'));

  function loadEncoder() {
    if (window.lamejs) return Promise.resolve();
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js';
      s.onload = ok;
      s.onerror = function () { s.remove(); fail(new Error('Connect to the internet and try again.')); };
      document.head.appendChild(s);
    });
  }

  function toInt16(data) {
    var out = new Int16Array(data.length);
    for (var i = 0; i < data.length; i++) out[i] = Math.max(-1, Math.min(1, data[i])) * 32767;
    return out;
  }

  async function convert(file) {
    busy = true;
    try {
      btn.textContent = 'Reading video…';
      await loadEncoder();
      var audioCtx = new OfflineAudioContext(2, 1, 44100);
      var sound = await audioCtx.decodeAudioData(await file.blob.arrayBuffer());
      var left = toInt16(sound.getChannelData(0));
      var right = sound.numberOfChannels > 1 ? toInt16(sound.getChannelData(1)) : left;
      var encoder = new lamejs.Mp3Encoder(2, sound.sampleRate, 128);
      var parts = [];

      for (var i = 0, n = 0; i < left.length; i += 1152, n++) {
        parts.push(encoder.encodeBuffer(left.subarray(i, i + 1152), right.subarray(i, i + 1152)));
        if (n % 200 === 0) {
          btn.textContent = 'Converting ' + Math.round(i / left.length * 100) + '%';
          await new Promise(function (ok) { setTimeout(ok); });
        }
      }
      parts.push(encoder.flush());
      var mp3 = new Blob(parts, { type: 'audio/mpeg' });

      dbAdd('files', { type: 'music', title: file.title, artist: 'Converted', fav: false, blob: mp3 }, function (id) {
        if (id === null) return alert('Could not save. Storage may be full.');
        loadAll();
        if (confirm('Saved to Music! Also download the MP3 to your phone?')) {
          var a = document.createElement('a');
          a.href = URL.createObjectURL(mp3);
          a.download = file.title + '.mp3';
          a.click();
        }
      });
    } catch (e) {
      alert('Could not convert. ' + (e.message || 'This video may have no sound or an unsupported format.'));
    }
    btn.textContent = '🎵 Video to MP3';
    busy = false;
  }

  btn.addEventListener('click', function () {
    if (busy) return;
    var videos = allFiles.filter(function (f) { return f.type === 'video'; });
    if (!videos.length) return alert('Add a video first.');
    var pick = prompt('Type the number of the video:\n\n' +
      videos.map(function (v, i) { return (i + 1) + '. ' + v.title.slice(0, 40); }).join('\n'));
    var file = videos[Number(pick) - 1];
    if (file) convert(file);
  });
});
/* Edge lights on/off */
var edgeStyle = document.createElement('style');
edgeStyle.textContent =
  'body.edge-off #nowScreen::after, body.edge-off #vp::after{ display:none !important; }';
document.head.appendChild(edgeStyle);

function showEdge() {
  var on = settings.edge !== false;
  document.body.classList.toggle('edge-off', !on);
  if ($('setEdge')) $('setEdge').checked = on;
}

var beforeEdge = applySettings;
applySettings = function () { beforeEdge(); showEdge(); };

window.addEventListener('load', function () {
  var row = document.createElement('div');
  row.className = 'set-row';
  row.innerHTML = '<div><b>💡 Edge Lights</b></div><input type="checkbox" id="setEdge">';
  $('settingsTab').insertBefore(row, $('settingsTab').children[1]);
  $('setEdge').addEventListener('change', function (e) {
    saveAppSetting('edge', e.target.checked);
    showEdge();
  });

  var btn = document.createElement('button');
  btn.textContent = '💡';
  btn.addEventListener('click', function () {
    saveAppSetting('edge', settings.edge === false);
    showEdge();
  });
  if ($('vpRotate')) $('vpRotate').parentNode.appendChild(btn);

  showEdge();
});
/* Edge light button on Now Playing */
window.addEventListener('load', function () {
  var btn = document.createElement('button');
  btn.textContent = '💡 Edge Lights';
  btn.className = 'local-btn';
  btn.style.cssText = 'display:block;margin:16px auto';
  btn.addEventListener('click', function () {
    saveAppSetting('edge', settings.edge === false);
    showEdge();
  });
  $('nowPlay').parentNode.after(btn);
});
/* Auto rotate modes */
window.addEventListener('load', function () {
  var modes = ['auto', 'any', 'landscape', 'portrait'];
  var names = { auto: 'Auto', any: 'Sensor', landscape: 'Landscape', portrait: 'Portrait' };
  var video = $('videoPlayer');

  function rotate() {
    if (!document.fullscreenElement || !screen.orientation || !screen.orientation.lock) return;
    var mode = settings.rotateMode || 'auto';
    if (mode === 'auto') {
      if (!settings.autoRotate) return screen.orientation.unlock();
      if (!video.videoWidth) return;
      mode = video.videoWidth > video.videoHeight ? 'landscape' : 'portrait';
    }
    screen.orientation.lock(mode).catch(function () {});
  }

  video.addEventListener('loadedmetadata', rotate);
  document.addEventListener('fullscreenchange', function () { setTimeout(rotate, 200); });

  var old = $('vpRotate');
  var btn = old.cloneNode(true);
  old.replaceWith(btn);
  btn.addEventListener('click', function () {
    var next = modes[(modes.indexOf(settings.rotateMode || 'auto') + 1) % modes.length];
    saveAppSetting('rotateMode', next);
    if (next === 'auto') {
      saveAppSetting('autoRotate', true);
      $('autoRotate').checked = true;
    }
    if (!document.fullscreenElement || !screen.orientation || !screen.orientation.lock) {
      return alert('Rotation needs full screen. Try the app in Chrome.');
    }
    rotate();
    var note = $('vpToast');
    note.textContent = '🔄 ' + names[next];
    note.style.display = 'block';
    setTimeout(function () { note.style.display = 'none'; }, 900);
  });
});

/* Device Rotation: settings section + classic buttons */
window.addEventListener('load', function () {
  var names = { auto: 'Auto', any: 'Sensor', landscape: 'Landscape', portrait: 'Portrait' };

  var style = document.createElement('style');
  style.textContent =
    '.rotKey, #vp #vpUI #vpRotate{border:0;color:#eee;border-radius:10px;font-size:14px;font-weight:bold;' +
    'background:linear-gradient(#565b63,#22252a);box-shadow:0 4px 0 #08090a,inset 0 1px 0 #8a8f96}' +
    '#vp #vpUI #vpRotate{width:auto;height:46px;padding:0 16px}' +
    '.rotKey{padding:14px 4px}' +
    '.rotKey.on{transform:translateY(3px);box-shadow:0 1px 0 #08090a,0 0 14px var(--green);border:1px solid var(--green)}' +
    '#rotBox{margin:18px 0;padding:14px;border-radius:16px;border:1px solid rgba(128,128,128,.3)}' +
    '#rotKeys{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}';
  document.head.appendChild(style);

  var box = document.createElement('div');
  box.id = 'rotBox';
  box.innerHTML = '<b>📱 Device Rotation</b><div id="rotKeys">' +
    Object.keys(names).map(function (m) {
      return '<button class="rotKey" data-m="' + m + '">🔄 ' + names[m] + '</button>';
    }).join('') + '</div>';
  $('settingsTab').appendChild(box);

  function draw() {
    var mode = settings.rotateMode || 'auto';
    box.querySelectorAll('.rotKey').forEach(function (b) {
      b.classList.toggle('on', b.dataset.m === mode);
    });
    if ($('vpRotate')) $('vpRotate').textContent = '🔄 ' + names[mode];
  }

  box.addEventListener('click', function (e) {
    var key = e.target.closest('.rotKey');
    if (!key) return;
    saveAppSetting('rotateMode', key.dataset.m);
    if (key.dataset.m === 'auto') saveAppSetting('autoRotate', true);
    draw();
  });

  if ($('vpRotate')) $('vpRotate').addEventListener('click', draw);
  $('settingsTabBtn').addEventListener('click', draw);
  $('videoPlayer').addEventListener('loadedmetadata', draw);

  var oldRow = $('autoRotate') && $('autoRotate').closest('.set-row');
  if (oldRow) oldRow.style.display = 'none';
  draw();
});
/* New audio Now Playing page */
window.addEventListener('load', function () {
  var audio = $('audioPlayer'), screenBox = $('nowScreen'), drawn = '';
  var style = document.createElement('style');
  style.textContent =
    '#nowScreen{position:fixed!important;inset:0;z-index:1800;background:#0b0b0b!important;color:#fff;padding:0!important;overflow:auto}' +
    '#nowScreen>*:not(#np){display:none!important}' +
    '#np{width:100%;max-width:440px;margin:auto;padding:14px 18px 24px;box-sizing:border-box;text-align:center}' +
    '#np button{background:none;border:0;color:#fff;padding:8px}' +
    '#npTop{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;margin-bottom:18px}#npTop small{display:block;opacity:.6}' +
    '#npArt{width:100%;max-height:48vh;aspect-ratio:1;object-fit:cover;border-radius:18px;background:#161616}' +
    '#npName{text-align:left;margin:18px 0 12px;overflow:hidden;white-space:nowrap}#npName b{display:block;font-size:20px;overflow:hidden;text-overflow:ellipsis}#npName small{opacity:.65}' +
    '#npPanel{background:#171717;border-radius:14px;padding:12px}' +
    '.npTime{display:flex;align-items:center;gap:8px;font-size:11px}#npSeek{flex:1;min-width:0;accent-color:#fff}' +
    '.npKeys{display:flex;justify-content:space-between;align-items:center;margin-top:6px}' +
    '#np .npKeys button{font-size:26px;min-width:48px}#np #npPlay{font-size:38px}' +
    '#np #npShuffle,#np #npRepeat{color:#e5c04b;font-size:24px;opacity:.45}#np #npShuffle.on,#np #npRepeat.on{opacity:1}' +
    '#npStrip{display:flex;gap:10px;align-items:center;overflow-x:auto;margin-top:20px;min-height:74px}' +
    '#npStrip img{width:52px;height:52px;border-radius:8px;object-fit:cover;flex-shrink:0;opacity:.6}' +
    '#npStrip img.on{width:72px;height:72px;opacity:1;border:2px solid #e5c04b}';
  document.head.appendChild(style);

  var np = document.createElement('div');
  np.id = 'np';
  np.innerHTML =
    '<div id="npTop"><button id="npBack">‹</button><div><b id="npList"></b><small>Playlist</small></div><button id="npLight">💡</button></div>' +
    '<img id="npArt" alt=""><div id="npName"><b id="npTitle"></b><small id="npArtist"></small></div>' +
    '<div id="npPanel"><div class="npTime"><span id="npNow">00:00</span><input type="range" id="npSeek" min="0" value="0" step="0.1"><span id="npEnd">00:00</span></div>' +
    '<div class="npKeys"><button id="npShuffle">🔀</button><button id="npPrev">⏮\uFE0E</button><button id="npPlay">▶\uFE0E</button><button id="npNext">⏭\uFE0E</button><button id="npRepeat">🔁</button></div></div>' +
    '<div id="npStrip"></div>';
  screenBox.appendChild(np);

  function songs() { return currentList.filter(function (f) { return f.type === 'music'; }); }

  function draw() {
    var file = getCurrentFile();
    $('npPlay').textContent = audio.paused ? '▶\uFE0E' : '⏸\uFE0E';
    $('npShuffle').classList.toggle('on', isShuffle);
    $('npRepeat').classList.toggle('on', repeatMode > 0);
    $('npRepeat').textContent = repeatMode === 2 ? '🔂' : '🔁';
    if (!file || file.type !== 'music') return;
    var list = songs();
    var pl = playlists.find(function (p) { return String(p.items) === String(list.map(function (f) { return f.id; })); });
    $('npList').textContent = pl ? pl.name : 'My Music';
    $('npTitle').textContent = file.title || 'Unknown';
    $('npArtist').textContent = file.artist || 'Unknown Artist';
    $('npArt').src = file.cover || 'logo.jpg';

    var key = file.id + ':' + list.map(function (f) { return f.id; });
    if (key === drawn) return;
    drawn = key;
    $('npStrip').innerHTML = '';
    list.forEach(function (song, i) {
      var img = document.createElement('img');
      img.src = song.cover || 'logo.jpg';
      img.alt = song.title;
      if (song.id === file.id) img.className = 'on';
      img.onclick = function () { playAt(i, list); };
      $('npStrip').appendChild(img);
    });
    var on = $('npStrip').querySelector('.on');
    if (on) $('npStrip').scrollLeft = on.offsetLeft - $('npStrip').clientWidth / 2;
  }

  $('npBack').onclick = function () { screenBox.style.display = 'none'; };
  $('npPlay').onclick = function () { togglePlay(); draw(); };
  $('npPrev').onclick = playPrev;
  $('npNext').onclick = playNext;
  $('npShuffle').onclick = function () { $('shuffleBtn').click(); draw(); };
  $('npRepeat').onclick = function () { cycleRepeat(); draw(); };
  $('npLight').onclick = function () { saveAppSetting('edge', settings.edge === false); showEdge(); };
  $('npSeek').oninput = function () { audio.currentTime = Number(this.value); };

  ['loadedmetadata', 'play', 'pause'].forEach(function (name) { audio.addEventListener(name, draw); });
  audio.addEventListener('timeupdate', function () {
    $('npSeek').max = audio.duration || 0;
    $('npSeek').value = audio.currentTime;
    $('npNow').textContent = fmtTime(audio.currentTime);
    $('npEnd').textContent = fmtTime(audio.duration);
  });
  draw();
});
/* Classic equaliser icon */
window.addEventListener('load', function () {
  var icon = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" style="vertical-align:middle">' +
    '<path d="M5 3v18M12 3v18M19 3v18"/>' +
    '<path stroke-width="4" d="M3 15h4M10 7h4M17 12h4"/></svg>';

  document.querySelectorAll('#nowScreen button, #settingsTab button').forEach(function (b) {
    if (b.textContent.indexOf('🎚') < 0) return;
    var label = b.textContent.replace(/🎚\uFE0F?/, '').trim();
    b.innerHTML = icon + (label ? ' <span>' + label + '</span>' : '');
  });
});
/* Equaliser button (always visible) */
window.addEventListener('load', function () {
  var btn = document.createElement('button');
  btn.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" ' +
    'stroke-width="1.8" stroke-linecap="round"><path d="M5 3v18M12 3v18M19 3v18"/>' +
    '<path stroke-width="4" d="M3 15h4M10 7h4M17 12h4"/></svg>';
  btn.style.cssText = 'position:absolute;right:26px;top:96px;width:54px;height:54px;z-index:20;' +
    'display:flex;align-items:center;justify-content:center;border-radius:50%;' +
    'border:1px solid var(--green);background:rgba(0,0,0,.7);box-shadow:0 0 14px var(--green)';

  var np = $('np') || $('nowScreen');
  np.style.position = 'relative';
  np.appendChild(btn);

  btn.addEventListener('click', function () {
    var page = $('eqPage');
    var opener = Array.from(document.querySelectorAll('#settingsTab button')).find(function (b) {
      return b.textContent.indexOf('Equaliser') >= 0;
    });
    if (!page || !opener) return alert('The equaliser page code is missing from dyna-extra.js.');
    page.style.zIndex = 1900;
    opener.click();
  });
});

/* Audio edge lights */
window.addEventListener('load', function () {
  var style = document.createElement('style');
  style.textContent =
    '@keyframes audioGlow{from{opacity:.45}to{opacity:1;filter:hue-rotate(60deg) brightness(1.5)}}' +
    'body.audio-on #nowScreen::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:30;' +
    'border:3px solid var(--green);box-shadow:inset 0 0 24px var(--green),inset 0 0 8px var(--cyan);' +
    'animation:audioGlow 2s ease-in-out infinite alternate}';
  document.head.appendChild(style);

  var audio = $('audioPlayer');
  ['play', 'pause', 'ended'].forEach(function (name) {
    audio.addEventListener(name, function () {
      document.body.classList.toggle('audio-on', !audio.paused);
    });
  });
});

/* Modern Now Playing icons */
window.addEventListener('load', function () {
  function icon(path, line) {
    var paint = line
      ? "fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'"
      : "fill='black' stroke='black' stroke-width='2' stroke-linejoin='round'";
    return 'url("data:image/svg+xml,' + encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path " + paint +
      " d='" + path + "'/></svg>") + '")';
  }

  var icons = {
    npShuffle: icon('M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5', true),
    npPrev: icon('M19 5L9 12l10 7zM5 5v14'),
    npPlay: icon('M8 5l11 7-11 7z'),
    npNext: icon('M5 5l10 7-10 7zM19 5v14'),
    npRepeat: icon('M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3', true)
  };

  var css = '';
  Object.keys(icons).forEach(function (id) {
    var big = id === 'npPlay', small = id === 'npShuffle' || id === 'npRepeat';
    var size = big ? 34 : small ? 24 : 32;
    css += '#np #' + id + '{font-size:0!important;display:flex;align-items:center;justify-content:center;' +
      'position:relative;width:52px;height:52px;padding:0}' +
      '#np #' + id + '::before{content:"";width:' + size + 'px;height:' + size + 'px;background:currentColor;' +
      '-webkit-mask:' + icons[id] + ' center/contain no-repeat;mask:' + icons[id] + ' center/contain no-repeat}';
  });
  css += '#np #npPlay{width:72px;height:72px;border-radius:50%;background:#fff;color:#000;' +
    'box-shadow:0 8px 24px rgba(0,0,0,.6)}' +
    '.playing #np #npPlay::before, body.audio-on #np #npPlay::before{-webkit-mask-image:' +
    icon('M8 5v14M16 5v14', true).replace('stroke-width%3D%272', 'stroke-width%3D%274') +
    ';mask-image:' + icon('M8 5v14M16 5v14', true).replace('stroke-width%3D%272', 'stroke-width%3D%274') + '}' +
    '#np #npShuffle, #np #npRepeat{color:#fff!important}' +
    '#np #npShuffle.on, #np #npRepeat.on{color:var(--green)!important}' +
    '#np #npShuffle.on::after, #np #npRepeat.on::after{content:"";position:absolute;bottom:4px;' +
    'width:5px;height:5px;border-radius:50%;background:var(--green)}' +
    '#np #npRepeat.on.one::after{content:"1";bottom:0;width:auto;height:auto;background:none;font-size:11px}' +
    '#nowScreen #npArt{border-radius:22%}';

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  $('npRepeat').addEventListener('click', function () {
    this.classList.toggle('one', repeatMode === 2);
  });
});
/* Speed and sleep timer with pop-up bar */
window.addEventListener('load', function () {
  var endAt = 0, minutes = 0, open = '';

  var style = document.createElement('style');
  style.textContent =
    '#npTools{display:flex;gap:12px;margin-top:12px}' +
    '#np #npTools button{flex:1;padding:12px;border-radius:26px;background:#171717;border:1px solid #333;font-size:15px}' +
    '#npPop{display:none;gap:8px;overflow-x:auto;margin-top:10px;padding:10px;border-radius:18px;background:#1f1f1f;box-shadow:0 10px 24px rgba(0,0,0,.6)}' +
    '#np #npPop button{flex:1 0 auto;padding:10px 14px;border-radius:20px;background:#2c2c2c;font-size:14px}' +
    '#np #npPop button.on{background:var(--green)}';
  document.head.appendChild(style);

  var tools = document.createElement('div');
  tools.id = 'npTools';
  tools.innerHTML = '<button id="npSpeed"></button><button id="npTimer"></button>';
  var pop = document.createElement('div');
  pop.id = 'npPop';
  $('npPanel').after(tools, pop);

  function draw() {
    $('npSpeed').textContent = '⚡ Speed ' + Number(settings.speed || 1) + 'x';
    var left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    $('npTimer').textContent = '⏱ ' + (endAt ? fmtTime(left) : 'Sleep Timer');
  }

  function fill() {
    var speed = open === 'speed';
    var values = speed ? [0.5, 0.75, 1, 1.25, 1.5, 2] : [0, 15, 30, 45, 60, 90];
    var current = speed ? Number(settings.speed || 1) : minutes;
    pop.innerHTML = values.map(function (v) {
      var label = speed ? v + 'x' : (v ? v + ' min' : 'Off');
      return '<button data-v="' + v + '" class="' + (v === current ? 'on' : '') + '">' + label + '</button>';
    }).join('');
    pop.style.display = open ? 'flex' : 'none';
  }

  function toggle(name) {
    open = open === name ? '' : name;
    fill();
  }

  $('npSpeed').addEventListener('click', function () { toggle('speed'); });
  $('npTimer').addEventListener('click', function () { toggle('timer'); });

  pop.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var v = Number(b.dataset.v);
    if (open === 'speed') {
      saveAppSetting('speed', v);
      $('audioPlayer').playbackRate = $('videoPlayer').playbackRate = v;
    } else {
      minutes = v;
      endAt = v ? Date.now() + v * 60000 : 0;
    }
    toggle(open);
    draw();
  });

  function check() {
    if (endAt && Date.now() >= endAt) {
      endAt = minutes = 0;
      currentMedia().pause();
    }
    draw();
  }

  setInterval(check, 1000);
  $('audioPlayer').addEventListener('timeupdate', check);
  draw();
});

/* Song menu on Now Playing */
window.addEventListener('load', function () {
  var style = document.createElement('style');
  style.textContent =
    '#songBtn{position:absolute;left:16px;top:45%;width:52px;height:52px;z-index:20;border-radius:50%;font-size:28px;color:#fff;border:1px solid var(--green);background:rgba(0,0,0,.7);box-shadow:0 0 14px var(--green)}' +
    '#songShade{position:fixed;inset:0;z-index:1850;display:none;align-items:flex-end;background:rgba(0,0,0,.6)}' +
    '#songSheet{width:100%;max-height:75%;overflow:auto;padding:14px;border-radius:26px 26px 0 0;background:#181a1d;color:#fff;box-sizing:border-box}' +
    '#songSheet b{display:block;padding:6px 10px 12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}' +
    '#songSheet button{display:block;width:100%;text-align:left;padding:15px 12px;border:0;border-radius:14px;background:none;color:#fff;font-size:16px}' +
    '#songSheet button:active{background:var(--green)}';
  document.head.appendChild(style);

  var btn = document.createElement('button');
  btn.id = 'songBtn';
  btn.textContent = '⋮';
  $('np').style.position = 'relative';
  $('np').appendChild(btn);

  var shade = document.createElement('div');
  shade.id = 'songShade';
  shade.innerHTML = '<div id="songSheet"></div>';
  document.body.appendChild(shade);

  var song;

  function close() { shade.style.display = 'none'; }

  function show(title, items) {
    var sheet = $('songSheet');
    sheet.innerHTML = '<b>' + escapeHtml(title) + '</b>';
    items.forEach(function (item) {
      var b = document.createElement('button');
      b.textContent = item[0];
      b.onclick = item[1];
      sheet.appendChild(b);
    });
    shade.style.display = 'flex';
  }

  function fileName() {
    var type = song.blob.type;
    var ext = type.indexOf('mp4') >= 0 ? 'm4a' : type.indexOf('ogg') >= 0 ? 'ogg' : type.indexOf('wav') >= 0 ? 'wav' : 'mp3';
    return song.title.replace(/\.(mp3|m4a|ogg|wav)$/i, '') + '.' + ext;
  }

  function save() {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(song.blob);
    a.download = fileName();
    a.click();
    close();
  }

  function share() {
    var file = new File([song.blob], fileName(), { type: song.blob.type || 'audio/mpeg' });
    if (!navigator.canShare || !navigator.canShare({ files: [file] })) {
      return alert('Sharing is not supported here. Use "Save to phone" instead.');
    }
    navigator.share({ files: [file] }).catch(function (e) {
      if (e.name !== 'AbortError') alert('Could not share. The file may be too large.');
    });
    close();
  }

  function addTo(p) {
    p.items = p.items || [];
    if (p.items.indexOf(song.id) < 0) p.items.push(song.id);
    dbPut('playlists', p);
    close();
    alert('Added to ' + p.name);
  }

  function choosePlaylist() {
    var items = playlists.map(function (p) {
      return ['📋 ' + p.name, function () { addTo(p); }];
    });
    items.push(['＋ New playlist', function () {
      var name = (prompt('Playlist name:') || '').trim();
      if (!name) return;
      dbAdd('playlists', { name: name, items: [song.id] }, function () {
        loadPlaylists();
        close();
      });
    }]);
    show('Add to playlist', items);
  }
  
    function edit() {
    var title = prompt('Title:', song.title);
    if (title === null) return;
    var artist = prompt('Artist:', song.artist || '');
    if (artist === null) return;
    song.title = title.trim() || song.title;
    song.artist = artist.trim() || 'Unknown Artist';
    dbPut('files', song);
    render();
    $('audioPlayer').dispatchEvent(new Event('loadedmetadata'));
    close();
  }

  btn.onclick = function () {
    song = getCurrentFile();
    if (!song) return alert('Play a song first.');
    show(song.title, [
      ['➕ Add to playlist', choosePlaylist],
      [song.fav ? '💔 Remove from favourites' : '❤️ Add to favourites', function () {
        toggleFavourite(song.id);
        close();
      }],
      ['🔔 Set as ringtone', function () {
        alert('The file will download. Then open your phone Settings, go to Sounds, choose Ringtone and pick it.');
        save();
      }],
      ['📂 Open with', function () {
        show('Open with', [['📤 Another app', share], ['💾 Save to phone', save]]);
      }],
      ['✏️ Edit', edit],
      ['🗑️ Delete', function () {
        if (!confirm('Delete "' + song.title + '"?')) return;
        deleteMedia(song.id);
        close();
        $('nowScreen').style.display = 'none';
      }]
    ]);
  };

  shade.addEventListener('click', function (e) { if (e.target === shade) close(); });
});

/* Jump buttons beside play */
window.addEventListener('load', function () {
  var style = document.createElement('style');
  style.textContent =
    '#np #npPanel .npKeys button{width:38px;min-width:0;height:48px;padding:0}' +
    '#np #npPanel #npPlay{width:60px;height:60px}' +
    '#np .npJump{display:flex;align-items:center;justify-content:center;position:relative;user-select:none}' +
    '.npJump svg{position:absolute;width:34px;height:34px}' +
    '.npJump span{font-size:10px;font-weight:bold;margin-top:3px}';
  document.head.appendChild(style);

  var svg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7M3 3v5h5"/></svg>';

  function draw() {
    document.querySelectorAll('.npJump span').forEach(function (s) { s.textContent = seekTime; });
  }

  function make(direction) {
    var b = document.createElement('button');
    var timer, held = false;
    b.className = 'npJump';
    b.innerHTML = svg + '<span></span>';
    if (direction > 0) b.firstChild.style.transform = 'scaleX(-1)';

    b.addEventListener('pointerdown', function () {
      held = false;
      timer = setTimeout(function () {
        var options = [5, 10, 15, 30];
        held = true;
        change('seekTime', options[(options.indexOf(seekTime) + 1) % options.length]);
        draw();
      }, 500);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (name) {
      b.addEventListener(name, function () { clearTimeout(timer); });
    });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { if (!held) seekBy(direction * seekTime); });
    return b;
  }

  $('npPlay').before(make(-1));
  $('npPlay').after(make(1));
  draw();
});

/* Video controls matching the audio page */
window.addEventListener('load', function () {
  if (!$('vpPlay')) return;

  function icon(path) {
    return 'url("data:image/svg+xml,' + encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' " +
      "stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='" + path + "'/></svg>") + '")';
  }

  var row = $('vpPlay').parentNode;
  function add(id) {
    var b = document.createElement('button');
    b.id = id;
    return b;
  }
  var shuffle = add('vpShuffle'), repeat = add('vpRepeat');
  row.prepend(shuffle);
  row.append(repeat);

  var P = 'body #vp #vpUI #vpBottom';
  var css =
    P + '{left:10px;right:10px;bottom:14px;display:grid;grid-template-columns:auto 1fr auto;gap:10px 8px;align-items:center;padding:14px 10px;border-radius:14px;background:rgba(23,23,23,.92)}' +
    P + '>div:nth-of-type(1){display:contents}' +
    P + ' #vpNow{grid-area:1/1;font-size:11px}' + P + ' #vpSeek{grid-area:1/2;width:100%;min-width:0;margin:0;accent-color:#fff}' +
    P + ' #vpEnd{grid-area:1/3;font-size:11px}' +
    P + '>div:nth-of-type(2){grid-area:2/1/3/4;margin:0;justify-content:space-between}' +
    P + '>div:nth-of-type(3){grid-area:3/1/4/4;margin:0}' +
    P + '>div:nth-of-type(3){grid-area:3/1/4/4;margin:0}' +
    P + ' #vpShuffle,' + P + ' #vpPrev,' + P + ' #vpRew,' + P + ' #vpFf,' + P + ' #vpNext,' + P + ' #vpRepeat{width:38px;height:48px;font-size:0;background:none;border:0;box-shadow:none;position:relative}' +
    P + ' #vpPlay{width:60px;height:60px}' +
    '#vpShuffle::before,#vpRepeat::before{content:"";width:22px;height:22px;background:#fff}' +
    '#vpShuffle::before{-webkit-mask:' + icon('M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5') + ' center/contain no-repeat}' +
    '#vpRepeat::before{-webkit-mask:' + icon('M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3') + ' center/contain no-repeat}' +
    '#vpShuffle.on::before,#vpRepeat.on::before{background:var(--green)}' +
    P + ' #vpRew::before,' + P + ' #vpFf::before{--i:' + icon('M3 12a9 9 0 1 0 3-6.7M3 3v5h5') + ';width:34px;height:34px}' +
    P + ' #vpFf::before{transform:scaleX(-1)}' +
    '#vpRew::after,#vpFf::after{content:attr(data-s);position:absolute;left:0;right:0;top:19px;font-size:10px;font-weight:bold}' +
    '#vpRepeat.one::after{content:"1";position:absolute;bottom:2px;font-size:11px;color:var(--green)}';

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function draw() {
    $('vpRew').dataset.s = $('vpFf').dataset.s = seekTime;
    shuffle.classList.toggle('on', isShuffle);
    repeat.classList.toggle('on', repeatMode > 0);
    repeat.classList.toggle('one', repeatMode === 2);
  }

  shuffle.addEventListener('click', function () { $('shuffleBtn').click(); draw(); });
  repeat.addEventListener('click', function () { cycleRepeat(); draw(); });
  $('videoPlayer').addEventListener('play', draw);
  draw();
});

/* Modern playing queue */
window.addEventListener('load', function () {
  var thumbs = {}, jobs = Promise.resolve();

  var style = document.createElement('style');
  style.textContent =
    '#nowScreen #npTop{grid-template-columns:44px 44px 1fr 88px}#npLight{justify-self:end}' +
    '.qShade{position:fixed;inset:0;z-index:1860;display:flex;align-items:flex-end;background:rgba(0,0,0,.55);color:#fff;text-align:left}' +
    '.qSheet{width:100%;max-height:72%;overflow:auto;padding:10px 12px 24px;box-sizing:border-box;border-radius:28px 28px 0 0;background:rgba(20,22,26,.97);animation:qUp .25s ease}' +
    '@keyframes qUp{from{transform:translateY(100%)}}' +
    '.qGrip{width:42px;height:5px;margin:0 auto 12px;border-radius:5px;background:#555}' +
    '.qRow{display:flex;align-items:center;gap:12px;padding:8px;border-radius:14px;margin-top:4px}' +
    '.qRow.on{background:rgba(255,255,255,.09)}.qRow.drag{background:#33373d;box-shadow:0 8px 20px #000}' +
    '.qRow img{width:76px;height:50px;flex-shrink:0;object-fit:cover;border-radius:10px;background:#222}' +
    '.qText{flex:1;min-width:0;font-size:14px}.qText div{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.qText small{opacity:.6}' +
    '.qRow.on .qText{color:var(--green);font-weight:bold}' +
    '.qHandle{flex-shrink:0;width:40px;height:48px;display:flex;align-items:center;justify-content:center;font-size:24px;opacity:.6;touch-action:none;user-select:none}';
  document.head.appendChild(style);

  function frame(file) {
    return new Promise(function (done) {
      var v = document.createElement('video'), url = URL.createObjectURL(file.blob);
      function finish(data) { clearTimeout(wait); URL.revokeObjectURL(url); v.removeAttribute('src'); done(data); }
      var wait = setTimeout(function () { finish('logo.jpg'); }, 4000);
      v.muted = true;
      v.preload = 'auto';
      v.onloadeddata = function () { v.currentTime = Math.min(1, v.duration / 2 || 0); };
      v.onseeked = function () {
        var c = document.createElement('canvas');
        c.width = 160;
        c.height = 106;
        var k = Math.max(160 / v.videoWidth, 106 / v.videoHeight);
        var w = v.videoWidth * k, h = v.videoHeight * k;
        c.getContext('2d').drawImage(v, (160 - w) / 2, (106 - h) / 2, w, h);
        finish(c.toDataURL('image/jpeg', 0.7));
      };
      v.onerror = function () { finish('logo.jpg'); };
      v.src = url;
    });
  }

  function thumb(file, img) {
    img.src = thumbs[file.id] || file.cover || 'logo.jpg';
    if (file.type !== 'video' || thumbs[file.id]) return;
    jobs = jobs.then(function () { return frame(file); }).then(function (data) {
      img.src = thumbs[file.id] = data;
    });
  }

  function show(host) {
    var list = currentList.slice(), current = getCurrentFile();
    var shade = document.createElement('div'), sheet = document.createElement('div');
    shade.className = 'qShade';
    sheet.className = 'qSheet';
    sheet.innerHTML = '<div class="qGrip"></div><b>Playing queue • ' + list.length + '</b>';

    function saveOrder() {
      var rows = Array.from(sheet.querySelectorAll('.qRow'));
      var next = rows.map(function (r) { return r.file; });
      var before = String(list.map(function (f) { return f.id; }));
      var saved = playlists.find(function (p) { return String(p.items) === before; });
      list = currentList = next;
      currentIndex = next.findIndex(function (f) { return current && f.id === current.id; });
      if (saved) {
        saved.items = next.map(function (f) { return f.id; });
        dbPut('playlists', saved);
      }
    }

    list.forEach(function (file) {
      var on = current && file.id === current.id;
      var row = document.createElement('div');
      row.className = on ? 'qRow on' : 'qRow';
      row.file = file;
      row.innerHTML = '<img alt=""><div class="qText"><div>' + escapeHtml(file.title) + '</div><small>' +
        (on ? '▮▮▮ Now playing' : escapeHtml(file.artist || file.type)) + '</small></div><div class="qHandle">≡</div>';
      thumb(file, row.querySelector('img'));

      row.addEventListener('click', function (e) {
        if (e.target.closest('.qHandle')) return;
        shade.remove();
        playAt(list.indexOf(file), list);
      });

      var handle = row.querySelector('.qHandle');
      handle.addEventListener('pointerdown', function (e) {
        handle.setPointerCapture(e.pointerId);
        row.classList.add('drag');
      });
      handle.addEventListener('pointermove', function (e) {
        if (!row.classList.contains('drag')) return;
        var prev = row.previousElementSibling, next = row.nextElementSibling;
        if (prev && prev.file && e.clientY < prev.getBoundingClientRect().bottom - 20) sheet.insertBefore(prev, row.nextSibling);
        else if (next && e.clientY > next.getBoundingClientRect().top + 20) sheet.insertBefore(next, row);
        handle.setPointerCapture(e.pointerId);
      });
      ['pointerup', 'pointercancel'].forEach(function (name) {
        handle.addEventListener(name, function () {
          row.classList.remove('drag');
          saveOrder();
        });
      });
      sheet.appendChild(row);
    });

    shade.addEventListener('click', function (e) { if (e.target === shade) shade.remove(); });
    shade.appendChild(sheet);
    host.appendChild(shade);
  }

  [['npBack', 'nowScreen'], ['vpBack', 'vp']].forEach(function (pair) {
    var back = $(pair[0]);
    if (!back) return;
    var b = document.createElement('button');
    b.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h12M3 12h12M3 18h7M16 14l5 3.5-5 3.5z"/></svg>';
    b.style.cssText = 'background:none;border:0;padding:8px;flex-shrink:0';
    b.addEventListener('click', function () { show($(pair[1])); });
    back.after(b);
  });
});

/* Video side panel: CC, speed, cast, mute, lock */
window.addEventListener('load', function () {
  var vp = $('vp'), video = $('videoPlayer');
  if (!vp) return;
  var picking = false;

  var style = document.createElement('style');
  style.textContent =
    '#vp #vpUI #vpSide{left:auto;right:10px;top:84px;display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:26px;background:rgba(0,0,0,.25);border:1px solid #000}' +
    '#vp #vpUI #vpSide button{width:44px;height:44px;padding:0;font-size:13px;font-weight:bold;background:none;border:0;box-shadow:none}' +
    '#vp #vpUI #vpSide button.on{color:var(--green)}' +
    '#vpPop{position:absolute;right:74px;top:84px;z-index:8;display:none;min-width:160px;max-height:60%;overflow:auto;padding:6px;border-radius:16px;background:rgba(0,0,0,.8);border:1px solid #000}' +
    '#vpPop button{display:block;width:100%;text-align:left;padding:12px;background:none;border:0;color:#fff;font-size:14px}' +
    '#vpLock{position:absolute;inset:0;z-index:12;display:none;touch-action:none}' +
    '#vpUnlock{position:absolute;right:16px;top:45%;width:56px;height:56px;border-radius:50%;font-size:24px;background:rgba(0,0,0,.4);border:1px solid #000}' +
    '@media(orientation:landscape){#vp #vpUI #vpSide{flex-direction:row;top:64px}#vpPop{right:10px;top:128px}}';
  document.head.appendChild(style);

  function el(tag, id, html) {
    var e = document.createElement(tag);
    e.id = id;
    e.innerHTML = html || '';
    return e;
  }

  var side = el('div', 'vpSide',
    '<button id="vpCc">CC</button><button id="vpSpeed">1x</button><button id="vpCast">📡</button>' +
    '<button id="vpMute">🔊</button><button id="vpLockBtn">🔒</button>');
  var pop = el('div', 'vpPop');
  var lock = el('div', 'vpLock', '<button id="vpUnlock">🔓</button>');
  var picker = el('input', 'vpSubFile');
  picker.type = 'file';
  picker.accept = '.srt,.vtt';
  picker.hidden = true;
  $('vpUI').appendChild(side);
  vp.append(pop, lock, picker);

  function closePop() { pop.style.display = 'none'; pop.dataset.name = ''; }

  function menu(name, items) {
    if (pop.dataset.name === name) return closePop();
    pop.dataset.name = name;
    pop.innerHTML = '';
    items.forEach(function (item) {
      var b = document.createElement('button');
      b.textContent = item[0];
      b.onclick = function () { closePop(); item[1](); };
      pop.appendChild(b);
    });
    pop.style.display = 'block';
  }

  /* subtitles */
  function addSubs(text) {
    video.querySelectorAll('track').forEach(function (t) { t.track.mode = 'disabled'; t.remove(); });
    $('vpCc').className = '';
    if (!text) return;
    var vtt = text.indexOf('WEBVTT') >= 0 ? text : 'WEBVTT\n\n' + text.replace(/(\d\d:\d\d:\d\d),(\d{3})/g, '$1.$2');
    var track = document.createElement('track');
    track.kind = 'subtitles';
    track.src = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt' }));
    video.appendChild(track);
    track.track.mode = 'showing';
    $('vpCc').className = 'on';
  }

  $('vpCc').onclick = function () {
    var track = video.querySelector('track');
    var items = [['Load subtitle file', function () { picking = true; picker.click(); }]];
    if (track) items.unshift([track.track.mode === 'showing' ? 'Turn off' : 'Turn on', function () {
      var on = track.track.mode !== 'showing';
      track.track.mode = on ? 'showing' : 'hidden';
      $('vpCc').className = on ? 'on' : '';
    }]);
    menu('cc', items);
  };

  picker.onchange = async function () {
    var file = getCurrentFile(), sub = picker.files[0];
    if (!file || !sub) return;
    file.subs = await sub.text();
    dbPut('files', file);
    addSubs(file.subs);
    picker.value = '';
  };

  /* keep the video page open while choosing a subtitle file */
  window.addEventListener('fullscreenchange', function (e) {
    if (picking && !document.fullscreenElement) {
      e.stopPropagation();
      document.body.classList.remove('video-fullscreen');
    }
  }, true);
  window.addEventListener('focus', function () { setTimeout(function () { picking = false; }, 1000); });

  video.addEventListener('loadstart', function () {
    var file = getCurrentFile();
    addSubs(file && file.subs);
    closePop();
  });

  /* speed */
  $('vpSpeed').onclick = function () {
    menu('speed', [0.5, 0.75, 1, 1.25, 1.5, 2].map(function (v) {
      return [v + 'x' + (v === Number(settings.speed || 1) ? '  ✓' : ''), function () {
        saveAppSetting('speed', v);
        video.playbackRate = v;
        $('vpSpeed').textContent = v + 'x';
      }];
    }));
  };
  video.addEventListener('play', function () { $('vpSpeed').textContent = video.playbackRate + 'x'; });

  /* cast */
  $('vpCast').onclick = function () {
    menu('cast', [
      ['Find a TV or device', function () {
        if (!video.remote) return alert('This browser cannot cast. Use Screen mirroring.');
        video.remote.prompt().catch(function () {
          alert('No device found, or this file cannot be cast. Use Screen mirroring.');
        });
      }],
      ['Screen mirroring', function () {
        alert('Swipe down your phone’s quick settings and tap Screencast or Cast.');
      }]
    ]);
  };

  /* mute */
  $('vpMute').onclick = function () { video.muted = !video.muted; };
  video.addEventListener('volumechange', function () { $('vpMute').textContent = video.muted ? '🔇' : '🔊'; });

  /* lock */
  var hideTimer;
  function peek() {
    $('vpUnlock').style.display = 'block';
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { $('vpUnlock').style.display = 'none'; }, 2500);
  }
  function unlock() {
    lock.style.display = 'none';
    $('vpUI').style.visibility = '';
  }
  $('vpLockBtn').onclick = function () {
    closePop();
    $('vpUI').style.visibility = 'hidden';
    lock.style.display = 'block';
    peek();
  };
  lock.addEventListener('pointerdown', peek);
  $('vpUnlock').onclick = function (e) { e.stopPropagation(); unlock(); };
  window.addEventListener('popstate', function () { unlock(); closePop(); });
  $('vpTouch').addEventListener('pointerdown', closePop);
});

/* Video settings: equaliser, auto PiP, background play */
window.addEventListener('load', function () {
  var vp = $('vp'), video = $('videoPlayer'), side = $('vpSide');
  if (!side) return;

  function svg(path) {
    return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
  }

  var style = document.createElement('style');
  style.textContent =
    '#vp #vpUI #vpSide #vpGear,#vpMenu button{color:#fff;background:radial-gradient(circle,rgba(0,0,0,.6) 45%,rgba(18,179,71,.15));box-shadow:inset 0 0 14px var(--green),0 0 10px rgba(18,179,71,.45);border:0}' +
    '#vp #vpUI #vpSide #vpGear{display:flex;align-items:center;justify-content:center;border-radius:50%}' +
    '#vpMenu{position:absolute;right:86px;top:84px;z-index:9;display:none;gap:12px;padding:14px;border-radius:24px;background:rgba(0,0,0,.45);border:1px solid #000}' +
    '#vpMenu button{width:76px;height:84px;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:10px;opacity:.75}' +
    '#vpMenu button.on{opacity:1;color:var(--green)}' +
    '@media(orientation:landscape){#vpMenu{right:10px;top:150px}}';
  document.head.appendChild(style);

  var gear = document.createElement('button');
  gear.id = 'vpGear';
  gear.innerHTML = svg('M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4');
  side.prepend(gear);

  var menu = document.createElement('div');
  menu.id = 'vpMenu';
  menu.innerHTML =
    '<button id="mEq">' + svg('M5 3v18M12 3v18M19 3v18M3 15h4M10 7h4M17 12h4') + 'Equaliser</button>' +
    '<button id="mPip">' + svg('M3 5h18v14H3zM12 12h7v5h-7z') + 'Auto PiP</button>' +
    '<button id="mBg">' + svg('M4 14v-2a8 8 0 0 1 16 0v2M4 14h4v6H4zM16 14h4v6h-4z') + 'Background</button>';
  vp.appendChild(menu);

  function close() { menu.style.display = 'none'; }
  function draw() {
    $('mPip').className = settings.autoPip ? 'on' : '';
    $('mBg').className = settings.background ? 'on' : '';
    video.autoPictureInPicture = !!settings.autoPip;
  }

  gear.onclick = function () {
    draw();
    menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
  };
  $('vpTouch').addEventListener('pointerdown', close);
  side.addEventListener('click', function (e) { if (!e.target.closest('#vpGear')) close(); });

  /* equaliser, shown inside the video page */
  var eq = $('eqPage');
  function hideEq() {
    if (!eq || eq.parentNode !== vp) return;
    eq.style.display = 'none';
    document.body.appendChild(eq);
  }
  $('mEq').onclick = function () {
    var opener = Array.from(document.querySelectorAll('#settingsTab button')).find(function (b) {
      return b.textContent.indexOf('Equaliser') >= 0;
    });
    if (!eq || !opener) return alert('The equaliser code is missing.');
    close();
    var push = history.pushState;
    history.pushState = function () {};
    opener.click();
    history.pushState = push;
    eq.style.zIndex = 1900;
    vp.appendChild(eq);
  };
  if (eq) eq.addEventListener('click', function (e) {
    if (eq.parentNode === vp && e.target.id === 'eqBack') {
      e.stopPropagation();
      hideEq();
    }
  }, true);

  /* picture in picture */
  $('mPip').onclick = function () {
    saveAppSetting('autoPip', !settings.autoPip);
    draw();
    if (!settings.autoPip) return;
    if (!video.requestPictureInPicture) return alert('This browser does not support PiP from the app.');
    video.requestPictureInPicture().catch(function () { alert('PiP could not start on this phone.'); });
  };

  /* background play */
  $('mBg').onclick = function () {
    saveAppSetting('background', !settings.background);
    draw();
  };
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden || video.paused || document.pictureInPictureElement) return;
    if (!settings.background) return video.pause();
    setTimeout(function () { video.play().catch(function () {}); }, 300);
  });

  window.addEventListener('popstate', function () { hideEq(); close(); });
  draw();
});

/* Mini equaliser popup */
window.addEventListener('load', function () {
  var eq = $('eqPage');
  if (!eq) return;

  var style = document.createElement('style');
  style.textContent =
    '#eqPage.mini{top:auto;left:8px;right:8px;bottom:8px;max-height:58%;padding:10px;text-align:center;border-radius:26px;border:1px solid #000;box-shadow:0 0 24px rgba(18,179,71,.5)}' +
    '#eqPage.mini h3{display:inline-block;margin:6px 0 10px 12px;font-size:14px;letter-spacing:2px}' +
    '#eqPage.mini #eqBack{float:right}' +
    '#eqPage.mini .eqRow{margin-bottom:10px;padding:8px 4px}' +
    '#eqPage.mini .eqS div{height:110px}#eqPage.mini .eqS input{width:100px}' +
    '#eqPage.mini .eqKey{padding:9px 0;font-size:12px}' +
    '#eqPage.mini .knob{width:72px;height:72px;margin:6px auto}#eqPage.mini .cap:after{height:14px;top:4px}';
  document.head.appendChild(style);

  function isMini() { return eq.classList.contains('mini') && eq.style.display !== 'none'; }

  function close() {
    eq.classList.remove('mini');
    eq.style.display = 'none';
    document.body.appendChild(eq);
  }

  function open(host) {
    var opener = Array.from(document.querySelectorAll('#settingsTab button')).find(function (b) {
      return b.textContent.indexOf('Equaliser') >= 0;
    });
    if (!opener) return;
    var push = history.pushState;
    history.pushState = function () {};
    opener.click();
    history.pushState = push;
    eq.classList.add('mini');
    eq.style.zIndex = 1900;
    eq.scrollTop = 0;
    host.appendChild(eq);
    if ($('vpMenu')) $('vpMenu').style.display = 'none';
  }

  window.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    var fromPlayer = b && (b.id === 'mEq' ||
      (b.closest('#np') && b.innerHTML.indexOf('M5 3v18') >= 0));

    if (fromPlayer) {
      e.stopPropagation();
      open(b.id === 'mEq' ? $('vp') : $('nowScreen'));
    } else if (isMini() && (e.target.id === 'eqBack' || !eq.contains(e.target))) {
      e.stopPropagation();
      close();
    }
  }, true);

  window.addEventListener('popstate', function () {
    if (eq.classList.contains('mini')) close();
  });
});

/* Firebase login */
window.addEventListener('load', async function () {
  var drawer = $('drawer');
  if (!drawer) return;

  var config = {
    apiKey:"AIzaSyAniFpfwSIFDJjwna9jkXwtfUdbPJTmM5E",
    authDomain: "dyna-play.firebaseapp.com",
    projectId:"dyna-play",
    appId:"1:909273134556:web:4558721c44613232f1cb19",
  };

  var style = document.createElement('style');
  style.textContent =
    '#drawer{display:flex;flex-direction:column}#drawer>*{flex-shrink:0}' +
    '#drawer #profileBtn{margin-top:auto;width:auto;align-self:flex-start;border:1px solid var(--green);border-radius:30px;padding:12px 18px}' +
    '#authShade{position:fixed;inset:0;z-index:2100;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.75)}' +
    '#authBox{width:100%;max-width:340px;padding:22px;border-radius:24px;background:#10261a;color:#fff;text-align:center;border:1px solid var(--green)}' +
    '#authBox input,#authBox button{width:100%;box-sizing:border-box;margin-top:12px;padding:14px;border-radius:14px;border:0;font-size:16px;background:none;color:#ccc}' +
    '#authBox input{background:#fff;color:#111}#authBox #authLogin{background:var(--green);color:#fff}';
  document.head.appendChild(style);

  var btn = document.createElement('button');
  btn.id = 'profileBtn';
  btn.textContent = '👤 Profile';
  drawer.appendChild(btn);

  var shade = document.createElement('div');
  shade.id = 'authShade';
  shade.innerHTML = '<div id="authBox"><h3 id="authTitle">Dyna Play account</h3>' +
    '<div id="authForm"><input id="authName" placeholder="Username (for sign up)">' +
    '<input id="authMail" type="email" placeholder="Email">' +
    '<input id="authPass" type="password" placeholder="Password (6+ characters)">' +
    '<button id="authLogin">Log in</button><button id="authSign">Create account</button>' +
    '<button id="authForgot">Forgot password?</button></div>' +
    '<button id="authOut">Log out</button><button id="authClose">Close</button></div>';
  document.body.appendChild(shade);

  btn.onclick = function () {
    document.body.classList.remove('menu-open');
    shade.style.display = 'flex';
  };
  $('authClose').onclick = function () { shade.style.display = 'none'; };
  $('authOut').style.display = 'none';

  try {
    var base = 'https://www.gstatic.com/firebasejs/13.2.0/';
    var core = await import(base + 'firebase-app.js');
    var fb = await import(base + 'firebase-auth.js');
    var auth = fb.getAuth(core.initializeApp(config));

    function show(user) {
      var name = user && (user.displayName || user.email);
      btn.textContent = '👤 ' + (name || 'Profile');
      $('authTitle').textContent = user ? 'Hi, ' + name : 'Dyna Play account';
      $('authForm').style.display = user ? 'none' : '';
      $('authOut').style.display = user ? '' : 'none';
    }
    fb.onAuthStateChanged(auth, show);

    async function run(task) {
      try {
        await task($('authMail').value.trim(), $('authPass').value);
      } catch (e) {
        alert('Failed: ' + (e.code || e.message));
      }
    }

    $('authLogin').onclick = function () {
      run(async function (mail, pass) {
        await fb.signInWithEmailAndPassword(auth, mail, pass);
        $('authPass').value = '';
      });
    };
    $('authSign').onclick = function () {
      run(async function (mail, pass) {
        var result = await fb.createUserWithEmailAndPassword(auth, mail, pass);
        await fb.updateProfile(result.user, { displayName: $('authName').value.trim() });
        $('authPass').value = '';
        show(result.user);
      });
    };
    $('authForgot').onclick = function () {
      run(async function (mail) {
        await fb.sendPasswordResetEmail(auth, mail);
        alert('If that account exists, check your email for a reset link.');
      });
    };
    $('authOut').onclick = function () { fb.signOut(auth); };
  } catch (e) {
    btn.textContent = '👤 Profile (offline)';
  }
});