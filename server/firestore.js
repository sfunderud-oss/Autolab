'use strict';

function documentStore(db) {
  const ref = (collection, id) => db.collection(collection).doc(id);
  const unpack = snapshot => snapshot.exists ? snapshot.data() : null;
  return {
    async get(collection, id) { return unpack(await ref(collection, id).get()); },
    async list(collection, { field, value, limit = 50 } = {}) {
      const base = db.collection(collection);
      const query = field ? base.where(field, '==', value) : base;
      return (await query.limit(limit).get()).docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },
    run(work) {
      return db.runTransaction(async transaction => {
        // Firestore requires all reads before the first write.
        const writes = [];
        const result = await work({
          async get(collection, id) { return unpack(await transaction.get(ref(collection, id))); },
          put(collection, id, data) { writes.push(() => transaction.set(ref(collection, id), data)); },
          delete(collection, id) { writes.push(() => transaction.delete(ref(collection, id))); },
        });
        for (const write of writes) write();
        return result;
      });
    },
  };
}

module.exports = { documentStore };
