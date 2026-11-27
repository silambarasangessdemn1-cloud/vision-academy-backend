import {isDbConnected} from '../config/db.js';
import {Program} from '../models/Program.js';
import {deleteFromCloudinary, uploadToCloudinary} from '../services/cloudinaryService.js';
import {memoryStore} from '../utils/memoryStore.js';

// @desc    Get all published programs
// @route   GET /api/programs
// @access  Public
export async function getPrograms(req, res) {
  try {
    const isAdmin = Boolean(req.query.all === 'true');

    if (isDbConnected()) {
      const query = isAdmin ? {} : {isPublished: true};
      const programs = await Program.find(query).sort({createdAt: -1});
      return res.json({success: true, count: programs.length, data: programs});
    }

    const data = isAdmin
      ? memoryStore.programs
      : memoryStore.programs.filter((p) => p.isPublished);

    return res.json({success: true, count: data.length, data});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Get single program by ID or code
// @route   GET /api/programs/:id
// @access  Public
export async function getProgramById(req, res) {
  try {
    const {id} = req.params;

    if (isDbConnected()) {
      const program = id.match(/^[0-9a-fA-F]{24}$/)
        ? await Program.findById(id)
        : await Program.findOne({code: id});

      if (!program) {
        return res.status(404).json({success: false, message: 'Program not found.'});
      }
      return res.json({success: true, data: program});
    }

    const program = memoryStore.programs.find((p) => p._id === id || p.code === id);
    if (!program) {
      return res.status(404).json({success: false, message: 'Program not found.'});
    }

    return res.json({success: true, data: program});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Create new program
// @route   POST /api/admin/programs
// @access  Private (Admin)
export async function createProgram(req, res) {
  let uploadedCloudinary = null;
  try {
    const {code, title, subtitle, summary, points, isPublished} = req.body;

    if (!code || !title || !subtitle || !summary) {
      return res.status(400).json({
        success: false,
        message: 'Please provide program code, title, subtitle, and summary.',
      });
    }

    let imageUrl = req.body.imageUrl || '';
    let cloudinaryPublicId = null;

    if (req.file) {
      uploadedCloudinary = await uploadToCloudinary(
        req.file.buffer,
        'website/programs',
        req.file.mimetype
      );
      imageUrl = uploadedCloudinary.imageUrl;
      cloudinaryPublicId = uploadedCloudinary.cloudinaryPublicId;
    }

    const parsedPoints = typeof points === 'string' ? JSON.parse(points) : points || [];

    const programData = {
      code: String(code).trim(),
      title: String(title).trim(),
      subtitle: String(subtitle).trim(),
      summary: String(summary).trim(),
      points: parsedPoints,
      imageUrl,
      cloudinaryPublicId,
      isPublished: isPublished !== false && isPublished !== 'false',
    };

    if (isDbConnected()) {
      const program = await Program.create(programData);
      return res.status(201).json({
        success: true,
        message: 'Program created successfully!',
        data: program,
      });
    }

    const newProgram = {
      _id: `p_${Date.now()}`,
      ...programData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    memoryStore.programs.unshift(newProgram);

    return res.status(201).json({
      success: true,
      message: 'Program created successfully!',
      data: newProgram,
    });
  } catch (error) {
    if (uploadedCloudinary?.cloudinaryPublicId) {
      await deleteFromCloudinary(uploadedCloudinary.cloudinaryPublicId);
    }
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Update program
// @route   PUT /api/admin/programs/:id
// @access  Private (Admin)
export async function updateProgram(req, res) {
  let uploadedCloudinary = null;
  let oldPublicId = null;

  try {
    const {id} = req.params;

    let existing = null;
    if (isDbConnected()) {
      existing = await Program.findById(id);
    } else {
      existing = memoryStore.programs.find((p) => p._id === id);
    }

    if (!existing) {
      return res.status(404).json({success: false, message: 'Program not found.'});
    }

    oldPublicId = existing.cloudinaryPublicId;
    let imageUrl = req.body.imageUrl || existing.imageUrl;
    let cloudinaryPublicId = existing.cloudinaryPublicId;

    if (req.file) {
      uploadedCloudinary = await uploadToCloudinary(
        req.file.buffer,
        'website/programs',
        req.file.mimetype
      );
      imageUrl = uploadedCloudinary.imageUrl;
      cloudinaryPublicId = uploadedCloudinary.cloudinaryPublicId;
    }

    const updates = {...req.body};
    if (typeof updates.points === 'string') updates.points = JSON.parse(updates.points);
    if (updates.isPublished !== undefined) updates.isPublished = updates.isPublished === true || updates.isPublished === 'true';

    updates.imageUrl = imageUrl;
    updates.cloudinaryPublicId = cloudinaryPublicId;

    if (isDbConnected()) {
      const updated = await Program.findByIdAndUpdate(id, updates, {new: true, runValidators: true});

      if (uploadedCloudinary && oldPublicId && oldPublicId !== cloudinaryPublicId) {
        await deleteFromCloudinary(oldPublicId);
      }

      return res.json({
        success: true,
        message: 'Program updated successfully!',
        data: updated,
      });
    }

    const idx = memoryStore.programs.findIndex((p) => p._id === id);
    memoryStore.programs[idx] = {
      ...memoryStore.programs[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (uploadedCloudinary && oldPublicId && oldPublicId !== cloudinaryPublicId) {
      await deleteFromCloudinary(oldPublicId);
    }

    return res.json({
      success: true,
      message: 'Program updated successfully!',
      data: memoryStore.programs[idx],
    });
  } catch (error) {
    if (uploadedCloudinary?.cloudinaryPublicId) {
      await deleteFromCloudinary(uploadedCloudinary.cloudinaryPublicId);
    }
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Delete program
// @route   DELETE /api/admin/programs/:id
// @access  Private (Admin)
export async function deleteProgram(req, res) {
  try {
    const {id} = req.params;

    if (isDbConnected()) {
      const program = await Program.findById(id);
      if (!program) {
        return res.status(404).json({success: false, message: 'Program not found.'});
      }

      if (program.cloudinaryPublicId) {
        await deleteFromCloudinary(program.cloudinaryPublicId);
      }

      await Program.findByIdAndDelete(id);
      return res.json({success: true, message: 'Program deleted successfully.'});
    }

    const idx = memoryStore.programs.findIndex((p) => p._id === id);
    if (idx === -1) {
      return res.status(404).json({success: false, message: 'Program not found.'});
    }

    const program = memoryStore.programs[idx];
    if (program.cloudinaryPublicId) {
      await deleteFromCloudinary(program.cloudinaryPublicId);
    }

    memoryStore.programs.splice(idx, 1);
    return res.json({success: true, message: 'Program deleted successfully.'});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}
