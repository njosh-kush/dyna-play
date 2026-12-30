/* DYNA PLAY - launch page from artwork (load last) */
window.addEventListener('load', function () {
  var welcome = $('welcome');
  if (!welcome) return;
  var start = $('wStart'), login = $('wLogin'), skip = $('wSkip');

  var style = document.createElement('style');
  style.textContent =
    '#welcome{padding:0;background:#000}' +
    '#wArt{position:relative;flex-shrink:0;margin:auto;width:min(100vw,calc(100vh * 1040 / 2272));aspect-ratio:1040/2272;background:url(launch.jpg) center/100% 100% no-repeat}' +
    '#wArt button{position:absolute;margin:0;padding:0;border:0;background:transparent;box-shadow:none;font-size:0;border-radius:40px}' +
    '#wArt #wStart{left:22.5%;top:81.4%;width:55%;height:5.8%}' +
    '#wArt #wStart:active{background:rgba(255,255,255,.18)}' +
    '#wArt #wLogin{left:24%;top:88.9%;width:53%;height:3.4%}' +
    '#wArt #wSkip{right:4%;top:2%;width:auto;padding:8px 14px;font-size:14px;color:#aaa}';
  document.head.appendChild(style);

  var art = document.createElement('div');
  art.id = 'wArt';
  skip.textContent = 'Skip';
  start.setAttribute('aria-label', 'Get started');
  login.setAttribute('aria-label', 'Log in');
  art.append(start, login, skip);
  welcome.innerHTML = '';
  welcome.appendChild(art);
});
