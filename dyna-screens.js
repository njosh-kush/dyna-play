/* DYNA PLAY - Now Playing and video screen design (load last) */
window.addEventListener('load', function () {
  var np = $('np'), vp = $('vp');

  var style = document.createElement('style');
  style.textContent = [
    /* audio */
    '#nowScreen{background:radial-gradient(circle at 50% 30%,#0b4a20 0,#021207 45%,#000 80%)!important}',
    '.brand{display:flex;align-items:center;gap:8px;text-align:left;font-style:italic;font-weight:bold;font-size:18px}.brand img{width:38px;height:38px;border-radius:10px}',
    '#npChip{margin:0 auto 14px;padding:5px 14px;border-radius:14px;font-size:11px;letter-spacing:3px;color:#7fdca4;background:rgba(39,211,111,.1)}',
    '#nowScreen #npName{text-align:center;position:relative;padding:0 48px}',
    '#np #npName #npHeart{position:absolute;right:0;top:2px;width:44px;height:44px;border-radius:50%;border:1px solid #1f7a46;font-size:22px;color:#35e57c}',
    '#nowScreen #npPanel{background:none;padding:4px 0}#np .npTime #npSeek{accent-color:#2ef27e}',
    '#npWave{display:flex;align-items:center;justify-content:space-between;height:30px;margin:4px 8px}',
    '#npWave s{width:2px;border-radius:2px;background:#27d36f;opacity:.6}',
    'body.audio-on #npWave s{animation:wave .8s ease-in-out infinite alternate}@keyframes wave{to{transform:scaleY(.35)}}',
    '#nowScreen #np #npPanel #npPlay{width:72px;height:72px;color:#fff;background:radial-gradient(circle,#5dff8f,#0fa343);border:3px solid #0d5a2a;box-shadow:0 0 26px #27d36f}',
    '#np #npTools button,#np #npPop{border:1px solid #1d5a36!important;background:rgba(10,40,22,.7)!important}',
    /* video page layout (portrait) */
    '#vpMeta{display:none}#vp #vpUI #vpFull{width:44px;height:44px;border:0;background:none;font-size:24px}',
    '@media(orientation:portrait){',
    '#vp.page{background:#000}',
    '#vp.page video{position:absolute;left:12px;top:84px;width:calc(100% - 24px)!important;height:34vh!important;object-fit:contain!important;border:1px solid #27d36f;border-radius:18px;box-sizing:border-box;box-shadow:0 0 20px rgba(39,211,111,.6)}',
    '#vp.page::after{display:none!important}',
    'body #vp.page #vpUI,body #vp.page #vpUI.hide{display:block}',
    'body #vp.page #vpUI #vpTop{background:none;padding:14px 12px}#vp.page #vpTop>div:not(.brand){display:none}#vp.page .brand{display:flex}',
    'body #vp.page #vpUI #vpBottom{top:calc(34vh + 94px);bottom:auto;background:none!important}',
    '#vp.page #vpMeta{display:block;position:absolute;left:16px;right:16px;top:calc(34vh + 290px)}',
    'body #vp.page #vpUI #vpSide{top:auto;bottom:10px;left:10px;right:10px;flex-direction:row;justify-content:space-around}',
    'body #vp.page #vpMenu,body #vp.page #vpPop{top:auto;bottom:90px;right:10px}',
    '}',
    '#vp .brand{display:none}',
    '#vpMeta b{display:block;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#vpMeta small{opacity:.6}',
    '#vpActions{display:flex;gap:10px;margin-top:14px}',
    '#vp #vpUI #vpActions button{flex:1;width:auto;height:44px;border-radius:24px;font-size:14px;background:#141816;border:1px solid #223}'
  ].join('');
  document.head.appendChild(style);

  var brand = '<img src="logo.jpg" alt=""><span>Dyna Play</span>';

  if (np) {
    var title = $('npList').parentNode;
    title.className = 'brand';
    title.insertAdjacentHTML('afterbegin', '<img src="logo.jpg" alt="">');
    $('npList').textContent = 'Dyna Play';
    $('npList').id = 'npBrand';
    title.insertAdjacentHTML('beforeend', '<span id="npList" hidden></span>');
    title.querySelector('small').hidden = true;
    $('npTop').insertAdjacentHTML('afterend', '<div id="npChip">▮▮▮ NOW PLAYING</div>');

    var heart = document.createElement('button');
    heart.id = 'npHeart';
    $('npName').appendChild(heart);
    var audio = $('audioPlayer');
    var drawHeart = function () {
      var f = getCurrentFile();
      heart.textContent = f && f.fav ? '♥' : '♡';
    };
    heart.onclick = function () {
      var f = getCurrentFile();
      if (f) toggleFavourite(f.id);
      drawHeart();
    };
    audio.addEventListener('play', drawHeart);
    audio.addEventListener('loadedmetadata', drawHeart);
    drawHeart();

    var wave = '';
    for (var i = 0; i < 56; i++) {
      wave += '<s style="height:' + (5 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 24) + 'px;animation-delay:-' + (i % 7) / 8 + 's"></s>';
    }
    $('npPanel').querySelector('.npTime').insertAdjacentHTML('afterend', '<div id="npWave">' + wave + '</div>');
  }

  if (!vp) return;
  var video = $('videoPlayer');
  vp.classList.add('page');
  $('vpBack').insertAdjacentHTML('afterend', '<div class="brand">' + brand + '</div>');

  var full = document.createElement('button');
  full.id = 'vpFull';
  full.textContent = '⛶';
  full.style.marginLeft = 'auto';
  $('vpTop').appendChild(full);
  full.onclick = function () { vp.classList.toggle('page'); };

  var meta = document.createElement('div');
  meta.id = 'vpMeta';
  meta.innerHTML = '<b id="vpName"></b><small id="vpSub"></small><div id="vpActions">' +
    '<button id="vpLike"></button><button id="vpShare">↗ Share</button><button id="vpSave">⬇ Save</button></div>';
  $('vpUI').appendChild(meta);

  function draw() {
    var f = getCurrentFile();
    if (!f || f.type !== 'video') return;
    $('vpName').textContent = f.title;
    $('vpSub').textContent = $('vpInfo').textContent;
    $('vpLike').textContent = f.fav ? '♥ Liked' : '♡ Like';
  }

  function fileOf(f) {
    var ext = (f.blob.type.split('/')[1] || 'mp4').replace('quicktime', 'mov');
    return new File([f.blob], f.title.replace(/\.\w{3,4}$/, '') + '.' + ext, { type: f.blob.type || 'video/mp4' });
  }

  $('vpLike').onclick = function () {
    toggleFavourite(getCurrentFile().id);
    draw();
  };
  $('vpShare').onclick = function () {
    var file = fileOf(getCurrentFile());
    if (!navigator.canShare || !navigator.canShare({ files: [file] })) return alert('Sharing is not supported here. Use Save instead.');
    navigator.share({ files: [file] }).catch(function (e) {
      if (e.name !== 'AbortError') alert('Could not share this video.');
    });
  };
  $('vpSave').onclick = function () {
    var file = fileOf(getCurrentFile()), a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
  };
  video.addEventListener('play', draw);
  video.addEventListener('loadedmetadata', draw);
});
/* Compact Now Playing */
window.addEventListener('load', function () {
  var s = 'body #nowScreen ';
  var style = document.createElement('style');
  style.textContent =
    'body #nowScreen{bottom:86px!important;height:auto!important}' +
    s + '#np{height:100%;min-height:0;padding:8px 16px;overflow-y:auto;justify-content:space-between}' +
    s + '#np>*{flex-shrink:0}' +
    s + '#npTop{margin:0}' + s + '#npChip{margin:4px auto}' +
    s + '#np #npArt{flex:0 0 auto!important;align-self:center;width:min(80vw,36vh)!important;height:min(80vw,36vh)!important;margin:6px 0;border-radius:18%!important}' +
    s + '#npName{margin:4px 0}' + s + '#npName b{font-size:18px}' +
    s + '#npPanel{padding:0!important}' + s + '#npWave{height:18px;margin:0 8px}' +
    s + '.npKeys{margin:0}' + s + '#np #npPanel #npPlay{width:62px;height:62px}' +
    s + '#npTools{margin-top:4px}' + s + '#np #npTools button{padding:9px;font-size:13px}' +
    s + '#npPop{margin-top:6px;padding:6px}' + s + '#npStrip{display:none}' +
    s + '#np #songBtn, ' + s + '#np > button{width:46px;height:46px;top:100px!important}';
  document.head.appendChild(style);

  document.querySelector('.bottom-nav').addEventListener('click', function () {
    $('nowScreen').style.display = 'none';
  });
}); 
