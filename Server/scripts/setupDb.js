import { closeDatabaseConnection, connectDatabase } from '../config/db.js';
import {
  Admin,
  Attendance,
  AccessLog,
  ApplicationLog,
  AuditLog,
  Bank,
  Driver,
  DriverLocation,
  DriverLocationHistory,
  Order,
  PayoutWebhookEvent,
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
    ApplicationLog,
    AccessLog,
    Transaction,
    PayoutWebhookEvent,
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
