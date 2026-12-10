import {inferVideoMimeType} from './videoSource';

const DB_NAME = 'smart_pos_media_db';
const STORE_NAME = 'videos';
const VIDEO_KEY = 'promo_banner_video';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveUploadedVideo(file: File): Promise<boolean> {
  try {
    const mimeType = inferVideoMimeType(file.name, file.type);
    const typedBlob = new Blob([file], {type: mimeType});

    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(typedBlob, VIDEO_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
    return true;
  } catch {
    return false;
  }
}

export async function getUploadedVideo(): Promise<Blob | null> {
  try {
    const db = await openMediaDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(VIDEO_KEY);
      req.onsuccess = () => {
        db.close();
        const res = req.result;
        if (!res) {
          resolve(null);
          return;
        }
        if (res instanceof Blob) {
          resolve(res.type ? res : new Blob([res], {type: 'video/mp4'}));
          return;
        }
        if (typeof res === 'object' && res.buffer instanceof ArrayBuffer) {
          resolve(new Blob([res.buffer], {type: res.type || 'video/mp4'}));
          return;
        }
        resolve(null);
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return null;
  }
}

export async function clearUploadedVideo(): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(VIDEO_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Ignore
  }
}
