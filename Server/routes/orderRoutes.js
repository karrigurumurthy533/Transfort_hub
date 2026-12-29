import { Router } from 'express';
import multer from 'multer';
import {
  approveOrderImport,
  completeAssignedDriverOrder,
  createManualOrder,
  extractOrderDocument,
  getOrderImport,
  getOrderDetails,
  listDriverOrders,
  listAllOrders,
  listOrderImports,
  respondToAssignedDriverOrder,
  uploadOrderDestinationPhotos,
  uploadOrderPickupPhotos,
} from '../controllers/orderController.js';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import ApiError from '../utils/ApiError.js';

const router = Router();
const allowedTypes = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'text/plain',
  'application/vnd.ms-excel',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/tiff',
]);
const uploadDocument = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 15 * 1024 * 1024 },
  fileFilter(_req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) return callback(new ApiError(400, 'Upload a PDF, XLSX, CSV, PNG, JPG, WEBP, or TIFF file'));
    callback(null, true);
  },
}).single('document');
const uploadPickupPhotos = multer({
  storage: multer.memoryStorage(),
  limits: { files: 6, fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, callback) {
    if (!['image/jpeg', 'image/png'].includes(file.mimetype)) {
      return callback(new ApiError(400, 'Pickup photos must be JPG or PNG images'));
    }
    callback(null, true);
  },
}).array('pickup_photos', 6);
const uploadDestinationPhotos = multer({
  storage: multer.memoryStorage(),
  limits: { files: 6, fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, callback) {
    if (!['image/jpeg', 'image/png'].includes(file.mimetype)) {
      return callback(new ApiError(400, 'Destination photos must be JPG or PNG images'));
    }
    callback(null, true);
  },
}).array('destination_photos', 6);

function handleDocumentUpload(req, res, next) {
  uploadDocument(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      return next(new ApiError(400, error.code === 'LIMIT_FILE_SIZE' ? 'Document must be 15 MB or smaller' : 'Upload exactly one document file'));
    }
    next(error);
  });
}

function handlePickupPhotoUpload(req, res, next) {
  uploadPickupPhotos(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Each pickup photo must be 5 MB or smaller'
        : 'Upload up to 6 images using the pickup_photos field';
      return next(new ApiError(400, message));
    }
    next(error);
  });
}

function handleDestinationPhotoUpload(req, res, next) {
  uploadDestinationPhotos(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const message = error.code === 'LIMIT_FILE_SIZE'
        ? 'Each destination photo must be 5 MB or smaller'
        : 'Upload up to 6 images using the destination_photos field';
      return next(new ApiError(400, message));
    }
    next(error);
  });
}

router.use(authenticate);
router.get('/getAllOrders', authorizeRoles('admin', 'project_manager', 'unit_manager'), listAllOrders);
router.get('/getOrder/:orderId', authorizeRoles('admin', 'project_manager', 'unit_manager'), getOrderDetails);
router.get('/listOrderImports', authorizeRoles('unit_manager', 'admin', 'project_manager'), listOrderImports);
router.post('/extractOrderDocument', authorizeRoles('unit_manager'), handleDocumentUpload, extractOrderDocument);
router.get('/getOrderImport/:importId', authorizeRoles('unit_manager', 'admin', 'project_manager'), getOrderImport);
router.post('/approveOrderImport/:importId', authorizeRoles('unit_manager', 'admin'), approveOrderImport);
router.post('/createManualOrder', authorizeRoles('unit_manager'), createManualOrder);
router.get('/getDriverOrders', authorizeRoles('driver'), listDriverOrders);
router.post('/:orderId/driverResponse', authorizeRoles('driver'), respondToAssignedDriverOrder);
router.post('/:orderId/pickupPhotos', authorizeRoles('driver'), handlePickupPhotoUpload, uploadOrderPickupPhotos);
router.post('/:orderId/destinationPhotos', authorizeRoles('driver'), handleDestinationPhotoUpload, uploadOrderDestinationPhotos);
router.post('/:orderId/completeDelivery', authorizeRoles('driver'), completeAssignedDriverOrder);

export default router;
