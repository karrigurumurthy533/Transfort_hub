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
} from '../models/index.js';

async function setupDatabase() {
  await connectDatabase();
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
  ];
  for (const model of models) {
    await model.createIndexes();
  }
  console.log('MongoDB collections and indexes are ready.');
}

void setupDatabase()
  .catch((error) => {
    console.error('MongoDB setup failed:', error);
    process.exitCode = 1;
  })
  .finally(closeDatabaseConnection);
