import { closeDatabaseConnection, connectDatabase } from '../config/db.js';
import { Vehicle } from '../models/Vehicle.js';

try {
  await connectDatabase();
  await Vehicle.syncIndexes();
  console.log('Vehicle registry indexes are ready.');
} catch (error) {
  console.error('Vehicle registry migration failed:', error);
  process.exitCode = 1;
} finally {
  await closeDatabaseConnection();
}
