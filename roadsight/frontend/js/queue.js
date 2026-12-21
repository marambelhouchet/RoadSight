// File locale IndexedDB (F14) : aucune détection perdue en cas de coupure réseau.
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open('roadsight', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('q', { keyPath: 'client_id' });
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction('q', mode); const out = fn(t.objectStore('q'));
    t.oncomplete = () => res(out.result); t.onerror = () => rej(t.error);
  });
};
export const enqueue = d => tx('readwrite', s => s.put(d));
export const all = () => tx('readonly', s => s.getAll());
export const remove = id => tx('readwrite', s => s.delete(id));
