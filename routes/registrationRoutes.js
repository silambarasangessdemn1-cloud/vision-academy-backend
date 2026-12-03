import express from 'express';
import {
  createCourseRegistration,
  recordRegistrationPayment,
  updateRegistrationStep1,
} from '../controllers/registrationController.js';
import {protectAdmin} from '../middleware/adminAuthMiddleware.js';
import {protectUser} from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protectUser, createCourseRegistration);
router.put('/:id', protectUser, updateRegistrationStep1);
router.patch('/:id/payment', protectAdmin, recordRegistrationPayment);

export default router;
