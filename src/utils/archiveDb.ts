import { HonorRecord, UnlinkedPhoto } from '../types/archive';

const DB_NAME = 'ChisianHonorArchiveDB';
const DB_VERSION = 1;
const STORE_RECORDS = 'honor_records';
const STORE_UNLINKED = 'unlinked_photos';
const STORE_META = 'archive_meta';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_RECORDS)) {
        db.createObjectStore(STORE_RECORDS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_UNLINKED)) {
        db.createObjectStore(STORE_UNLINKED, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadArchiveFromDb(): Promise<{
  records: HonorRecord[] | null;
  unlinkedPhotos: UnlinkedPhoto[];
  initialized: boolean;
}> {
  try {
    const db = await openDatabase();
    const tx = db.transaction([STORE_RECORDS, STORE_UNLINKED, STORE_META], 'readonly');

    const getMeta = new Promise<boolean>((resolve) => {
      const req = tx.objectStore(STORE_META).get('initialized');
      req.onsuccess = () => resolve(Boolean(req.result?.value));
      req.onerror = () => resolve(false);
    });

    const getRecords = new Promise<HonorRecord[]>((resolve) => {
      const req = tx.objectStore(STORE_RECORDS).getAll();
      req.onsuccess = () => resolve((req.result as HonorRecord[]) || []);
      req.onerror = () => resolve([]);
    });

    const getUnlinked = new Promise<UnlinkedPhoto[]>((resolve) => {
      const req = tx.objectStore(STORE_UNLINKED).getAll();
      req.onsuccess = () => resolve((req.result as UnlinkedPhoto[]) || []);
      req.onerror = () => resolve([]);
    });

    const [initialized, records, unlinkedPhotos] = await Promise.all([
      getMeta,
      getRecords,
      getUnlinked,
    ]);

    db.close();
    return {
      records: initialized ? records : null,
      unlinkedPhotos,
      initialized,
    };
  } catch {
    return { records: null, unlinkedPhotos: [], initialized: false };
  }
}

export async function saveRecordsToDb(records: HonorRecord[]): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORE_RECORDS, STORE_META], 'readwrite');
  const store = tx.objectStore(STORE_RECORDS);
  store.clear();
  for (const record of records) {
    store.put(record);
  }
  tx.objectStore(STORE_META).put({ key: 'initialized', value: true });

  return new Promise((resolve, reject) => {
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function saveUnlinkedPhotosToDb(photos: UnlinkedPhoto[]): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORE_UNLINKED], 'readwrite');
  const store = tx.objectStore(STORE_UNLINKED);
  store.clear();
  for (const photo of photos) {
    store.put(photo);
  }

  return new Promise((resolve, reject) => {
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/**
 * Compresses & normalizes uploaded trophy/medal images so large batches
 * from digital cameras or smartphones load fast and persist cleanly in IndexedDB.
 */
export function processImageFileToDataUrl(
  file: File,
  maxDimension = 1600,
  quality = 0.86
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`無法讀取影像檔案：${file.name}`));
    reader.onload = () => {
      const rawResult = reader.result as string;
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width <= maxDimension && height <= maxDimension && file.size < 450 * 1024) {
          resolve(rawResult);
          return;
        }
        if (width > height && width > maxDimension) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else if (height >= width && height > maxDimension) {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawResult);
          return;
        }
        ctx.fillStyle = '#FBF9F5';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error(`影像格式不支援：${file.name}`));
      img.src = rawResult;
    };
    reader.readAsDataURL(file);
  });
}
