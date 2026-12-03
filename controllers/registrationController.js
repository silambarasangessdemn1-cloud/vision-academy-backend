import crypto from 'node:crypto';
import {isDbConnected} from '../config/db.js';
import {CourseRegistration} from '../models/CourseRegistration.js';
import {memoryStore} from '../utils/memoryStore.js';

function generateRegistrationCode() {
  const rand = crypto.randomInt(1000, 9999);
  return `REG-2026-${rand}`;
}

function buildSearchMatcher(search) {
  const q = String(search || '').trim().toLowerCase();
  if (!q) return null;
  return (item) =>
    [
      item.registrationCode,
      item.studentName,
      item.parentName,
      item.parentPhone,
      item.email,
      item.course,
      item.program,
      item.orderId,
      item.admissionId,
    ]
      .filter(Boolean)
      .some((val) => String(val).toLowerCase().includes(q));
}

function validateApplicantFields(body) {
  const studentName = String(body?.studentName || '').trim();
  const parentName = String(body?.parentName || '').trim();
  const parentPhone = String(body?.parentPhone || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const course = String(body?.course || '').trim().toUpperCase();
  const program = String(body?.program || '').trim();

  if (studentName.length < 2) {
    return {error: 'Please provide the student’s full name.'};
  }
  if (parentName.length < 2) {
    return {error: 'Please provide the parent or guardian name.'};
  }
  const phoneDigits = parentPhone.replace(/\D/g, '');
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    return {error: 'Please enter a valid 10-digit parent mobile number.'};
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {error: 'Please enter a valid email address.'};
  }
  if (!course || !program) {
    return {error: 'Please select a course and program track.'};
  }

  return {
    data: {
      studentName,
      parentName,
      parentPhone,
      email,
      currentClass: String(body?.currentClass || 'Class 12 / 2nd PUC').trim(),
      course,
      program,
      paymentType: String(body?.paymentType || 'Seat Registration').trim(),
    },
  };
}

// Helper for server-side payment verification to persist/update registration automatically
export async function upsertPaidRegistrationFromReceipt({registrationId, receipt}) {
  if (!receipt) return null;

  const paymentFields = {
    paymentType: receipt.paymentType || 'Seat Registration',
    paymentStatus: 'Paid',
    applicationStatus: 'Confirmed',
    paymentGateway: receipt.gateway || 'cashfree',
    paymentMode: receipt.paymentMode || 'sandbox',
    paymentMethod: receipt.paymentMethod || 'UPI',
    orderId: String(receipt.orderId || ''),
    transactionId: String(receipt.transactionId || ''),
    admissionId: String(receipt.admissionId || ''),
    amountPaid: Number(receipt.amountPaid) || 0,
    totalCourseFee: Number(receipt.totalCourseFee) || 0,
    paidAt: String(receipt.paidAt || ''),
    ...(receipt.paymentMode === 'sandbox'
      ? {notes: 'Sandbox test payment (Cashfree not activated)'}
      : {}),
  };

  if (isDbConnected()) {
    let doc = null;
    if (registrationId && String(registrationId).match(/^[0-9a-fA-F]{24}$/)) {
      doc = await CourseRegistration.findByIdAndUpdate(
        registrationId,
        {$set: paymentFields},
        {new: true}
      );
    }
    if (!doc && paymentFields.orderId) {
      doc = await CourseRegistration.findOneAndUpdate(
        {orderId: paymentFields.orderId},
        {$set: paymentFields},
        {new: true}
      );
    }
    if (!doc) {
      doc = await CourseRegistration.create({
        registrationCode: generateRegistrationCode(),
        studentName: receipt.studentName,
        parentName: receipt.parentName,
        parentPhone: receipt.parentPhone,
        email: String(receipt.email || '').toLowerCase(),
        currentClass: receipt.currentClass || 'Class 12 / 2nd PUC',
        course: String(receipt.course || '').toUpperCase(),
        program: receipt.program,
        ...paymentFields,
      });
    }
    return doc;
  }

  let idx = -1;
  if (registrationId) {
    idx = memoryStore.registrations.findIndex((r) => r._id === registrationId);
  }
  if (idx === -1 && paymentFields.orderId) {
    idx = memoryStore.registrations.findIndex((r) => r.orderId === paymentFields.orderId);
  }

  if (idx !== -1) {
    memoryStore.registrations[idx] = {
      ...memoryStore.registrations[idx],
      ...paymentFields,
      updatedAt: new Date().toISOString(),
    };
    return memoryStore.registrations[idx];
  }

  const created = {
    _id: `reg_${Date.now()}_${crypto.randomInt(100, 999)}`,
    registrationCode: generateRegistrationCode(),
    studentName: receipt.studentName,
    parentName: receipt.parentName,
    parentPhone: receipt.parentPhone,
    email: String(receipt.email || '').toLowerCase(),
    currentClass: receipt.currentClass || 'Class 12 / 2nd PUC',
    course: String(receipt.course || '').toUpperCase(),
    program: receipt.program,
    notes: '',
    ...paymentFields,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  memoryStore.registrations.unshift(created);
  return created;
}

// @desc    Submit a course registration application (Stage 1)
// @route   POST /api/registrations
// @access  Public
export async function createCourseRegistration(req, res) {
  try {
    const validated = validateApplicantFields(req.body);
    if (validated.error) {
      return res.status(400).json({success: false, message: validated.error});
    }

    const payload = {
      registrationCode: generateRegistrationCode(),
      ...validated.data,
      paymentStatus: 'Pending',
      applicationStatus: 'New',
      paymentGateway: 'cashfree',
      paymentMode: 'sandbox',
      paymentMethod: '',
      orderId: '',
      transactionId: '',
      admissionId: '',
      amountPaid: 0,
      totalCourseFee: Number(req.body?.totalCourseFee) || 0,
      paidAt: '',
      notes: '',
    };

    if (isDbConnected()) {
      const created = await CourseRegistration.create(payload);
      return res.status(201).json({
        success: true,
        message: 'Course application saved successfully.',
        data: created,
      });
    }

    const newItem = {
      _id: `reg_${Date.now()}_${crypto.randomInt(100, 999)}`,
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    memoryStore.registrations.unshift(newItem);

    return res.status(201).json({
      success: true,
      message: 'Course application saved successfully.',
      data: newItem,
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Update applicant details before payment completion
// @route   PUT /api/registrations/:id
// @access  Public
export async function updateRegistrationStep1(req, res) {
  try {
    const {id} = req.params;
    const validated = validateApplicantFields(req.body);
    if (validated.error) {
      return res.status(400).json({success: false, message: validated.error});
    }

    const updates = {
      ...validated.data,
      totalCourseFee: Number(req.body?.totalCourseFee) || 0,
    };

    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) {
        return res.status(404).json({success: false, message: 'Registration not found.'});
      }
      const existing = await CourseRegistration.findById(id);
      if (!existing) {
        return res.status(404).json({success: false, message: 'Registration not found.'});
      }
      if (existing.paymentStatus === 'Paid') {
        return res.status(409).json({
          success: false,
          message: 'Paid registration details cannot be modified publicly.',
        });
      }
      Object.assign(existing, updates);
      await existing.save();
      return res.json({success: true, data: existing});
    }

    const idx = memoryStore.registrations.findIndex((r) => r._id === id);
    if (idx === -1) {
      return res.status(404).json({success: false, message: 'Registration not found.'});
    }
    if (memoryStore.registrations[idx].paymentStatus === 'Paid') {
      return res.status(409).json({
        success: false,
        message: 'Paid registration details cannot be modified publicly.',
      });
    }

    memoryStore.registrations[idx] = {
      ...memoryStore.registrations[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    return res.json({success: true, data: memoryStore.registrations[idx]});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Record verified payment details onto a registration
// @route   PATCH /api/registrations/:id/payment
// @access  Public
export async function recordRegistrationPayment(req, res) {
  try {
    const {id} = req.params;
    const receipt = req.body?.receipt || req.body;
    if (!receipt || !receipt.orderId) {
      return res.status(400).json({success: false, message: 'Missing verified receipt payload.'});
    }

    const updated = await upsertPaidRegistrationFromReceipt({
      registrationId: id === 'new' ? undefined : id,
      receipt,
    });

    return res.json({
      success: true,
      message: 'Payment recorded for course registration.',
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Get all course registrations for Admin Panel
// @route   GET /api/admin/registrations
// @access  Private (Admin)
export async function getAllCourseRegistrations(req, res) {
  try {
    const {course, paymentStatus, applicationStatus, search} = req.query;

    if (isDbConnected()) {
      const filter = {};
      if (course && course !== 'ALL') filter.course = String(course).toUpperCase();
      if (paymentStatus && paymentStatus !== 'ALL') filter.paymentStatus = String(paymentStatus);
      if (applicationStatus && applicationStatus !== 'ALL') {
        filter.applicationStatus = String(applicationStatus);
      }

      let items = await CourseRegistration.find(filter).sort({createdAt: -1});
      const matcher = buildSearchMatcher(search);
      if (matcher) {
        items = items.filter(matcher);
      }

      return res.json({success: true, count: items.length, data: items});
    }

    let items = [...memoryStore.registrations];
    if (course && course !== 'ALL') {
      const targetCourse = String(course).toUpperCase();
      items = items.filter((r) => String(r.course).toUpperCase() === targetCourse);
    }
    if (paymentStatus && paymentStatus !== 'ALL') {
      items = items.filter((r) => r.paymentStatus === paymentStatus);
    }
    if (applicationStatus && applicationStatus !== 'ALL') {
      items = items.filter((r) => r.applicationStatus === applicationStatus);
    }
    const matcher = buildSearchMatcher(search);
    if (matcher) {
      items = items.filter(matcher);
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return res.json({success: true, count: items.length, data: items});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Update application/payment status or admin notes
// @route   PUT /api/admin/registrations/:id
// @access  Private (Admin)
export async function updateRegistrationStatus(req, res) {
  try {
    const {id} = req.params;
    const allowedFields = {};

    if (req.body.applicationStatus !== undefined) {
      const valid = ['New', 'Contacted', 'Confirmed', 'Cancelled'];
      if (!valid.includes(req.body.applicationStatus)) {
        return res.status(400).json({success: false, message: 'Invalid application status.'});
      }
      allowedFields.applicationStatus = req.body.applicationStatus;
    }

    if (req.body.paymentStatus !== undefined) {
      const validPay = ['Pending', 'Paid', 'Failed'];
      if (!validPay.includes(req.body.paymentStatus)) {
        return res.status(400).json({success: false, message: 'Invalid payment status.'});
      }
      allowedFields.paymentStatus = req.body.paymentStatus;
    }

    if (req.body.notes !== undefined) {
      allowedFields.notes = String(req.body.notes).trim();
    }

    if (isDbConnected()) {
      const updated = await CourseRegistration.findByIdAndUpdate(
        id,
        {$set: allowedFields},
        {new: true, runValidators: true}
      );
      if (!updated) {
        return res.status(404).json({success: false, message: 'Course registration not found.'});
      }
      return res.json({
        success: true,
        message: 'Course registration updated successfully.',
        data: updated,
      });
    }

    const idx = memoryStore.registrations.findIndex((r) => r._id === id);
    if (idx === -1) {
      return res.status(404).json({success: false, message: 'Course registration not found.'});
    }

    memoryStore.registrations[idx] = {
      ...memoryStore.registrations[idx],
      ...allowedFields,
      updatedAt: new Date().toISOString(),
    };

    return res.json({
      success: true,
      message: 'Course registration updated successfully.',
      data: memoryStore.registrations[idx],
    });
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Delete a course registration
// @route   DELETE /api/admin/registrations/:id
// @access  Private (Admin)
export async function deleteCourseRegistration(req, res) {
  try {
    const {id} = req.params;

    if (isDbConnected()) {
      const deleted = await CourseRegistration.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({success: false, message: 'Course registration not found.'});
      }
      return res.json({success: true, message: 'Course registration deleted successfully.'});
    }

    const idx = memoryStore.registrations.findIndex((r) => r._id === id);
    if (idx === -1) {
      return res.status(404).json({success: false, message: 'Course registration not found.'});
    }

    memoryStore.registrations.splice(idx, 1);
    return res.json({success: true, message: 'Course registration deleted successfully.'});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}
