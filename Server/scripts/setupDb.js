import { closeDatabaseConnection, connectDatabase } from '../config/db.js';
import {
  Admin,
  Attendance,
  AuditLog,
  Bank,
  Driver,
  Order,
  DriverRequest,
  ErrorLog,
  Leave,
  PasswordResetToken,
  Service,
  Session,
  Upload,
  Vehicle,
} from '../models/index.js';

async function setupDatabase() {
  await connectDatabase();
  await Driver.collection.updateMany({}, {
    $unset: {
      license_number: '',
      license_expiry: '',
      assigned_unit_id: '',
      vehicle: '',
    },
  });
  const models = [
    Admin,
    Driver,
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
