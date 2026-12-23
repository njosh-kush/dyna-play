
/* DYNA PLAYER DATABASE - CORRECTED VERSION */

let db = null;
let dbOpening = false;
let dbCallbacks = [];

function openDB(callback) {
  if (db) {
    if (callback) callback();
    return;
  }

  if (dbOpening) {
    if (callback) dbCallbacks.push(callback);
    return;
  }

  if (callback) dbCallbacks.push(callback);

  if (!window.indexedDB) {
    finishDBOpen();
    return;
  }

  dbOpening = true;

  try {
    const req = indexedDB.open('DynastyDB', 1);

    req.onupgradeneeded = function (e) {
      const d = e.target.result;

      if (!d.objectStoreNames.contains('files')) {
        d.createObjectStore('files', {
          keyPath: 'id',
          autoIncrement: true
        });
      }

      if (!d.objectStoreNames.contains('playlists')) {
        d.createObjectStore('playlists', {
          keyPath: 'id',
          autoIncrement: true
        });
      }

      if (!d.objectStoreNames.contains('settings')) {
        d.createObjectStore('settings', {
          keyPath: 'key'
        });
      }
    };

    req.onsuccess = function (e) {
      db = e.target.result;

      db.onversionchange = function () {
        db.close();
        db = null;
      };

      finishDBOpen();
    };

    req.onerror = function () {
      db = null;
      finishDBOpen();
    };

    req.onblocked = function () {
      console.warn('Dyna Player database opening is blocked.');
    };

  } catch (error) {
    console.error('Database opening failed:', error);
    db = null;
    finishDBOpen();
  }
}

function finishDBOpen() {
  dbOpening = false;

  const callbacks = dbCallbacks.slice();
  dbCallbacks = [];

  callbacks.forEach(function (callback) {
    try {
      callback();
    } catch (error) {
      console.error(error);
    }
  });
}

function dbAdd(store, data, callback) {
  if (!db) {
    if (callback) callback(null);
    return;
  }

  try {
    const tx = db.transaction([store], 'readwrite');
    const req = tx.objectStore(store).add(data);
    let id = null;

    req.onsuccess = function () {
      id = req.result;
    };

    tx.oncomplete = function () {
      if (callback) callback(id);
    };

    tx.onerror = tx.onabort = function () {
      console.error('Could not add database item:', tx.error);
      if (callback) callback(null);
    };

  } catch (error) {
    console.error(error);
    if (callback) callback(null);
  }
}

function dbPut(store, data, callback) {
  if (!db) {
    if (callback) callback(false);
    return;
  }

  try {
    const tx = db.transaction([store], 'readwrite');
    tx.objectStore(store).put(data);

    tx.oncomplete = function () {
      if (callback) callback(true);
    };

    tx.onerror = tx.onabort = function () {
      console.error('Could not update database item:', tx.error);
      if (callback) callback(false);
    };

  } catch (error) {
    console.error(error);
    if (callback) callback(false);
  }
}

function dbGetAll(store, callback) {
  if (!db) {
    if (callback) callback([]);
    return;
  }

  try {
    const tx = db.transaction([store], 'readonly');
    const req = tx.objectStore(store).getAll();

    req.onsuccess = function () {
      if (callback) callback(req.result || []);
    };

    req.onerror = function () {
      console.error('Could not read database:', req.error);
      if (callback) callback([]);
    };

  } catch (error) {
    console.error(error);
    if (callback) callback([]);
  }
}

function dbDelete(store, id, callback) {
  if (!db) {
    if (callback) callback(false);
    return;
  }

  try {
    const tx = db.transaction([store], 'readwrite');
    tx.objectStore(store).delete(id);

    tx.oncomplete = function () {
      if (callback) callback(true);
    };

    tx.onerror = tx.onabort = function () {
      console.error('Could not delete database item:', tx.error);
      if (callback) callback(false);
    };

  } catch (error) {
    console.error(error);
    if (callback) callback(false);
  }
}

function deleteFromDB(id, callback) {
  dbDelete('files', id, callback);
}

function clearDBByType(type, callback) {
  dbGetAll('files', function (list) {
    if (!db) {
      if (callback) callback(false);
      return;
    }

    const ids = list
      .filter(function (item) {
        return item.type === type;
      })
      .map(function (item) {
        return item.id;
      });

    if (!ids.length) {
      if (callback) callback(true);
      return;
    }

    try {
      const tx = db.transaction(['files'], 'readwrite');
      const store = tx.objectStore('files');

      ids.forEach(function (id) {
        store.delete(id);
      });

      tx.oncomplete = function () {
        if (callback) callback(true);
      };

      tx.onerror = tx.onabort = function () {
        if (callback) callback(false);
      };

    } catch (error) {
      console.error(error);
      if (callback) callback(false);
    }
  });
}

function clearAllDB(callback) {
  if (!db) {
    if (callback) callback(false);
    return;
  }

  try {
    const tx = db.transaction(
      ['files', 'playlists', 'settings'],
      'readwrite'
    );

    tx.objectStore('files').clear();
    tx.objectStore('playlists').clear();
    tx.objectStore('settings').clear();

    tx.oncomplete = function () {
      if (callback) callback(true);
    };

    tx.onerror = tx.onabort = function () {
      console.error('Database clearing failed:', tx.error);
      if (callback) callback(false);
    };

  } catch (error) {
    console.error(error);
    if (callback) callback(false);
  }
}

function saveSetting(key, value) {
  dbPut('settings', {
    key: key,
    value: value
  });
}

function loadSettings(callback) {
  dbGetAll('settings', callback);
}

function updateDBStats() {
  dbGetAll('files', function (list) {
    let total = 0;
    let musicCount = 0;
    let videoCount = 0;

    list.forEach(function (item) {
      if (item.blob) total += item.blob.size || 0;
      if (item.type === 'music') musicCount++;
      if (item.type === 'video') videoCount++;
    });

    const mb = total / 1024 / 1024;

    const el = document.getElementById('dbStats');
    if (el) {
      el.innerText =
        musicCount + ' songs • ' +
        videoCount + ' videos • ' +
        mb.toFixed(1) + ' MB used / 1000 MB';
    }

    const fill = document.getElementById('dbFill');
    if (fill) {
      fill.style.width =
        Math.min(100, (mb / 1000) * 100) + '%';
    }
  });
}

/* BACKUP EXPORT */

function exportBackup() {
  dbGetAll('files', function (files) {
    dbGetAll('playlists', function (playlists) {
      const output = [];
      let completed = 0;
      let failed = false;

      if (!files.length) {
        downloadBackup({
          files: [],
          playlists: playlists
        });
        return;
      }

      files.forEach(function (file) {
        if (!file.blob) {
          failed = true;
          return;
        }

        const reader = new FileReader();

        reader.onload = function () {
          if (failed) return;

          output.push({
            type: file.type,
            title: file.title,
            artist: file.artist,
            cover: file.cover,
            thumb: file.thumb,
            fav: file.fav,
            playlist: file.playlist,
            lyrics: file.lyrics,
            blobData: reader.result,
            blobType: file.blob.type,
            blobName: file.blob.name
          });

          completed++;

          if (completed === files.length) {
            downloadBackup({
              files: output,
              playlists: playlists
            });
          }
        };

        reader.onerror = function () {
          failed = true;
          alert('Backup failed: one of your media files could not be read.');
        };

        reader.readAsDataURL(file.blob);
      });

      if (failed) {
        alert('Backup could not include all media files.');
      }
    });
  });
}

function downloadBackup(data) {
  const blob = new Blob(
    [JSON.stringify(data)],
    { type: 'application/json' }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  a.href = url;
  a.download = 'dyna-player-backup-' + Date.now() + '.json';

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 1000);
}

/* BACKUP IMPORT */

function importBackupFile(file, callback) {
  if (!file) {
    if (callback) callback(0);
    return;
  }

  const reader = new FileReader();

  reader.onerror = function () {
    alert('Could not read the backup file.');
    if (callback) callback(0);
  };

  reader.onload = function () {
    try {
      const data = JSON.parse(reader.result);

      if (!data || !Array.isArray(data.files)) {
        throw new Error('Invalid backup format');
      }

      const files = data.files;
      const playlists = Array.isArray(data.playlists)
        ? data.playlists
        : [];

      let completed = 0;
      let imported = 0;
      let failed = false;

      function finish() {
        if (callback) callback(imported);
      }

      if (!files.length) {
        importPlaylists(playlists, finish);
        return;
      }

      files.forEach(function (item) {
        try {
          if (!item.blobData) {
            completed++;
            if (completed === files.length) {
              importPlaylists(playlists, finish);
            }
            return;
          }

          const blob = dataURLToBlob(item.blobData);

          dbAdd('files', {
            type: item.type,
            title: item.title || 'Unknown',
            artist: item.artist || 'Unknown',
            cover: item.cover || '',
            thumb: item.thumb || '',
            fav: !!item.fav,
            playlist: item.playlist || '',
            lyrics: item.lyrics || '',
            blob: blob
          }, function (id) {
            completed++;

            if (id !== null) imported++;

            if (completed === files.length) {
              importPlaylists(playlists, finish);
            }
          });

        } catch (error) {
          completed++;
          failed = true;

          if (completed === files.length) {
            importPlaylists(playlists, finish);
          }
        }
      });

    } catch (error) {
      console.error(error);
      alert('This backup file is invalid or damaged.');
      if (callback) callback(0);
    }
  };

  reader.readAsText(file);
}

function importPlaylists(playlists, callback) {
  if (!playlists.length) {
    if (callback) callback();
    return;
  }

  let completed = 0;

  playlists.forEach(function (playlist) {
    dbAdd('playlists', {
      name: playlist.name || 'My Playlist'
    }, function () {
      completed++;

      if (completed === playlists.length && callback) {
        callback();
      }
    });
  });
}

function dataURLToBlob(dataURL) {
  if (typeof dataURL !== 'string' ||
      !dataURL.startsWith('data:')) {
    throw new Error('Invalid media data');
  }

  const parts = dataURL.split(',');
  const match = parts[0].match(/:(.*?);/);

  if (!match || !parts[1]) {
    throw new Error('Invalid media data URL');
  }

  const mime = match[1];
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Blob([bytes], { type: mime });
}
