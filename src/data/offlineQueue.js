const databaseName = 'venterapp-local';
const databaseVersion = 2;
const queueStore = 'pendingSales';
const productStore = 'products';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, databaseVersion);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(queueStore)) {
        database.createObjectStore(queueStore, { keyPath: 'idempotencyKey' });
      }
      if (database.objectStoreNames.contains(productStore)) {
        database.deleteObjectStore(productStore);
      }
      database.createObjectStore(productStore, { keyPath: 'cacheKey' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(storeName, mode, action) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode);
    const request = action(transaction.objectStore(storeName));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => reject(transaction.error);
  });
}

export const offlineQueue = {
  getAll: () => withStore(queueStore, 'readonly', (store) => store.getAll()),
  add: (sale) => withStore(queueStore, 'readwrite', (store) => store.put(sale)),
  update: (sale) => withStore(queueStore, 'readwrite', (store) => store.put(sale)),
  remove: (idempotencyKey) => withStore(queueStore, 'readwrite', (store) => store.delete(idempotencyKey)),
  cacheProducts: (tenantId, products) => {
    return openDatabase().then((database) => new Promise((resolve, reject) => {
      const transaction = database.transaction(productStore, 'readwrite');
      const store = transaction.objectStore(productStore);
      const request = store.getAll();
      request.onsuccess = () => {
        request.result
          .filter((product) => product.tenantId === tenantId)
          .forEach((product) => store.delete(product.cacheKey));
        products.forEach((product) => store.put({
          ...product,
          tenantId,
          cacheKey: `${tenantId}:${product.id}`
        }));
      };
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => {
        database.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
    }));
  },
  getProducts: (tenantId) => withStore(productStore, 'readonly', (store) => store.getAll())
    .then((products) => products.filter((product) => product.tenantId === tenantId))
};
