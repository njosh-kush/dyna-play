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