import {isDbConnected} from '../config/db.js';
import {Course} from '../models/Course.js';
import {Program} from '../models/Program.js';
import {Gallery} from '../models/Gallery.js';
import {Admission} from '../models/Admission.js';
import {CourseRegistration} from '../models/CourseRegistration.js';
import {User} from '../models/User.js';
import {memoryStore} from '../utils/memoryStore.js';

// @desc    Get dashboard statistics & recent activity overview
// @route   GET /api/admin/stats
// @access  Private (Admin)
export async function getAdminStats(req, res) {
  try {
    if (isDbConnected()) {
      const [coursesCount, programsCount, galleryCount, admissionCount, usersCount, registrationsCount] = await Promise.all([
        Course.countDocuments(),
        Program.countDocuments(),
        Gallery.countDocuments(),
        Admission.countDocuments(),
        User.countDocuments(),
        CourseRegistration.countDocuments(),
      ]);

      const [recentCourses, recentGallery, recentRegistrations] = await Promise.all([
        Course.find().sort({createdAt: -1}).limit(3).select('title code feeLongTerm createdAt isPublished'),
        Gallery.find().sort({createdAt: -1}).limit(3).select('title category imageUrl createdAt'),
        CourseRegistration.find().sort({createdAt: -1}).limit(3).select('studentName course program paymentStatus createdAt'),
      ]);

      return res.json({
        success: true,
        stats: {
          courses: coursesCount,
          programs: programsCount,
          gallery: galleryCount,
          admissions: admissionCount,
          users: usersCount,
          registrations: registrationsCount,
        },
        recentActivities: [
          ...recentRegistrations.map((r) => ({
            id: r._id,
            type: 'registration',
            title: `Registration: ${r.studentName} (${r.course} · ${r.program})`,
            time: r.createdAt,
            status: r.paymentStatus,
          })),
          ...recentCourses.map((c) => ({
            id: c._id,
            type: 'course',
            title: `Course: ${c.title} (${c.code})`,
            time: c.createdAt,
            status: c.isPublished ? 'Published' : 'Draft',
          })),
          ...recentGallery.map((g) => ({
            id: g._id,
            type: 'gallery',
            title: `Gallery: ${g.title}`,
            time: g.createdAt,
            status: g.category,
          })),
        ],
      });
    }

    // Memory Store counts
    const coursesCount = memoryStore.courses.length;
    const programsCount = memoryStore.programs.length;
    const galleryCount = memoryStore.gallery.length;
    const admissionCount = memoryStore.admission.length;
    const usersCount = memoryStore.users.length;
    const registrationsCount = memoryStore.registrations.length;

    const recentRegistrationActivities = memoryStore.registrations.slice(0, 3).map((r) => ({
      id: r._id,
      type: 'registration',
      title: `Registration: ${r.studentName} (${r.course} · ${r.program})`,
      time: r.createdAt,
      status: r.paymentStatus,
    }));

    const recentActivities = [
      ...recentRegistrationActivities,
      {
        id: 'act-1',
        type: 'course',
        title: 'Course: NEET Medical Entrance Preparation',
        time: new Date().toISOString(),
        status: 'Active',
      },
      {
        id: 'act-2',
        type: 'program',
        title: 'Program: Long-Term Foundation 2026-27',
        time: new Date().toISOString(),
        status: 'Active',
      },
      {
        id: 'act-3',
        type: 'gallery',
        title: 'Gallery: Focused Study Hall Environment',
        time: new Date().toISOString(),
        status: 'Classrooms',
      },
      {
        id: 'act-4',
        type: 'admission',
        title: 'Admission: 2026-27 Batch Enrollment Open',
        time: new Date().toISOString(),
        status: 'Published',
      },
    ];

    return res.json({
      success: true,
      stats: {
        courses: coursesCount,
        programs: programsCount,
        gallery: galleryCount,
        admissions: admissionCount,
        users: usersCount,
        registrations: registrationsCount,
      },
      recentActivities,
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}
