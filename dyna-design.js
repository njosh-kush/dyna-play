/* DYNA PLAY DESIGN - welcome, login, side menu, greeting (load last) */
window.addEventListener('load', function () {
  function get(id) { return document.getElementById(id); }
  function icon(d) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  }

  var style = document.createElement('style');
  style.textContent = [
    /* welcome */
    '#welcome{position:fixed;inset:0;z-index:2050;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;overflow:auto;color:#fff;text-align:center;background:radial-gradient(circle at 50% 32%,#0d6b2c 0,#031a0b 42%,#000 75%)}',
    '#welcome img{width:min(62vw,270px);border-radius:50%;border:3px solid #35f27a;box-shadow:0 0 28px #1ee66a,0 0 80px rgba(30,230,106,.5)}',
    '#welcome h1{margin:16px 0 0;font-size:44px;font-style:italic}#welcome p{margin:0;letter-spacing:6px;font-size:13px}',
    '#welcome em{color:#4dff8a;font-family:cursive;font-size:24px}',
    '#wStart{width:min(100%,320px);margin-top:24px;padding:18px;border-radius:40px;border:1px solid #8dffb5;color:#fff;font-size:20px;font-weight:bold;background:linear-gradient(#2fd664,#0d8f36);box-shadow:0 0 26px rgba(47,214,100,.7)}',
    '.wLink{background:none;border:0;color:#bbb;font-size:15px}.wLink b{color:#4dff8a}',
    /* login sheet */
    '#authShade{align-items:flex-end!important;padding:0 8px 8px!important}',
    '#authShade #authBox{max-width:440px;max-height:94%;overflow:auto;border-radius:34px;border:1px solid #27b866;background:linear-gradient(#10341f,#1a1b1b 36%);box-shadow:0 0 30px rgba(39,184,102,.45)}',
    '#authBox .logo2{width:92px;border-radius:22%}#authBox #authTitle{margin:12px 0 2px;font-size:27px}#authSub{color:#aaa;margin:0 0 6px;font-size:14px}',
    '#authShade #authBox input{background:#141515;color:#fff;border:1px solid #3a3d3b;padding:16px}',
    '#authShade #authBox input:focus{border-color:#27b866;box-shadow:0 0 14px rgba(39,184,102,.6);outline:0}',
    '#authShade #authBox #authLogin,#authShade #authBox #authSign{background:linear-gradient(#1fbd68,#0f8f4a);color:#fff;font-weight:bold}',
    '#authShade #authBox #authForgot,#authShade #authBox #authEye,#authShade #authBox #authSwitch{color:#35d17c;padding:6px;margin-top:8px}',
    '#authBox[data-mode="in"] #authName,#authBox[data-mode="in"] #authPass2,#authBox[data-mode="in"] #authSign,#authBox[data-mode="up"] #authLogin,#authBox[data-mode="up"] #authForgot{display:none}',
    /* side menu */
    '#drawer{width:min(84vw,340px)!important;background:linear-gradient(170deg,#06200f,#030504 45%,#04170b)!important;color:#fff!important;border-right:1px solid #27d36f;border-radius:0 30px 30px 0;box-shadow:0 0 30px rgba(39,211,111,.4)}',
    '#drawer h2,#drawer #profileBtn{display:none!important}',
    '#mUser{display:flex;gap:14px;align-items:center;padding:4px 6px 14px;border-bottom:1px solid #222;margin-bottom:10px}',
    '#mAvatar{width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:bold;background:#0c5c2a;border:3px solid #35e57c;box-shadow:0 0 16px #27d36f}',
    '#drawer button.mItem{display:flex;align-items:center;gap:16px;padding:7px 10px;font-size:17px}',
    '#drawer button.mItem i{width:44px;height:44px;border-radius:14px;display:flex;align-items:center;justify-content:center;color:#45ee88;border:1px solid #1d5a36;background:#0a1f12}',
    '#drawer button.mItem::after{content:"›";margin-left:auto;opacity:.5;font-size:24px}',
    '#drawer button.mItem.on{background:rgba(39,211,111,.16);box-shadow:inset 4px 0 #35e57c}',
    '#drawer button.mOut{margin-top:14px;color:#ff4d4d;background:rgba(200,30,30,.18)}#drawer button.mOut i{color:#ff4d4d;border-color:#7a2222;background:#2a0b0b}',
    /* greeting */
    '#dGreet{white-space:pre-line;font-size:34px;line-height:1.2;margin:14px 0 4px}'
  ].join('');
  document.head.appendChild(style);

  var welcome = document.createElement('div');
  welcome.id = 'welcome';
  welcome.innerHTML = '<img src="logo.jpg" alt=""><h1>Dyna Play</h1><p>MUSIC • VIDEO</p><em>Confidence in music</em>' +
    '<button id="wStart">Get Started →</button><button class="wLink" id="wLogin">Already have an account? <b>Log In</b></button>' +
    '<button class="wLink" id="wSkip">Use without an account</button>';
  document.body.appendChild(welcome);

  var box = get('authBox'), name = '';

  function setMode(mode) {
    box.dataset.mode = mode;
    var up = mode === 'up';
    if (!name) get('authTitle').textContent = up ? 'Create your account' : 'Welcome back';
    get('authSub').textContent = up ? 'Join Dyna Play and feel the music your way.' : 'Sign in to continue to your music and videos.';
    get('authSwitch').textContent = up ? 'Already have an account? Sign in' : 'No account? Sign up';
  }

  function openAuth(mode) {
    if (!box) return alert('The Firebase login code is missing.');
    setMode(mode);
    get('authShade').style.display = 'flex';
  }

  if (box) {
    var logo = document.createElement('img');
    logo.src = 'logo.jpg';
    logo.className = 'logo2';
    box.prepend(logo);
    var sub = document.createElement('p');
    sub.id = 'authSub';
    get('authTitle').after(sub);
    get('authName').placeholder = 'Full name';
    get('authPass').insertAdjacentHTML('afterend', '<input id="authPass2" type="password" placeholder="Confirm password"><button id="authEye">👁 Show password</button>');
    get('authForm').insertAdjacentHTML('beforeend', '<button id="authSwitch"></button>');
    get('authEye').onclick = function () {
      var type = get('authPass').type === 'password' ? 'text' : 'password';
      get('authPass').type = get('authPass2').type = type;
    };
    get('authSwitch').onclick = function () { setMode(box.dataset.mode === 'up' ? 'in' : 'up'); };
    box.addEventListener('click', function (e) {
      if (e.target.id === 'authSign' && get('authPass').value !== get('authPass2').value) {
        e.stopPropagation();
        alert('The two passwords do not match.');
      }
    }, true);
    get('authOut').addEventListener('click', function () {
      localStorage.removeItem('dynaWelcomed');
      get('authShade').style.display = 'none';
      welcome.style.display = 'flex';
      setMode('in');
    });
    setMode('in');
  }

  function enter() {
    localStorage.setItem('dynaWelcomed', 'yes');
    welcome.style.display = 'none';
  }
  get('wStart').onclick = function () { openAuth('up'); };
  get('wLogin').onclick = function () { openAuth('in'); };
  get('wSkip').onclick = enter;
  if (!localStorage.getItem('dynaWelcomed')) welcome.style.display = 'flex';

  /* greeting */
  var greet = document.createElement('h1');
  greet.id = 'dGreet';
  var old = get('homeStats').previousElementSibling;
  if (old) old.style.display = 'none';
  get('homeStats').before(greet);

  /* side menu */
  var drawer = get('drawer');
  var user = document.createElement('div');
  user.id = 'mUser';
  user.innerHTML = '<div id="mAvatar"></div><div><b id="mName"></b><br><small id="mHint"></small></div>';
  if (drawer) {
    drawer.prepend(user);
    var paths = {
      Home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', Music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z',
      Videos: 'M3 6h13v12H3zM16 10l5-3v10l-5-3', Favourites: 'M12 20S3 14 3 8a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 6-9 12-9 12z',
      Playlists: 'M3 6h12M3 12h12M3 18h7M16 14l5 3.5-5 3.5z', Storage: 'M4 5h16v6H4zM4 13h16v6H4zM8 8h0M8 16h0',
      Settings: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M8 16v4'
    };
    var items = Array.from(drawer.querySelectorAll('button')).filter(function (b) { return b.id !== 'profileBtn'; });
    items.forEach(function (b) {
      var label = Object.keys(paths).find(function (k) { return b.textContent.indexOf(k) >= 0; });
      if (!label) return;
      b.className = label === 'Home' ? 'mItem on' : 'mItem';
      b.innerHTML = '<i>' + icon(paths[label]) + '</i>' + label;
      b.addEventListener('click', function () {
        items.forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    var out = document.createElement('button');
    out.className = 'mItem mOut';
    drawer.appendChild(out);
    var account = function () {
      document.body.classList.remove('menu-open');
      openAuth('in');
    };
    user.onclick = account;
    out.onclick = function () {
      if (!name) return account();
      document.body.classList.remove('menu-open');
      get('authOut').click();
    };
  }

  /* follow the login state */
  function refresh() {
    var btn = get('profileBtn');
    var text = btn ? btn.textContent.replace('👤', '').trim() : '';
    name = text && text.indexOf('Profile') !== 0 ? text : '';
    var hour = new Date().getHours();
    var time = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    greet.textContent = time + (name ? ',\n' + name + ' 👋' : ' 👋');
    get('mName').textContent = name || 'Guest';
    get('mHint').textContent = name ? 'Signed in' : 'Tap to sign in';
    get('mAvatar').textContent = (name || 'D').charAt(0).toUpperCase();
    var outBtn = drawer && drawer.querySelector('.mOut');
    if (outBtn) outBtn.innerHTML = '<i>' + icon('M10 4H4v16h6M14 8l4 4-4 4M18 12H9') + '</i>' + (name ? 'Log out' : 'Log in');
    if (name) {
      enter();
      if (box && welcome.dataset.seen !== name) get('authShade').style.display = 'none';
      welcome.dataset.seen = name;
    } else {
      welcome.dataset.seen = '';
    }
  }
  if (get('profileBtn')) new MutationObserver(refresh).observe(get('profileBtn'), { childList: true });
  refresh();
});
