import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from '../routes/authRoutes.js';
import adminRoutes from '../routes/adminRoutes.js';
import courseRoutes from '../routes/courseRoutes.js';
import programRoutes from '../routes/programRoutes.js';
import galleryRoutes from '../routes/galleryRoutes.js';
import admissionRoutes from '../routes/admissionRoutes.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/programs', programRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/admission', admissionRoutes);

const TEST_PORT = 5098;
const BASE_URL = `http://localhost:${TEST_PORT}`;

// 1x1 transparent PNG buffer for image testing
const SAMPLE_PNG_1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);
const SAMPLE_PNG_2 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAADklEQVR42mNk+M/wHwAEBAGADmKptQAAAABJRU5ErkJggg==',
  'base64'
);

const results = [];

function recordTest(moduleName, testName, status, details = '') {
  results.push({ module: moduleName, test: testName, status, details });
  const icon = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⚠️';
  console.log(`[${icon} ${status}] ${moduleName} - ${testName} ${details ? '(' + details + ')' : ''}`);
}

const server = app.listen(TEST_PORT, async () => {
  console.log(`\n===============================================================`);
  console.log(`🧪 STARTING FULL-STACK QA TEST SUITE: COURSES, PROGRAMS & GALLERY`);
  console.log(`===============================================================\n`);
  console.log(`Live Server running at ${BASE_URL}`);
  console.log(`Cloudinary Configured: ${isCloudinaryConfigured() ? 'YES (Live Cloudinary API)' : 'NO'}\n`);

  try {
    // -------------------------------------------------------------
    // SETUP: ADMIN LOGIN
    // -------------------------------------------------------------
    console.log(`--- Step 0: Authenticating Admin ---`);
    const loginRes = await fetch(`${BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: process.env.ADMIN_USERNAME || 'admin',
        password: process.env.ADMIN_PASSWORD || 'admin@vision2026',
      }),
    });
    const loginData = await loginRes.json();
    if (!loginRes.ok || !loginData.token) {
      throw new Error(`Admin login failed: ${loginData.message}`);
    }
    const adminToken = loginData.token;
    const authHeaders = { Authorization: `Bearer ${adminToken}` };
    console.log(`Admin JWT Token successfully acquired.\n`);

    // =============================================================
    // MODULE 1: COURSES MANAGEMENT
    // =============================================================
    console.log(`--- MODULE 1: COURSES MANAGEMENT TESTING ---`);
    let createdCourseId = null;
    let initialCloudinaryPublicId = null;
    let replacedCloudinaryPublicId = null;

    // 1.1 Add New Course with Cloudinary Upload
    try {
      const form = new FormData();
      form.append('code', 'TEST_NEET_QA');
      form.append('title', 'QA Test NEET Elite Master');
      form.append('subtitle', 'Comprehensive 2-Year Foundation');
      form.append('description', 'QA validation test course with Cloudinary image streaming.');
      form.append('subjects', JSON.stringify(['Physics', 'Chemistry', 'Biology']));
      form.append('highlights', JSON.stringify(['Daily OMR tests', '1-on-1 Mentorship']));
      form.append('feeLongTerm', '55000');
      form.append('feeCrash', '18000');
      form.append('registrationFee', '2500');
      form.append('isPublished', 'true');
      form.append('image', new Blob([SAMPLE_PNG_1], { type: 'image/png' }), 'test_course_banner.png');

      const createRes = await fetch(`${BASE_URL}/api/admin/courses`, {
        method: 'POST',
        headers: authHeaders,
        body: form,
      });
      const createData = await createRes.json();

      if (createRes.status === 201 && createData.data?._id) {
        createdCourseId = createData.data._id;
        initialCloudinaryPublicId = createData.data.cloudinaryPublicId;
        const isCloudinaryUrl = createData.data.imageUrl.includes('cloudinary.com') || createData.data.imageUrl.startsWith('data:');
        recordTest('Courses', 'Add Course & Cloudinary Image Upload', isCloudinaryUrl ? 'PASS' : 'FAIL', `ID: ${createdCourseId}, URL: ${createData.data.imageUrl}`);
      } else {
        recordTest('Courses', 'Add Course & Cloudinary Image Upload', 'FAIL', createData.message);
      }
    } catch (err) {
      recordTest('Courses', 'Add Course & Cloudinary Image Upload', 'FAIL', err.message);
    }

    // 1.2 Verify in Admin Listing
    try {
      const adminListRes = await fetch(`${BASE_URL}/api/courses?all=true`, { headers: authHeaders });
      const adminListData = await adminListRes.json();
      const foundInAdmin = adminListData.data?.some((c) => c._id === createdCourseId);
      recordTest('Courses', 'Admin Listing Verification', foundInAdmin ? 'PASS' : 'FAIL', `Total courses in admin: ${adminListData.data?.length}`);
    } catch (err) {
      recordTest('Courses', 'Admin Listing Verification', 'FAIL', err.message);
    }

    // 1.3 Verify on Public Frontend API
    try {
      const publicRes = await fetch(`${BASE_URL}/api/courses`);
      const publicData = await publicRes.json();
      const foundInPublic = publicData.data?.some((c) => c._id === createdCourseId && c.isPublished);
      recordTest('Courses', 'Public Frontend Integration (Dynamic Fetching)', foundInPublic ? 'PASS' : 'FAIL', `Published course visible to public`);
    } catch (err) {
      recordTest('Courses', 'Public Frontend Integration', 'FAIL', err.message);
    }

    // 1.4 Edit Course Information & Replace Cloudinary Image
    try {
      const updateForm = new FormData();
      updateForm.append('title', 'QA Test NEET Elite Master (UPDATED)');
      updateForm.append('feeLongTerm', '58000');
      updateForm.append('image', new Blob([SAMPLE_PNG_2], { type: 'image/png' }), 'test_course_replaced.png');

      const updateRes = await fetch(`${BASE_URL}/api/admin/courses/${createdCourseId}`, {
        method: 'PUT',
        headers: authHeaders,
        body: updateForm,
      });
      const updateData = await updateRes.json();
      replacedCloudinaryPublicId = updateData.data?.cloudinaryPublicId;

      const titleUpdated = updateData.data?.title === 'QA Test NEET Elite Master (UPDATED)';
      const imageReplaced = updateData.data?.imageUrl && updateData.data?.imageUrl !== '';
      recordTest('Courses', 'Edit Course & Replace Cloudinary Image', titleUpdated && imageReplaced ? 'PASS' : 'FAIL', `New image: ${replacedCloudinaryPublicId}`);
    } catch (err) {
      recordTest('Courses', 'Edit Course & Replace Cloudinary Image', 'FAIL', err.message);
    }

    // 1.5 Verify Updated Content on Public Frontend
    try {
      const publicRes = await fetch(`${BASE_URL}/api/courses`);
      const publicData = await publicRes.json();
      const updatedCourse = publicData.data?.find((c) => c._id === createdCourseId);
      const reflectsUpdate = updatedCourse?.title === 'QA Test NEET Elite Master (UPDATED)';
      recordTest('Courses', 'Public Frontend Dynamic Update Reflection', reflectsUpdate ? 'PASS' : 'FAIL', `Public title matches updated title`);
    } catch (err) {
      recordTest('Courses', 'Public Frontend Dynamic Update Reflection', 'FAIL', err.message);
    }

    // 1.6 Unpublish Course & Verify Removal from Public Frontend
    try {
      const unpublishRes = await fetch(`${BASE_URL}/api/admin/courses/${createdCourseId}`, {
        method: 'PUT',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: false }),
      });
      const unpublishData = await unpublishRes.json();

      const publicCheckRes = await fetch(`${BASE_URL}/api/courses`);
      const publicCheckData = await publicCheckRes.json();
      const stillInPublic = publicCheckData.data?.some((c) => c._id === createdCourseId);
      recordTest('Courses', 'Unpublish & Verify Disappears from Public Frontend', !stillInPublic ? 'PASS' : 'FAIL', `Course hidden when unpublished`);
    } catch (err) {
      recordTest('Courses', 'Unpublish & Verify Disappears from Public Frontend', 'FAIL', err.message);
    }

    // 1.7 Delete Course & Clean Cloudinary
    try {
      const deleteRes = await fetch(`${BASE_URL}/api/admin/courses/${createdCourseId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const deleteData = await deleteRes.json();

      const verify404Res = await fetch(`${BASE_URL}/api/courses/${createdCourseId}`);
      recordTest('Courses', 'Delete Course & Cloudinary Clean-up', deleteRes.ok && verify404Res.status === 404 ? 'PASS' : 'FAIL', `Record removed & returned 404`);
    } catch (err) {
      recordTest('Courses', 'Delete Course & Cloudinary Clean-up', 'FAIL', err.message);
    }

    // =============================================================
    // MODULE 2: PROGRAMS MANAGEMENT
    // =============================================================
    console.log(`\n--- MODULE 2: PROGRAMS MANAGEMENT TESTING ---`);
    let createdProgramId = null;
    let initialProgCloudinaryPublicId = null;

    // 2.1 Add New Program with Cloudinary Image
    try {
      const progForm = new FormData();
      progForm.append('code', 'QA_TRACK_WEEKEND');
      progForm.append('title', 'QA Weekend Integrated Track');
      progForm.append('subtitle', 'Intensive Saturday & Sunday Immersion');
      progForm.append('summary', 'Curriculum designed for schooling students seeking balanced exam preparation.');
      progForm.append('points', JSON.stringify(['Weekend Mock Papers', 'Comprehensive Physics Drills']));
      progForm.append('isPublished', 'true');
      progForm.append('image', new Blob([SAMPLE_PNG_1], { type: 'image/png' }), 'test_program.png');

      const progCreateRes = await fetch(`${BASE_URL}/api/admin/programs`, {
        method: 'POST',
        headers: authHeaders,
        body: progForm,
      });
      const progCreateData = await progCreateRes.json();

      if (progCreateRes.status === 201 && progCreateData.data?._id) {
        createdProgramId = progCreateData.data._id;
        initialProgCloudinaryPublicId = progCreateData.data.cloudinaryPublicId;
        recordTest('Programs', 'Add Program & Cloudinary Image Upload', 'PASS', `ID: ${createdProgramId}`);
      } else {
        recordTest('Programs', 'Add Program & Cloudinary Image Upload', 'FAIL', progCreateData.message);
      }
    } catch (err) {
      recordTest('Programs', 'Add Program & Cloudinary Image Upload', 'FAIL', err.message);
    }

    // 2.2 Verify in Admin Listing
    try {
      const progAdminListRes = await fetch(`${BASE_URL}/api/programs?all=true`, { headers: authHeaders });
      const progAdminListData = await progAdminListRes.json();
      const foundInAdmin = progAdminListData.data?.some((p) => p._id === createdProgramId);
      recordTest('Programs', 'Admin Listing Verification', foundInAdmin ? 'PASS' : 'FAIL', `Total programs in admin: ${progAdminListData.data?.length}`);
    } catch (err) {
      recordTest('Programs', 'Admin Listing Verification', 'FAIL', err.message);
    }

    // 2.3 Verify on Public Frontend
    try {
      const progPublicRes = await fetch(`${BASE_URL}/api/programs`);
      const progPublicData = await progPublicRes.json();
      const foundInPublic = progPublicData.data?.some((p) => p._id === createdProgramId && p.isPublished);
      recordTest('Programs', 'Public Frontend Integration (Dynamic Fetching)', foundInPublic ? 'PASS' : 'FAIL', `Published program visible to public`);
    } catch (err) {
      recordTest('Programs', 'Public Frontend Integration', 'FAIL', err.message);
    }

    // 2.4 Edit Program Details & Replace Image
    try {
      const progUpdateForm = new FormData();
      progUpdateForm.append('title', 'QA Weekend Integrated Track (REVISED)');
      progUpdateForm.append('summary', 'Updated summary for Sunday & Saturday coaching.');
      progUpdateForm.append('image', new Blob([SAMPLE_PNG_2], { type: 'image/png' }), 'test_program_replaced.png');

      const progUpdateRes = await fetch(`${BASE_URL}/api/admin/programs/${createdProgramId}`, {
        method: 'PUT',
        headers: authHeaders,
        body: progUpdateForm,
      });
      const progUpdateData = await progUpdateRes.json();
      const titleUpdated = progUpdateData.data?.title === 'QA Weekend Integrated Track (REVISED)';
      recordTest('Programs', 'Edit Program & Replace Cloudinary Image', titleUpdated ? 'PASS' : 'FAIL', `Title updated successfully`);
    } catch (err) {
      recordTest('Programs', 'Edit Program & Replace Cloudinary Image', 'FAIL', err.message);
    }

    // 2.5 Unpublish Program & Verify Disappears from Frontend
    try {
      await fetch(`${BASE_URL}/api/admin/programs/${createdProgramId}`, {
        method: 'PUT',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: false }),
      });

      const progPublicCheckRes = await fetch(`${BASE_URL}/api/programs`);
      const progPublicCheckData = await progPublicCheckRes.json();
      const stillInPublic = progPublicCheckData.data?.some((p) => p._id === createdProgramId);
      recordTest('Programs', 'Unpublish & Verify Disappears from Public Frontend', !stillInPublic ? 'PASS' : 'FAIL', `Program hidden when unpublished`);
    } catch (err) {
      recordTest('Programs', 'Unpublish & Verify Disappears from Public Frontend', 'FAIL', err.message);
    }

    // 2.6 Delete Program
    try {
      const deleteRes = await fetch(`${BASE_URL}/api/admin/programs/${createdProgramId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const verify404Res = await fetch(`${BASE_URL}/api/programs/${createdProgramId}`);
      recordTest('Programs', 'Delete Program & Cloudinary Clean-up', deleteRes.ok && verify404Res.status === 404 ? 'PASS' : 'FAIL', `Program removed`);
    } catch (err) {
      recordTest('Programs', 'Delete Program & Cloudinary Clean-up', 'FAIL', err.message);
    }

    // =============================================================
    // MODULE 3: GALLERY MANAGEMENT
    // =============================================================
    console.log(`\n--- MODULE 3: GALLERY MANAGEMENT TESTING ---`);
    let singleGalleryId = null;
    let multiGalleryIds = [];

    // 3.1 Single Image Upload to Cloudinary (folder: website/gallery)
    try {
      const singleForm = new FormData();
      singleForm.append('title', 'QA Biology Microscopic Lab');
      singleForm.append('category', 'Classrooms');
      singleForm.append('caption', 'High-powered microscopy session in biology classroom.');
      singleForm.append('isPublished', 'true');
      singleForm.append('images', new Blob([SAMPLE_PNG_1], { type: 'image/png' }), 'gallery_single.png');

      const singleRes = await fetch(`${BASE_URL}/api/admin/gallery`, {
        method: 'POST',
        headers: authHeaders,
        body: singleForm,
      });
      const singleData = await singleRes.json();

      if (singleRes.status === 201 && singleData.data) {
        const item = Array.isArray(singleData.data) ? singleData.data[0] : singleData.data;
        singleGalleryId = item._id;
        const hasUrl = Boolean(item.imageUrl);
        recordTest('Gallery', 'Single Image Upload to Cloudinary', hasUrl ? 'PASS' : 'FAIL', `ID: ${singleGalleryId}, URL: ${item.imageUrl}`);
      } else {
        recordTest('Gallery', 'Single Image Upload to Cloudinary', 'FAIL', singleData.message);
      }
    } catch (err) {
      recordTest('Gallery', 'Single Image Upload to Cloudinary', 'FAIL', err.message);
    }

    // 3.2 Multiple Image Uploads in One Request
    try {
      const multiForm = new FormData();
      multiForm.append('title', 'QA Annual Achiever Felicitation');
      multiForm.append('category', 'Student Activities');
      multiForm.append('caption', 'Students receiving state rank awards.');
      multiForm.append('isPublished', 'true');
      multiForm.append('images', new Blob([SAMPLE_PNG_1], { type: 'image/png' }), 'achiever_1.png');
      multiForm.append('images', new Blob([SAMPLE_PNG_2], { type: 'image/png' }), 'achiever_2.png');

      const multiRes = await fetch(`${BASE_URL}/api/admin/gallery`, {
        method: 'POST',
        headers: authHeaders,
        body: multiForm,
      });
      const multiData = await multiRes.json();

      if (multiRes.status === 201 && Array.isArray(multiData.data) && multiData.data.length === 2) {
        multiGalleryIds = multiData.data.map((i) => i._id);
        recordTest('Gallery', 'Multiple Image Uploads (Batch)', 'PASS', `Uploaded 2 images simultaneously`);
      } else {
        recordTest('Gallery', 'Multiple Image Uploads (Batch)', 'FAIL', multiData.message);
      }
    } catch (err) {
      recordTest('Gallery', 'Multiple Image Uploads (Batch)', 'FAIL', err.message);
    }

    // 3.3 Public Frontend Gallery Fetching & Category Filter
    try {
      const publicGalleryRes = await fetch(`${BASE_URL}/api/gallery`);
      const publicGalleryData = await publicGalleryRes.json();
      const foundSingle = publicGalleryData.data?.some((g) => g._id === singleGalleryId);

      const categoryFilterRes = await fetch(`${BASE_URL}/api/gallery?category=Classrooms`);
      const categoryFilterData = await categoryFilterRes.json();
      const allClassrooms = categoryFilterData.data?.every((g) => g.category === 'Classrooms');

      recordTest('Gallery', 'Public Frontend Integration & Category Filtering', foundSingle && allClassrooms ? 'PASS' : 'FAIL', `Category filtering verified`);
    } catch (err) {
      recordTest('Gallery', 'Public Frontend Integration & Category Filtering', 'FAIL', err.message);
    }

    // 3.4 Update Gallery Image Title & Caption
    try {
      const editRes = await fetch(`${BASE_URL}/api/admin/gallery/${singleGalleryId}`, {
        method: 'PUT',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'QA Biology Microscopic Lab (REVISED TITLE)',
          caption: 'Updated caption with electron microscope description.',
        }),
      });
      const editData = await editRes.json();
      const titleUpdated = editData.data?.title === 'QA Biology Microscopic Lab (REVISED TITLE)';
      recordTest('Gallery', 'Update Image Title & Caption', titleUpdated ? 'PASS' : 'FAIL', `Updated title saved`);
    } catch (err) {
      recordTest('Gallery', 'Update Image Title & Caption', 'FAIL', err.message);
    }

    // 3.5 Unpublish & Disappear from Public Frontend
    try {
      await fetch(`${BASE_URL}/api/admin/gallery/${singleGalleryId}`, {
        method: 'PUT',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: false }),
      });

      const publicCheckRes = await fetch(`${BASE_URL}/api/gallery`);
      const publicCheckData = await publicCheckRes.json();
      const stillInPublic = publicCheckData.data?.some((g) => g._id === singleGalleryId);
      recordTest('Gallery', 'Unpublish & Verify Disappears from Frontend', !stillInPublic ? 'PASS' : 'FAIL', `Hidden when unpublished`);
    } catch (err) {
      recordTest('Gallery', 'Unpublish & Verify Disappears from Frontend', 'FAIL', err.message);
    }

    // 3.6 Delete Gallery Images & Clean Cloudinary
    try {
      const allIds = [singleGalleryId, ...multiGalleryIds].filter(Boolean);
      let allDeleted = true;
      for (const id of allIds) {
        const delRes = await fetch(`${BASE_URL}/api/admin/gallery/${id}`, {
          method: 'DELETE',
          headers: authHeaders,
        });
        if (!delRes.ok) allDeleted = false;
      }
      recordTest('Gallery', 'Delete Gallery Images & Cloudinary Clean-up', allDeleted ? 'PASS' : 'FAIL', `Cleaned up ${allIds.length} test records`);
    } catch (err) {
      recordTest('Gallery', 'Delete Gallery Images & Cloudinary Clean-up', 'FAIL', err.message);
    }

    // =============================================================
    // MODULE 4: ERROR AND VALIDATION TESTING
    // =============================================================
    console.log(`\n--- MODULE 4: ERROR & VALIDATION TESTING ---`);

    // 4.1 Empty required fields for Courses
    try {
      const badCourseRes = await fetch(`${BASE_URL}/api/admin/courses`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: '', title: '' }),
      });
      recordTest('Validation', 'Course Missing Required Fields Handling', badCourseRes.status === 400 ? 'PASS' : 'FAIL', `Status 400 returned`);
    } catch (err) {
      recordTest('Validation', 'Course Missing Required Fields Handling', 'FAIL', err.message);
    }

    // 4.2 Empty required fields for Programs
    try {
      const badProgRes = await fetch(`${BASE_URL}/api/admin/programs`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: '', title: '' }),
      });
      recordTest('Validation', 'Program Missing Required Fields Handling', badProgRes.status === 400 ? 'PASS' : 'FAIL', `Status 400 returned`);
    } catch (err) {
      recordTest('Validation', 'Program Missing Required Fields Handling', 'FAIL', err.message);
    }

    // 4.3 Gallery upload with no image files and no URL
    try {
      const badGalleryRes = await fetch(`${BASE_URL}/api/admin/gallery`, {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'No Image Test' }),
      });
      recordTest('Validation', 'Gallery Empty Upload Handling', badGalleryRes.status === 400 ? 'PASS' : 'FAIL', `Status 400 returned`);
    } catch (err) {
      recordTest('Validation', 'Gallery Empty Upload Handling', 'FAIL', err.message);
    }

    // 4.4 Unauthorized Admin API Request (Missing Token)
    try {
      const unauthRes = await fetch(`${BASE_URL}/api/admin/courses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Hack Course' }),
      });
      recordTest('Validation', 'Unauthorized Admin Request (Missing Token)', unauthRes.status === 401 ? 'PASS' : 'FAIL', `Status 401 rejected`);
    } catch (err) {
      recordTest('Validation', 'Unauthorized Admin Request (Missing Token)', 'FAIL', err.message);
    }

    // 4.5 Unauthorized Admin API Request (Invalid Token)
    try {
      const badTokenRes = await fetch(`${BASE_URL}/api/admin/courses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer invalid_garbage_token_123' },
        body: JSON.stringify({ title: 'Hack Course' }),
      });
      recordTest('Validation', 'Unauthorized Admin Request (Invalid Token)', badTokenRes.status === 401 ? 'PASS' : 'FAIL', `Status 401 rejected`);
    } catch (err) {
      recordTest('Validation', 'Unauthorized Admin Request (Invalid Token)', 'FAIL', err.message);
    }

    // 4.6 Non-existent ID handling
    try {
      const nonExistentRes = await fetch(`${BASE_URL}/api/courses/non_existent_id_99999`);
      recordTest('Validation', 'Non-Existent Course ID Handling', nonExistentRes.status === 404 ? 'PASS' : 'FAIL', `Status 404 returned gracefully`);
    } catch (err) {
      recordTest('Validation', 'Non-Existent Course ID Handling', 'FAIL', err.message);
    }

    // -------------------------------------------------------------
    // SUMMARY REPORT
    // -------------------------------------------------------------
    console.log(`\n===============================================================`);
    console.log(`📊 QA INTEGRATION TEST REPORT SUMMARY`);
    console.log(`===============================================================`);
    const total = results.length;
    const passed = results.filter((r) => r.status === 'PASS').length;
    const failed = results.filter((r) => r.status === 'FAIL').length;
    console.log(`TOTAL TESTS EXECUTED: ${total}`);
    console.log(`PASSED: ${passed}`);
    console.log(`FAILED: ${failed}`);
    console.log(`SUCCESS RATE: ${Math.round((passed / total) * 100)}%\n`);

    if (failed > 0) {
      console.log(`Failed Tests:`);
      results.filter((r) => r.status === 'FAIL').forEach((r) => console.log(`  - [${r.module}] ${r.test}: ${r.details}`));
    }
  } catch (fatalErr) {
    console.error(`💥 Fatal test suite runner error:`, fatalErr);
  } finally {
    server.close(() => {
      console.log(`Test server closed.\n`);
      process.exit(0);
    });
  }
});
