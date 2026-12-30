/* DYNA PLAY - home polish to match the design (load last) */
window.addEventListener('load', function () {
  function icon(d) {
    return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" ' +
      'stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  }
  var style = document.createElement('style');
  style.textContent = [
    '.app-header .logo{display:flex;align-items:center;gap:10px;font-style:italic;line-height:1.1;margin:0}',
    '.app-header .logo img{width:54px;height:54px;border-radius:14px}',
    '.app-header .logo small{display:block;font-size:10px;letter-spacing:3px;font-style:normal}',
    '.app-header .logo em{display:block;font-size:13px;font-weight:400;color:#14a34a;font-family:cursive}',
    '#menuBtn,#modeBtn,#hSearch{display:none!important}',
    '#hBell,#hAvatar{width:46px;height:46px;border-radius:50%;border:0;flex-shrink:0}',
    '#hBell{margin-left:auto;margin-right:10px;background:rgba(128,128,128,.14);color:inherit}',
    '#hAvatar{background:#0c6b30;color:#fff;font-size:20px;font-weight:bold;border:2px solid #35e57c}',
    '#home2 #dGreet{display:block!important}',
    '#home2 h3{display:block;border:0}#home2 h3::after{content:"";display:block;width:44px;height:3px;background:#1fbd68}',
    '#home2 h3 a{float:right;color:#14a34a;font-size:14px}',
    '.hDur{display:block;font-size:12px;opacity:.6}',
    'body.light{background:#f8fbf9!important}',
    'body.light .hCard,body.light .hVid,body.light #hFind,body.light #hChips button:not(.on){background:#fff!important;box-shadow:0 4px 14px rgba(20,90,50,.12)}',
    'body.light #mini{background:#fff;color:#111}#miShuffle{display:none}',
    /* bottom bar */
    '.bottom-nav{align-items:center}',
    '.bottom-nav .nav-item{display:flex;flex:1;flex-direction:column;align-items:center;background:none!important;color:#888}',
    '.bottom-nav .nav-item.active{color:#14a34a}.bottom-nav .nav-item span{font-size:12px}',
    '.bottom-nav #searchTabBtn{display:flex!important;order:2}',
    '#homeTabBtn{order:1}#navPlay{order:3}#libraryTabBtn{order:4}#profileTabBtn{order:5}',
    '#navPlay{flex:0 0 62px;height:62px;border-radius:50%;border:0;background:#1fbd68;color:#fff;font-size:24px;box-shadow:0 0 18px rgba(31,189,104,.6)}'
  ].join('');
  document.head.appendChild(style);

  var logo = document.querySelector('.app-header .logo');
  if (logo) {
    logo.innerHTML = '<img src="logo.jpg" alt="Menu"><div>Dyna <span>Play</span><small>MUSIC • VIDEO</small><em>Confidence in music</em></div>';
    logo.onclick = function () { $('menuBtn').click(); };
  }

  var bell = document.createElement('button');
  bell.id = 'hBell';
  bell.innerHTML = icon('M6 9a6 6 0 0 1 12 0c0 6 2 7 2 8H4c0-1 2-2 2-8M10 20h4');
  bell.onclick = function () { alert('No new notifications.'); };
  var avatar = document.createElement('button');
  avatar.id = 'hAvatar';
  avatar.onclick = function () { $('profileTabBtn').click(); };
  document.querySelector('.app-header').append(bell, avatar);

  function drawAvatar() {
    avatar.textContent = $('mAvatar') ? $('mAvatar').textContent : 'D';
  }
  if ($('mAvatar')) new MutationObserver(drawAvatar).observe($('mAvatar'), { childList: true });
  drawAvatar();
  if ($('dGreet')) $('dGreet').style.display = '';

  $('homeTabBtn').innerHTML = icon('M3 11l9-8 9 8v10h-6v-6H9v6H3z') + '<span>Home</span>';
  $('searchTabBtn').innerHTML = icon('M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM15 15l6 6') + '<span>Search</span>';
  $('libraryTabBtn').innerHTML = icon('M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z') + '<span>Library</span>';
  $('profileTabBtn').innerHTML = icon('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 16-5 16 0') + '<span>Profile</span>';

  var play = document.createElement('button');
  play.id = 'navPlay';
  play.textContent = '▶\uFE0E';
  play.onclick = function () { togglePlay(); };
  $('homeTabBtn').parentNode.appendChild(play);

  /* See All links and durations */
  var times = {};
  function addTime(el) {
    if (el.querySelector('.hDur')) return;
    var id = Number(el.dataset.id);
    var label = document.createElement('small');
    label.className = 'hDur';
    (el.querySelector('div') || el).appendChild(label);
    if (times[id]) { label.textContent = times[id]; return; }
    var file = allFiles.find(function (f) { return f.id === id; });
    if (!file) return;
    var probe = document.createElement(file.type === 'video' ? 'video' : 'audio');
    var url = URL.createObjectURL(file.blob);
    probe.preload = 'metadata';
    probe.onloadedmetadata = function () {
      times[id] = label.textContent = fmtTime(probe.duration);
      URL.revokeObjectURL(url);
    };
    probe.src = url;
  }

  function decorate() {
    document.querySelectorAll('#hList h3').forEach(function (h) {
      if (h.querySelector('a')) return;
      var chip = h.textContent.indexOf('songs') > 0 ? 'music' : 'videos';
      var link = document.createElement('a');
      link.textContent = 'See All ›';
      link.onclick = function () { document.querySelector('[data-chip="' + chip + '"]').click(); };
      h.appendChild(link);
    });
    document.querySelectorAll('#hList [data-id]').forEach(addTime);
  }
  if ($('hList')) new MutationObserver(decorate).observe($('hList'), { childList: true });
  decorate();
});
