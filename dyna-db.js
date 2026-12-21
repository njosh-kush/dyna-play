let db = null;

function openDB(callback){
  try{
    if(!window.indexedDB){
      console.log("No IndexedDB - running without save");
      if(callback) callback();
      return;
    }
    let req = indexedDB.open('DynastyDB', 1);
    req.onupgradeneeded = function(e){
      let d = e.target.result;
      if(!d.objectStoreNames.contains('files')) d.createObjectStore('files', {keyPath:'id', autoIncrement:true});
      if(!d.objectStoreNames.contains('playlists')) d.createObjectStore('playlists', {keyPath:'id', autoIncrement:true});
      if(!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', {keyPath:'key'});
    };
    req.onsuccess = function(e){ db = e.target.result; if(callback) callback(); };
    req.onerror = function(){
      console.log("DB failed - running without save");
      db = null;
      if(callback) callback();
    };
    req.onblocked = function(){ if(callback) callback(); };
  }catch(e){
    console.log("DB error", e);
    db = null;
    if(callback) callback();
  }
}

function dbAdd(store, data, callback){
  if(!db){ if(callback) callback(Date.now()); return; }
  try{
    let tx = db.transaction([store], 'readwrite');
    let req = tx.objectStore(store).add(data);
    req.onsuccess = function(){ if(callback) callback(req.result); };
    req.onerror = function(){ if(callback) callback(Date.now()); };
  }catch(e){ if(callback) callback(Date.now()); }
}

function dbPut(store, data, callback){
  if(!db){ if(callback) callback(); return; }
  try{
    let tx = db.transaction([store], 'readwrite');
    tx.objectStore(store).put(data);
    tx.oncomplete = function(){ if(callback) callback(); };
  }catch(e){ if(callback) callback(); }
}

function dbGetAll(store, callback){
  if(!db){ callback([]); return; }
  try{
    let tx = db.transaction([store], 'readonly');
    let req = tx.objectStore(store).getAll();
    req.onsuccess = function(){ callback(req.result || []); };
    req.onerror = function(){ callback([]); };
  }catch(e){ callback([]); }
}

function dbDelete(store, id, callback){
  if(!db){ if(callback) callback(); return; }
  try{
    let tx = db.transaction([store], 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = function(){ if(callback) callback(); };
  }catch(e){ if(callback) callback(); }
}

function deleteFromDB(id, callback){ dbDelete('files', id, callback); }

function clearDBByType(type, callback){
  dbGetAll('files', function(list){
    let toDelete = list.filter(function(x){ return x.type==type; });
    if(toDelete.length==0){ if(callback) callback(); return; }
    let done = 0;
    toDelete.forEach(function(x){ dbDelete('files', x.id, function(){ done++; if(done==toDelete.length && callback) callback(); }); });
  });
}

function clearAllDB(callback){
  if(!db){ if(callback) callback(); return; }
  try{
    let tx = db.transaction(['files','playlists','settings'], 'readwrite');
    tx.objectStore('files').clear();
    tx.objectStore('playlists').clear();
    tx.objectStore('settings').clear();
    tx.oncomplete = function(){ if(callback) callback(); };
  }catch(e){ if(callback) callback(); }
}

function saveSetting(key, value){ dbPut('settings', {key:key, value:value}); }
function loadSettings(callback){ dbGetAll('settings', function(list){ callback(list); }); }

function updateDBStats(){
  dbGetAll('files', function(list){
    let total = 0;
    let musicCount = 0, videoCount = 0;
    list.forEach(function(x){ if(x.blob) total += x.blob.size; if(x.type=='music') musicCount++; if(x.type=='video') videoCount++; });
    let mb = total / 1024 / 1024;
    let el = document.getElementById('dbStats');
    if(el) el.innerText = musicCount + ' songs • ' + videoCount + ' videos • ' + mb.toFixed(1) + ' MB used / 1000 MB';
    let fill = document.getElementById('dbFill');
    if(fill) fill.style.width = Math.min(100, (mb/1000)*100) + '%';
  });
}

function exportBackup(){
  dbGetAll('files', function(files){
    dbGetAll('playlists', function(playlists){
      let outFiles = [];
      let done = 0;
      if(files.length==0){ downloadBackup({files:[], playlists:playlists}); return; }
      files.forEach(function(f){
        let reader = new FileReader();
        reader.onload = function(){
          outFiles.push({type:f.type, title:f.title, artist:f.artist, cover:f.cover, thumb:f.thumb, fav:f.fav, playlist:f.playlist, lyrics:f.lyrics, blobData:reader.result, blobType:f.blob.type, blobName:f.blob.name});
          done++;
          if(done==files.length) downloadBackup({files:outFiles, playlists:playlists});
        };
        reader.readAsDataURL(f.blob);
      });
    });
  });
  function downloadBackup(data){
    let blob = new Blob([JSON.stringify(data)], {type:'application/json'});
    let a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'dynasty-backup-' + Date.now() + '.json';
    a.click();
  }
}

function importBackupFile(file, callback){
  let reader = new FileReader();
  reader.onload = function(){
    try{
      let data = JSON.parse(reader.result);
      let count = 0;
      if(!data.files || data.files.length==0){ if(callback) callback(0); return; }
      data.files.forEach(function(f){
        let blob = dataURLToBlob(f.blobData);
        dbAdd('files', {type:f.type, title:f.title, artist:f.artist, cover:f.cover, thumb:f.thumb, fav:f.fav, playlist:f.playlist, lyrics:f.lyrics, blob:blob}, function(){ count++; if(count==data.files.length && callback) callback(count); });
      });
      if(data.playlists) data.playlists.forEach(function(p){ dbAdd('playlists', {name:p.name}); });
    }catch(e){ alert('Backup file is broken'); }
  };
  reader.readAsText(file);
}

function dataURLToBlob(dataURL){
  let arr = dataURL.split(',');
  let mime = arr[0].match(/:(.*?);/)[1];
  let bstr = atob(arr[1]);
  let n = bstr.length;
  let u8 = new Uint8Array(n);
  while(n--){ u8[n] = bstr.charCodeAt(n); }
  return new Blob([u8], {type:mime});
}