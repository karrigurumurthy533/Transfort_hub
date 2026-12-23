import mongoose from 'mongoose';
import { closeDatabaseConnection, connectDatabase } from '../config/db.js';

const INDEX_NAME = 'uniq_driver_salary_period';

function monthFor(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

async function migrateSalaryPeriodIndex() {
  await connectDatabase();
  const collection = mongoose.connection.collection('transactions');
  const webhookCollectionName = 'payoutwebhookevents';
  const webhookCollectionExists = await mongoose.connection.db.listCollections({ name: webhookCollectionName }).hasNext();
  const webhookCollection = mongoose.connection.collection(webhookCollectionName);
  const cursor = collection.find({}, { projection: { _id: 1, driver_id: 1, period_start: 1, salary_period: 1 } });
  const records = [];
  const groups = new Map();
  const invalid = [];

  for await (const record of cursor) {
    const salaryPeriod = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(record.salary_period || ''))
      ? String(record.salary_period)
      : monthFor(record.period_start);
    if (!record.driver_id || !salaryPeriod) {
      invalid.push({ transaction_id: String(record._id), driver_id: String(record.driver_id || ''), period_start: record.period_start || null });
      continue;
    }
    records.push({ id: record._id, driverId: String(record.driver_id), salaryPeriod });
    const key = `${String(record.driver_id)}:${salaryPeriod}`;
    const ids = groups.get(key) || [];
    ids.push(String(record._id));
    groups.set(key, ids);
  }

  if (invalid.length) {
    console.error('Transactions needing manual period repair:', JSON.stringify(invalid, null, 2));
    process.exitCode = 1;
    return;
  }
  const duplicates = [...groups.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([key, transactionIds]) => ({ driver_and_salary_period: key, transaction_ids: transactionIds }));
  if (duplicates.length) {
    console.error('Duplicate salary periods need manual reconciliation; no transaction records were modified:');
    console.error(JSON.stringify(duplicates, null, 2));
    process.exitCode = 1;
    return;
  }

  if (webhookCollectionExists) {
    const duplicateWebhookEvents = await webhookCollection.aggregate([
      { $group: { _id: '$provider_event_id', ids: { $push: '$_id' }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
    ]).toArray();
    if (duplicateWebhookEvents.length) {
      console.error('Duplicate provider webhook event IDs need manual reconciliation; no transaction records were modified:');
      console.error(JSON.stringify(duplicateWebhookEvents.map(({ _id, ids }) => ({ provider_event_id: _id, event_record_ids: ids.map(String) })), null, 2));
      process.exitCode = 1;
      return;
    }
  }

  if (records.length) {
    await collection.bulkWrite(records.map((record) => ({
      updateOne: {
        filter: { _id: record.id },
        update: { $set: { salary_period: record.salaryPeriod } },
      },
    })), { ordered: true });
  }

  await collection.createIndex(
    { driver_id: 1, salary_period: 1 },
    { unique: true, name: INDEX_NAME, partialFilterExpression: { salary_period: { $type: 'string' } } },
  );
  await webhookCollection.createIndex({ provider_event_id: 1 }, { unique: true, name: 'provider_event_id_1' });
  console.log(`Created ${INDEX_NAME} and provider_event_id_1; no duplicate salary periods or webhook event IDs were found.`);
}

void migrateSalaryPeriodIndex()
  .catch((error) => {
    console.error('Salary period index migration failed:', error);
    process.exitCode = 1;
  })
  .finally(closeDatabaseConnection);
