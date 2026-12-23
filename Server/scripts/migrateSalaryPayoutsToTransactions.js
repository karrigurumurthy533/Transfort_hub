import mongoose from 'mongoose';
import { closeDatabaseConnection, connectDatabase } from '../config/db.js';
import { Transaction } from '../models/index.js';

async function migrateSalaryPayoutsToTransactions() {
  await connectDatabase();

  const legacyCollection = mongoose.connection.collection('salarypayouts');
  const transactionCollection = mongoose.connection.collection('transactions');

  // Older SalaryPayout schemas created this unique index. It rejects every new
  // transaction without a salary_payout_id because MongoDB indexes null values.
  const indexes = await transactionCollection.indexes();
  for (const index of indexes) {
    if (index.key?.salary_payout_id === 1) {
      await transactionCollection.dropIndex(index.name);
      console.log(`Dropped legacy index ${index.name}.`);
    }
  }

  const cursor = legacyCollection.find({});
  for await (const payout of cursor) {
    const { salary_payout_id: _legacySalaryPayoutId, ...transaction } = payout;
    await transactionCollection.updateOne(
      { _id: payout._id },
      { $setOnInsert: transaction },
      { upsert: true },
    );
  }

  await Transaction.syncIndexes();
  console.log('Existing salary payouts are copied to the transactions collection.');
}

void migrateSalaryPayoutsToTransactions()
  .catch((error) => {
    console.error('Salary payout migration failed:', error);
    process.exitCode = 1;
  })
  .finally(closeDatabaseConnection);
