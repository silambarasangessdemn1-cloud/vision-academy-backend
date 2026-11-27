import {isDbConnected} from '../config/db.js';
import {Course} from '../models/Course.js';
import {Program} from '../models/Program.js';
import {Gallery} from '../models/Gallery.js';
import {Admission} from '../models/Admission.js';
import {User} from '../models/User.js';
import {memoryStore} from '../utils/memoryStore.js';

// @desc    Get dashboard statistics & recent activity overview
// @route   GET /api/admin/stats
// @access  Private (Admin)
export async function getAdminStats(req, res) {
  try {
    if (isDbConnected()) {
      const [coursesCount, programsCount, galleryCount, admissionCount, usersCount] = await Promise.all([
        Course.countDocuments(),
        Program.countDocuments(),
        Gallery.countDocuments(),
        Admission.countDocuments(),
        User.countDocuments(),
      ]);

      const [recentCourses, recentGallery] = await Promise.all([
        Course.find().sort({createdAt: -1}).limit(3).select('title code feeLongTerm createdAt isPublished'),
        Gallery.find().sort({createdAt: -1}).limit(3).select('title category imageUrl createdAt'),
      ]);

      return res.json({
        success: true,
        stats: {
          courses: coursesCount,
          programs: programsCount,
          gallery: galleryCount,
          admissions: admissionCount,
          users: usersCount,
        },
        recentActivities: [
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

    const recentActivities = [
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
      },
      recentActivities,
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}
