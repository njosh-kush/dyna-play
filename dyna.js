const ICON = {
 play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
 pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
 prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zM18 6l-8.5 6L18 18z"/></svg>',
 next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 6h2v12h-2zM6 6l8.5 6L6 18z"/></svg>',
 shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
 repeat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
 repeatOne: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><path d="M11 10h1v6h-1z" fill="currentColor" stroke="none"/></svg>',
 rotate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/></svg>',
 heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6.5 5.5 5.5 0 0 1 21.5 12c-2.5 4.5-9.5 9-9.5 9z"/></svg>',
 heartFill: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6.5 5.5 5.5 0 0 1 21.5 12c-2.5 4.5-9.5 9-9.5 9z"/></svg>',
 trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/></svg>',
 sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
 moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
};
let songs = [
 {title:"Sample Song 1", artist:"Online", src:"https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3", cover:"https://picsum.photos/100?1", type:"online", dbId:null, fav:false, playlist:"", lyrics:""},
 {title:"Sample Song 2", artist:"Online", src:"https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3", cover:"https://picsum.photos/100?2", type:"online", dbId:null, fav:false, playlist:"", lyrics:""},
];
let videos = [
 {title:"Big Buck Bunny", src:"https://www.w3schools.com/html/mov_bbb.mp4", thumb:"https://picsum.photos/100?3", dbId:null, fav:false},
 {title:"Bear Video", src:"https://www.w3schools.com/html/movie.mp4", thumb:"https://picsum.photos/100?4", dbId:null, fav:false},
];
let playlists = [];
let currentIndex = 0;
let currentType = 'music';
let isShuffle = false;
let repeatMode = 'off';
let musicSearch = '';
let videoSearch = '';
let musicFilter = 'all';
let isLight = false;
let showRecent = true;
let showThumbs = true;
let showFloat = true;
let resumeMode = 'resume';
let rememberBrightness = false, rememberBgPlay = false, rememberAspect = true, rememberSpeed = true;
let orientationMode = 'auto', seekTime = 10, playSpeed = 1, brightVal = 100, aspectVal = 'contain';
let autoPip = false, showClock = true, showBattery = false, showNetwork = false, showNotif = false, lockMag = true;
let recentlyPlayed = [];
let autoRotate = true;
const audio = document.getElementById('audioPlayer');
const video = document.getElementById('videoPlayer');
const progress = document.getElementById('progress');
const playBtn = document.getElementById('playBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const repeatBtn = document.getElementById('repeatBtn');
const DEFAULT_COVER = "https://picsum.photos/100?5";
const DEFAULT_THUMB = "https://picsum.photos/100?6";
document.getElementById('prevBtn').innerHTML = ICON.prev;
document.getElementById('nextBtn').innerHTML = ICON.next;
document.getElementById('nowPrev').innerHTML = ICON.prev;
document.getElementById('nowNext').innerHTML = ICON.next;
document.getElementById('rotateBtn').innerHTML = ICON.rotate;
function updateShuffleUI(){ shuffleBtn.innerHTML = ICON.shuffle; shuffleBtn.classList.toggle('active-mode', isShuffle); shuffleBtn.classList.toggle('dim', !isShuffle); }
function updateRepeatUI(){ if(repeatMode=='one') repeatBtn.innerHTML = ICON.repeatOne; else repeatBtn.innerHTML = ICON.repeat; repeatBtn.classList.toggle('active-mode', repeatMode!='off'); repeatBtn.classList.toggle('dim', repeatMode=='off'); }
function updatePlayIcon(){ let isPlaying = (currentType=='music' ? !audio.paused : !video.paused); playBtn.innerHTML = isPlaying ? ICON.pause : ICON.play; document.getElementById('nowPlay').innerHTML = isPlaying ? ICON.pause : ICON.play; document.body.classList.toggle('playing', isPlaying); }
function applyMode(){ document.body.classList.toggle('light', isLight); document.getElementById('modeBtn').innerHTML = isLight ? ICON.moon : ICON.sun; }
function loadFromDB(){
 dbGetAll('files', function(list){ list.forEach(function(r){ let url = URL.createObjectURL(r.blob); if(r.type=='music') songs.push({title:r.title, artist:r.artist, src:url, cover:r.cover||DEFAULT_COVER, type:'local', dbId:r.id, fav:r.fav||false, playlist:r.playlist||"", lyrics:r.lyrics||""}); else videos.push({title:r.title, src:url, thumb:r.thumb||DEFAULT_THUMB, dbId:r.id, fav:r.fav||false}); }); render(); updateDBStats(); });
 dbGetAll('playlists', function(list){ playlists = list; render(); });
 loadSettings(function(list){ list.forEach(function(s){ if(s.key=='shuffle'){ isShuffle = s.value; updateShuffleUI(); } if(s.key=='repeat'){ repeatMode = s.value; updateRepeatUI(); } if(s.key=='mode'){ isLight = s.value; applyMode(); } if(s.key=='autoRotate'){ autoRotate = s.value; document.getElementById('autoRotate').checked = autoRotate; } }); });
}
function tryAutoRotate(){ if(!autoRotate || currentType!='video') return; try{ if(video.requestFullscreen) video.requestFullscreen(); if(screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function(){}); }catch(e){} }
function exitRotate(){ try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} try{ if(screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); }catch(e){} }
document.getElementById('autoRotate').onchange = function(){ autoRotate = this.checked; saveSetting('autoRotate', autoRotate); };
document.getElementById('rotateBtn').onclick = function(e){ e.stopPropagation(); if(currentType=='video'){ if(document.fullscreenElement) exitRotate(); else tryAutoRotate(); } else { alert('Rotate works for videos. Play a video first.'); } };
document.getElementById('modeBtn').onclick = function(){ isLight = !isLight; applyMode(); saveSetting('mode', isLight); };
document.getElementById('playerBar').onclick = function(e){ if(e.target.closest('button') || e.target.tagName=='INPUT') return; openNow(); };
document.getElementById('closeNow').onclick = function(){ document.getElementById('nowScreen').style.display='none'; };
document.getElementById('nowPrev').onclick = function(){ prev(); };
document.getElementById('nowNext').onclick = function(){ next(); };
document.getElementById('nowPlay').onclick = function(){ togglePlay(); };
document.getElementById('lyricsBox').oninput = function(){ if(currentType!='music') return; let s = songs[currentIndex]; s.lyrics = this.value; if(s.dbId){ dbGetAll('files', function(list){ let found = list.find(function(x){ return x.id==s.dbId; }); if(found){ found.lyrics = s.lyrics; dbPut('files', found); } }); } else { localStorage.setItem('dynasty_lyrics_'+s.title, s.lyrics); } };
function openNow(){ if(currentType=='music'){ let s = songs[currentIndex]; document.getElementById('nowCover').src = s.cover; document.getElementById('nowTitle').innerText = s.title; document.getElementById('nowArtist').innerText = s.artist; document.getElementById('lyricsBox').value = s.lyrics || localStorage.getItem('dynasty_lyrics_'+s.title) || ''; } else { let v = videos[currentIndex]; document.getElementById('nowCover').src = v.thumb; document.getElementById('nowTitle').innerText = v.title; document.getElementById('nowArtist').innerText = 'Video'; document.getElementById('lyricsBox').value = ''; } document.getElementById('nowScreen').style.display='flex'; }
document.getElementById('musicTabBtn').onclick = function(){ showTab('music', this); };
document.getElementById('videoTabBtn').onclick = function(){ showTab('video', this); };
document.getElementById('favTabBtn').onclick = function(){ showTab('fav', this); };
document.getElementById('dbTabBtn').onclick = function(){ showTab('db', this); updateDBStats(); };
document.getElementById('settingsTabBtn').onclick = function(){ showTab('settings', this); };

// SETTINGS TOGGLES
document.getElementById('setAppearance').onchange = function(){ isLight = this.checked; applyMode(); saveSetting('mode', isLight); };
document.getElementById('setRecent').onchange = function(){ showRecent = this.checked; saveSetting('showRecent', showRecent); applyDisplaySettings(); renderRecent(); };
document.getElementById('setThumbs').onchange = function(){ showThumbs = this.checked; saveSetting('showThumbs', showThumbs); applyDisplaySettings(); render(); };
document.getElementById('setFloat').onchange = function(){ showFloat = this.checked; saveSetting('showFloat', showFloat); applyDisplaySettings(); };
document.getElementById('floatPlayBtn').onclick = function(){ togglePlay(); };
// PLAYBACK SETTINGS
document.querySelectorAll('input[name="resumeMode"]').forEach(function(r){ r.onchange=function(){ resumeMode=this.value; saveSetting('resumeMode', resumeMode); }; });
document.getElementById('setBrightness').onchange=function(){ rememberBrightness=this.checked; saveSetting('rememberBrightness', rememberBrightness); };
document.getElementById('setBgPlay').onchange=function(){ rememberBgPlay=this.checked; saveSetting('rememberBgPlay', rememberBgPlay); };
document.getElementById('setAspectMem').onchange=function(){ rememberAspect=this.checked; saveSetting('rememberAspect', rememberAspect); };
document.getElementById('setSpeedMem').onchange=function(){ rememberSpeed=this.checked; saveSetting('rememberSpeed', rememberSpeed); };
document.getElementById('setOrientation').onchange=function(){ orientationMode=this.value; saveSetting('orientationMode', orientationMode); applyOrientation(); };
document.getElementById('setSeekTime').onchange=function(){ seekTime=parseInt(this.value); saveSetting('seekTime', seekTime); };
document.getElementById('setSpeed').onchange=function(){ playSpeed=parseFloat(this.value); applySpeed(); saveSetting('playSpeed', playSpeed); };
document.getElementById('setBrightVal').oninput=function(){ brightVal=parseInt(this.value); applyBrightness(); if(rememberBrightness) saveSetting('brightVal', brightVal); };
document.getElementById('setAspect').onchange=function(){ aspectVal=this.value; applyAspect(); if(rememberAspect) saveSetting('aspectVal', aspectVal); };
document.getElementById('setPip').onchange=function(){ autoPip=this.checked; saveSetting('autoPip', autoPip); };
document.getElementById('setShowClock').onchange=function(){ showClock=this.checked; saveSetting('showClock', showClock); updateOverlay(); };
document.getElementById('setShowBattery').onchange=function(){ showBattery=this.checked; saveSetting('showBattery', showBattery); updateOverlay(); };
document.getElementById('setShowNetwork').onchange=function(){ showNetwork=this.checked; saveSetting('showNetwork', showNetwork); updateOverlay(); };
document.getElementById('setShowNotif').onchange=function(){ showNotif=this.checked; saveSetting('showNotif', showNotif); };
document.getElementById('setLockMag').onchange=function(){ lockMag=this.checked; saveSetting('lockMag', lockMag); updateMediaSession(); };

document.getElementById('rewBtn').onclick=function(e){ e.stopPropagation(); seekBy(-seekTime); };
document.getElementById('ffBtn').onclick=function(e){ e.stopPropagation(); seekBy(seekTime); };
function seekBy(sec){ if(currentType=='music' && audio.duration) audio.currentTime=Math.max(0,Math.min(audio.duration,audio.currentTime+sec)); if(currentType=='video' && video.duration) video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+sec)); }
function applySpeed(){ audio.playbackRate=playSpeed; video.playbackRate=playSpeed; }
function applyBrightness(){ video.style.filter='brightness('+(brightVal/100)+')'; }
function applyAspect(){ video.style.objectFit=aspectVal; }
function applyOrientation(){
  if(currentType!='video') return;
  try{
    if(orientationMode=='landscape') screen.orientation.lock('landscape').catch(function(){});
    else if(orientationMode=='portrait') screen.orientation.lock('portrait').catch(function(){});
    else if(orientationMode=='video') screen.orientation.lock(video.videoWidth>video.videoHeight?'landscape':'portrait').catch(function(){});
    else if(screen.orientation.unlock) screen.orientation.unlock();
  }catch(e){}
}
function updateOverlay(){
  document.getElementById('ovClock').innerText = showClock ? new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '';
  document.getElementById('ovNetwork').innerText = showNetwork ? (navigator.onLine ? '📶 Online' : '📵 Offline') : '';
  if(showBattery && navigator.getBattery){ navigator.getBattery().then(function(b){ document.getElementById('ovBattery').innerText='🔋 '+Math.round(b.level*100)+'%'; }); } else document.getElementById('ovBattery').innerText='';
}
setInterval(updateOverlay, 10000);
function updateMediaSession(){
  if(!('mediaSession' in navigator) || !lockMag) return;
  let t = currentType=='music' ? songs[currentIndex] : videos[currentIndex]; if(!t) return;
  navigator.mediaSession.metadata = new MediaMetadata({title:t.title, artist:t.artist||'Dyna Play', album:'Dyna Play', artwork:[{src:t.cover||t.thumb||'', sizes:'100x100', type:'image/jpeg'}]});
}
document.addEventListener('visibilitychange', function(){
  if(document.hidden){
    if(autoPip && currentType=='video' && !video.paused && document.pictureInPictureEnabled){ try{ video.requestPictureInPicture(); }catch(e){} }
    if(!rememberBgPlay && currentType=='video'){ /* keep playing if bg play off? we pause only if user wants */ }
  }
});

function applyDisplaySettings(){
  document.body.classList.toggle('no-thumbs', !showThumbs);
  document.body.classList.toggle('show-float', showFloat);
  document.getElementById('floatPlayBtn').innerText = (currentType=='music' ? !audio.paused : !video.paused) ? '⏸' : '▶';
  document.getElementById('setAppearance').checked = isLight;
  document.getElementById('setRecent').checked = showRecent;
  document.getElementById('setThumbs').checked = showThumbs;
  document.getElementById('setFloat').checked = showFloat;
}
function renderRecent(){
  let wrap = document.getElementById('recentWrap');
  if(!showRecent || recentlyPlayed.length==0){ wrap.style.display='none'; return; }
  wrap.style.display='block';
  let list = document.getElementById('recentList');
  list.innerHTML='';
  recentlyPlayed.slice(0,5).forEach(function(item){
    let d=document.createElement('div'); d.className='card';
    d.innerHTML='<img src="'+item.cover+'"><div class="card-info"><b>'+item.title+'</b><small>'+item.artist+'</small></div><button class="icon-btn">'+ICON.play+'</button>';
    d.querySelector('button').onclick=function(){ if(item.type=='music') playSong(songs.findIndex(function(s){ return s.title==item.title; })); else playVideo(videos.findIndex(function(v){ return v.title==item.title; })); };
    list.appendChild(d);
  });
}
document.getElementById('prevBtn').onclick = function(e){ e.stopPropagation(); prev(); };
document.getElementById('nextBtn').onclick = function(e){ e.stopPropagation(); next(); };
document.getElementById('playBtn').onclick = function(e){ e.stopPropagation(); togglePlay(); };
document.getElementById('localMusic').onchange = function(){ addLocal(this, 'music'); };
document.getElementById('localVideo').onchange = function(){ addLocal(this, 'video'); };
document.getElementById('musicSearch').oninput = function(){ musicSearch = this.value.toLowerCase(); render(); };
document.getElementById('videoSearch').oninput = function(){ videoSearch = this.value.toLowerCase(); render(); };
document.getElementById('musicFilter').onchange = function(){ musicFilter = this.value; render(); };
document.getElementById('clearMusic').onclick = function(){ if(!confirm('Delete all saved music?')) return; clearDBByType('music', function(){ songs = songs.filter(function(s){ return s.type=='online'; }); render(); updateDBStats(); }); };
document.getElementById('clearVideo').onclick = function(){ if(!confirm('Delete all saved videos?')) return; clearDBByType('video', function(){ videos = videos.filter(function(v){ return !v.dbId; }); render(); updateDBStats(); }); };
document.getElementById('clearAll').onclick = function(){ if(!confirm('Delete EVERYTHING?')) return; clearAllDB(function(){ songs = songs.filter(function(s){ return s.type=='online'; }); videos = videos.filter(function(v){ return !v.dbId; }); playlists = []; render(); updateDBStats(); alert('Database cleared'); }); };
document.getElementById('createPlaylistBtn').onclick = function(){ let name = document.getElementById('newPlaylistName').value.trim(); if(!name) return alert('Type playlist name'); dbAdd('playlists', {name:name}, function(id){ playlists.push({id:id, name:name}); document.getElementById('newPlaylistName').value = ''; render(); updateDBStats(); }); };
document.getElementById('exportBtn').onclick = function(){ exportBackup(); };
document.getElementById('importFile').onchange = function(){ if(this.files[0]) importBackupFile(this.files[0], function(n){ alert('Import done: ' + n + ' files'); }); this.value = ''; };
shuffleBtn.onclick = function(e){ e.stopPropagation(); isShuffle = !isShuffle; updateShuffleUI(); saveSetting('shuffle', isShuffle); };
repeatBtn.onclick = function(e){ e.stopPropagation(); if(repeatMode == 'off') repeatMode = 'all'; else if(repeatMode == 'all') repeatMode = 'one'; else repeatMode = 'off'; updateRepeatUI(); saveSetting('repeat', repeatMode); };
function showTab(t, el){ ['music','video','fav','db','settings'].forEach(function(x){ document.getElementById(x+'Tab').style.display = (x==t?'block':'none'); }); document.querySelectorAll('.nav-item').forEach(function(e){ e.classList.remove('active'); }); el.classList.add('active'); }
function toggleFavSong(i){ let s = songs[i]; s.fav = !s.fav; if(s.dbId){ dbGetAll('files', function(list){ let found = list.find(function(x){ return x.id==s.dbId; }); if(found){ found.fav = s.fav; dbPut('files', found); } }); } else { let favs = JSON.parse(localStorage.getItem('dynasty_fav_online')||'[]'); if(s.fav) favs.push(s.title); else favs = favs.filter(function(x){ return x!=s.title; }); localStorage.setItem('dynasty_fav_online', JSON.stringify(favs)); } render(); }
function toggleFavVideo(i){ let v = videos[i]; v.fav = !v.fav; if(v.dbId){ dbGetAll('files', function(list){ let found = list.find(function(x){ return x.id==v.dbId; }); if(found){ found.fav = v.fav; dbPut('files', found); } }); } render(); }
function render(){
 let ml=document.getElementById('musicList'); ml.innerHTML='';
 songs.forEach(function(s,i){ if(musicSearch && (s.title.toLowerCase().indexOf(musicSearch)==-1 && s.artist.toLowerCase().indexOf(musicSearch)==-1)) return; if(musicFilter=='fav' && !s.fav) return; if(musicFilter=='local' && s.type!='local') return; if(musicFilter=='online' && s.type!='online') return; let div = document.createElement('div'); div.className = 'card'; div.innerHTML = '<img src="'+s.cover+'"><div class="card-info"><b>'+s.title+'</b><small>'+s.artist+'</small></div><button class="icon-btn fav '+(s.fav?'on':'')+'">'+(s.fav?ICON.heartFill:ICON.heart)+'</button><button class="icon-btn">'+ICON.play+'</button>' + (s.dbId ? '<button class="icon-btn ghost">'+ICON.trash+'</button>' : ''); let btns = div.querySelectorAll('button'); btns[1].onclick = function(){ playSong(i); }; btns[0].onclick = function(){ toggleFavSong(i); }; if(s.dbId){ btns[2].onclick = function(){ deleteFromDB(s.dbId); songs.splice(i,1); render(); updateDBStats(); }; } ml.appendChild(div); });
 if(ml.innerHTML=='') ml.innerHTML='<p style="text-align:center;color:#888">No music found</p>';
 let vl=document.getElementById('videoList'); vl.innerHTML='';
 videos.forEach(function(v,i){ if(videoSearch && v.title.toLowerCase().indexOf(videoSearch)==-1) return; let div = document.createElement('div'); div.className = 'card'; div.innerHTML = '<img src="'+v.thumb+'"><div class="card-info"><b>'+v.title+'</b></div><button class="icon-btn fav '+(v.fav?'on':'')+'">'+(v.fav?ICON.heartFill:ICON.heart)+'</button><button class="icon-btn">'+ICON.play+'</button>' + (v.dbId ? '<button class="icon-btn ghost">'+ICON.trash+'</button>' : ''); let btns = div.querySelectorAll('button'); btns[1].onclick = function(){ playVideo(i); }; btns[0].onclick = function(){ toggleFavVideo(i); }; if(v.dbId){ btns[2].onclick = function(){ deleteFromDB(v.dbId); videos.splice(i,1); render(); updateDBStats(); }; } vl.appendChild(div); });
 if(vl.innerHTML=='') vl.innerHTML='<p style="text-align:center;color:#888">No video found</p>';
 let fl=document.getElementById('favList'); fl.innerHTML=''; let favSongs = songs.filter(function(s){ return s.fav; }); let favVideos = videos.filter(function(v){ return v.fav; }); if(favSongs.length==0 && favVideos.length==0) fl.innerHTML='<p style="color:#888">No favourites yet. Tap heart on any song.</p>'; favSongs.forEach(function(s){ let d=document.createElement('div'); d.className='card'; d.innerHTML='<img src="'+s.cover+'"><div class="card-info"><b>'+s.title+'</b><small>'+s.artist+'</small></div><button class="icon-btn">'+ICON.play+'</button>'; d.querySelector('button').onclick=function(){ playSong(songs.indexOf(s)); }; fl.appendChild(d); }); favVideos.forEach(function(v){ let d=document.createElement('div'); d.className='card'; d.innerHTML='<img src="'+v.thumb+'"><div class="card-info"><b>'+v.title+'</b></div><button class="icon-btn">'+ICON.play+'</button>'; d.querySelector('button').onclick=function(){ playVideo(videos.indexOf(v)); }; fl.appendChild(d); });
 let pl=document.getElementById('playlistList'); pl.innerHTML=''; if(playlists.length==0) pl.innerHTML='<p style="color:#888">No playlists yet</p>'; playlists.forEach(function(p){ let d=document.createElement('div'); d.className='card'; d.innerHTML='<div class="card-info"><b>'+p.name+'</b><small>'+songs.filter(function(s){ return s.playlist==p.name; }).length+' songs</small></div><button class="icon-btn ghost">'+ICON.trash+'</button>'; d.querySelector('button').onclick=function(){ dbDelete('playlists', p.id); playlists = playlists.filter(function(x){ return x.id!=p.id; }); render(); }; pl.appendChild(d); });
 let sm=document.getElementById('storageMini'); if(sm && db){ dbGetAll('files', function(list){ let t=0; list.forEach(function(x){ if(x.blob) t+=x.blob.size; }); sm.innerText = (t/1024/1024).toFixed(0)+' MB'; }); }
}
function playSong(i){ currentIndex=i; currentType='music'; video.pause(); video.style.display='none'; audio.style.display='block'; audio.src=songs[i].src; audio.play();applySpeed(); updateMediaSession();document.body.classList.remove('playing-video'); document.getElementById('nowPlaying').innerText = songs[i].title + " • " + songs[i].artist; updatePlayIcon(); saveSetting('lastSong', {type:'music', index:i}); if(document.getElementById('nowScreen').style.display=='flex') openNow(); }
function playVideo(i){ currentIndex=i; currentType='video'; audio.pause(); audio.style.display='none'; video.style.display='block'; video.src=videos[i].src; video.play();applySpeed(); updateMediaSession();applyBrightness(); applyAspect(); applyOrientation(); document.body.classList.add('playing-video'); document.getElementById('nowPlaying').innerText = videos[i].title;recentlyPlayed = recentlyPlayed.filter(function(x){ return x.title!=songs[i].title; });
recentlyPlayed.unshift({title:songs[i].title, artist:songs[i].artist, cover:songs[i].cover, type:'music'});
renderRecent(); updatePlayIcon(); tryAutoRotate(); saveSetting('lastSong', {type:'video', index:i}); if(document.getElementById('nowScreen').style.display=='flex') openNow(); }
function togglePlay(){ if(currentType=='music'){ if(audio.paused){ audio.play(); } else { audio.pause(); } } else { if(video.paused){ video.play(); } else { video.pause(); } } updatePlayIcon(); }
function getNextIndex(len){ if(isShuffle){ if(len <= 1) return 0; let r = currentIndex; while(r == currentIndex){ r = Math.floor(Math.random()*len); } return r; } else { return (currentIndex+1)%len; } }
function next(){ if(currentType=='music') playSong(getNextIndex(songs.length)); else playVideo(getNextIndex(videos.length)); }
function prev(){ if(currentType=='music') playSong((currentIndex-1+songs.length)%songs.length); else playVideo((currentIndex-1+videos.length)%videos.length); }
function handleEnded(){ if(repeatMode == 'one'){ if(currentType=='music'){ audio.currentTime=0; audio.play(); } else { video.currentTime=0; video.play(); } } else if(repeatMode == 'all'){ next(); } else { if(currentType=='music'){ if(currentIndex < songs.length-1) next(); else { updatePlayIcon(); } } else { if(currentIndex < videos.length-1) next(); else { updatePlayIcon(); } } } }
function cleanName(name){ return name.replace(/\.[^/.]+$/, "").replace(/_/g, " "); }
function getMusicCover(file, callback){ if(typeof jsmediatags === 'undefined'){ callback(null, null, null); return; } jsmediatags.read(file, { onSuccess: function(tag){ let title = tag.tags.title || null; let artist = tag.tags.artist || null; let cover = null; if(tag.tags.picture){ let base64 = ""; let data = tag.tags.picture.data; for(let i=0;i<data.length;i++){ base64 += String.fromCharCode(data[i]); } cover = "data:" + tag.tags.picture.format + ";base64," + window.btoa(base64); } callback(title, artist, cover); }, onError: function(){ callback(null, null, null); } }); }
function getVideoThumb(url, callback){ let v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url; v.onloadeddata = function(){ v.currentTime = 1; }; v.onseeked = function(){ try{ let c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); callback(c.toDataURL('image/jpeg', 0.7)); }catch(e){ callback(null); } }; v.onerror = function(){ callback(null); }; setTimeout(function(){ callback(null); }, 3000); }
function addLocal(input,type){ let files = Array.from(input.files); if(files.length==0) return; let done = 0; function checkDone(){ done++; if(done==files.length){ alert("Added + Saved "+files.length+" files!"); updateDBStats(); } } files.forEach(function(file){ let url = URL.createObjectURL(file); if(type=='music'){ getMusicCover(file, function(title, artist, cover){ let finalTitle = title || cleanName(file.name); let finalArtist = artist || "My Phone"; let finalCover = cover || DEFAULT_COVER; dbAdd('files', {type:'music', title:finalTitle, artist:finalArtist, cover:finalCover, blob:file, fav:false, playlist:"", lyrics:""}, function(id){ songs.push({title:finalTitle, artist:finalArtist, src:url, cover:finalCover, type:'local', dbId:id, fav:false, playlist:"", lyrics:""}); render(); checkDone(); }); }); } else { getVideoThumb(url, function(thumb){ let finalThumb = thumb || DEFAULT_THUMB; let finalTitle = cleanName(file.name); dbAdd('files', {type:'video', title:finalTitle, thumb:finalThumb, blob:file, fav:false}, function(id){ videos.push({title:finalTitle, src:url, thumb:finalThumb, dbId:id, fav:false}); render(); checkDone(); }); }); } }); input.value = ''; }
audio.ontimeupdate = function(){ if(audio.duration) progress.value = (audio.currentTime / audio.duration) * 100; };
video.ontimeupdate = function(){ if(video.duration) progress.value = (video.currentTime / video.duration) * 100; };
progress.oninput = function(e){ e.stopPropagation(); if(currentType=='music' && audio.duration) audio.currentTime = (progress.value/100)*audio.duration; if(currentType=='video' && video.duration) video.currentTime = (progress.value/100)*video.duration; };
audio.onended = handleEnded;
video.onended = handleEnded;
video.onpause = function(){ updatePlayIcon(); };
video.onplay = function(){ updatePlayIcon(); };
audio.onpause = function(){ updatePlayIcon(); };
audio.onplay = function(){ updatePlayIcon(); };
document.addEventListener('fullscreenchange', function(){ if(!document.fullscreenElement){ try{ if(screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); }catch(e){} } });
openDB(function(){ loadFromDB(); });
// Load display settings
loadSettings(function(list){ list.forEach(function(s){ if(s.key=='showRecent') showRecent=s.value;if(s.key=='resumeMode') resumeMode=s.value;
if(s.key=='rememberBrightness') rememberBrightness=s.value;
if(s.key=='rememberBgPlay') rememberBgPlay=s.value;
if(s.key=='rememberAspect') rememberAspect=s.value;
if(s.key=='rememberSpeed') rememberSpeed=s.value;
if(s.key=='orientationMode') orientationMode=s.value;
if(s.key=='seekTime') seekTime=s.value;
if(s.key=='playSpeed') playSpeed=s.value;
if(s.key=='brightVal') brightVal=s.value;
if(s.key=='aspectVal') aspectVal=s.value;
if(s.key=='autoPip') autoPip=s.value;
if(s.key=='showClock') showClock=s.value;
if(s.key=='showBattery') showBattery=s.value;
if(s.key=='showNetwork') showNetwork=s.value;
if(s.key=='showNotif') showNotif=s.value;
if(s.key=='lockMag') lockMag=s.value;
if(s.key=='showThumbs') showThumbs=s.value; 
if(s.key=='showFloat') showFloat=s.value; });
// Sync Playback UI
document.querySelector('input[name="resumeMode"][value="'+resumeMode+'"]').checked=true;
document.getElementById('setBrightness').checked=rememberBrightness;
document.getElementById('setBgPlay').checked=rememberBgPlay;
document.getElementById('setAspectMem').checked=rememberAspect;
document.getElementById('setSpeedMem').checked=rememberSpeed;
document.getElementById('setOrientation').value=orientationMode;
document.getElementById('setSeekTime').value=seekTime;
document.getElementById('setSpeed').value=playSpeed;
document.getElementById('setBrightVal').value=brightVal;
document.getElementById('setAspect').value=aspectVal;
document.getElementById('setPip').checked=autoPip;
document.getElementById('setShowClock').checked=showClock;
document.getElementById('setShowBattery').checked=showBattery;
document.getElementById('setShowNetwork').checked=showNetwork;
document.getElementById('setShowNotif').checked=showNotif;
document.getElementById('setLockMag').checked=lockMag;
applySpeed(); applyBrightness(); applyAspect(); updateOverlay();applyDisplaySettings(); renderRecent(); });
updateShuffleUI(); updateRepeatUI(); updatePlayIcon();applyMode();
render();