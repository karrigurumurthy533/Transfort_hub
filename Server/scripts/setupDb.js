import { closeDatabaseConnection, connectDatabase } from '../config/db.js';
import {
  Attendance,
  AuditLog,
  DriverRequest,
  ErrorLog,
  Leave,
  PasswordResetToken,
  Service,
  Session,
  Upload,
  User,
  Vehicle,
} from '../models/index.js';

async function setupDatabase() {
  await connectDatabase();
  const models = [
    User,
    Session,
    PasswordResetToken,
    Service,
    Upload,
    Vehicle,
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
