/* DYNA PLAY - home page design (load last) */
window.addEventListener('load', function () {
  var home = $('homeTab'), chip = 'all', query = '', urls = [];

  var style = document.createElement('style');
  style.textContent = [
    '#home2 #dGreet{margin:6px 0 0}#home2 .ask{margin:4px 0 14px;opacity:.65}',
    '#hFind{width:100%;box-sizing:border-box;padding:15px 20px;border-radius:30px;border:1px solid #27d36f;background:rgba(128,128,128,.08);color:inherit;font-size:16px;box-shadow:0 0 14px rgba(39,211,111,.25)}',
    '#hChips{display:flex;gap:8px;overflow-x:auto;margin:14px 0}#hChips button{flex-shrink:0;padding:11px 18px;border-radius:30px;border:1px solid rgba(128,128,128,.35);background:none;color:inherit}',
    '#hChips button.on{background:linear-gradient(#2fd664,#0d8f36);color:#fff;border-color:transparent}',
    '#home2 h3{margin:18px 0 10px;border-bottom:3px solid #27d36f;display:inline-block}',
    '.hSongs{display:flex;gap:12px;overflow-x:auto;padding-bottom:6px}',
    '.hCard{flex:0 0 140px;padding:8px;border-radius:18px;background:rgba(128,128,128,.12);position:relative;white-space:nowrap;overflow:hidden}',
    '.hCard img{width:124px;height:124px;border-radius:14px;object-fit:cover}',
    '.hCard::after{content:"▶\uFE0E";position:absolute;right:12px;top:94px;width:34px;height:34px;border-radius:50%;background:#1fbd68;color:#fff;display:flex;align-items:center;justify-content:center}',
    '.hCard b,.hVid b{display:block;overflow:hidden;text-overflow:ellipsis;font-size:14px}.hCard small,.hVid small{opacity:.6}',
    '.hVid{display:flex;gap:12px;align-items:center;padding:8px;margin-bottom:10px;border-radius:16px;background:rgba(128,128,128,.12)}',
    '.hVid video{width:118px;height:70px;border-radius:12px;object-fit:cover;background:#000;pointer-events:none;flex-shrink:0}',
    '.hVid div{flex:1;min-width:0;white-space:nowrap}.hVid button{background:none;border:0;color:#27d36f;font-size:22px;padding:8px}'
  ].join('');
  document.head.appendChild(style);

  var greet = $('dGreet');
  Array.from(home.children).forEach(function (c) { c.style.display = 'none'; });
  var pills = document.querySelector('.pill');
  if (pills) pills.parentNode.style.display = 'none';

  var page = document.createElement('div');
  page.id = 'home2';
  page.innerHTML = '<p class="ask">What do you want to listen to today?</p>' +
    '<input id="hFind" placeholder="🔍 Search songs, videos, artists…"><div id="hChips"></div><div id="hList"></div>';
  if (greet) page.prepend(greet);
  home.appendChild(page);

  function match(type) {
    return allFiles.filter(function (f) {
      return f.type === type && (f.title + ' ' + (f.artist || '')).toLowerCase().indexOf(query) >= 0;
    }).sort(function (a, b) { return b.id - a.id; }).slice(0, 12);
  }

  function draw() {
    urls.forEach(URL.revokeObjectURL);
    urls = [];
    $('hChips').innerHTML = ['all', 'music', 'videos', 'stream'].map(function (c) {
      return '<button data-chip="' + c + '" class="' + (c === chip ? 'on' : '') + '">' + c[0].toUpperCase() + c.slice(1) + '</button>';
    }).join('');

    var html = '';
    if (chip !== 'videos') {
      html += '<h3>Recent songs</h3><div class="hSongs">' + (match('music').map(function (f) {
        return '<div class="hCard" data-id="' + f.id + '"><img alt="" src="' + escapeHtml(f.cover || 'logo.jpg') + '"><b>' +
          escapeHtml(f.title) + '</b><small>' + escapeHtml(f.artist || '') + '</small></div>';
      }).join('') || '<p>No songs found.</p>') + '</div>';
    }
    if (chip !== 'music') {
      html += '<h3>Recent videos</h3>' + (match('video').map(function (f) {
        var url = URL.createObjectURL(f.blob);
        urls.push(url);
        return '<div class="hVid" data-id="' + f.id + '"><video muted playsinline preload="metadata" src="' + url + '#t=1"></video><div><b>' +
          escapeHtml(f.title) + '</b><small>' + escapeHtml(f.artist || '') + '</small></div><button>' + (f.fav ? '♥' : '♡') + '</button></div>';
      }).join('') || '<p>No videos found.</p>');
    }
    $('hList').innerHTML = html;
  }

  $('hFind').addEventListener('input', function () {
    query = this.value.trim().toLowerCase();
    draw();
  });

  page.addEventListener('click', function (e) {
    var c = e.target.closest('[data-chip]'), item = e.target.closest('[data-id]');
    if (c) {
      if (c.dataset.chip === 'stream') {
        var stream = Array.from(document.querySelectorAll('.pill')).find(function (p) { return /Stream|⬇/.test(p.textContent); });
        if (stream) stream.click();
        return;
      }
      chip = c.dataset.chip;
      draw();
    } else if (item) {
      var id = Number(item.dataset.id);
      if (e.target.tagName === 'BUTTON') return toggleFavourite(id);
      var file = allFiles.find(function (f) { return f.id === id; });
      var list = match(file.type);
      playAt(list.indexOf(file), list);
    }
  });

  /* History and Help in the side menu */
  var drawer = $('drawer'), out = drawer && drawer.querySelector('.mOut');
  if (out) {
    [['🕘', 'History', function () {
      $('libraryTabBtn').click();
      showTab('library');
      var b = document.querySelector('#lib2 [data-tab="history"]');
      if (b) b.click();
    }], ['❓', 'Help & Support', function () {
      alert('Add music or videos from Library → “Add files and see everything”. Use Export Backup in your library to keep a copy.');
    }]].forEach(function (item) {
      var b = document.createElement('button');
      b.className = 'mItem';
      b.innerHTML = '<i>' + item[0] + '</i>' + item[1];
      b.onclick = function () {
        document.body.classList.remove('menu-open');
        item[2]();
      };
      out.before(b);
    });
  }

  var baseRender = render;
  render = function () { baseRender(); draw(); };
  draw();
});
