/* DYNA PLAY - library page, bottom bar, mini player (load after dyna-design.js) */
window.addEventListener('load', function () {
  var tab = 'liked', urls = [];
  var TABS = { liked: 'Liked Songs', videos: 'Saved Videos', history: 'History', downloads: 'Downloads' };

  var style = document.createElement('style');
  style.textContent = [
    '#lib2 h1{margin:8px 0 0;font-size:36px;border-bottom:3px solid #27d36f;display:inline-block}#lib2 p{margin:6px 0;opacity:.65}',
    '.lTabs{display:flex;gap:6px;overflow-x:auto;margin:12px 0}.lTabs button{flex-shrink:0;border:0;border-radius:20px;padding:10px 14px;background:none;color:inherit;font-size:15px}',
    '.lTabs button.on{color:#35e57c;background:rgba(39,211,111,.14);box-shadow:0 3px 0 #27d36f}',
    '.lRow{display:flex;align-items:center;gap:12px;padding:8px;border-radius:14px;border-bottom:1px solid rgba(128,128,128,.15)}',
    '.lRow.on{background:rgba(39,211,111,.18);box-shadow:inset 3px 0 #27d36f}',
    '.lRow img,.lRow video{width:64px;height:64px;border-radius:12px;object-fit:cover;flex-shrink:0;background:#111;pointer-events:none}',
    '.lRow div{flex:1;min-width:0;overflow:hidden;white-space:nowrap}.lRow b{display:block;overflow:hidden;text-overflow:ellipsis}.lRow small{opacity:.6}',
    '.lRow button,#mini button{background:none;border:0;color:inherit;font-size:22px;padding:8px}.heart{color:#27d36f!important}',
    '.lCards{display:flex;gap:10px;overflow-x:auto}.lCards button{flex:0 0 130px;height:130px;text-align:left;padding:12px;border-radius:16px;color:#fff;border:1px solid #1f7a46;background:linear-gradient(160deg,#12703a,#04140a)}',
    '#lAll{width:100%;margin-top:18px;padding:14px;border-radius:30px;border:1px solid #27d36f;background:none;color:inherit}',
    '#mini{position:fixed;left:8px;right:8px;bottom:96px;z-index:900;display:none;align-items:center;gap:8px;padding:8px;border-radius:20px;color:#fff;background:#0c1a11;border:1px solid #27d36f;box-shadow:0 0 18px rgba(39,211,111,.45)}',
    '#mini img{width:50px;height:50px;border-radius:12px;object-fit:cover}#mini div{flex:1;min-width:0;white-space:nowrap;overflow:hidden;font-size:13px}',
    '#mini i{display:block;height:3px;margin-top:6px;background:#27d36f;width:0}#mini #miPlay{width:46px;height:46px;border-radius:50%;background:#1fbd68;font-size:18px}',
    'body{padding-bottom:180px!important}#searchTabBtn,#settingsTabBtn{display:none!important}',
    '#hSearch{background:none;border:0;color:inherit;font-size:22px;margin-left:auto;padding:8px}'
  ].join('');
  document.head.appendChild(style);

  var libTab = $('libraryTab');
  var page = document.createElement('div');
  page.id = 'lib2';
  libTab.prepend(page);
  var oldParts = Array.from(libTab.children).filter(function (c) { return c !== page; });

  function view(mine) {
    page.style.display = mine ? '' : 'none';
    oldParts.forEach(function (c) { c.hidden = mine; });
  }

  function songRow(f) {
    var now = getCurrentFile(), media;
    if (f.type === 'video') {
      var url = URL.createObjectURL(f.blob);
      urls.push(url);
      media = '<video muted playsinline preload="metadata" src="' + url + '#t=1"></video>';
    } else {
      media = '<img alt="" src="' + escapeHtml(f.cover || 'logo.jpg') + '">';
    }
    return '<div class="lRow' + (now && now.id === f.id ? ' on' : '') + '" data-id="' + f.id + '">' + media +
      '<div><b>' + escapeHtml(f.title) + '</b><small>' + escapeHtml(f.artist || '') + '</small></div>' +
      '<button class="heart">' + (f.fav ? '♥' : '♡') + '</button></div>';
  }

  function items() {
    if (tab === 'liked') return allFiles.filter(function (f) { return f.fav && f.type === 'music'; });
    if (tab === 'videos') return allFiles.filter(function (f) { return f.type === 'video'; });
    if (tab === 'downloads') return allFiles.filter(function (f) { return f.artist === 'Downloads' || f.artist === 'Converted'; });
    return (settings.history || []).map(function (id) {
      return allFiles.find(function (f) { return f.id === id; });
    }).filter(Boolean);
  }

  function draw() {
    urls.forEach(URL.revokeObjectURL);
    urls = [];
    var list = items();
    page.innerHTML = '<h1>Library</h1><p>Your music, videos and more</p><div class="lTabs">' +
      Object.keys(TABS).map(function (k) {
        return '<button data-tab="' + k + '" class="' + (k === tab ? 'on' : '') + '">' + TABS[k] + '</button>';
      }).join('') + '</div><h3>' + TABS[tab] + ' (' + list.length + ')</h3>' +
      (list.map(songRow).join('') || '<p>Nothing here yet.</p>') +
      '<h3>My playlists</h3><div class="lCards">' +
      (playlists.map(function (p) {
        return '<button data-pl="' + p.id + '"><b>' + escapeHtml(p.name) + '</b><br><small>' + playlistItems(p).length + ' tracks</small><br><br>▶</button>';
      }).join('') || '<p>No playlists yet.</p>') +
      '</div><button id="lAll">＋ Add files and see everything</button>';
  }

  page.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'), pl = e.target.closest('[data-pl]'), row = e.target.closest('.lRow');
    if (t) { tab = t.dataset.tab; draw(); }
    else if (pl) playAt(0, playlistItems(playlists.find(function (p) { return p.id === Number(pl.dataset.pl); })));
    else if (e.target.id === 'lAll') baseSub('music'), view(false);
    else if (row) {
      var list = items();
      var i = list.findIndex(function (f) { return f.id === Number(row.dataset.id); });
      if (e.target.classList.contains('heart')) toggleFavourite(list[i].id);
      else playAt(i, list);
    }
  });

  var baseSub = showLibSub;
  showLibSub = function (name) { view(false); baseSub(name); };
  $('libraryTabBtn').addEventListener('click', function () { view(true); draw(); });

  /* bottom bar and header */
  var profile = $('libraryTabBtn').cloneNode(false);
  profile.id = 'profileTabBtn';
  profile.classList.remove('active');
  profile.innerHTML = '👤<span>Profile</span>';
  $('libraryTabBtn').parentNode.appendChild(profile);
  profile.onclick = function () { if ($('mUser')) $('mUser').click(); };

  var search = document.createElement('button');
  search.id = 'hSearch';
  search.textContent = '🔍';
  search.onclick = function () { showTab('search'); };
  var header = document.querySelector('.app-header');
  header.lastElementChild.style.marginLeft = '0';
  header.insertBefore(search, header.lastElementChild);

  /* mini player */
  var mini = document.createElement('div');
  mini.id = 'mini';
  mini.innerHTML = '<img id="miArt" alt=""><div><b id="miTitle"></b><br><span id="miArtist"></span><i id="miBar"></i></div>' +
    '<button id="miShuffle">🔀</button><button id="miPlay"></button><button id="miNext">⏭\uFE0E</button><button id="miFav" class="heart"></button>';
  document.body.appendChild(mini);
  var audio = $('audioPlayer');

  function drawMini() {
    var f = getCurrentFile();
    mini.style.display = f && f.type === 'music' ? 'flex' : 'none';
    if (!f) return;
    $('miArt').src = f.cover || 'logo.jpg';
    $('miTitle').textContent = f.title;
    $('miArtist').textContent = f.artist || '';
    $('miPlay').textContent = audio.paused ? '▶\uFE0E' : '⏸\uFE0E';
    $('miShuffle').style.opacity = isShuffle ? 1 : 0.4;
    $('miFav').textContent = f.fav ? '♥' : '♡';
  }

  mini.addEventListener('click', function (e) {
    var id = e.target.id;
    if (id === 'miPlay') togglePlay();
    else if (id === 'miNext') playNext();
    else if (id === 'miShuffle') $('shuffleBtn').click();
    else if (id === 'miFav') toggleFavourite(getCurrentFile().id);
    else $('nowScreen').style.display = 'flex';
    drawMini();
  });
  ['play', 'pause', 'loadedmetadata', 'emptied'].forEach(function (n) { audio.addEventListener(n, drawMini); });
  audio.addEventListener('timeupdate', function () {
    $('miBar').style.width = (audio.currentTime / audio.duration * 100 || 0) + '%';
  });

  /* history and refresh */
  var basePlay = playAt;
  playAt = function (index, list) {
    basePlay(index, list);
    var f = getCurrentFile();
    if (f) {
      var past = (settings.history || []).filter(function (id) { return id !== f.id; });
      saveAppSetting('history', [f.id].concat(past).slice(0, 50));
    }
    draw();
    drawMini();
  };
  var baseRender = render;
  render = function () { baseRender(); draw(); drawMini(); };
  new MutationObserver(draw).observe($('playlistList'), { childList: true });

  view(true);
  draw();
});
