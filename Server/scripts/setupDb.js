import { closeDatabaseConnection, connectDatabase } from '../config/db.js';
import {
  Admin,
  Attendance,
  AuditLog,
  Bank,
  Driver,
  DriverLocation,
  DriverLocationHistory,
  Order,
  DriverRequest,
  ErrorLog,
  Leave,
  PasswordResetToken,
  Service,
  Session,
  Upload,
  Vehicle,
  Transaction,
} from '../models/index.js';

async function setupDatabase() {
  await connectDatabase();
  await Driver.collection.updateMany({}, {
    $unset: {
      license_number: '',
      license_expiry: '',
      vehicle: '',
    },
  });
  // Existing fleet records are company / D-Mart vehicles unless explicitly marked otherwise.
  await Vehicle.collection.updateMany({ owner_type: { $exists: false } }, { $set: { owner_type: 'COMPANY' } });
  const models = [
    Admin,
    Driver,
    DriverLocation,
    DriverLocationHistory,
    Order,
    Session,
    PasswordResetToken,
    Service,
    Upload,
    Vehicle,
    Bank,
    DriverRequest,
    Attendance,
    Leave,
    ErrorLog,
    AuditLog,
    Transaction,
  ];
  for (const model of models) {
    await model.syncIndexes();
  }
  console.log('MongoDB collections and indexes are ready.');
}

void setupDatabase()
  .catch((error) => {
    console.error('MongoDB setup failed:', error);
    process.exitCode = 1;
  })
  .finally(closeDatabaseConnection);
