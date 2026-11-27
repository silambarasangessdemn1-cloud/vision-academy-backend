import express from 'express';
import authRoutes from '../routes/authRoutes.js';
import adminRoutes from '../routes/adminRoutes.js';
import courseRoutes from '../routes/courseRoutes.js';
import programRoutes from '../routes/programRoutes.js';
import galleryRoutes from '../routes/galleryRoutes.js';
import admissionRoutes from '../routes/admissionRoutes.js';

const app = express();
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/programs', programRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/admission', admissionRoutes);

const server = app.listen(5099, async () => {
  console.log('[Test Suite] Running API verification on http://localhost:5099 ...');

  try {
    const base = 'http://localhost:5099';

    // 1. User Signup
    console.log('1. Testing User Signup...');
    const signupRes = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        name: 'Test Student',
        phone: '9876543210',
        password: 'student_pass',
      }),
    });
    const signupData = await signupRes.json();
    if (!signupData.success || !signupData.token) throw new Error(`Signup failed: ${signupData.message}`);
    console.log('   ✓ User signup succeeded!');

    // 2. Duplicate phone check
    console.log('2. Testing Duplicate Phone Prevention...');
    const dupRes = await fetch(`${base}/api/auth/signup`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        name: 'Another User',
        phone: '9876543210',
        password: 'pass',
      }),
    });
    const dupData = await dupRes.json();
    if (dupRes.status !== 400 || dupData.success) throw new Error('Duplicate phone was not prevented!');
    console.log('   ✓ Duplicate phone prevented correctly (Status 400)!');

    // 3. User Login
    console.log('3. Testing User Login...');
    const loginRes = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        phone: '9876543210',
        password: 'student_pass',
      }),
    });
    const loginData = await loginRes.json();
    if (!loginData.success || !loginData.token) throw new Error(`Login failed: ${loginData.message}`);
    const userToken = loginData.token;
    console.log('   ✓ User login succeeded!');

    // 4. User Profile (Protected)
    console.log('4. Testing GET /api/auth/me (Protected User Route)...');
    const meRes = await fetch(`${base}/api/auth/me`, {
      headers: {Authorization: `Bearer ${userToken}`},
    });
    const meData = await meRes.json();
    if (!meData.success || meData.user.name !== 'Test Student') throw new Error('Failed to retrieve user profile');
    console.log('   ✓ Protected user profile verified!');

    // 5. Admin Login
    console.log('5. Testing Admin Login (Isolated Admin Credentials)...');
    const adminLoginRes = await fetch(`${base}/api/admin/login`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        username: 'admin',
        password: 'admin@vision2026',
      }),
    });
    const adminLoginData = await adminLoginRes.json();
    if (!adminLoginData.success || !adminLoginData.token) throw new Error(`Admin login failed: ${adminLoginData.message}`);
    const adminToken = adminLoginData.token;
    console.log('   ✓ Admin login succeeded and token issued!');

    // 6. Admin Stats
    console.log('6. Testing GET /api/admin/stats...');
    const statsRes = await fetch(`${base}/api/admin/stats`, {
      headers: {Authorization: `Bearer ${adminToken}`},
    });
    const statsData = await statsRes.json();
    if (!statsData.success || !statsData.stats) throw new Error('Failed to fetch admin stats');
    console.log(`   ✓ Admin stats returned: Courses=${statsData.stats.courses}, Programs=${statsData.stats.programs}`);

    // 7. Course CRUD
    console.log('7. Testing Courses CRUD...');
    const createCourseRes = await fetch(`${base}/api/admin/courses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: 'TEST-NEET',
        title: 'Test NEET Coaching',
        subtitle: 'Test Subtitle',
        description: 'Test Description',
        feeLongTerm: 50000,
        feeCrash: 20000,
        registrationFee: 2000,
      }),
    });
    const createCourseData = await createCourseRes.json();
    if (!createCourseData.success) throw new Error(`Create course failed: ${createCourseData.message}`);
    const courseId = createCourseData.data._id;
    console.log('   ✓ Admin course creation succeeded!');

    // Update Course
    const updateCourseRes = await fetch(`${base}/api/admin/courses/${courseId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Test NEET Coaching (Updated)',
      }),
    });
    const updateCourseData = await updateCourseRes.json();
    if (!updateCourseData.success) throw new Error('Update course failed');
    console.log('   ✓ Admin course update succeeded!');

    // Delete Course
    const delCourseRes = await fetch(`${base}/api/admin/courses/${courseId}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${adminToken}`},
    });
    const delCourseData = await delCourseRes.json();
    if (!delCourseData.success) throw new Error('Delete course failed');
    console.log('   ✓ Admin course deletion succeeded!');

    // 8. Programs CRUD
    console.log('8. Testing Programs CRUD...');
    const createProgRes = await fetch(`${base}/api/admin/programs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: 'TEST-PROG',
        title: 'Test Foundation Program',
        subtitle: 'Test Subtitle',
        summary: 'Test Summary',
        points: ['Point 1', 'Point 2'],
      }),
    });
    const createProgData = await createProgRes.json();
    if (!createProgData.success) throw new Error('Create program failed');
    const progId = createProgData.data._id;
    console.log('   ✓ Admin program creation succeeded!');

    const delProgRes = await fetch(`${base}/api/admin/programs/${progId}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${adminToken}`},
    });
    if (!delProgRes.ok) throw new Error('Delete program failed');
    console.log('   ✓ Admin program deletion succeeded!');

    // 9. Gallery CRUD
    console.log('9. Testing Gallery CRUD...');
    const createGalRes = await fetch(`${base}/api/admin/gallery`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Classroom Test Photograph',
        category: 'Classrooms',
        imageUrl: '/src/assets/images/hero_students_studying_1795262705816.jpg',
      }),
    });
    const createGalData = await createGalRes.json();
    if (!createGalData.success) throw new Error('Create gallery failed');
    const galId = createGalData.data._id;
    console.log('   ✓ Admin gallery image addition succeeded!');

    const delGalRes = await fetch(`${base}/api/admin/gallery/${galId}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${adminToken}`},
    });
    if (!delGalRes.ok) throw new Error('Delete gallery failed');
    console.log('   ✓ Admin gallery image deletion succeeded!');

    // 10. Admission CRUD
    console.log('10. Testing Admission CRUD...');
    const createAdmRes = await fetch(`${base}/api/admin/admission`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Special 2026 Batch Announcement',
        description: 'New batches announced for rural scholarship holders.',
      }),
    });
    const createAdmData = await createAdmRes.json();
    if (!createAdmData.success) throw new Error('Create admission failed');
    const admId = createAdmData.data._id;
    console.log('   ✓ Admin admission notice creation succeeded!');

    const delAdmRes = await fetch(`${base}/api/admin/admission/${admId}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${adminToken}`},
    });
    if (!delAdmRes.ok) throw new Error('Delete admission failed');
    console.log('   ✓ Admin admission notice deletion succeeded!');

    console.log('\n======================================================');
    console.log('🎉 ALL 10 INTEGRATION TESTS PASSED WITH 100% SUCCESS!');
    console.log('======================================================\n');

    server.close();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Test Suite Failed:', err.message);
    server.close();
    process.exit(1);
  }
});
