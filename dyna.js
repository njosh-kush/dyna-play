
/* ==========================================================
   DYNA PLAYER 2.0
   PART 1 - STATE, HELPERS, NAVIGATION, RENDERING, PLAYER
   ========================================================== */

/* 1. STATE */

var allFiles = [];
var currentList = [];
var currentIndex = -1;
var currentType = 'music';

var isPlaying = false;
var isShuffle = false;
var repeatMode = 0;

var autoRotate = true;
var seekTime = 10;

var audio = null;
var video = null;
var videoWrap = null;

var currentObjectURL = null;
var openFolder = null;
var currentAspect = 'contain';

var settings = {
  theme: 'dark',
  recent: true,
  thumbnails: true,
  floatingButton: false,
  speed: 1,
  seekTime: 10,
  aspect: 'contain',
  autoRotate: true
};

/* 2. HELPERS */

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function fmtTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '00:00';

  var minutes = Math.floor(seconds / 60);
  var secs = Math.floor(seconds % 60);

  return String(minutes).padStart(2, '0') + ':' +
         String(secs).padStart(2, '0');
}

function currentMedia() {
  return currentType === 'video' ? video : audio;
}

function getCurrentFile() {
  return currentIndex >= 0 ? allFiles[currentIndex] : null;
}

function saveAppSetting(key, value) {
  settings[key] = value;

  if (typeof saveSetting === 'function') {
    saveSetting(key, value);
  }
}

function safeImage(url, fallback) {
  if (!url) return fallback;

  var value = String(url).trim();

  if (/^(https?:\/\/|blob:|data:image\/)/i.test(value)) {
    return value;
  }

  return fallback;
}

/* 3. NAVIGATION */

function showTab(name) {
  var tabs = {
    home: 'homeTab',
    library: 'libraryTab',
    search: 'searchTab',
    settings: 'settingsTab'
  };

  Object.keys(tabs).forEach(function (key) {
    var el = $(tabs[key]);
    if (el) el.style.display = key === name ? 'block' : 'none';
  });

  var buttons = {
    home: 'homeTabBtn',
    library: 'libraryTabBtn',
    search: 'searchTabBtn',
    settings: 'settingsTabBtn'
  };

  Object.keys(buttons).forEach(function (key) {
    var el = $(buttons[key]);
    if (el) el.classList.toggle('active', key === name);
  });
}

function showLibSub(sub) {
  var sections = {
    music: 'libMusic',
    video: 'libVideo',
    fav: 'libFav',
    pl: 'libPl',
    db: 'libDb'
  };

  Object.keys(sections).forEach(function (key) {
    var el = $(sections[key]);
    if (el) el.style.display = key === sub ? 'block' : 'none';
  });

  document.querySelectorAll('.subitem').forEach(function (button) {
    button.classList.toggle(
      'active',
      button.getAttribute('data-sub') === sub
    );
  });
}

/* 4. RENDERING */

function render() {
  var music = allFiles.filter(function (f) {
    return f.type === 'music';
  });

  var videos = allFiles.filter(function (f) {
    return f.type === 'video';
  });

  var favourites = allFiles.filter(function (f) {
    return f.fav;
  });

  if ($('dashMusicCount')) {
    $('dashMusicCount').textContent = music.length + ' songs';
  }

  if ($('dashVideoCount')) {
    $('dashVideoCount').textContent = videos.length + ' videos';
  }

  if ($('dashFavCount')) {
    $('dashFavCount').textContent = favourites.length + ' items';
  }

  if ($('homeStats')) {
    $('homeStats').textContent =
      music.length + ' songs • ' + videos.length + ' videos';
  }

  var mode = $('musicFilter').value;
  renderList('musicList', matching(music, 'musicSearch').filter(function (f) {
    if (mode === 'fav') return f.fav;
    if (mode === 'local') return !!f.blob;
    if (mode === 'online') return !f.blob;
    return true;
  }));
  renderList('videoList', matching(videos, 'videoSearch'));
  renderList('favList', favourites);
  renderList('homeRecentList', allFiles.slice(-6).reverse());
  if ($('globalSearch').value.trim()) {
    renderList('searchResults', matching(allFiles, 'globalSearch'));
  }
  $('homeRecentWrap').style.display = settings.recent ? 'block' : 'none';

  renderFolders();

  if (typeof updateDBStats === 'function') {
    updateDBStats();
  }
}

function matching(list, inputId) {
  var q = $(inputId).value.trim().toLowerCase();
  return list.filter(function (f) {
    return ((f.title || '') + ' ' + (f.artist || '')).toLowerCase().includes(q);
  });
}

function renderList(elementId, list) {
  var element = $(elementId);
  if (!element) return;

  if (!list.length) {
    element.innerHTML =
      '<p class="small" style="text-align:center;padding:22px">' +
      'Nothing here yet</p>';
    return;
  }

  element.innerHTML = list.map(function (file) {
    var index = allFiles.indexOf(file);
    var fallback = 'https://picsum.photos/120?random=' + index;

    var cover = safeImage(
      file.cover || file.thumb,
      fallback
    );

    var icon = file.type === 'video' ? '🎬' : '🎵';

    return `
      <div class="card">
        <img ${settings.thumbnails ? '' : 'hidden'} src="${escapeHtml(cover)}"
             alt=""
             loading="lazy"
             onerror="this.onerror=null;this.src='${fallback}'">

        <div class="card-info">
          <b>${escapeHtml(file.title || 'Unknown')}</b>
          <small>${escapeHtml(file.artist || 'Unknown')} • ${icon}</small>
        </div>

        <button class="icon-btn"
                data-play="${index}">▶</button>

        <button class="icon-btn fav ${file.fav ? 'on' : ''}"
                data-fav="${index}">♥</button>

        <button class="icon-btn ghost"
                data-del="${index}">🗑</button>
      </div>
    `;
  }).join('');
}

function renderFolders() {
  var element = $('folderList');
  if (!element) return;

  var videos = allFiles.filter(function (f) {
    return f.type === 'video';
  });

  if (!videos.length) {
    element.innerHTML =
      '<p class="small" style="text-align:center;padding:16px">' +
      'No videos yet. Add videos from your phone.</p>';
    return;
  }

  var folders = {};

  videos.forEach(function (file) {
    var name = file.artist || 'My Phone';

    if (!folders[name]) folders[name] = [];
    folders[name].push(file);
  });

  var html = '';

  Object.keys(folders).forEach(function (name) {
    html += `
      <div class="folder-row" data-folder="${escapeHtml(name)}">
        <div class="folder-ico">📁</div>
        <div class="folder-info">
          <b>${escapeHtml(name)}</b>
          <small>${folders[name].length} videos</small>
        </div>
        <span class="folder-date">Videos</span>
      </div>
    `;

    if (openFolder === name) {
      folders[name].forEach(function (file) {
        html += `
          <div class="card">
            <div class="card-info">
              <b>${escapeHtml(file.title || 'Unknown')}</b>
              <small>Video • ${escapeHtml(name)}</small>
            </div>
            <button class="icon-btn"
                    data-play="${allFiles.indexOf(file)}">▶</button>
          </div>
        `;
      });
    }
  });

  element.innerHTML = html;
}

/* 5. PLAYER ENGINE */

function stopCurrentMedia() {
  if (audio) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }

  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  if (currentObjectURL) {
    URL.revokeObjectURL(currentObjectURL);
    currentObjectURL = null;
  }
}

function playAt(index, list) {
  if (list) currentList = list;

  if (!currentList.length ||
      index < 0 ||
      index >= currentList.length) return;

  var file = currentList[index];

  if (!file || !file.blob) {
    console.error('Media file is unavailable.');
    return;
  }

  var absoluteIndex = allFiles.indexOf(file);
  if (absoluteIndex < 0) return;

  stopCurrentMedia();

  currentIndex = absoluteIndex;
  currentType = file.type;

  var url = URL.createObjectURL(file.blob);
  currentObjectURL = url;

  if ($('nowPlaying')) {
    $('nowPlaying').textContent = file.title || 'Playing';
  }

  if ($('nowTitle')) {
    $('nowTitle').textContent = file.title || 'Unknown';
  }

  if ($('nowArtist')) {
    $('nowArtist').textContent = file.artist || 'Unknown artist';
  }

  if ($('nowCover')) {
    $('nowCover').src = safeImage(
      file.cover || file.thumb,
      'https://picsum.photos/400'
    );
  }

  if ($('lyricsBox')) {
    $('lyricsBox').value = file.lyrics || '';
  }

  if ($('dashLastPlayed')) {
    $('dashLastPlayed').textContent = file.title || '';
  }

  if (file.type === 'video') {
    if (videoWrap) videoWrap.classList.add('show');

    video.style.display = 'block';
    video.src = url;
    video.playbackRate = settings.speed || 1;

    tryAutoRotate();
    applyVideoAspect();

    document.body.classList.add('playing-video');

    video.play().catch(function (error) {
      console.warn('Video playback requires user interaction:', error);
    });

  } else {
    if (videoWrap) videoWrap.classList.remove('show');

    document.body.classList.remove('playing-video');

    audio.src = url;
    audio.playbackRate = settings.speed || 1;

    audio.play().catch(function (error) {
      console.warn('Audio playback failed:', error);
    });
  }

  updatePlayButtons();
  updateMediaInformation();
}

function updateMediaInformation() {
  var file = getCurrentFile();
  if (!file) return;

  if ($('nowPlaying')) {
    $('nowPlaying').textContent = file.title || 'Playing';
  }
}

function updatePlayButtons() {
  var icon = isPlaying ? '⏸' : '▶';

  ['playBtn', 'nowPlay', 'floatPlayBtn'].forEach(function (id) {
    var button = $(id);
    if (button) button.textContent = icon;
  });

  document.body.classList.toggle('playing', isPlaying);
}

function togglePlay() {
  if (currentIndex < 0) {
    if (allFiles.length) playAt(0, allFiles);
    return;
  }

  var media = currentMedia();
  if (!media) return;

  if (media.paused) {
    media.play().catch(function (error) {
      console.warn('Playback could not start:', error);
    });
  } else {
    media.pause();
  }
}

function playNext() {
  if (!currentList.length) return;

  var position = currentList.indexOf(getCurrentFile());

  if (isShuffle && currentList.length > 1) {
    var next;

    do {
      next = Math.floor(Math.random() * currentList.length);
    } while (next === position);

    position = next;

  } else {
    if (position < 0) position = 0;
    else position++;

    if (position >= currentList.length) {
      if (repeatMode === 1) {
        position = 0;
      } else {
        isPlaying = false;
        updatePlayButtons();
        return;
      }
    }
  }

  playAt(position, currentList);
}

function playPrev() {
  if (!currentList.length) return;

  var position = currentList.indexOf(getCurrentFile());

  if (position < 0) position = 0;

  if (position > 0) {
    position--;
  } else if (repeatMode === 1) {
    position = currentList.length - 1;
  } else {
    var media = currentMedia();
    if (media) media.currentTime = 0;
    return;
  }

  playAt(position, currentList);
}

function seekBy(seconds) {
  var media = currentMedia();

  if (!media || !isFinite(media.duration)) return;

  media.currentTime = Math.max(
    0,
    Math.min(media.duration, media.currentTime + seconds)
  );
}
/* 6. VIDEO DISPLAY AND ASPECT RATIOS */

function applyVideoAspect() {
  if (!video || !videoWrap) return;

  const mode = settings.aspect || 'contain';

  video.style.width = '100%';
  video.style.height = '100%';

  if (mode === 'cover') {
    video.style.objectFit = 'cover';
  } else if (mode === 'fill') {
    video.style.objectFit = 'fill';
  } else {
    video.style.objectFit = 'contain';
  }

  videoWrap.dataset.aspect = mode;

  const ratios = {
    '16:9': '16 / 9',
    '4:3': '4 / 3',
    '1:1': '1 / 1',
    '21:9': '21 / 9'
  };

  if (ratios[mode]) {
    videoWrap.style.aspectRatio = ratios[mode];
  } else {
    videoWrap.style.aspectRatio = '';
  }
}


/* 7. FULLSCREEN VIDEO */

function enterFullscreen() {
  if (!videoWrap) return;

  const target = videoWrap;

  if (target.requestFullscreen) {
    target.requestFullscreen().catch(() => {});
  } else if (target.webkitRequestFullscreen) {
    target.webkitRequestFullscreen();
  } else if (video && video.webkitEnterFullscreen) {
    video.webkitEnterFullscreen();
  }

  target.classList.add('is-fullscreen');
}

function exitFullscreen() {
  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  } else if (document.webkitFullscreenElement &&
             document.webkitExitFullscreen) {
    document.webkitExitFullscreen();
  }

  if (videoWrap) {
    videoWrap.classList.remove('is-fullscreen');
  }
}

function handleFullscreenChange() {
  const active = !!(
    document.fullscreenElement ||
    document.webkitFullscreenElement
  );

  if (videoWrap) {
    videoWrap.classList.toggle('is-fullscreen', active);
  }

  if (!active) {
    document.body.classList.remove('video-fullscreen');
  } else {
    document.body.classList.add('video-fullscreen');
  }
}

function tryAutoRotate() {
  if (!settings.autoRotate) return;

  if (screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(() => {});
  }
}


/* 8. MEDIA EVENTS */

function setupMediaEvents() {
  if (audio) {
    audio.addEventListener('play', () => {
      isPlaying = true;
      updatePlayButtons();
    });

    audio.addEventListener('pause', () => {
      isPlaying = false;
      updatePlayButtons();
    });

    audio.addEventListener('ended', () => {
      if (repeatMode === 2) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        playNext();
      }
    });

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', updateProgress);
  }

  if (video) {
    video.addEventListener('play', () => {
      isPlaying = true;
      updatePlayButtons();
    });

    video.addEventListener('pause', () => {
      isPlaying = false;
      updatePlayButtons();
    });

    video.addEventListener('ended', () => {
      if (repeatMode === 2) {
        video.currentTime = 0;
        video.play().catch(() => {});
      } else {
        playNext();
      }
    });

    video.addEventListener('timeupdate', updateProgress);
    video.addEventListener('loadedmetadata', updateProgress);

    video.addEventListener('error', () => {
      console.warn('Unable to play this video.');
    });
  }

  document.addEventListener(
    'fullscreenchange',
    handleFullscreenChange
  );

  document.addEventListener(
    'webkitfullscreenchange',
    handleFullscreenChange
  );
}

function updateProgress() {
  const media = currentMedia();
  if (!media) return;

  const duration = media.duration || 0;
  const current = media.currentTime || 0;

  const progress = $('progress');

  if (progress && duration > 0) {
    progress.max = duration;
    progress.value = current;
  }

  const currentTime = $('currentTime');
  const durationTime = $('durationTime');

  if (currentTime) {
    currentTime.textContent = fmtTime(current);
  }

  if (durationTime) {
    durationTime.textContent = fmtTime(duration);
  }
}


/* 9. FAVOURITES AND FILE DELETION */

function toggleFavourite(id) {
  const file = allFiles.find(item =>
    String(item.id) === String(id)
  );

  if (!file) return;

  file.fav = !file.fav;

  dbPut('files', file, () => {
    render();
  });
}

function deleteMedia(id) {
  const file = allFiles.find(item =>
    String(item.id) === String(id)
  );

  if (!file) return;

  const absoluteIndex = allFiles.indexOf(file);

  if (getCurrentFile() === file) {
    stopCurrentMedia();
    currentIndex = -1;
  } else if (absoluteIndex < currentIndex) {
    currentIndex--;
  }

  allFiles = allFiles.filter(item => item !== file);

  currentList = currentList.filter(item => item !== file);

  dbDelete('files', file.id, () => {
    render();
  });
}


/* 10. IMPORTING LOCAL MEDIA */

function handleFiles(fileList, type) {
  if (!fileList || !fileList.length) return;

  const files = Array.from(fileList);

  files.forEach(file => {
    const isAudio = file.type.startsWith('audio/');
    const isVideo = file.type.startsWith('video/');

    if (type === 'music' && !isAudio) return;
    if (type === 'video' && !isVideo) return;

    const mediaItem = {
      name: file.name,
      title: file.name.replace(/\.[^/.]+$/, ''),
      artist: 'Unknown Artist',
      type: type,
      size: file.size,
      mime: file.type,
      dateAdded: Date.now(),
      fav: false,
      blob: file
    };

    dbAdd('files', mediaItem, id => {
      if (id !== null && id !== undefined) {
        mediaItem.id = id;
        allFiles.push(mediaItem);

        currentList = allFiles.slice();

        render();
        }
    });
  });
}


/* 11. SETTINGS */

function applySettings() {
  document.body.classList.toggle('light', settings.theme === 'light');
  document.body.classList.toggle('show-float', settings.floatingButton);
  $('modeBtn').textContent = settings.theme === 'light' ? '☀️' : '🌙';
  $('setAppearance').checked = settings.theme === 'light';
  $('setRecent').checked = settings.recent;
  $('setThumbs').checked = settings.thumbnails;
  $('setFloat').checked = settings.floatingButton;
  $('autoRotate').checked = settings.autoRotate;
  $('setSeekTime').value = settings.seekTime;
  $('setSpeed').value = settings.speed;
  $('setAspect').value = settings.aspect;
  $('setBrightVal').value = settings.brightness || 100;
  seekTime = Number(settings.seekTime);
  audio.playbackRate = video.playbackRate = Number(settings.speed);
  video.style.filter = 'brightness(' + (settings.brightness || 100) + '%)';
  applyVideoAspect();
}

function change(key, value) {
  saveAppSetting(key, value);
  applySettings();
  render();
}

/* 12. CONTROLS */

function bind(id, event, callback) {
  var el = $(id);
  if (el) el.addEventListener(event, callback);
}

function cycleRepeat() {
  repeatMode = (repeatMode + 1) % 3;
  $('repeatBtn').textContent = ['🔁', '🔁 All', '🔂'][repeatMode];
}

function setupControls() {
  ['home', 'library', 'search', 'settings'].forEach(function (name) {
    bind(name + 'TabBtn', 'click', () => showTab(name));
  });
  document.querySelectorAll('.subitem').forEach(b =>
    b.addEventListener('click', () => showLibSub(b.dataset.sub)));

  [['dashMusic', 'music'], ['dashVideo', 'video'], ['dashFav', 'fav']].forEach(([id, sub]) =>
    bind(id, 'click', () => { showTab('library'); showLibSub(sub); }));
  bind('dashPlay', 'click', togglePlay);

  ['playBtn', 'nowPlay', 'floatPlayBtn'].forEach(id => bind(id, 'click', togglePlay));
  ['nextBtn', 'nowNext'].forEach(id => bind(id, 'click', playNext));
  ['prevBtn', 'nowPrev'].forEach(id => bind(id, 'click', playPrev));
  bind('ffBtn', 'click', () => seekBy(seekTime));
  bind('rewBtn', 'click', () => seekBy(-seekTime));
  bind('shuffleBtn', 'click', () => {
    isShuffle = !isShuffle;
    $('shuffleBtn').classList.toggle('active', isShuffle);
  });
  bind('repeatBtn', 'click', cycleRepeat);
  bind('fsBtn', 'click', () => { enterFullscreen(); tryAutoRotate(); });
  bind('rotateBtn', 'click', () => { enterFullscreen(); tryAutoRotate(); });
  bind('fsExitBtn', 'click', exitFullscreen);
  bind('progress', 'input', e => {
    var media = currentMedia();
    if (media.duration) media.currentTime = Number(e.target.value);
  });

  bind('playerBar', 'click', e => {
    if (!e.target.closest('button, input, video')) $('nowScreen').style.display = 'flex';
  });
  bind('closeNow', 'click', () => { $('nowScreen').style.display = 'none'; });
  bind('lyricsBox', 'change', e => {
    var file = getCurrentFile();
    if (file) { file.lyrics = e.target.value; dbPut('files', file); }
  });

  bind('localMusic', 'change', e => { handleFiles(e.target.files, 'music'); e.target.value = ''; });
  bind('localVideo', 'change', e => { handleFiles(e.target.files, 'video'); e.target.value = ''; });
  ['musicSearch', 'videoSearch', 'globalSearch'].forEach(id => bind(id, 'input', render));
  bind('musicFilter', 'change', render);

  bind('modeBtn', 'click', () => change('theme', settings.theme === 'light' ? 'dark' : 'light'));
  bind('setAppearance', 'change', e => change('theme', e.target.checked ? 'light' : 'dark'));
  [['setRecent', 'recent'], ['setThumbs', 'thumbnails'], ['setFloat', 'floatingButton'], ['autoRotate', 'autoRotate']]
    .forEach(([id, key]) => bind(id, 'change', e => change(key, e.target.checked)));
  [['setSeekTime', 'seekTime'], ['setSpeed', 'speed'], ['setAspect', 'aspect'], ['setBrightVal', 'brightness']]
    .forEach(([id, key]) => bind(id, 'change', e => change(key, e.target.value)));

  bind('exportBtn', 'click', exportBackup);
  bind('importFile', 'change', e => {
    importBackupFile(e.target.files[0], loadAll);
    e.target.value = '';
  });
  [['clearMusic', 'music'], ['clearVideo', 'video'], ['clearAll', null]].forEach(([id, type]) =>
    bind(id, 'click', () => {
      if (!confirm('Are you sure? This cannot be undone.')) return;
      stopCurrentMedia();
      currentIndex = -1;
      currentList = [];
      if (type) clearDBByType(type, loadAll);
      else clearAllDB(loadAll);
    }));

  document.addEventListener('click', e => {
    var el = e.target.closest('[data-play], [data-fav], [data-del], [data-folder]');
    if (!el) return;
    if (el.dataset.folder !== undefined) {
      openFolder = openFolder === el.dataset.folder ? null : el.dataset.folder;
      renderFolders();
      return;
    }
    var file = allFiles[Number(el.dataset.play || el.dataset.fav || el.dataset.del)];
    if (!file) return;
    if (el.dataset.play !== undefined) {
      var list = allFiles.filter(f => f.type === file.type);
      playAt(list.indexOf(file), list);
    } else if (el.dataset.fav !== undefined) {
      toggleFavourite(file.id);
    } else if (confirm('Delete "' + file.title + '"?')) {
      deleteMedia(file.id);
    }
  });
}

/* 13. LOAD AND START */

function loadAll() {
  dbGetAll('files', files => {
    // repair items saved by the old version
    files.forEach(f => {
      f.blob = f.blob || f.file;
      f.fav = !!(f.fav || f.favourite);
    });
    allFiles = files;
    currentList = files.slice();
    render();
  });
}

function initializeDynaPlayer() {
  audio = $('audioPlayer');
  video = $('videoPlayer');
  videoWrap = $('videoWrap');
  settings.floatingButton = true;
  setupMediaEvents();
  setupControls();
  loadSettings(rows => {
    rows.forEach(r => { settings[r.key] = r.value; });
    applySettings();
    loadAll();
  });
}

document.addEventListener('DOMContentLoaded', () => openDB(initializeDynaPlayer));

