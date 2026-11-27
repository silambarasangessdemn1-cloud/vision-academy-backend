import express from 'express';
import {getAdmissionById, getAdmissionInfo} from '../controllers/admissionController.js';

const router = express.Router();

router.get('/', getAdmissionInfo);
router.get('/:id', getAdmissionById);

export default router;
