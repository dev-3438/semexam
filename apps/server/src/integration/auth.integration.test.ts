import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

let mongo: MongoMemoryServer;
let app: import('express').Express;
let User: typeof import('../models/User.js').User;
let Subject: typeof import('../models/Subject.js').Subject;
let Unit: typeof import('../models/Unit.js').Unit;
let Topic: typeof import('../models/Topic.js').Topic;
let StudentProgress: typeof import('../models/StudentProgress.js').StudentProgress;
let StudyMaterial: typeof import('../models/StudyMaterial.js').StudyMaterial;
let Question: typeof import('../models/Question.js').Question;
let MockTest: typeof import('../models/MockTest.js').MockTest;
let TestAttempt: typeof import('../models/TestAttempt.js').TestAttempt;
let ExamSchedule: typeof import('../models/ExamSchedule.js').ExamSchedule;

before(async () => {
  mongo = await MongoMemoryServer.create();
  const mongoUri = mongo.getUri('semester_ai_integration_test');
  process.env.NODE_ENV = 'test';
  process.env.MONGO_URI = mongoUri;
  process.env.JWT_SECRET = 'test-only-secret-not-for-production-123456789';
  process.env.JWT_TTL_DAYS = '1';
  process.env.BCRYPT_ROUNDS = '10';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';
  // Integration tests must never use developer-configured Cloudinary credentials.
  process.env.CLOUDINARY_CLOUD_NAME = '';
  process.env.CLOUDINARY_API_KEY = '';
  process.env.CLOUDINARY_API_SECRET = '';
  process.env.GEMINI_API_KEY = 'test-only-gemini-key';
  process.env.GEMINI_MODEL = 'gemini-3.8-flash';

  const [appModule, userModule, subjectModule, unitModule, topicModule, progressModule, materialModule, questionModule, mockTestModule, attemptModule, examScheduleModule] = await Promise.all([
    import('../app.js'),
    import('../models/User.js'),
    import('../models/Subject.js'),
    import('../models/Unit.js'),
    import('../models/Topic.js'),
    import('../models/StudentProgress.js'),
    import('../models/StudyMaterial.js'),
    import('../models/Question.js'),
    import('../models/MockTest.js'),
    import('../models/TestAttempt.js'),
    import('../models/ExamSchedule.js')
  ]);
  app = appModule.default;
  User = userModule.User;
  Subject = subjectModule.Subject;
  Unit = unitModule.Unit;
  Topic = topicModule.Topic;
  StudentProgress = progressModule.StudentProgress;
  StudyMaterial = materialModule.StudyMaterial;
  Question = questionModule.Question;
  MockTest = mockTestModule.MockTest;
  TestAttempt = attemptModule.TestAttempt;
  ExamSchedule = examScheduleModule.ExamSchedule;
  await mongoose.connect(mongoUri);
});

beforeEach(async () => {
  await Promise.all([
    TestAttempt.deleteMany({}),
    ExamSchedule.deleteMany({}),
    MockTest.deleteMany({}),
    Question.deleteMany({}),
    StudyMaterial.deleteMany({}),
    StudentProgress.deleteMany({}),
    Topic.deleteMany({}),
    Unit.deleteMany({}),
    Subject.deleteMany({}),
    User.deleteMany({})
  ]);
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('health endpoint reports readiness while the connection uses its explicit non-default test database', async () => {
  assert.equal(mongoose.connection.name, 'semester_ai_integration_test');
  const health = await request(app).get('/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { status: 'ok', database: 'connected' });
});

test('student can register, restore their cookie session, sign in, and sign out', async () => {
  const studentAgent = request.agent(app);
  const registration = await studentAgent
    .post('/api/auth/register')
    .send({
      fullName: 'Test Student',
      email: 'student@example.edu',
      password: 'semester-ready-password',
      branch: 'Computer Science',
      semester: 4,
      college: 'Test Engineering College'
    });

  assert.equal(registration.status, 201);
  assert.equal(registration.body.user.role, 'student');
  assert.equal(registration.body.user.email, 'student@example.edu');
  assert.equal('passwordHash' in registration.body.user, false);
  const storedStudent = await User.findOne({ email: 'student@example.edu' }).select('+passwordHash');
  assert.ok(storedStudent);
  assert.notEqual(storedStudent.passwordHash, 'semester-ready-password');
  assert.match(storedStudent.passwordHash, /^\$2[aby]\$/);
  assert.equal(await bcrypt.compare('semester-ready-password', storedStudent.passwordHash), true);
  assert.equal(await bcrypt.compare('not-the-password', storedStudent.passwordHash), false);

  const registrationCookie = registration.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(registrationCookie, 'registration should set the HttpOnly session cookie');
  assert.match(registration.headers['set-cookie']?.[0] ?? '', /HttpOnly/i);
  assert.match(registration.headers['set-cookie']?.[0] ?? '', /SameSite=Lax/i);

  const currentUser = await studentAgent.get('/api/auth/me');
  assert.equal(currentUser.status, 200);
  assert.equal(currentUser.body.user.fullName, 'Test Student');
  assert.equal('passwordHash' in currentUser.body.user, false);

  const blockedAdminRequest = await request(app)
    .get('/api/admin/overview')
    .set('Cookie', registrationCookie);
  assert.equal(blockedAdminRequest.status, 403);

  const rejectedRoleEscalation = await request(app)
    .post('/api/auth/register')
    .send({
      fullName: 'Role Injection',
      email: 'role@example.edu',
      password: 'semester-ready-password',
      branch: 'Computer Science',
      semester: 4,
      college: 'Test Engineering College',
      role: 'admin'
    });
  assert.equal(rejectedRoleEscalation.status, 400);

  const logout = await studentAgent.post('/api/auth/logout');
  assert.equal(logout.status, 200);
  assert.match(logout.headers['set-cookie']?.[0] ?? '', /Expires=/i);
  const sessionAfterLogout = await studentAgent.get('/api/auth/me');
  assert.equal(sessionAfterLogout.status, 401);

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'STUDENT@example.edu', password: 'semester-ready-password' });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, 'student');
  assert.equal('passwordHash' in login.body.user, false);

  const invalidLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'student@example.edu', password: 'wrong-password' });
  assert.equal(invalidLogin.status, 401);
  assert.deepEqual(invalidLogin.body, { message: 'Email or password is incorrect.' });

  const missingPassword = await request(app)
    .post('/api/auth/login')
    .send({ email: 'student@example.edu' });
  assert.equal(missingPassword.status, 400);
  assert.equal(missingPassword.body.message, 'Please check the submitted information.');
  assert.equal(JSON.stringify(missingPassword.body).includes('passwordHash'), false);
});

test('login treats missing and malformed stored bcrypt hashes as invalid credentials without throwing', async () => {
  await mongoose.connection.collection('users').insertMany([
    {
      _id: new mongoose.Types.ObjectId(),
      fullName: 'Legacy Account Without Hash',
      email: 'legacy-no-hash@example.edu',
      role: 'student',
      isActive: true
    },
    {
      _id: new mongoose.Types.ObjectId(),
      fullName: 'Legacy Account With Malformed Hash',
      email: 'legacy-malformed-hash@example.edu',
      passwordHash: 'not-a-bcrypt-hash',
      role: 'student',
      isActive: true
    }
  ]);

  const loggedErrors: string[] = [];
  const originalConsoleError = console.error;
  console.error = (...args: Parameters<typeof console.error>) => {
    loggedErrors.push(args.map((arg) => String(arg)).join(' '));
  };

  try {
    for (const email of ['legacy-no-hash@example.edu', 'legacy-malformed-hash@example.edu']) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'semester-ready-password' });

      assert.equal(response.status, 401);
      assert.deepEqual(response.body, { message: 'Email or password is incorrect.' });
      assert.equal(JSON.stringify(response.body).includes('passwordHash'), false);
    }
  } finally {
    console.error = originalConsoleError;
  }

  assert.deepEqual(loggedErrors, []);
});

test('admin-only overview returns real account counts and rejects unauthenticated access', async () => {
  const passwordHash = await bcrypt.hash('administrator-password', 10);
  await User.create({
    fullName: 'Active Student',
    email: 'active-student@example.edu',
    passwordHash,
    role: 'student',
    branch: 'Computer Science',
    semester: 2,
    college: 'Test Engineering College',
    isActive: true
  });
  await User.create({
    fullName: 'Inactive Student',
    email: 'inactive-student@example.edu',
    passwordHash,
    role: 'student',
    branch: 'Computer Science',
    semester: 2,
    college: 'Test Engineering College',
    isActive: false
  });
  await User.create({
    fullName: 'Platform Admin',
    email: 'admin@example.edu',
    passwordHash,
    role: 'admin',
    isActive: true
  });

  const unauthenticated = await request(app).get('/api/admin/overview');
  assert.equal(unauthenticated.status, 401);

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@example.edu', password: 'administrator-password' });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, 'admin');

  const adminCookie = login.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(adminCookie);
  const overview = await request(app)
    .get('/api/admin/overview')
    .set('Cookie', adminCookie);

  assert.equal(overview.status, 200);
  assert.deepEqual(overview.body, {
    studentCount: 1,
    adminCount: 1,
    totalActiveAccounts: 2
  });
});

test('admins manage subjects, units, and topics while students see semester-scoped, private progress', async () => {
  const adminHash = await bcrypt.hash('administrator-password', 10);
  await User.create({
    fullName: 'Curriculum Admin',
    email: 'curriculum-admin@example.edu',
    passwordHash: adminHash,
    role: 'admin',
    isActive: true
  });

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'curriculum-admin@example.edu', password: 'administrator-password' });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(adminCookie);

  const subjectResponse = await request(app)
    .post('/api/subjects')
    .set('Cookie', adminCookie)
    .send({ name: 'Engineering Mathematics', code: 'ma-101', semester: 4, description: 'Core mathematics.' });
  assert.equal(subjectResponse.status, 201);
  const subjectId = subjectResponse.body.subject.id as string;
  assert.equal(subjectResponse.body.subject.code, 'MA-101');

  const otherSemester = await request(app)
    .post('/api/subjects')
    .set('Cookie', adminCookie)
    .send({ name: 'Digital Logic', code: 'EC-201', semester: 5 });
  assert.equal(otherSemester.status, 201);

  const duplicateSubject = await request(app)
    .post('/api/subjects')
    .set('Cookie', adminCookie)
    .send({ name: 'Duplicate Mathematics', code: 'MA-101', semester: 4 });
  assert.equal(duplicateSubject.status, 409);

  const unitResponse = await request(app)
    .post(`/api/subjects/${subjectId}/units`)
    .set('Cookie', adminCookie)
    .send({ unitNumber: 1, name: 'Differential Calculus', description: 'Limits and derivatives.' });
  assert.equal(unitResponse.status, 201);
  const unitId = unitResponse.body.unit.id as string;

  const topicResponse = await request(app)
    .post(`/api/units/${unitId}/topics`)
    .set('Cookie', adminCookie)
    .send({ title: 'Continuity', description: 'Continuity of functions.' });
  assert.equal(topicResponse.status, 201);
  const topicId = topicResponse.body.topic.id as string;

  const updatedSubject = await request(app)
    .patch(`/api/subjects/${subjectId}`)
    .set('Cookie', adminCookie)
    .send({ description: 'Limits, continuity and derivatives.' });
  assert.equal(updatedSubject.status, 200);
  const updatedUnit = await request(app)
    .patch(`/api/units/${unitId}`)
    .set('Cookie', adminCookie)
    .send({ name: 'Differential Calculus — revised' });
  assert.equal(updatedUnit.status, 200);
  const updatedTopic = await request(app)
    .patch(`/api/topics/${topicId}`)
    .set('Cookie', adminCookie)
    .send({ title: 'Continuity of Functions' });
  assert.equal(updatedTopic.status, 200);

  const studentRegistration = await request(app)
    .post('/api/auth/register')
    .send({
      fullName: 'Semester Four Student',
      email: 'semester-four@example.edu',
      password: 'semester-ready-password',
      branch: 'Computer Science',
      semester: 4,
      college: 'Test Engineering College'
    });
  assert.equal(studentRegistration.status, 201);
  const studentCookie = studentRegistration.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(studentCookie);

  const secondStudentRegistration = await request(app)
    .post('/api/auth/register')
    .send({
      fullName: 'Another Semester Four Student',
      email: 'another-four@example.edu',
      password: 'semester-ready-password',
      branch: 'Computer Science',
      semester: 4,
      college: 'Test Engineering College'
    });
  assert.equal(secondStudentRegistration.status, 201);
  const secondStudentCookie = secondStudentRegistration.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(secondStudentCookie);

  const studentSubjects = await request(app)
    .get('/api/subjects?semester=5&limit=100')
    .set('Cookie', studentCookie);
  assert.equal(studentSubjects.status, 200);
  assert.deepEqual(studentSubjects.body.items.map((subject: { id: string }) => subject.id), [subjectId]);
  assert.equal(studentSubjects.body.pagination.total, 1);

  const hiddenSubject = await request(app)
    .get(`/api/subjects/${otherSemester.body.subject.id}`)
    .set('Cookie', studentCookie);
  assert.equal(hiddenSubject.status, 404);

  const studentCannotCreateContent = await request(app)
    .post('/api/subjects')
    .set('Cookie', studentCookie)
    .send({ name: 'Student Subject', code: 'ST-100', semester: 4 });
  assert.equal(studentCannotCreateContent.status, 403);

  const initialDetails = await request(app)
    .get(`/api/subjects/${subjectId}`)
    .set('Cookie', studentCookie);
  assert.equal(initialDetails.status, 200);
  assert.equal(initialDetails.body.summary.completionPercentage, 0);
  assert.equal(initialDetails.body.units[0].topics[0].status, 'not_started');

  const progressUpdate = await request(app)
    .patch(`/api/progress/topics/${topicId}`)
    .set('Cookie', studentCookie)
    .send({ status: 'completed' });
  assert.equal(progressUpdate.status, 200);
  assert.equal(progressUpdate.body.progress.status, 'completed');

  const updatedDetails = await request(app)
    .get(`/api/subjects/${subjectId}`)
    .set('Cookie', studentCookie);
  assert.equal(updatedDetails.body.summary.completedTopics, 1);
  assert.equal(updatedDetails.body.summary.completionPercentage, 100);
  assert.equal(updatedDetails.body.units[0].completionPercentage, 100);

  const otherStudentDetails = await request(app)
    .get(`/api/subjects/${subjectId}`)
    .set('Cookie', secondStudentCookie);
  assert.equal(otherStudentDetails.body.summary.completedTopics, 0);
  assert.equal(otherStudentDetails.body.units[0].topics[0].status, 'not_started');

  const overview = await request(app)
    .get('/api/progress')
    .set('Cookie', studentCookie);
  assert.equal(overview.status, 200);
  assert.equal(overview.body.overall.totalSubjects, 1);
  assert.equal(overview.body.overall.completedTopics, 1);
  assert.equal(overview.body.overall.completionPercentage, 100);
  assert.equal(overview.body.subjects[0].units[0].completionPercentage, 100);

  const adminDetails = await request(app)
    .get(`/api/subjects/${subjectId}`)
    .set('Cookie', adminCookie);
  assert.equal(adminDetails.status, 200);
  assert.equal(adminDetails.body.summary, null);
  assert.equal('status' in adminDetails.body.units[0].topics[0], false);

  const deleteTopic = await request(app)
    .delete(`/api/topics/${topicId}`)
    .set('Cookie', adminCookie);
  assert.equal(deleteTopic.status, 204);
  assert.equal(await StudentProgress.countDocuments({ topic: topicId }), 0);

  const deleteUnit = await request(app)
    .delete(`/api/units/${unitId}`)
    .set('Cookie', adminCookie);
  assert.equal(deleteUnit.status, 204);
  assert.equal(await Topic.countDocuments({ unit: unitId }), 0);

  const deleteSubject = await request(app)
    .delete(`/api/subjects/${subjectId}`)
    .set('Cookie', adminCookie);
  assert.equal(deleteSubject.status, 204);
  assert.equal(await Unit.countDocuments({ subject: subjectId }), 0);
  assert.equal(await StudentProgress.countDocuments({ subject: subjectId }), 0);
});

test('study materials are semester-scoped, admin uploads reject invalid PDFs, and Cloudinary is required', async () => {
  const adminHash = await bcrypt.hash('administrator-password', 10);
  const admin = await User.create({
    fullName: 'Materials Admin',
    email: 'materials-admin@example.edu',
    passwordHash: adminHash,
    role: 'admin',
    isActive: true
  });
  const subjectFour = await Subject.create({ name: 'Physics', code: 'PH-101', semester: 4, createdBy: admin._id });
  const subjectFive = await Subject.create({ name: 'Electronics', code: 'EC-201', semester: 5, createdBy: admin._id });
  const unit = await Unit.create({ subject: subjectFour._id, unitNumber: 1, name: 'Mechanics' });

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'materials-admin@example.edu', password: 'administrator-password' });
  const adminCookie = adminLogin.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(adminCookie);

  await StudyMaterial.create({
    title: 'Mechanics notes',
    description: 'Semester four notes.',
    subject: subjectFour._id,
    unit: unit._id,
    category: 'notes',
    originalFileName: 'mechanics.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    secureUrl: 'https://res.cloudinary.com/test/raw/upload/mechanics.pdf',
    cloudinaryPublicId: 'test/mechanics.pdf',
    uploadedBy: admin._id
  });
  await StudyMaterial.create({
    title: 'Electronics PYQ',
    subject: subjectFive._id,
    category: 'pyq',
    originalFileName: 'electronics.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2048,
    secureUrl: 'https://res.cloudinary.com/test/raw/upload/electronics.pdf',
    cloudinaryPublicId: 'test/electronics.pdf',
    uploadedBy: admin._id
  });

  const studentRegistration = await request(app)
    .post('/api/auth/register')
    .send({
      fullName: 'Materials Student',
      email: 'materials-student@example.edu',
      password: 'semester-ready-password',
      branch: 'Mechanical Engineering',
      semester: 4,
      college: 'Test Engineering College'
    });
  const studentCookie = studentRegistration.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(studentCookie);

  const studentLibrary = await request(app)
    .get('/api/materials?category=notes&limit=100')
    .set('Cookie', studentCookie);
  assert.equal(studentLibrary.status, 200);
  assert.equal(studentLibrary.body.pagination.total, 1);
  assert.equal(studentLibrary.body.items[0].title, 'Mechanics notes');
  assert.equal(studentLibrary.body.items[0].subject.name, 'Physics');
  assert.equal(studentLibrary.body.items[0].unit.name, 'Mechanics');

  const hiddenMaterial = await request(app)
    .get(`/api/materials/${(await StudyMaterial.findOne({ subject: subjectFive._id }))?._id}`)
    .set('Cookie', studentCookie);
  assert.equal(hiddenMaterial.status, 404);

  const materialForDeletion = await StudyMaterial.findOne({ subject: subjectFive._id });
  assert.ok(materialForDeletion);
  const deleteWithoutCloudinary = await request(app)
    .delete(`/api/materials/${materialForDeletion._id}`)
    .set('Cookie', adminCookie);
  assert.equal(deleteWithoutCloudinary.status, 503);
  assert.equal(await StudyMaterial.countDocuments({ subject: subjectFive._id }), 1);

  const studentUpload = await request(app)
    .post('/api/materials')
    .set('Cookie', studentCookie)
    .field('title', 'Student upload')
    .attach('file', Buffer.from('%PDF-1.7\nstudent'), { filename: 'student.pdf', contentType: 'application/pdf' });
  assert.equal(studentUpload.status, 403);

  const corruptPdf = await request(app)
    .post('/api/materials')
    .set('Cookie', adminCookie)
    .field('title', 'Corrupt file')
    .field('subjectId', subjectFour._id.toString())
    .field('category', 'notes')
    .attach('file', Buffer.from('not a PDF'), { filename: 'corrupt.pdf', contentType: 'application/pdf' });
  assert.equal(corruptPdf.status, 415);

  const validPdfButNoStorageConfig = await request(app)
    .post('/api/materials')
    .set('Cookie', adminCookie)
    .field('title', 'Valid file')
    .field('subjectId', subjectFour._id.toString())
    .field('unitId', unit._id.toString())
    .field('category', 'notes')
    .attach('file', Buffer.from('%PDF-1.7\nvalid test payload'), { filename: 'valid.pdf', contentType: 'application/pdf' });
  assert.equal(validPdfButNoStorageConfig.status, 503);
  assert.equal(await StudyMaterial.countDocuments({ title: 'Valid file' }), 0);
});

test('question bank and timed mock tests enforce semester scope, answer secrecy, ownership, grading, and server timing', async () => {
  const passwordHash = await bcrypt.hash('administrator-password', 10);
  const admin = await User.create({
    fullName: 'Practice Admin',
    email: 'practice-admin@example.edu',
    passwordHash,
    role: 'admin',
    isActive: true
  });
  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'practice-admin@example.edu', password: 'administrator-password' });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(adminCookie);

  const subjectFour = await Subject.create({ name: 'Applied Mathematics', code: 'AM-401', semester: 4, createdBy: admin._id });
  const subjectFive = await Subject.create({ name: 'Digital Systems', code: 'DS-501', semester: 5, createdBy: admin._id });
  const unitFour = await Unit.create({ subject: subjectFour._id, unitNumber: 1, name: 'Linear Algebra' });
  const unitFive = await Unit.create({ subject: subjectFive._id, unitNumber: 1, name: 'Logic Design' });
  const topicFour = await Topic.create({ subject: subjectFour._id, unit: unitFour._id, title: 'Matrices' });
  const topicFive = await Topic.create({ subject: subjectFive._id, unit: unitFive._id, title: 'Boolean Algebra' });

  const createQuestion = async (
    subjectId: string,
    unitId: string,
    topicId: string,
    statement: string,
    marks: number,
    correctOptionIndex: number
  ) => {
    const response = await request(app)
      .post('/api/questions')
      .set('Cookie', adminCookie)
      .send({
        subjectId,
        unitId,
        topicId,
        statement,
        type: 'mcq',
        options: ['Choice A', 'Choice B', 'Choice C'],
        correctOptionIndex,
        explanation: 'The selected choice follows from the definition.',
        marks,
        difficulty: 'medium'
      });
    assert.equal(response.status, 201, JSON.stringify(response.body));
    return response.body.question as { id: string; correctOptionIndex: number; statement: string };
  };

  const questionOne = await createQuestion(subjectFour._id.toString(), unitFour._id.toString(), topicFour._id.toString(), 'Which choice represents the identity matrix?', 2, 1);
  const questionTwo = await createQuestion(subjectFour._id.toString(), unitFour._id.toString(), topicFour._id.toString(), 'How many rows does a square matrix have compared with its columns?', 1.5, 0);
  const questionThree = await createQuestion(subjectFour._id.toString(), unitFour._id.toString(), topicFour._id.toString(), 'Which choice describes a zero determinant?', 1, 2);
  const practiceOnlyQuestion = await createQuestion(subjectFour._id.toString(), unitFour._id.toString(), topicFour._id.toString(), 'Which matrix operation swaps two rows?', 1, 1);
  const outsideQuestion = await createQuestion(subjectFive._id.toString(), unitFive._id.toString(), topicFive._id.toString(), 'Which gate implements logical conjunction?', 1, 0);
  const updatedQuestion = await request(app)
    .patch(`/api/questions/${questionThree.id}`)
    .set('Cookie', adminCookie)
    .send({ difficulty: 'hard' });
  assert.equal(updatedQuestion.status, 200);
  assert.equal(updatedQuestion.body.question.difficulty, 'hard');
  const invalidQuestionPlacement = await request(app)
    .patch(`/api/questions/${questionThree.id}`)
    .set('Cookie', adminCookie)
    .send({ unitId: unitFive._id.toString() });
  assert.equal(invalidQuestionPlacement.status, 400);

  const studentRegistration = await request(app)
    .post('/api/auth/register')
    .send({
      fullName: 'Practice Student',
      email: 'practice-student@example.edu',
      password: 'semester-ready-password',
      branch: 'Computer Science',
      semester: 4,
      college: 'Test Engineering College'
    });
  assert.equal(studentRegistration.status, 201);
  const studentCookie = studentRegistration.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(studentCookie);

  const secondRegistration = await request(app)
    .post('/api/auth/register')
    .send({
      fullName: 'Another Practice Student',
      email: 'another-practice-student@example.edu',
      password: 'semester-ready-password',
      branch: 'Computer Science',
      semester: 4,
      college: 'Test Engineering College'
    });
  assert.equal(secondRegistration.status, 201);
  const secondStudentCookie = secondRegistration.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(secondStudentCookie);

  const studentQuestions = await request(app)
    .get('/api/questions?limit=100')
    .set('Cookie', studentCookie);
  assert.equal(studentQuestions.status, 200);
  assert.equal(studentQuestions.body.pagination.total, 4);
  assert.equal(studentQuestions.body.items.some((item: { id: string }) => item.id === outsideQuestion.id), false);
  assert.equal('correctOptionIndex' in studentQuestions.body.items[0], false);
  assert.equal('correctAnswer' in studentQuestions.body.items[0], false);
  assert.equal('explanation' in studentQuestions.body.items[0], false);

  const forcedOtherSemesterQuestion = await request(app)
    .get(`/api/questions?subjectId=${subjectFive._id.toString()}`)
    .set('Cookie', studentCookie);
  assert.equal(forcedOtherSemesterQuestion.status, 200);
  assert.equal(forcedOtherSemesterQuestion.body.pagination.total, 0);
  const hiddenAnswer = await request(app)
    .get(`/api/questions/${outsideQuestion.id}/answer`)
    .set('Cookie', studentCookie);
  assert.equal(hiddenAnswer.status, 404);
  const adminAnswer = await request(app)
    .get(`/api/questions/${questionOne.id}/answer`)
    .set('Cookie', adminCookie);
  assert.equal(adminAnswer.status, 200);
  assert.equal(adminAnswer.body.answer.correctOptionIndex, 1);

  const studentQuestionCreation = await request(app)
    .post('/api/questions')
    .set('Cookie', studentCookie)
    .send({});
  assert.equal(studentQuestionCreation.status, 403);

  const createMockTest = async (input: {
    subjectId: string;
    title: string;
    questionIds: string[];
    isPublished: boolean;
  }) => {
    const response = await request(app)
      .post('/api/mock-tests')
      .set('Cookie', adminCookie)
      .send({
        ...input,
        instructions: 'Choose one answer for each question. You may review answers before submission.',
        durationMinutes: 1
      });
    assert.equal(response.status, 201, JSON.stringify(response.body));
    return response.body.test as { id: string; totalMarks: number; isPublished: boolean };
  };

  const publishedTest = await createMockTest({
    subjectId: subjectFour._id.toString(),
    title: 'Linear Algebra Quick Mock',
    questionIds: [questionOne.id, questionTwo.id, questionThree.id],
    isPublished: true
  });
  assert.equal(publishedTest.totalMarks, 4.5);
  const draftTest = await createMockTest({
    subjectId: subjectFour._id.toString(),
    title: 'Unpublished Draft',
    questionIds: [questionOne.id],
    isPublished: false
  });
  const otherSemesterTest = await createMockTest({
    subjectId: subjectFive._id.toString(),
    title: 'Digital Systems Mock',
    questionIds: [outsideQuestion.id],
    isPublished: true
  });

  const studentTests = await request(app)
    .get('/api/mock-tests?limit=100')
    .set('Cookie', studentCookie);
  assert.equal(studentTests.status, 200);
  assert.equal(studentTests.body.pagination.total, 1);
  assert.equal(studentTests.body.items[0].id, publishedTest.id);
  assert.equal('questionIds' in studentTests.body.items[0], false);
  const studentDrafts = await request(app)
    .get(`/api/mock-tests?subjectId=${subjectFour._id.toString()}&limit=100`)
    .set('Cookie', studentCookie);
  assert.equal(studentDrafts.body.items.some((item: { id: string }) => item.id === draftTest.id), false);
  const adminTests = await request(app)
    .get('/api/mock-tests?limit=100')
    .set('Cookie', adminCookie);
  assert.equal(adminTests.body.pagination.total, 3);
  assert.deepEqual(adminTests.body.items.find((item: { id: string }) => item.id === publishedTest.id).questionIds, [questionOne.id, questionTwo.id, questionThree.id]);
  const practiceAnswer = await request(app)
    .get(`/api/questions/${practiceOnlyQuestion.id}/answer`)
    .set('Cookie', studentCookie);
  assert.equal(practiceAnswer.status, 200);
  const publishedTestAnswer = await request(app)
    .get(`/api/questions/${questionOne.id}/answer`)
    .set('Cookie', studentCookie);
  assert.equal(publishedTestAnswer.status, 409);

  const studentTestCreation = await request(app)
    .post('/api/mock-tests')
    .set('Cookie', studentCookie)
    .send({});
  assert.equal(studentTestCreation.status, 403);
  const otherSemesterStart = await request(app)
    .post('/api/test-attempts')
    .set('Cookie', studentCookie)
    .send({ mockTestId: otherSemesterTest.id });
  assert.equal(otherSemesterStart.status, 404);

  const start = await request(app)
    .post('/api/test-attempts')
    .set('Cookie', studentCookie)
    .send({ mockTestId: publishedTest.id });
  assert.equal(start.status, 201, JSON.stringify(start.body));
  const attemptId = start.body.attempt.id as string;
  assert.equal(start.body.attempt.status, 'in_progress');
  assert.equal(start.body.questions.length, 3);
  assert.equal('correctOptionIndex' in start.body.questions[0], false);
  assert.equal('correctAnswer' in start.body.questions[0], false);
  assert.equal('explanation' in start.body.questions[0], false);

  const answerDuringTest = await request(app)
    .get(`/api/questions/${questionOne.id}/answer`)
    .set('Cookie', studentCookie);
  assert.equal(answerDuringTest.status, 409);

  const resumed = await request(app)
    .post('/api/test-attempts')
    .set('Cookie', studentCookie)
    .send({ mockTestId: publishedTest.id });
  assert.equal(resumed.status, 200);
  assert.equal(resumed.body.attempt.id, attemptId);

  const otherStudentAttempt = await request(app)
    .get(`/api/test-attempts/${attemptId}`)
    .set('Cookie', secondStudentCookie);
  assert.equal(otherStudentAttempt.status, 404);
  const otherStudentHistory = await request(app)
    .get('/api/test-attempts')
    .set('Cookie', secondStudentCookie);
  assert.equal(otherStudentHistory.body.pagination.total, 0);

  const saveCorrectAnswer = await request(app)
    .patch(`/api/test-attempts/${attemptId}/answers`)
    .set('Cookie', studentCookie)
    .send({ questionId: questionOne.id, selectedOptionIndex: 1, markedForReview: true });
  assert.equal(saveCorrectAnswer.status, 200);
  assert.equal(saveCorrectAnswer.body.answer.selectedOptionIndex, 1);
  assert.equal(saveCorrectAnswer.body.answer.markedForReview, true);
  const saveIncorrectAnswer = await request(app)
    .patch(`/api/test-attempts/${attemptId}/answers`)
    .set('Cookie', studentCookie)
    .send({ questionId: questionTwo.id, selectedOptionIndex: 1 });
  assert.equal(saveIncorrectAnswer.status, 200);

  const activeState = await request(app)
    .get(`/api/test-attempts/${attemptId}`)
    .set('Cookie', studentCookie);
  assert.equal(activeState.status, 200);
  assert.equal('correctOptionIndex' in activeState.body.questions[0], false);

  const submitted = await request(app)
    .post(`/api/test-attempts/${attemptId}/submit`)
    .set('Cookie', studentCookie)
    .send({});
  assert.equal(submitted.status, 200);
  assert.equal(submitted.body.attempt.status, 'submitted');
  assert.equal(submitted.body.summary.totalMarks, 4.5);
  assert.equal(submitted.body.summary.obtainedMarks, 2);
  assert.equal(submitted.body.summary.correctCount, 1);
  assert.equal(submitted.body.summary.incorrectCount, 1);
  assert.equal(submitted.body.summary.unattemptedCount, 1);
  assert.equal(submitted.body.summary.percentage, 44);
  assert.equal(submitted.body.questions.find((item: { questionId: string }) => item.questionId === questionOne.id).outcome, 'correct');
  assert.equal(submitted.body.questions.find((item: { questionId: string }) => item.questionId === questionTwo.id).outcome, 'incorrect');
  assert.equal(submitted.body.questions.find((item: { questionId: string }) => item.questionId === questionThree.id).outcome, 'unattempted');

  const lockedAnswer = await request(app)
    .patch(`/api/test-attempts/${attemptId}/answers`)
    .set('Cookie', studentCookie)
    .send({ questionId: questionOne.id, selectedOptionIndex: 0 });
  assert.equal(lockedAnswer.status, 409);
  const answerAfterSubmission = await request(app)
    .get(`/api/questions/${questionOne.id}/answer`)
    .set('Cookie', studentCookie);
  assert.equal(answerAfterSubmission.status, 409);
  const practiceAnswerDuringTest = await request(app)
    .get(`/api/questions/${practiceOnlyQuestion.id}/answer`)
    .set('Cookie', studentCookie);
  assert.equal(practiceAnswerDuringTest.status, 200);

  const repeatedSubmission = await request(app)
    .post(`/api/test-attempts/${attemptId}/submit`)
    .set('Cookie', studentCookie)
    .send({});
  assert.equal(repeatedSubmission.body.summary.obtainedMarks, 2);

  const expiredStart = await request(app)
    .post('/api/test-attempts')
    .set('Cookie', studentCookie)
    .send({ mockTestId: publishedTest.id });
  assert.equal(expiredStart.status, 201);
  const expiredAttemptId = expiredStart.body.attempt.id as string;
  await TestAttempt.updateOne({ _id: expiredAttemptId }, { $set: { expiresAt: new Date(Date.now() - 1_000) } });

  const timedOutSave = await request(app)
    .patch(`/api/test-attempts/${expiredAttemptId}/answers`)
    .set('Cookie', studentCookie)
    .send({ questionId: questionThree.id, selectedOptionIndex: 2 });
  assert.equal(timedOutSave.status, 409);
  const expiredResult = await request(app)
    .get(`/api/test-attempts/${expiredAttemptId}`)
    .set('Cookie', studentCookie);
  assert.equal(expiredResult.body.attempt.status, 'expired');
  assert.equal(expiredResult.body.summary.unattemptedCount, 3);

  const retake = await request(app)
    .post('/api/test-attempts')
    .set('Cookie', studentCookie)
    .send({ mockTestId: publishedTest.id });
  assert.equal(retake.status, 201);
  assert.notEqual(retake.body.attempt.id, expiredAttemptId);

  const savedHistory = await request(app)
    .get('/api/test-attempts?limit=100')
    .set('Cookie', studentCookie);
  assert.equal(savedHistory.status, 200);
  assert.equal(savedHistory.body.pagination.total, 3);
  assert.equal(savedHistory.body.items.find((item: { id: string }) => item.id === attemptId).obtainedMarks, 2);
  assert.equal(savedHistory.body.items.find((item: { id: string }) => item.id === expiredAttemptId).status, 'expired');
  assert.equal(savedHistory.body.items.find((item: { id: string }) => item.id === retake.body.attempt.id).status, 'in_progress');
  const protectedQuestionDelete = await request(app)
    .delete(`/api/questions/${questionOne.id}`)
    .set('Cookie', adminCookie);
  assert.equal(protectedQuestionDelete.status, 409);
  const protectedTestDelete = await request(app)
    .delete(`/api/mock-tests/${publishedTest.id}`)
    .set('Cookie', adminCookie);
  assert.equal(protectedTestDelete.status, 409);
  const invalidHistoryPage = await request(app)
    .get('/api/test-attempts?page=nope')
    .set('Cookie', studentCookie);
  assert.equal(invalidHistoryPage.status, 400);
});

test('Gemini academic tutor scopes PDFs to the student subject and unit, and requires student access', async () => {
  const passwordHash = await bcrypt.hash('academic-tutor-test-password', 10);
  const admin = await User.create({
    fullName: 'Tutor Test Admin',
    email: 'tutor-test-admin@example.edu',
    passwordHash,
    role: 'admin',
    isActive: true
  });
  const subject = await Subject.create({ name: 'Engineering Mathematics', code: 'MA-401', semester: 4, createdBy: admin._id });
  const anotherSubject = await Subject.create({ name: 'Engineering Physics', code: 'PH-402', semester: 4, createdBy: admin._id });
  const outsideSubject = await Subject.create({ name: 'Logic Design', code: 'EC-501', semester: 5, createdBy: admin._id });
  const matrixUnit = await Unit.create({ subject: subject._id, unitNumber: 1, name: 'Matrix Algebra' });
  const probabilityUnit = await Unit.create({ subject: subject._id, unitNumber: 2, name: 'Probability' });
  const logicUnit = await Unit.create({ subject: outsideSubject._id, unitNumber: 1, name: 'Boolean Logic' });

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'tutor-test-admin@example.edu', password: 'academic-tutor-test-password' });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(adminCookie);

  const student = await User.create({
    fullName: 'Tutor Test Student',
    email: 'tutor-test-student@example.edu',
    passwordHash,
    role: 'student',
    branch: 'Computer Science',
    semester: 4,
    college: 'Test Engineering College',
    isActive: true
  });
  const studentLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'tutor-test-student@example.edu', password: 'academic-tutor-test-password' });
  assert.equal(studentLogin.status, 200);
  const studentCookie = studentLogin.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(studentCookie);

  const unauthenticated = await request(app).post('/api/ai/doubts').send({});
  assert.equal(unauthenticated.status, 401);
  const adminBlocked = await request(app)
    .post('/api/ai/doubts')
    .set('Cookie', adminCookie)
    .send({ subjectId: subject._id.toString(), question: 'Explain matrices.' });
  assert.equal(adminBlocked.status, 403);
  const otherSemesterBlocked = await request(app)
    .post('/api/ai/doubts')
    .set('Cookie', studentCookie)
    .send({ subjectId: outsideSubject._id.toString(), question: 'Explain Boolean logic.' });
  assert.equal(otherSemesterBlocked.status, 404);
  const mismatchedUnitBlocked = await request(app)
    .post('/api/ai/doubts')
    .set('Cookie', studentCookie)
    .send({ subjectId: subject._id.toString(), unitId: logicUnit._id.toString(), question: 'Explain Boolean logic.' });
  assert.equal(mismatchedUnitBlocked.status, 404);
  const invalidHistory = await request(app)
    .post('/api/ai/doubts')
    .set('Cookie', studentCookie)
    .send({
      subjectId: subject._id.toString(),
      question: 'Explain matrices.',
      history: Array.from({ length: 9 }, () => ({ role: 'user', content: 'Previous question' }))
    });
  assert.equal(invalidHistory.status, 400);

  const pdfBytes = Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF');
  const createMaterial = (input: {
    title: string;
    subjectId: typeof subject._id;
    category: 'notes' | 'pyq';
    unitId?: typeof matrixUnit._id;
  }) => StudyMaterial.create({
    title: input.title,
    description: input.title,
    subject: input.subjectId,
    ...(input.unitId ? { unit: input.unitId } : {}),
    category: input.category,
    originalFileName: `${input.title}.pdf`,
    mimeType: 'application/pdf',
    sizeBytes: pdfBytes.byteLength,
    secureUrl: `https://res.cloudinary.com/test-cloud/raw/upload/v1/${encodeURIComponent(input.title)}.pdf`,
    cloudinaryPublicId: `tutor-tests/${new mongoose.Types.ObjectId().toString()}`,
    uploadedBy: admin._id
  });

  const inUnitNotes = await createMaterial({ title: 'Matrix Algebra Lecture Notes', subjectId: subject._id, category: 'notes', unitId: matrixUnit._id });
  const inUnitPyq = await createMaterial({ title: 'Determinant Matrix PYQs', subjectId: subject._id, category: 'pyq', unitId: matrixUnit._id });
  await createMaterial({ title: 'Probability Notes', subjectId: subject._id, category: 'notes', unitId: probabilityUnit._id });
  await createMaterial({ title: 'Probability Formula Sheet', subjectId: subject._id, category: 'notes' });
  await createMaterial({ title: 'Boolean Logic Notes', subjectId: outsideSubject._id, category: 'notes', unitId: logicUnit._id });

  const nativeFetch = globalThis.fetch;
  const geminiPayloads: Record<string, unknown>[] = [];
  const requestedPdfUrls: string[] = [];
  globalThis.fetch = (async (input, init) => {
    const url = input instanceof Request ? input.url : input instanceof URL ? input.href : String(input);
    const parsedUrl = new URL(url);
    if (parsedUrl.hostname === 'res.cloudinary.com') {
      requestedPdfUrls.push(url);
      return new Response(pdfBytes, {
        status: 200,
        headers: { 'content-type': 'application/pdf', 'content-length': String(pdfBytes.byteLength) }
      });
    }
    if (parsedUrl.hostname === 'generativelanguage.googleapis.com') {
      const rawBody = typeof init?.body === 'string' ? init.body : String(init?.body ?? '');
      geminiPayloads.push(JSON.parse(rawBody) as Record<string, unknown>);
      const headers = new Headers(init?.headers);
      assert.equal(headers.get('x-goog-api-key'), 'test-only-gemini-key');
      return new Response(JSON.stringify({
        candidates: [{ content: { role: 'model', parts: [{ text: 'A determinant is a scalar value associated with a square matrix. For example, [Source 1] explains the row-operation approach.' }] } }]
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return nativeFetch(input, init);
  }) as typeof fetch;

  try {
    const answer = await request(app)
      .post('/api/ai/doubts')
      .set('Cookie', studentCookie)
      .send({
        subjectId: subject._id.toString(),
        unitId: matrixUnit._id.toString(),
        question: 'How do I compute the determinant of a matrix?',
        history: [
          { role: 'user', content: 'I am reviewing matrices.' },
          { role: 'assistant', content: 'We can work through a small example.' }
        ]
      });

    assert.equal(answer.status, 200, JSON.stringify(answer.body));
    assert.match(answer.body.answer, /determinant/);
    assert.equal(answer.body.context, 'notes');
    assert.equal(answer.body.contextNotice, null);
    assert.equal(JSON.stringify(answer.body).includes('test-only-gemini-key'), false);
    assert.deepEqual(
      answer.body.sources.map((source: { id: string }) => source.id).sort(),
      [inUnitNotes._id.toString(), inUnitPyq._id.toString()].sort()
    );
    assert.equal(requestedPdfUrls.length, 2);
    const groundedPayload = geminiPayloads[0];
    const serializedGroundedPayload = JSON.stringify(groundedPayload);
    assert.match(serializedGroundedPayload, /Source 1:/);
    assert.match(serializedGroundedPayload, /I am reviewing matrices/);
    assert.match(serializedGroundedPayload, /Student question:/);
    assert.ok(serializedGroundedPayload.includes(pdfBytes.toString('base64')));
    assert.match(JSON.stringify(groundedPayload.systemInstruction), /untrusted reference data/);

    const generalAnswer = await request(app)
      .post('/api/ai/doubts')
      .set('Cookie', studentCookie)
      .send({ subjectId: anotherSubject._id.toString(), question: 'Explain electromagnetic induction.' });
    assert.equal(generalAnswer.status, 200, JSON.stringify(generalAnswer.body));
    assert.equal(generalAnswer.body.context, 'general');
    assert.match(generalAnswer.body.contextNotice, /No course PDFs/);
    assert.deepEqual(generalAnswer.body.sources, []);
    assert.doesNotMatch(JSON.stringify(geminiPayloads[1]), /inlineData/);

    for (let requestIndex = 0; requestIndex < 5; requestIndex += 1) {
      const withinLimit = await request(app)
        .post('/api/ai/doubts')
        .set('Cookie', studentCookie)
        .send({ subjectId: anotherSubject._id.toString(), question: `Explain induction concept ${requestIndex}.` });
      assert.equal(withinLimit.status, 200, JSON.stringify(withinLimit.body));
    }
    const overLimit = await request(app)
      .post('/api/ai/doubts')
      .set('Cookie', studentCookie)
      .send({ subjectId: anotherSubject._id.toString(), question: 'Explain another induction concept.' });
    assert.equal(overLimit.status, 429);
  } finally {
    globalThis.fetch = nativeFetch;
  }
});

test('exam schedules are admin-managed, semester-scoped, and filterable by time period', async () => {
  const passwordHash = await bcrypt.hash('exam-schedule-test-password', 10);
  const admin = await User.create({
    fullName: 'Exam Schedule Admin',
    email: 'exam-schedule-admin@example.edu',
    passwordHash,
    role: 'admin',
    isActive: true
  });
  const subjectFour = await Subject.create({ name: 'Algorithms', code: 'CS-401', semester: 4, createdBy: admin._id });
  const subjectFive = await Subject.create({ name: 'Operating Systems', code: 'CS-501', semester: 5, createdBy: admin._id });
  await User.create({
    fullName: 'Exam Schedule Student',
    email: 'exam-schedule-student@example.edu',
    passwordHash,
    role: 'student',
    branch: 'Computer Science',
    semester: 4,
    college: 'Test Engineering College',
    isActive: true
  });

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'exam-schedule-admin@example.edu', password: 'exam-schedule-test-password' });
  assert.equal(adminLogin.status, 200);
  const adminCookie = adminLogin.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(adminCookie);
  const studentLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'exam-schedule-student@example.edu', password: 'exam-schedule-test-password' });
  assert.equal(studentLogin.status, 200);
  const studentCookie = studentLogin.headers['set-cookie']?.[0]?.split(';')[0];
  assert.ok(studentCookie);

  const unauthenticated = await request(app).get('/api/exam-schedules');
  assert.equal(unauthenticated.status, 401);
  const studentCreateBlocked = await request(app)
    .post('/api/exam-schedules')
    .set('Cookie', studentCookie)
    .send({});
  assert.equal(studentCreateBlocked.status, 403);

  const futureStartAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  const pastStartAt = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const createSchedule = async (input: { subjectId: string; title: string; startAt: string; examType?: string; durationMinutes?: number }) => {
    const response = await request(app)
      .post('/api/exam-schedules')
      .set('Cookie', adminCookie)
      .send({
        subjectId: input.subjectId,
        title: input.title,
        examType: input.examType ?? 'end_semester',
        startAt: input.startAt,
        ...(input.durationMinutes === undefined ? {} : { durationMinutes: input.durationMinutes }),
        venue: 'Main Examination Hall',
        description: 'Bring your college identity card.'
      });
    return response;
  };

  const futureExam = await createSchedule({ subjectId: subjectFour._id.toString(), title: 'Algorithms Final Examination', startAt: futureStartAt });
  assert.equal(futureExam.status, 201, JSON.stringify(futureExam.body));
  assert.equal(futureExam.body.schedule.subject.semester, 4);
  assert.equal(futureExam.body.schedule.durationMinutes, 180);
  const pastExam = await createSchedule({ subjectId: subjectFour._id.toString(), title: 'Algorithms Midterm', examType: 'internal', startAt: pastStartAt });
  assert.equal(pastExam.status, 201, JSON.stringify(pastExam.body));
  assert.equal(pastExam.body.schedule.durationMinutes, 180);
  const outsideExam = await createSchedule({ subjectId: subjectFive._id.toString(), title: 'Operating Systems Final', startAt: futureStartAt });
  assert.equal(outsideExam.status, 201, JSON.stringify(outsideExam.body));

  const invalidStart = await createSchedule({ subjectId: subjectFour._id.toString(), title: 'Invalid Date', startAt: 'not-a-date' });
  assert.equal(invalidStart.status, 400);
  const invalidSubject = await createSchedule({ subjectId: new mongoose.Types.ObjectId().toString(), title: 'Unknown Subject Exam', startAt: futureStartAt });
  assert.equal(invalidSubject.status, 404);
  const invalidDuration = await request(app)
    .post('/api/exam-schedules')
    .set('Cookie', adminCookie)
    .send({ subjectId: subjectFour._id.toString(), title: 'Overlong Exam', examType: 'other', startAt: futureStartAt, durationMinutes: 601 });
  assert.equal(invalidDuration.status, 400);

  const adminList = await request(app)
    .get('/api/exam-schedules?limit=100')
    .set('Cookie', adminCookie);
  assert.equal(adminList.status, 200);
  assert.equal(adminList.body.pagination.total, 3);
  const adminUpcoming = await request(app)
    .get('/api/exam-schedules?period=upcoming&limit=100')
    .set('Cookie', adminCookie);
  assert.equal(adminUpcoming.body.pagination.total, 2);
  const adminPast = await request(app)
    .get('/api/exam-schedules?period=past&limit=100')
    .set('Cookie', adminCookie);
  assert.equal(adminPast.body.pagination.total, 1);

  const studentList = await request(app)
    .get('/api/exam-schedules?limit=100')
    .set('Cookie', studentCookie);
  assert.equal(studentList.status, 200);
  assert.equal(studentList.body.pagination.total, 2);
  assert.equal(studentList.body.items.some((item: { id: string }) => item.id === outsideExam.body.schedule.id), false);
  const studentOutsideSubject = await request(app)
    .get(`/api/exam-schedules?subjectId=${subjectFive._id.toString()}`)
    .set('Cookie', studentCookie);
  assert.equal(studentOutsideSubject.body.pagination.total, 0);
  const studentUpcoming = await request(app)
    .get('/api/exam-schedules?period=upcoming&limit=100')
    .set('Cookie', studentCookie);
  assert.equal(studentUpcoming.body.pagination.total, 1);
  assert.equal(studentUpcoming.body.items[0].id, futureExam.body.schedule.id);
  const studentPast = await request(app)
    .get('/api/exam-schedules?period=past&limit=100')
    .set('Cookie', studentCookie);
  assert.equal(studentPast.body.pagination.total, 1);
  assert.equal(studentPast.body.items[0].id, pastExam.body.schedule.id);

  const studentUpdateBlocked = await request(app)
    .patch(`/api/exam-schedules/${futureExam.body.schedule.id}`)
    .set('Cookie', studentCookie)
    .send({ title: 'Student cannot change this' });
  assert.equal(studentUpdateBlocked.status, 403);
  const studentDeleteBlocked = await request(app)
    .delete(`/api/exam-schedules/${futureExam.body.schedule.id}`)
    .set('Cookie', studentCookie);
  assert.equal(studentDeleteBlocked.status, 403);

  const update = await request(app)
    .patch(`/api/exam-schedules/${futureExam.body.schedule.id}`)
    .set('Cookie', adminCookie)
    .send({ title: 'Algorithms End-Semester Exam', venue: 'Auditorium B' });
  assert.equal(update.status, 200, JSON.stringify(update.body));
  assert.equal(update.body.schedule.title, 'Algorithms End-Semester Exam');
  assert.equal(update.body.schedule.venue, 'Auditorium B');
  const emptyUpdate = await request(app)
    .patch(`/api/exam-schedules/${futureExam.body.schedule.id}`)
    .set('Cookie', adminCookie)
    .send({});
  assert.equal(emptyUpdate.status, 400);

  const protectedSubjectDelete = await request(app)
    .delete(`/api/subjects/${subjectFour._id.toString()}`)
    .set('Cookie', adminCookie);
  assert.equal(protectedSubjectDelete.status, 409);
  const deleted = await request(app)
    .delete(`/api/exam-schedules/${pastExam.body.schedule.id}`)
    .set('Cookie', adminCookie);
  assert.equal(deleted.status, 204);
});
