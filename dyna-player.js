/* DYNA PLAYER - FULLSCREEN VIDEO PAGE (load after dyna.js) */
(function () {
  var page, shown = false, wasFull = false, timer, lastTap = 0, start = null;
  var MODES = [['contain', 'Fit'], ['cover', 'Fill'], ['fill', 'Stretch'], ['16:9', '16:9'], ['4:3', '4:3'], ['1:1', '1:1'], ['21:9', '21:9']];
  var q = function (id) { return document.getElementById(id); };

  var css = '#vp{position:fixed;inset:0;background:#000;color:#fff;z-index:10000;display:none;align-items:center;justify-content:center;overflow:hidden;user-select:none}' +
    '#vpTouch{position:absolute;inset:0;touch-action:none}' +
    '#vpUI>div{position:absolute;left:0;right:0;padding:14px 16px;background:rgba(0,0,0,.55)}' +
    '#vpTop{top:0;display:flex;gap:10px;align-items:center}#vpBottom{bottom:0}' +
    '#vpUI.hide{display:none}#vpUI button{background:none;border:0;color:#fff;font-size:22px;padding:8px}' +
    '.vpRow{display:flex;justify-content:space-around;align-items:center}#vpSeek{width:100%}' +
    '#vpToast{position:absolute;top:45%;padding:8px 14px;border-radius:20px;background:rgba(0,0,0,.7);display:none;pointer-events:none}';

  var html = '<div id="vpTouch"></div><div id="vpUI">' +
    '<div id="vpTop"><button id="vpBack">←</button><div><b id="vpTitle"></b><br><small id="vpInfo"></small></div></div>' +
    '<div id="vpBottom"><div class="vpRow"><small id="vpNow">00:00</small><small id="vpEnd">00:00</small></div>' +
    '<input type="range" id="vpSeek" min="0" value="0" step="0.1">' +
    '<div class="vpRow"><button id="vpPrev">⏮</button><button id="vpRew">⏪</button><button id="vpPlay">⏸</button><button id="vpFf">⏩</button><button id="vpNext">⏭</button></div>' +
    '<div class="vpRow"><button id="vpAspect"></button><button id="vpRotate">🔄</button></div></div></div><div id="vpToast"></div>';

  function toast(text) {
    var t = q('vpToast');
    t.textContent = text;
    t.style.display = 'block';
    clearTimeout(t.timer);
    t.timer = setTimeout(function () { t.style.display = 'none'; }, 700);
  }

  function showControls() {
    q('vpUI').classList.remove('hide');
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (!video.paused) q('vpUI').classList.add('hide');
    }, 3000);
  }

  function fit() {
    var mode = settings.aspect || 'contain';
    var parts = mode.split(':');
    var r = parts.length === 2 ? parts[0] / parts[1] : 0;
    var W = page.clientWidth, H = page.clientHeight;
    video.style.width = r ? Math.min(W, H * r) + 'px' : '100%';
    video.style.height = r ? Math.min(H, W / r) + 'px' : '100%';
    video.style.maxHeight = 'none';
    video.style.objectFit = r ? 'fill' : mode;
    q('vpAspect').textContent = '⛶ ' + MODES.find(function (m) { return m[0] === mode; })[1];
  }

  function landscape() {
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
  }

  function open(file) {
    if (!shown) {
      shown = true;
      page.insertBefore(video, page.firstChild);
      video.controls = false;
      page.style.display = 'flex';
      history.pushState({ vp: true }, '');
      if (page.requestFullscreen) {
        page.requestFullscreen().then(function () {
          wasFull = true;
          if (settings.autoRotate) landscape();
        }).catch(function () {});
      }
    }
    q('vpTitle').textContent = file.title || 'Unknown';
    q('vpInfo').textContent = (file.artist || 'Unknown') + ' • ' + ((file.blob.size || 0) / 1048576).toFixed(1) + ' MB';
    fit();
    showControls();
  }

  function close() {
    if (!shown) return;
    shown = wasFull = false;
    video.pause();
    video.controls = true;
    videoWrap.insertBefore(video, videoWrap.firstChild);
    applyVideoAspect();
    page.style.display = 'none';
    if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    if (history.state && history.state.vp) history.back();
  }

  /* gestures */
  function down(e) {
    start = { x: e.clientX, y: e.clientY, time: video.currentTime, vol: video.volume, bright: Number(settings.brightness || 100), mode: '' };
    q('vpTouch').setPointerCapture(e.pointerId);
  }

  function move(e) {
    if (!start || settings.gestures === false) return;
    var dx = e.clientX - start.x, dy = start.y - e.clientY;
    if (!start.mode && Math.max(Math.abs(dx), Math.abs(dy)) > 20) {
      start.mode = Math.abs(dx) > Math.abs(dy) ? 'seek' : (start.x < page.clientWidth / 2 ? 'bright' : 'vol');
    }
    if (start.mode === 'seek' && isFinite(video.duration)) {
      video.currentTime = Math.max(0, Math.min(video.duration, start.time + dx / page.clientWidth * 90));
      toast(fmtTime(video.currentTime));
    } else if (start.mode === 'vol') {
      video.volume = Math.max(0, Math.min(1, start.vol + dy / 250));
      toast('🔊 ' + Math.round(video.volume * 100) + '%');
    } else if (start.mode === 'bright') {
      settings.brightness = Math.round(Math.max(30, Math.min(100, start.bright + dy / 3)));
      video.style.filter = 'brightness(' + settings.brightness + '%)';
      toast('☀️ ' + settings.brightness + '%');
    }
  }

  function up(e) {
    if (!start) return;
    var moved = start.mode;
    start = null;
    if (moved) return;
    var now = Date.now(), third = page.clientWidth / 3;
    if (now - lastTap < 300 && settings.gestures !== false) {
      lastTap = 0;
      if (e.clientX < third) { seekBy(-seekTime); toast('⏪ ' + seekTime + 's'); }
      else if (e.clientX > third * 2) { seekBy(seekTime); toast('⏩ ' + seekTime + 's'); }
      else togglePlay();
      return;
    }
    lastTap = now;
    if (q('vpUI').classList.contains('hide')) showControls();
    else q('vpUI').classList.add('hide');
  }

  var basePlay = playAt;
  playAt = function (index, list) {
    basePlay(index, list);
    var file = getCurrentFile();
    if (file && file.type === 'video') open(file);
    else close();
  };

  document.addEventListener('DOMContentLoaded', function () {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    page = document.createElement('div');
    page.id = 'vp';
    page.innerHTML = html;
    document.body.appendChild(page);

    var actions = {
      vpBack: close, vpPlay: togglePlay, vpNext: playNext, vpPrev: playPrev,
      vpRew: function () { seekBy(-seekTime); },
      vpFf: function () { seekBy(seekTime); },
      vpRotate: function () {
        if (screen.orientation && screen.orientation.type.indexOf('landscape') === 0) screen.orientation.unlock();
        else landscape();
      },
      vpAspect: function () {
        var i = MODES.findIndex(function (m) { return m[0] === (settings.aspect || 'contain'); });
        saveAppSetting('aspect', MODES[(i + 1) % MODES.length][0]);
        q('setAspect').value = settings.aspect;
        fit();
      }
    };
    Object.keys(actions).forEach(function (id) {
      q(id).addEventListener('click', function () { showControls(); actions[id](); });
    });

    var touch = q('vpTouch');
    touch.addEventListener('pointerdown', down);
    touch.addEventListener('pointermove', move);
    touch.addEventListener('pointerup', up);
    touch.addEventListener('pointercancel', function () { start = null; });

    var v = q('videoPlayer');
    v.addEventListener('timeupdate', function () {
      q('vpSeek').max = v.duration || 0;
      q('vpSeek').value = v.currentTime;
      q('vpNow').textContent = fmtTime(v.currentTime);
      q('vpEnd').textContent = fmtTime(v.duration);
    });
    v.addEventListener('play', function () { q('vpPlay').textContent = '⏸'; if (shown) showControls(); });
    v.addEventListener('pause', function () { q('vpPlay').textContent = '▶'; if (shown) showControls(); });
    q('vpSeek').addEventListener('input', function (e) { v.currentTime = Number(e.target.value); showControls(); });

    window.addEventListener('popstate', close);
    window.addEventListener('resize', function () { if (shown) fit(); });
    document.addEventListener('fullscreenchange', function () {
      if (shown && wasFull && !document.fullscreenElement) close();
    });
  });
})();
/* Remove the bottom player bar and pink button */
(function () {
  var style = document.createElement('style');
  style.textContent = '#playerBar, #floatPlayBtn { display: none !important; }';
  document.head.appendChild(style);

  var oldPlay = playAt;
  playAt = function (index, list) {
    oldPlay(index, list);
    var file = getCurrentFile();
    if (file && file.type === 'music' && window.event && window.event.type === 'click') {
      $('nowScreen').style.display = 'flex';
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    $('dashPlay').addEventListener('click', function () {
      if (currentType === 'music' && currentIndex >= 0) {
        $('nowScreen').style.display = 'flex';
      }
    });
  });
})();