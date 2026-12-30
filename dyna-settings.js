/* DYNA PLAY - settings page design (load last) */
window.addEventListener('load', function () {
  var tab = $('settingsTab');

  function icon(d) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  }

  var style = document.createElement('style');
  style.textContent = [
    '#settingsTab:not(.all)>*:not(#set2){display:none!important}',
    'body.on-settings .app-header{display:none!important}',
    'body.on-settings:not(.light){background:#000!important}',
    '#sTop{display:grid;grid-template-columns:46px 1fr 46px;align-items:center;text-align:center;font-size:24px;font-weight:bold;margin:6px 0 14px}',
    '#sTop button{width:44px;height:44px;border-radius:50%;border:1px solid #1d5a36;background:none;color:inherit;font-size:24px}#sTop img{width:46px;height:46px;border-radius:12px}',
    '.sBox{border:1px solid #1f6b40;border-radius:20px;background:linear-gradient(150deg,rgba(30,120,70,.22),rgba(30,120,70,.05));overflow:hidden}',
    '#sUser{display:flex;align-items:center;gap:12px;padding:14px}',
    '#sFace{width:66px;height:66px;flex-shrink:0;border-radius:50%;border:4px solid #35e57c;box-shadow:0 0 16px #27d36f;background:#0c5c2a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:bold}',
    '#sUser div.t{flex:1;min-width:0;overflow:hidden;white-space:nowrap}#sUser b{display:block;font-size:20px;overflow:hidden;text-overflow:ellipsis}#sUser small{opacity:.65}',
    '#sEdit{border:1px solid #27d36f;border-radius:24px;background:none;color:inherit;padding:10px 14px}',
    '#set2 h4{margin:18px 4px 8px;color:#35b873;font-weight:500;letter-spacing:1px}',
    '.sRow{display:flex;align-items:center;gap:12px;width:100%;padding:12px;border:0;border-bottom:1px solid rgba(128,128,128,.18);background:none;color:inherit;text-align:left;font-size:16px;box-sizing:border-box}',
    '.sRow i{width:46px;height:46px;flex-shrink:0;border-radius:50%;border:1px solid #27d36f;display:flex;align-items:center;justify-content:center;color:#45ee88}',
    '.sRow span{flex:1;min-width:0}.sRow small{display:block;opacity:.6;font-size:13px}.sRow em{font-style:normal;font-size:14px}',
    '.sw{width:52px;height:30px;border-radius:30px;background:#444;position:relative;flex-shrink:0}',
    '.sw::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;transition:.2s}',
    '.sw.on{background:#1fbd68}.sw.on::after{left:25px}',
    '#sOut{width:100%;margin-top:18px;padding:18px;border-radius:20px;border:1px solid #8a2323;background:rgba(160,20,20,.2);color:#ff6b6b;font-size:18px}'
  ].join('');
  document.head.appendChild(style);

  var page = document.createElement('div');
  page.id = 'set2';
  tab.prepend(page);

  var fb = null;
  import('https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js').then(function (m) {
    fb = m;
    fb.onAuthStateChanged(fb.getAuth(), draw);
  }).catch(function () {});

  function currentUser() {
    try { return fb && fb.getAuth().currentUser; } catch (e) { return null; }
  }

  function row(act, path, title, sub, end) {
    return '<button class="sRow" data-act="' + act + '"><i>' + icon(path) + '</i><span>' + title + '<small>' + sub +
      '</small></span>' + (end === undefined ? '<em>›</em>' : end) + '</button>';
  }

  function toggle(on) { return '<div class="sw' + (on ? ' on' : '') + '"></div>'; }

  function draw() {
    var user = currentUser();
    var name = user ? (user.displayName || user.email) : 'Guest';
    var timer = $('npTimer') ? $('npTimer').textContent.replace('⏱ ', '') : '';
    page.innerHTML =
      '<div id="sTop"><button data-act="back">‹</button><div>Settings</div><img src="logo.jpg" alt=""></div>' +
      '<div class="sBox" id="sUser"><div id="sFace">' + escapeHtml(name.charAt(0).toUpperCase()) + '</div><div class="t"><b>' +
      escapeHtml(name) + '</b><small>' + escapeHtml(user ? user.email : 'Not signed in') + '</small></div>' +
      '<button id="sEdit" data-act="edit">' + (user ? '✎ Edit' : 'Sign in') + '</button></div>' +
      '<h4>● PLAYBACK</h4><div class="sBox">' +
      row('sleep', 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z', 'Sleep timer', timer === 'Sleep Timer' ? 'Off. Tap to change' : 'Stops in ' + timer) +
      row('eq', 'M5 3v18M12 3v18M19 3v18M3 15h4M10 7h4M17 12h4', 'Equaliser', 'Sound and boost') +
      '</div><h4>● APPEARANCE</h4><div class="sBox">' +
      row('dark', 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z', 'Dark mode', 'Black and green look', toggle(settings.theme !== 'light')) +
      row('edge', 'M4 4h16v16H4z', 'Edge lights', 'Glow while playing', toggle(settings.edge !== false)) +
      row('thumbs', 'M4 5h16v14H4zM4 16l5-5 5 5 2-2 4 4', 'Thumbnails', 'Show covers in lists', toggle(settings.thumbnails)) +
      '</div><h4>● STORAGE</h4><div class="sBox">' +
      row('cache', 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', 'Clear cache', 'Temporary app files') +
      row('more', 'M4 6h16M4 12h16M4 18h16', 'More settings', 'Rotation, speed, backup and more') +
      row('about', 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 11v6M12 7h0', 'About Dyna Play', 'Version 1.0') +
      '</div>' + (user ? '<button id="sOut" data-act="out">Log out</button>' : '');
  }

  var actions = {
    back: function () { showTab('home'); },
    edit: function () {
      var user = currentUser();
      if (!user) return $('mUser').click();
      var name = (prompt('Your name:', user.displayName || '') || '').trim();
      if (!name) return;
      fb.updateProfile(user, { displayName: name }).then(function () {
        $('profileBtn').textContent = '👤 ' + name;
        draw();
      }).catch(function () { alert('Could not save. Check your internet.'); });
    },
    sleep: function () {
      var value = prompt('Stop after how many minutes? 15, 30, 45, 60 or 90 (0 = off)');
      if (value === null) return;
      if ([0, 15, 30, 45, 60, 90].indexOf(Number(value)) < 0 || value === '') return alert('Choose 0, 15, 30, 45, 60 or 90.');
      $('npTimer').click();
      var option = document.querySelector('#npPop [data-v="' + Number(value) + '"]');
      if (!option) {
        $('npTimer').click();
        option = document.querySelector('#npPop [data-v="' + Number(value) + '"]');
      }
      option.click();
      draw();
    },
    eq: function () {
      var opener = Array.from(tab.querySelectorAll('button')).find(function (b) {
        return b.textContent.indexOf('Equaliser') >= 0 && !b.closest('#set2');
      });
      if (opener) opener.click();
    },
    dark: function () { change('theme', settings.theme === 'light' ? 'dark' : 'light'); draw(); },
    edge: function () { saveAppSetting('edge', settings.edge === false); showEdge(); draw(); },
    thumbs: function () { change('thumbnails', !settings.thumbnails); draw(); },
    cache: function () {
      if (!window.caches) return alert('There is no cache to clear here.');
      caches.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) { return caches.delete(k); }));
      }).then(function () { alert('Cache cleared. Your music and videos are safe.'); });
    },
    more: function () {
      tab.classList.add('all');
      page.style.display = 'none';
    },
    about: function () { alert('Dyna Play 1.0\nConfidence in music'); },
    out: function () { $('authOut').click(); }
  };

  page.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (b) actions[b.dataset.act]();
  });

  var baseShow = showTab;
  showTab = function (name) {
    baseShow(name);
    document.body.classList.toggle('on-settings', name === 'settings');
    if (name === 'settings') {
      tab.classList.remove('all');
      page.style.display = '';
      draw();
    }
  };
  $('profileTabBtn').onclick = function () {
    showTab('settings');
    document.querySelectorAll('.bottom-nav .nav-item').forEach(function (b) {
      b.classList.toggle('active', b.id === 'profileTabBtn');
    });
  };
  ['homeTabBtn', 'libraryTabBtn', 'searchTabBtn'].forEach(function (id) {
    $(id).addEventListener('click', function () {
      $('profileTabBtn').classList.remove('active');
    });
  });
});
