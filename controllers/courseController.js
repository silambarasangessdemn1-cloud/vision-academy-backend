import {isDbConnected} from '../config/db.js';
import {Course} from '../models/Course.js';
import {deleteFromCloudinary, uploadToCloudinary} from '../services/cloudinaryService.js';
import {memoryStore} from '../utils/memoryStore.js';

// @desc    Get all published courses (or all for admin)
// @route   GET /api/courses
// @access  Public
export async function getCourses(req, res) {
  try {
    const isAdmin = Boolean(req.query.all === 'true');

    if (isDbConnected()) {
      const query = isAdmin ? {} : {isPublished: true};
      const courses = await Course.find(query).sort({createdAt: -1});
      return res.json({success: true, count: courses.length, data: courses});
    }

    const data = isAdmin
      ? memoryStore.courses
      : memoryStore.courses.filter((c) => c.isPublished);

    return res.json({success: true, count: data.length, data});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Get single course by ID or code
// @route   GET /api/courses/:id
// @access  Public
export async function getCourseById(req, res) {
  try {
    const {id} = req.params;

    if (isDbConnected()) {
      const course = id.match(/^[0-9a-fA-F]{24}$/)
        ? await Course.findById(id)
        : await Course.findOne({code: id.toUpperCase()});

      if (!course) {
        return res.status(404).json({success: false, message: 'Course not found.'});
      }
      return res.json({success: true, data: course});
    }

    const course = memoryStore.courses.find(
      (c) => c._id === id || c.code.toUpperCase() === id.toUpperCase()
    );

    if (!course) {
      return res.status(404).json({success: false, message: 'Course not found.'});
    }

    return res.json({success: true, data: course});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Create new course with image upload
// @route   POST /api/admin/courses
// @access  Private (Admin)
export async function createCourse(req, res) {
  let uploadedCloudinary = null;
  try {
    const {
      code,
      number,
      title,
      subtitle,
      description,
      subjects,
      highlights,
      feeLongTerm,
      feeCrash,
      registrationFee,
      feeIncludes,
      imageAlt,
      accentGradient,
      accentText,
      accentBg,
      isPublished,
    } = req.body;

    if (!title || !code || !subtitle || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide course code, title, subtitle, and description.',
      });
    }

    let imageUrl = req.body.imageUrl || '/src/assets/images/course_neet_medical_1795262705840.jpg';
    let cloudinaryPublicId = null;

    // Handle uploaded file if present
    if (req.file) {
      uploadedCloudinary = await uploadToCloudinary(
        req.file.buffer,
        'website/courses',
        req.file.mimetype
      );
      imageUrl = uploadedCloudinary.imageUrl;
      cloudinaryPublicId = uploadedCloudinary.cloudinaryPublicId;
    }

    const parsedSubjects = typeof subjects === 'string' ? JSON.parse(subjects) : subjects || [];
    const parsedHighlights = typeof highlights === 'string' ? JSON.parse(highlights) : highlights || [];
    const parsedFeeIncludes = typeof feeIncludes === 'string' ? JSON.parse(feeIncludes) : feeIncludes || [];

    const courseData = {
      code: String(code).toUpperCase().trim(),
      number: number || `Course 0${Date.now().toString().slice(-2)}`,
      title: String(title).trim(),
      subtitle: String(subtitle).trim(),
      description: String(description).trim(),
      subjects: parsedSubjects,
      highlights: parsedHighlights,
      feeLongTerm: Number(feeLongTerm) || 0,
      feeCrash: Number(feeCrash) || 0,
      registrationFee: Number(registrationFee) || 2000,
      feeIncludes: parsedFeeIncludes,
      imageUrl,
      cloudinaryPublicId,
      imageAlt: imageAlt || `${title} at Vision Academy`,
      accentGradient: accentGradient || 'from-[#B91C1C] to-[#D41922]',
      accentText: accentText || 'text-[#D41922]',
      accentBg: accentBg || 'bg-red-50 dark:bg-red-950/40',
      isPublished: isPublished !== false && isPublished !== 'false',
    };

    if (isDbConnected()) {
      const course = await Course.create(courseData);
      return res.status(201).json({
        success: true,
        message: 'Course created successfully!',
        data: course,
      });
    }

    const newCourse = {
      _id: `c_${Date.now()}`,
      ...courseData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    memoryStore.courses.unshift(newCourse);

    return res.status(201).json({
      success: true,
      message: 'Course created successfully!',
      data: newCourse,
    });
  } catch (error) {
    // Prevent orphaned Cloudinary images if database operation fails
    if (uploadedCloudinary?.cloudinaryPublicId) {
      await deleteFromCloudinary(uploadedCloudinary.cloudinaryPublicId);
    }
    console.error('[Create Course Error]', error);
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Update course (with image replacement support)
// @route   PUT /api/admin/courses/:id
// @access  Private (Admin)
export async function updateCourse(req, res) {
  let uploadedCloudinary = null;
  let oldPublicId = null;

  try {
    const {id} = req.params;

    let existingCourse = null;
    if (isDbConnected()) {
      existingCourse = await Course.findById(id);
    } else {
      existingCourse = memoryStore.courses.find((c) => c._id === id);
    }

    if (!existingCourse) {
      return res.status(404).json({success: false, message: 'Course not found.'});
    }

    oldPublicId = existingCourse.cloudinaryPublicId;
    let imageUrl = req.body.imageUrl || existingCourse.imageUrl;
    let cloudinaryPublicId = existingCourse.cloudinaryPublicId;

    // Handle new image upload
    if (req.file) {
      uploadedCloudinary = await uploadToCloudinary(
        req.file.buffer,
        'website/courses',
        req.file.mimetype
      );
      imageUrl = uploadedCloudinary.imageUrl;
      cloudinaryPublicId = uploadedCloudinary.cloudinaryPublicId;
    }

    const updates = {...req.body};
    if (typeof updates.subjects === 'string') updates.subjects = JSON.parse(updates.subjects);
    if (typeof updates.highlights === 'string') updates.highlights = JSON.parse(updates.highlights);
    if (typeof updates.feeIncludes === 'string') updates.feeIncludes = JSON.parse(updates.feeIncludes);
    if (updates.feeLongTerm !== undefined) updates.feeLongTerm = Number(updates.feeLongTerm);
    if (updates.feeCrash !== undefined) updates.feeCrash = Number(updates.feeCrash);
    if (updates.registrationFee !== undefined) updates.registrationFee = Number(updates.registrationFee);
    if (updates.isPublished !== undefined) updates.isPublished = updates.isPublished === true || updates.isPublished === 'true';

    updates.imageUrl = imageUrl;
    updates.cloudinaryPublicId = cloudinaryPublicId;

    if (isDbConnected()) {
      const updated = await Course.findByIdAndUpdate(id, updates, {new: true, runValidators: true});

      // Delete previous image if replacement succeeded
      if (uploadedCloudinary && oldPublicId && oldPublicId !== cloudinaryPublicId) {
        await deleteFromCloudinary(oldPublicId);
      }

      return res.json({
        success: true,
        message: 'Course updated successfully!',
        data: updated,
      });
    }

    // Memory Store update
    const idx = memoryStore.courses.findIndex((c) => c._id === id);
    memoryStore.courses[idx] = {
      ...memoryStore.courses[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (uploadedCloudinary && oldPublicId && oldPublicId !== cloudinaryPublicId) {
      await deleteFromCloudinary(oldPublicId);
    }

    return res.json({
      success: true,
      message: 'Course updated successfully!',
      data: memoryStore.courses[idx],
    });
  } catch (error) {
    if (uploadedCloudinary?.cloudinaryPublicId) {
      await deleteFromCloudinary(uploadedCloudinary.cloudinaryPublicId);
    }
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Delete course & its Cloudinary image
// @route   DELETE /api/admin/courses/:id
// @access  Private (Admin)
export async function deleteCourse(req, res) {
  try {
    const {id} = req.params;

    if (isDbConnected()) {
      const course = await Course.findById(id);
      if (!course) {
        return res.status(404).json({success: false, message: 'Course not found.'});
      }

      if (course.cloudinaryPublicId) {
        await deleteFromCloudinary(course.cloudinaryPublicId);
      }

      await Course.findByIdAndDelete(id);
      return res.json({success: true, message: 'Course deleted successfully.'});
    }

    const idx = memoryStore.courses.findIndex((c) => c._id === id);
    if (idx === -1) {
      return res.status(404).json({success: false, message: 'Course not found.'});
    }

    const course = memoryStore.courses[idx];
    if (course.cloudinaryPublicId) {
      await deleteFromCloudinary(course.cloudinaryPublicId);
    }

    memoryStore.courses.splice(idx, 1);
    return res.json({success: true, message: 'Course deleted successfully.'});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}
