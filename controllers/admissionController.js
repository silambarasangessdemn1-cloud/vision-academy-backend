import {isDbConnected} from '../config/db.js';
import {Admission} from '../models/Admission.js';
import {memoryStore} from '../utils/memoryStore.js';

// @desc    Get published admission announcements
// @route   GET /api/admission
// @access  Public
export async function getAdmissionInfo(req, res) {
  try {
    const isAdmin = Boolean(req.query.all === 'true');

    if (isDbConnected()) {
      const query = isAdmin ? {} : {isPublished: true};
      const items = await Admission.find(query).sort({createdAt: -1});
      return res.json({success: true, count: items.length, data: items});
    }

    const data = isAdmin
      ? memoryStore.admission
      : memoryStore.admission.filter((a) => a.isPublished);

    return res.json({success: true, count: data.length, data});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Get admission info by ID
// @route   GET /api/admission/:id
// @access  Public
export async function getAdmissionById(req, res) {
  try {
    const {id} = req.params;

    if (isDbConnected()) {
      const item = await Admission.findById(id);
      if (!item) {
        return res.status(404).json({success: false, message: 'Admission announcement not found.'});
      }
      return res.json({success: true, data: item});
    }

    const item = memoryStore.admission.find((a) => a._id === id);
    if (!item) {
      return res.status(404).json({success: false, message: 'Admission announcement not found.'});
    }

    return res.json({success: true, data: item});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Create admission announcement
// @route   POST /api/admin/admission
// @access  Private (Admin)
export async function createAdmissionInfo(req, res) {
  try {
    const {
      title,
      academicYear,
      badgeText,
      description,
      eligibilityCriteria,
      importantDates,
      instructions,
      contactPhone,
      contactEmail,
      isPublished,
    } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title and description for admission announcement.',
      });
    }

    const parsedEligibility = typeof eligibilityCriteria === 'string' ? JSON.parse(eligibilityCriteria) : eligibilityCriteria || [];
    const parsedDates = typeof importantDates === 'string' ? JSON.parse(importantDates) : importantDates || [];
    const parsedInstructions = typeof instructions === 'string' ? JSON.parse(instructions) : instructions || [];

    const itemData = {
      title: String(title).trim(),
      academicYear: academicYear || '2026-27',
      badgeText: badgeText || 'Admissions Open 2026-27',
      description: String(description).trim(),
      eligibilityCriteria: parsedEligibility,
      importantDates: parsedDates,
      instructions: parsedInstructions,
      contactPhone: contactPhone || '+91 87924 18789',
      contactEmail: contactEmail || 'visionacademycta@gmail.com',
      isPublished: isPublished !== false && isPublished !== 'false',
    };

    if (isDbConnected()) {
      const created = await Admission.create(itemData);
      return res.status(201).json({
        success: true,
        message: 'Admission announcement created successfully!',
        data: created,
      });
    }

    const newItem = {
      _id: `adm_${Date.now()}`,
      ...itemData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    memoryStore.admission.unshift(newItem);

    return res.status(201).json({
      success: true,
      message: 'Admission announcement created successfully!',
      data: newItem,
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Update admission announcement
// @route   PUT /api/admin/admission/:id
// @access  Private (Admin)
export async function updateAdmissionInfo(req, res) {
  try {
    const {id} = req.params;

    const updates = {...req.body};
    if (typeof updates.eligibilityCriteria === 'string') updates.eligibilityCriteria = JSON.parse(updates.eligibilityCriteria);
    if (typeof updates.importantDates === 'string') updates.importantDates = JSON.parse(updates.importantDates);
    if (typeof updates.instructions === 'string') updates.instructions = JSON.parse(updates.instructions);
    if (updates.isPublished !== undefined) updates.isPublished = updates.isPublished === true || updates.isPublished === 'true';

    if (isDbConnected()) {
      const updated = await Admission.findByIdAndUpdate(id, updates, {new: true, runValidators: true});
      if (!updated) {
        return res.status(404).json({success: false, message: 'Admission announcement not found.'});
      }
      return res.json({
        success: true,
        message: 'Admission announcement updated successfully!',
        data: updated,
      });
    }

    const idx = memoryStore.admission.findIndex((a) => a._id === id);
    if (idx === -1) {
      return res.status(404).json({success: false, message: 'Admission announcement not found.'});
    }

    memoryStore.admission[idx] = {
      ...memoryStore.admission[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    return res.json({
      success: true,
      message: 'Admission announcement updated successfully!',
      data: memoryStore.admission[idx],
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Delete admission announcement
// @route   DELETE /api/admin/admission/:id
// @access  Private (Admin)
export async function deleteAdmissionInfo(req, res) {
  try {
    const {id} = req.params;

    if (isDbConnected()) {
      const deleted = await Admission.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({success: false, message: 'Admission announcement not found.'});
      }
      return res.json({success: true, message: 'Admission announcement deleted successfully.'});
    }

    const idx = memoryStore.admission.findIndex((a) => a._id === id);
    if (idx === -1) {
      return res.status(404).json({success: false, message: 'Admission announcement not found.'});
    }

    memoryStore.admission.splice(idx, 1);
    return res.json({success: true, message: 'Admission announcement deleted successfully.'});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}
