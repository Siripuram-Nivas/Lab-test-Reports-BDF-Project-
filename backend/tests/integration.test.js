/**
 * Automated Integration & Business Rule Verification Suite
 * Owner: ROLE 5 — PRADEEP (252U1R7083)
 *
 * Uses Node.js built-in test runner (`node:test`) and `fetch`.
 * - If MONGODB_URI is provided in environment, runs against live MongoDB Atlas.
 * - Otherwise, exercises the real Express app, middleware, controllers, validators,
 *   Mongoose schemas, bcryptjs hashing, JWT signing/verification, and fs logging
 *   using an in-memory Mongoose store adapter for database operations.
 */

const crypto = require('crypto');

process.env.NODE_ENV = 'test';
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(64).toString('hex');
}
if (!process.env.JWT_EXPIRES_IN) {
  process.env.JWT_EXPIRES_IN = '1d';
}

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fsPromises = require('fs/promises');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { app } = require('../server');
const { errorHandler } = require('../middleware/errorMiddleware');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Test = require('../models/Test');
const { generateToken, verifyToken } = require('../utils/generateToken');
const {
  logError,
  readErrorLog,
  pipeErrorLogToFile,
  ERROR_LOG_PATH
} = require('../utils/logger');

const HAS_LIVE_MONGO = Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim());

/**
 * In-memory Mongoose query/model adapter used ONLY when MONGODB_URI is unavailable
 * so every Express route, middleware, validator, controller, and schema hook can
 * be verified end-to-end without external credentials.
 */
function installInMemoryMongooseAdapter() {
  const stores = {
    users: [],
    patients: [],
    tests: []
  };

  function matchesFilter(doc, filter = {}) {
    return Object.entries(filter).every(([key, cond]) => {
      if (key === '$or' && Array.isArray(cond)) {
        return cond.some((branch) => matchesFilter(doc, branch));
      }
      const val = doc[key];
      const strVal = val && val._id ? val._id.toString() : val ? val.toString() : '';

      if (cond instanceof RegExp) {
        return cond.test(String(val || ''));
      }
      if (cond && typeof cond === 'object' && !Array.isArray(cond) && !(cond instanceof mongoose.Types.ObjectId)) {
        if (cond.$ne !== undefined) {
          return strVal !== cond.$ne.toString();
        }
        if (cond.$in !== undefined) {
          const allowed = cond.$in.map((x) => x.toString());
          return allowed.includes(strVal);
        }
        if (cond.$gte !== undefined && Number(val) < cond.$gte) return false;
        if (cond.$lte !== undefined && Number(val) > cond.$lte) return false;
        return true;
      }
      if (cond === null) {
        return val === null || val === undefined;
      }
      return strVal === cond.toString();
    });
  }

  function makeQuery(items, isSingle = false) {
    let result = isSingle ? items : [...items];
    const query = {
      _select: null,
      _populate: [],
      _sort: null,
      _skip: 0,
      _limit: null,
      select(fields) {
        this._select = fields;
        return this;
      },
      populate(pathArg, selectArg) {
        if (Array.isArray(pathArg)) {
          this._populate.push(...pathArg);
        } else {
          this._populate.push({ path: pathArg, select: selectArg });
        }
        return this;
      },
      sort(sortObj) {
        this._sort = sortObj;
        return this;
      },
      skip(n) {
        this._skip = n;
        return this;
      },
      limit(n) {
        this._limit = n;
        return this;
      },
      async exec() {
        const applyPopulate = (doc) => {
          if (!doc) return null;
          const plain = doc.toObject ? doc.toObject() : { ...doc };
          if (doc._wasPublished !== undefined) {
            plain._wasPublished = doc._wasPublished;
          }
          // Preserve Mongoose-like methods on returned doc
          const clone = doc;
          for (const pop of this._populate) {
            if (pop.path === 'patientId' && clone.patientId) {
              const p = stores.patients.find(
                (item) => item._id.toString() === clone.patientId.toString()
              );
              if (p) {
                clone.patientId = p;
              }
            }
            if (pop.path === 'uploadedBy' && clone.uploadedBy) {
              const u = stores.users.find(
                (item) => item._id.toString() === clone.uploadedBy.toString()
              );
              if (u) {
                clone.uploadedBy = { _id: u._id, name: u.name, email: u.email, role: u.role };
              }
            }
          }
          return clone;
        };

        if (isSingle) {
          return applyPopulate(result);
        }

        if (this._sort) {
          const [[field, dir]] = Object.entries(this._sort);
          result.sort((a, b) => {
            const av = a[field];
            const bv = b[field];
            if (av === bv) return 0;
            if (av === undefined || av === null) return 1;
            if (bv === undefined || bv === null) return -1;
            return (av > bv ? 1 : -1) * dir;
          });
        }
        const end = this._limit ? this._skip + this._limit : undefined;
        result = result.slice(this._skip, end);
        return result.map(applyPopulate);
      },
      then(resolve, reject) {
        return this.exec().then(resolve, reject);
      }
    };
    return query;
  }

  function attachDocMethods(doc, collectionName) {
    doc.save = async function saveStub() {
      await doc.validate();
      if (collectionName === 'users' && doc.isModified('password')) {
        const salt = await bcrypt.genSalt(10);
        doc.password = await bcrypt.hash(doc.password, salt);
      }
      if (collectionName === 'tests' && doc._wasPublished) {
        const err = new Error('Published report is permanently locked and cannot be edited');
        err.statusCode = 403;
        throw err;
      }
      doc.updatedAt = new Date();
      if (!doc.createdAt) doc.createdAt = new Date();

      const list = stores[collectionName];
      const idx = list.findIndex((item) => item._id.toString() === doc._id.toString());
      if (idx === -1) {
        list.push(doc);
      } else {
        list[idx] = doc;
      }
      if (collectionName === 'tests') {
        doc._wasPublished = doc.status === 'published';
      }
      return doc;
    };

    doc.deleteOne = async function deleteOneStub() {
      const list = stores[collectionName];
      const idx = list.findIndex((item) => item._id.toString() === doc._id.toString());
      if (idx !== -1) {
        list.splice(idx, 1);
      }
      return { deletedCount: 1 };
    };

    doc.populate = async function populateStub(specs) {
      const arr = Array.isArray(specs) ? specs : [specs];
      for (const pop of arr) {
        if (pop.path === 'patientId' && doc.patientId) {
          const id = doc.patientId._id ? doc.patientId._id.toString() : doc.patientId.toString();
          const p = stores.patients.find((item) => item._id.toString() === id);
          if (p) doc.patientId = p;
        }
        if (pop.path === 'uploadedBy' && doc.uploadedBy) {
          const id = doc.uploadedBy._id ? doc.uploadedBy._id.toString() : doc.uploadedBy.toString();
          const u = stores.users.find((item) => item._id.toString() === id);
          if (u) doc.uploadedBy = { _id: u._id, name: u.name, email: u.email, role: u.role };
        }
      }
      return doc;
    };

    return doc;
  }

  function wireModel(Model, collectionName) {
    // Keep original doc reference on findById / findOne so mutations & _wasPublished work accurately
    Model.findOne = (filter) => {
      const found = stores[collectionName].find((d) => matchesFilter(d, filter)) || null;
      return makeQuery(found, true);
    };

    Model.findById = (id) => {
      const found =
        stores[collectionName].find((d) => d._id.toString() === String(id)) || null;
      return makeQuery(found, true);
    };

    Model.find = (filter = {}) => {
      const matched = stores[collectionName].filter((d) => matchesFilter(d, filter));
      return makeQuery(matched, false);
    };

    Model.countDocuments = async (filter = {}) => {
      return stores[collectionName].filter((d) => matchesFilter(d, filter)).length;
    };

    Model.create = async (payload) => {
      const doc = new Model(payload);
      doc._wasPublished = false;
      attachDocMethods(doc, collectionName);
      await doc.save();
      return doc;
    };

    Model.findOneAndUpdate = async (filter, update) => {
      const found = stores[collectionName].find((d) => matchesFilter(d, filter));
      if (!found) return null;
      Object.assign(found, update);
      await found.save();
      return found;
    };
  }

  wireModel(User, 'users');
  wireModel(Patient, 'patients');
  wireModel(Test, 'tests');

  return stores;
}

let server;
let baseUrl;
let stores;

let patientToken;
let secondPatientToken;
let labStaffToken;
let adminToken;

let patientRecordId;
let secondPatientRecordId;
let disposablePatientId;
let testId;
let draftTestId;

async function apiRequest(method, endpoint, body = undefined, token = undefined) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await response.json();
  return { status: response.status, data };
}

describe('LG5 Lab Test Reports Management System — End-to-End Integration', () => {
  before(async () => {
    if (HAS_LIVE_MONGO) {
      const { connectDB } = require('../config/db');
      await connectDB();
      await Promise.all([
        User.deleteMany({}),
        Patient.deleteMany({}),
        Test.deleteMany({})
      ]);
    } else {
      stores = installInMemoryMongooseAdapter();
    }

    // Provision demonstration lab_staff and admin accounts directly via User model
    await User.create({
      name: 'Lab Staff Demo',
      email: 'labstaff@lg5lab.local',
      password: 'LabStaff@123',
      role: 'lab_staff'
    });

    await User.create({
      name: 'Admin Demo',
      email: 'admin@lg5lab.local',
      password: 'Admin@123',
      role: 'admin'
    });

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (HAS_LIVE_MONGO) {
      const { disconnectDB } = require('../config/db');
      await disconnectDB();
    }
  });

  describe('Server, Error Handling & fs Logger', () => {
    it('GET /api/health returns 200 OK', async () => {
      const res = await apiRequest('GET', '/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.status, 'OK');
    });

    it('returns 404 for unknown routes', async () => {
      const res = await apiRequest('GET', '/api/unknown-route');
      assert.equal(res.status, 404);
      assert.equal(res.data.success, false);
    });

    it('returns 400 on malformed JSON payload', async () => {
      const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"email": "broken-json"'
      });
      const data = await response.json();
      assert.equal(response.status, 400);
      assert.equal(data.success, false);
      assert.match(data.message, /Invalid JSON/i);
    });

    it('logs errors asynchronously using fs.promises and streams via pipeErrorLogToFile', async () => {
      await logError({
        statusCode: 500,
        method: 'GET',
        path: '/api/test-logger',
        message: 'Integration test log entry'
      });

      const content = await readErrorLog();
      assert.match(content, /Integration test log entry/);

      const archiveCopy = path.join(path.dirname(ERROR_LOG_PATH), 'test-archive.log');
      await pipeErrorLogToFile(archiveCopy);
      const copiedContent = await fsPromises.readFile(archiveCopy, 'utf8');
      assert.match(copiedContent, /Integration test log entry/);
      await fsPromises.unlink(archiveCopy);
    });

    it('does not expose internal error details in responses or logs', async () => {
      const marker = `sensitive-error-${crypto.randomBytes(8).toString('hex')}`;
      const response = {
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(payload) {
          this.payload = payload;
          return this;
        }
      };

      await errorHandler(
        new Error(marker),
        { method: 'GET', originalUrl: '/api/internal-error' },
        response,
        () => {}
      );

      assert.equal(response.statusCode, 500);
      assert.equal(response.payload.message, 'Internal Server Error');
      assert.doesNotMatch(await readErrorLog(), new RegExp(marker));
    });
  });

  describe('Authentication & JWT Module', () => {
    it('registers a patient user, hashes password, and never returns password hash', async () => {
      const res = await apiRequest('POST', '/api/auth/register', {
        name: 'Aarav Sharma',
        email: 'aarav.patient@example.com',
        password: 'Patient@123'
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.success, true);
      assert.equal(res.data.user.role, 'patient');
      assert.equal(res.data.user.password, undefined);
      assert.ok(res.data.token);

      const decoded = verifyToken(res.data.token);
      assert.equal(decoded.role, 'patient');

      const storedUser = await User.findOne({ email: 'aarav.patient@example.com' }).select(
        '+password'
      );
      assert.notEqual(storedUser.password, 'Patient@123');
      const isMatch = await bcrypt.compare('Patient@123', storedUser.password);
      assert.equal(isMatch, true);

      patientToken = res.data.token;
    });

    it('registers a second patient for isolation tests', async () => {
      const res = await apiRequest('POST', '/api/auth/register', {
        name: 'Meera Nair',
        email: 'meera.patient@example.com',
        password: 'Patient@123'
      });
      assert.equal(res.status, 201);
      secondPatientToken = res.data.token;
    });

    it('rejects duplicate email registration with 409', async () => {
      const res = await apiRequest('POST', '/api/auth/register', {
        name: 'Duplicate User',
        email: 'aarav.patient@example.com',
        password: 'Patient@123'
      });
      assert.equal(res.status, 409);
      assert.equal(res.data.success, false);
    });

    it('blocks self-registration as lab_staff or admin with 403', async () => {
      const staffAttempt = await apiRequest('POST', '/api/auth/register', {
        name: 'Rogue Staff',
        email: 'rogue.staff@example.com',
        password: 'Password@123',
        role: 'lab_staff'
      });
      assert.equal(staffAttempt.status, 403);

      const adminAttempt = await apiRequest('POST', '/api/auth/register', {
        name: 'Rogue Admin',
        email: 'rogue.admin@example.com',
        password: 'Password@123',
        role: 'admin'
      });
      assert.equal(adminAttempt.status, 403);
    });

    it('logs in seeded lab_staff and admin users and rejects invalid password with 401', async () => {
      const staffLogin = await apiRequest('POST', '/api/auth/login', {
        email: 'labstaff@lg5lab.local',
        password: 'LabStaff@123'
      });
      assert.equal(staffLogin.status, 200);
      assert.equal(staffLogin.data.user.role, 'lab_staff');
      labStaffToken = staffLogin.data.token;

      const adminLogin = await apiRequest('POST', '/api/auth/login', {
        email: 'admin@lg5lab.local',
        password: 'Admin@123'
      });
      assert.equal(adminLogin.status, 200);
      assert.equal(adminLogin.data.user.role, 'admin');
      adminToken = adminLogin.data.token;

      const badLogin = await apiRequest('POST', '/api/auth/login', {
        email: 'aarav.patient@example.com',
        password: 'WrongPassword!'
      });
      assert.equal(badLogin.status, 401);
    });

    it('rejects missing or invalid JWT tokens on /api/auth/me and accepts valid JWT', async () => {
      const missing = await apiRequest('GET', '/api/auth/me');
      assert.equal(missing.status, 401);

      const invalid = await apiRequest('GET', '/api/auth/me', undefined, 'not.a.valid.jwt');
      assert.equal(invalid.status, 401);

      const expiredToken = jwt.sign(
        { id: new mongoose.Types.ObjectId().toString(), role: 'lab_staff' },
        process.env.JWT_SECRET,
        { expiresIn: -1 }
      );
      const expired = await apiRequest('GET', '/api/auth/me', undefined, expiredToken);
      assert.equal(expired.status, 401);
      assert.match(expired.data.message, /expired/i);

      const valid = await apiRequest('GET', '/api/auth/me', undefined, labStaffToken);
      assert.equal(valid.status, 200);
      assert.equal(valid.data.user.email, 'labstaff@lg5lab.local');
      assert.equal(valid.data.user.password, undefined);
    });
  });

  describe('Patient Management Module (CRUD, Search, Filter, Sort, RBAC)', () => {
    it('prevents patients from creating patient records (403)', async () => {
      const res = await apiRequest(
        'POST',
        '/api/patients',
        {
          patientId: 'PAT-999',
          name: 'Unauthorized',
          age: 25,
          gender: 'Male',
          phone: '9876543210',
          email: 'unauth@example.com',
          address: 'Test Address'
        },
        patientToken
      );
      assert.equal(res.status, 403);
    });

    it('rejects invalid patient payload with 400', async () => {
      const res = await apiRequest(
        'POST',
        '/api/patients',
        {
          patientId: 'PAT-BAD',
          name: 'Bad Age',
          age: -10,
          gender: 'Male',
          phone: '12',
          email: 'invalid-email',
          address: 'No'
        },
        labStaffToken
      );
      assert.equal(res.status, 400);
      assert.ok(Array.isArray(res.data.errors));
    });

    it('creates patient records and auto-links matching patient user accounts', async () => {
      const p1 = await apiRequest(
        'POST',
        '/api/patients',
        {
          patientId: 'PAT-101',
          name: 'Aarav Sharma',
          age: 28,
          gender: 'Male',
          phone: '9876543210',
          email: 'aarav.patient@example.com',
          address: '12 MG Road, Hyderabad'
        },
        labStaffToken
      );
      assert.equal(p1.status, 201);
      assert.ok(p1.data.data.userId);
      patientRecordId = p1.data.data._id;

      const p2 = await apiRequest(
        'POST',
        '/api/patients',
        {
          patientId: 'PAT-102',
          name: 'Meera Nair',
          age: 34,
          gender: 'Female',
          phone: '9876543211',
          email: 'meera.patient@example.com',
          address: '45 Jubilee Hills, Hyderabad'
        },
        labStaffToken
      );
      assert.equal(p2.status, 201);
      secondPatientRecordId = p2.data.data._id;

      const p3 = await apiRequest(
        'POST',
        '/api/patients',
        {
          patientId: 'PAT-DEL',
          name: 'Disposable Patient',
          age: 45,
          gender: 'Other',
          phone: '9000000001',
          email: 'disposable@example.com',
          address: 'Temp Street, Hyderabad'
        },
        adminToken
      );
      assert.equal(p3.status, 201);
      disposablePatientId = p3.data.data._id;
    });

    it('rejects duplicate patientId with 409 and invalid ObjectId param with 400', async () => {
      const dup = await apiRequest(
        'POST',
        '/api/patients',
        {
          patientId: 'PAT-101',
          name: 'Another Person',
          age: 22,
          gender: 'Male',
          phone: '9999999999',
          email: 'another@example.com',
          address: 'Some Address'
        },
        labStaffToken
      );
      assert.equal(dup.status, 409);

      const badId = await apiRequest('GET', '/api/patients/not-a-valid-id', undefined, labStaffToken);
      assert.equal(badId.status, 400);
    });

    it('supports searching, filtering, and sorting patients', async () => {
      const res = await apiRequest(
        'GET',
        '/api/patients?search=Meera&gender=Female&sortBy=age&order=asc',
        undefined,
        labStaffToken
      );
      assert.equal(res.status, 200);
      assert.equal(res.data.count, 1);
      assert.equal(res.data.data[0].patientId, 'PAT-102');
    });

    it('restricts patient role to viewing only their own patient profile', async () => {
      const ownList = await apiRequest('GET', '/api/patients', undefined, patientToken);
      assert.equal(ownList.status, 200);
      assert.equal(ownList.data.count, 1);
      assert.equal(ownList.data.data[0]._id, patientRecordId);

      const otherProfile = await apiRequest(
        'GET',
        `/api/patients/${secondPatientRecordId}`,
        undefined,
        patientToken
      );
      assert.equal(otherProfile.status, 403);
    });

    it('updates a patient and enforces admin-only deletion', async () => {
      const updated = await apiRequest(
        'PUT',
        `/api/patients/${patientRecordId}`,
        { age: 29 },
        labStaffToken
      );
      assert.equal(updated.status, 200);
      assert.equal(updated.data.data.age, 29);

      const staffDelete = await apiRequest(
        'DELETE',
        `/api/patients/${disposablePatientId}`,
        undefined,
        labStaffToken
      );
      assert.equal(staffDelete.status, 403);

      const adminDelete = await apiRequest(
        'DELETE',
        `/api/patients/${disposablePatientId}`,
        undefined,
        adminToken
      );
      assert.equal(adminDelete.status, 200);
    });
  });

  describe('Lab Test Reports & Mandatory Business Rules (Access, Data, Limit)', () => {
    it('Rule 1 (Access Rule): rejects unauthenticated (401) and non-lab_staff (403) uploads', async () => {
      const payload = {
        patientId: patientRecordId,
        testName: 'Hemoglobin',
        result: 14.5,
        minimumRange: 12,
        maximumRange: 17.5,
        unit: 'g/dL'
      };

      const noAuth = await apiRequest('POST', '/api/tests', payload);
      assert.equal(noAuth.status, 401);

      const asPatient = await apiRequest('POST', '/api/tests', payload, patientToken);
      assert.equal(asPatient.status, 403);

      const asAdmin = await apiRequest('POST', '/api/tests', payload, adminToken);
      assert.equal(asAdmin.status, 403);
    });

    it('Rule 2 (Data Rule): rejects results outside [minimumRange, maximumRange] with 400', async () => {
      const tooHigh = await apiRequest(
        'POST',
        '/api/tests',
        {
          patientId: patientRecordId,
          testName: 'Hemoglobin',
          result: 25,
          minimumRange: 12,
          maximumRange: 17.5,
          unit: 'g/dL'
        },
        labStaffToken
      );
      assert.equal(tooHigh.status, 400);

      const tooLow = await apiRequest(
        'POST',
        '/api/tests',
        {
          patientId: patientRecordId,
          testName: 'Hemoglobin',
          result: 8,
          minimumRange: 12,
          maximumRange: 17.5,
          unit: 'g/dL'
        },
        labStaffToken
      );
      assert.equal(tooLow.status, 400);

      const invertedBounds = await apiRequest(
        'POST',
        '/api/tests',
        {
          patientId: patientRecordId,
          testName: 'Hemoglobin',
          result: 15,
          minimumRange: 20,
          maximumRange: 10,
          unit: 'g/dL'
        },
        labStaffToken
      );
      assert.equal(invertedBounds.status, 400);

      // Direct Mongoose model schema validation check
      const badDoc = new Test({
        patientId: patientRecordId,
        testName: 'Hemoglobin',
        result: 99,
        minimumRange: 12,
        maximumRange: 17.5,
        unit: 'g/dL',
        uploadedBy: new mongoose.Types.ObjectId()
      });
      await assert.rejects(() => badDoc.validate(), /accepted range/i);
    });

    it('creates valid draft test report and keeps drafts hidden from patients', async () => {
      const created = await apiRequest(
        'POST',
        '/api/tests',
        {
          patientId: patientRecordId,
          testName: 'Hemoglobin',
          description: 'Academic demo hemoglobin test',
          result: 14.5,
          minimumRange: 12,
          maximumRange: 17.5,
          unit: 'g/dL'
        },
        labStaffToken
      );
      assert.equal(created.status, 201);
      assert.equal(created.data.data.status, 'draft');
      assert.equal(created.data.data.publishedAt, null);
      testId = created.data.data._id;

      // Patient cannot view unpublished draft report directly or via list
      const patientGetDraft = await apiRequest('GET', `/api/tests/${testId}`, undefined, patientToken);
      assert.equal(patientGetDraft.status, 403);

      const patientList = await apiRequest('GET', '/api/tests', undefined, patientToken);
      assert.equal(patientList.status, 200);
      assert.equal(patientList.data.count, 0);

      const patientDraftQuery = await apiRequest(
        'GET',
        '/api/tests?status=draft',
        undefined,
        patientToken
      );
      assert.equal(patientDraftQuery.status, 403);
    });

    it('allows lab_staff to update a draft report and validates range on partial update', async () => {
      const invalidDraftUpdate = await apiRequest(
        'PUT',
        `/api/tests/${testId}`,
        { result: 50 },
        labStaffToken
      );
      assert.equal(invalidDraftUpdate.status, 400);

      const validDraftUpdate = await apiRequest(
        'PUT',
        `/api/tests/${testId}`,
        { result: 15.2, description: 'Updated draft reading' },
        labStaffToken
      );
      assert.equal(validDraftUpdate.status, 200);
      assert.equal(validDraftUpdate.data.data.result, 15.2);
    });

    it('Rule 3 (Limit Rule): publishes report and permanently locks it against edits and deletes', async () => {
      const published = await apiRequest(
        'PATCH',
        `/api/tests/${testId}/publish`,
        undefined,
        labStaffToken
      );
      assert.equal(published.status, 200);
      assert.equal(published.data.data.status, 'published');
      assert.ok(published.data.data.publishedAt);

      const republish = await apiRequest(
        'PATCH',
        `/api/tests/${testId}/publish`,
        undefined,
        labStaffToken
      );
      assert.equal(republish.status, 409);

      const editAttempt = await apiRequest(
        'PUT',
        `/api/tests/${testId}`,
        { result: 16.0 },
        labStaffToken
      );
      assert.equal(editAttempt.status, 409);

      const deleteAttempt = await apiRequest(
        'DELETE',
        `/api/tests/${testId}`,
        undefined,
        labStaffToken
      );
      assert.equal(deleteAttempt.status, 409);
    });

    it('enforces patient isolation and supports filtering, searching, and sorting tests', async () => {
      // Owning patient can now see published report
      const ownTests = await apiRequest(
        'GET',
        `/api/patients/${patientRecordId}/tests`,
        undefined,
        patientToken
      );
      assert.equal(ownTests.status, 200);
      assert.equal(ownTests.data.count, 1);
      assert.equal(ownTests.data.data[0].status, 'published');

      // Second patient cannot view first patient's report
      const otherPatientGet = await apiRequest(
        'GET',
        `/api/tests/${testId}`,
        undefined,
        secondPatientToken
      );
      assert.equal(otherPatientGet.status, 403);

      const otherPatientList = await apiRequest(
        'GET',
        `/api/patients/${patientRecordId}/tests`,
        undefined,
        secondPatientToken
      );
      assert.equal(otherPatientList.status, 403);

      // Lab staff search, filter, sort
      const searchRes = await apiRequest(
        'GET',
        '/api/tests?status=published&testName=Hemoglobin&search=Updated&sortBy=result&order=desc',
        undefined,
        labStaffToken
      );
      assert.equal(searchRes.status, 200);
      assert.equal(searchRes.data.count, 1);
    });

    it('allows lab_staff to delete a draft report', async () => {
      const draftRes = await apiRequest(
        'POST',
        '/api/tests',
        {
          patientId: secondPatientRecordId,
          testName: 'Fasting Glucose',
          result: 95,
          minimumRange: 70,
          maximumRange: 110,
          unit: 'mg/dL'
        },
        labStaffToken
      );
      assert.equal(draftRes.status, 201);
      draftTestId = draftRes.data.data._id;

      const delRes = await apiRequest('DELETE', `/api/tests/${draftTestId}`, undefined, labStaffToken);
      assert.equal(delRes.status, 200);
    });
  });

  describe('JWT Utility Sanity', () => {
    it('generates and verifies JWT tokens', () => {
      const token = generateToken({ _id: new mongoose.Types.ObjectId(), role: 'lab_staff' });
      const decoded = verifyToken(token);
      assert.equal(decoded.role, 'lab_staff');
      assert.ok(decoded.id);
    });
  });
});
