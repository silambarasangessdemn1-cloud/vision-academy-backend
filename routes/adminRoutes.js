import express from 'express';
import {adminLogin, adminLogout, getAdminMe} from '../controllers/adminAuthController.js';
import {createCourse, deleteCourse, updateCourse} from '../controllers/courseController.js';
import {createProgram, deleteProgram, updateProgram} from '../controllers/programController.js';
import {createGalleryItem, deleteGalleryItem, updateGalleryItem} from '../controllers/galleryController.js';
import {createAdmissionInfo, deleteAdmissionInfo, updateAdmissionInfo} from '../controllers/admissionController.js';
import {
  deleteCourseRegistration,
  getAllCourseRegistrations,
  updateRegistrationStatus,
} from '../controllers/registrationController.js';
import {getAdminStats} from '../controllers/statsController.js';
import {protectAdmin} from '../middleware/adminAuthMiddleware.js';
import {uploadMultipleImages, uploadSingleImage} from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Admin Authentication (Isolated)
router.post('/login', adminLogin);
router.get('/me', protectAdmin, getAdminMe);
router.post('/logout', protectAdmin, adminLogout);

// Admin Stats
router.get('/stats', protectAdmin, getAdminStats);

// Courses Management
router.post('/courses', protectAdmin, uploadSingleImage('image'), createCourse);
router.put('/courses/:id', protectAdmin, uploadSingleImage('image'), updateCourse);
router.delete('/courses/:id', protectAdmin, deleteCourse);

// Programs Management
router.post('/programs', protectAdmin, uploadSingleImage('image'), createProgram);
router.put('/programs/:id', protectAdmin, uploadSingleImage('image'), updateProgram);
router.delete('/programs/:id', protectAdmin, deleteProgram);

// Gallery Management
router.post('/gallery', protectAdmin, uploadMultipleImages('images', 10), createGalleryItem);
router.put('/gallery/:id', protectAdmin, uploadSingleImage('image'), updateGalleryItem);
router.delete('/gallery/:id', protectAdmin, deleteGalleryItem);

// Admission Management
router.post('/admission', protectAdmin, createAdmissionInfo);
router.put('/admission/:id', protectAdmin, updateAdmissionInfo);
router.delete('/admission/:id', protectAdmin, deleteAdmissionInfo);

// Course Registrations Management
router.get('/registrations', protectAdmin, getAllCourseRegistrations);
router.put('/registrations/:id', protectAdmin, updateRegistrationStatus);
router.delete('/registrations/:id', protectAdmin, deleteCourseRegistration);

export default router;
