'use strict';

const { FieldValue } = require('@google-cloud/firestore');

function documentStore(db, scope = db) {
  const ref = (collection, id) => scope.collection(collection).doc(id);
  const unpack = snapshot => snapshot.exists ? snapshot.data() : null;
  return {
    async get(collection, id) { return unpack(await ref(collection, id).get()); },
    async increment(collection, id, fields, counter) {
      await ref(collection, id).set({ ...fields, [counter]: FieldValue.increment(1) }, { merge: true });
    },
    async list(collection, { field, value, order, limit = 50 } = {}) {
      const base = scope.collection(collection);
      let query = field ? base.where(field, '==', value) : base;
      if (order) query = query.orderBy(order, 'desc');
      return (await query.limit(limit).get()).docs.map(doc => ({ id: doc.id, ...doc.data() }));
    },
    async *scan(collection, { field, value }) {
      for await (const doc of scope.collection(collection).where(field, '==', value).stream()) {
        yield { ...doc.data(), id: doc.id };
      }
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
