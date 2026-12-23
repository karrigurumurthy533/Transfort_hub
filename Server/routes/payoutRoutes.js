import { Router } from 'express';
import { authenticate, authorizeRoles } from '../middlewares/authMiddleware.js';
import { confirmSalaryPayoutBeneficiary, createSalaryPayout, exportBankSalaryBatch, getBulkSalaryPayoutPreview, getSalaryPayoutBankDetails, listPayments, listSalaryPayouts, processBulkSalaryPayouts, processSalaryPayout, refreshSalaryPayout, razorpayPayoutWebhook } from '../controllers/payoutController.js';

const payoutRoutes = Router();

payoutRoutes.post('/webhook', razorpayPayoutWebhook);
payoutRoutes.use(authenticate, authorizeRoles('admin', 'project_manager'));
payoutRoutes.get('/list', listSalaryPayouts);
payoutRoutes.get('/bank-upload.xlsx', exportBankSalaryBatch);
payoutRoutes.get('/bulk/preview', getBulkSalaryPayoutPreview);
payoutRoutes.post('/bulk/process', processBulkSalaryPayouts);
payoutRoutes.get('/payments', listPayments);
payoutRoutes.get('/drivers/:driverId/bank-details', getSalaryPayoutBankDetails);
payoutRoutes.post('/create', createSalaryPayout);
payoutRoutes.post('/:payoutId/process', processSalaryPayout);
payoutRoutes.post('/:payoutId/beneficiary/confirm', confirmSalaryPayoutBeneficiary);
payoutRoutes.post('/:payoutId/refresh', refreshSalaryPayout);

export default payoutRoutes;
