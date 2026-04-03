const { getDb, FieldValue } = require('../config/firebase');
const { hashPassword, comparePassword } = require('../services/encryptionService');
const { generateToken, generateRefreshToken } = require('../config/jwt');

// Validation helpers
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);
}

function validatePhone(phone) {
  return /^[0-9]{10,15}$/.test(phone);
}

// POST /api/auth/register
async function register(req, res) {
  try {
    const { name, email, password, confirmPassword, role, phone } = req.body;

    const errors = {};
    if (!name || name.trim().length < 2) errors.name = 'Name must be at least 2 characters.';
    if (!email || !validateEmail(email)) errors.email = 'Please enter a valid email address.';
    if (!password || !validatePassword(password)) {
      errors.password = 'Password must be at least 8 characters with uppercase, lowercase, and a digit.';
    }
    if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
    if (!role || !['doctor', 'patient'].includes(role)) errors.role = 'Role must be doctor or patient.';
    if (phone && !validatePhone(phone)) errors.phone = 'Phone must be 10-15 digits.';

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    const db = getDb();

    // Check email uniqueness
    const existingSnap = await db.collection('users')
      .where('email', '==', email.toLowerCase()).limit(1).get();
    if (!existingSnap.empty) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = hashPassword(password);
    const now = FieldValue.serverTimestamp();

    // Create user document
    const userRef = db.collection('users').doc();
    const userData = {
      name: name.trim(),
      email: email.toLowerCase(),
      password_hash: passwordHash,
      role,
      phone: phone || null,
      created_at: now,
      updated_at: now,
    };
    await userRef.set(userData);

    // Create role-specific profile
    if (role === 'doctor') {
      await db.collection('doctors').doc(userRef.id).set({
        user_id: userRef.id,
        specialization: 'General',
        qualifications: null,
        experience_years: 0,
        bio: null,
        consultation_fee: 0,
        availability_json: {},
        is_available: true,
        created_at: now,
        updated_at: now,
      });
    } else {
      await db.collection('patients').doc(userRef.id).set({
        user_id: userRef.id,
        dob: null,
        blood_group: null,
        gender: null,
        address: null,
        emergency_contact: null,
        medical_history: null,
        allergies: null,
        current_medications: null,
        created_at: now,
        updated_at: now,
      });
    }

    // Audit log
    await db.collection('audit_logs').add({
      user_id: userRef.id,
      action: 'REGISTER',
      entity: 'users',
      entity_id: userRef.id,
      details: `New ${role} registered`,
      created_at: now,
    });

    const token = generateToken({ id: userRef.id, email: email.toLowerCase(), role, name: name.trim() });
    const refreshToken = generateRefreshToken({ id: userRef.id, role });

    return res.status(201).json({
      success: true,
      message: 'Account created successfully!',
      token,
      refreshToken,
      user: { id: userRef.id, name: name.trim(), email: email.toLowerCase(), role, phone: phone || null },
    });
  } catch (error) {
    console.error('[AUTH] Register error:', error);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { email, password, role } = req.body;

    const errors = {};
    if (!email || !validateEmail(email)) errors.email = 'Please enter a valid email address.';
    if (!password) errors.password = 'Password is required.';
    if (!role || !['doctor', 'patient'].includes(role)) errors.role = 'Please select your role.';

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    const db = getDb();
    const snap = await db.collection('users')
      .where('email', '==', email.toLowerCase())
      .where('role', '==', role)
      .limit(1).get();

    if (snap.empty) {
      return res.status(401).json({ success: false, message: 'Invalid credentials. Check your email, password, and role.' });
    }

    const userDoc = snap.docs[0];
    const user = { id: userDoc.id, ...userDoc.data() };

    if (!comparePassword(password, user.password_hash)) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    // Audit log
    await db.collection('audit_logs').add({
      user_id: user.id,
      action: 'LOGIN',
      entity: 'users',
      entity_id: user.id,
      details: `${role} logged in`,
      created_at: FieldValue.serverTimestamp(),
    });

    const token = generateToken({ id: user.id, email: user.email, role: user.role, name: user.name });
    const refreshToken = generateRefreshToken({ id: user.id, role: user.role });

    const { password_hash, ...safeUser } = user;

    return res.json({
      success: true,
      message: 'Login successful!',
      token,
      refreshToken,
      user: safeUser,
    });
  } catch (error) {
    console.error('[AUTH] Login error:', error);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}

// GET /api/auth/me
async function getMe(req, res) {
  try {
    const db = getDb();
    const doc = await db.collection('users').doc(req.user.id).get();
    if (!doc.exists) return res.status(404).json({ success: false, message: 'User not found.' });
    const { password_hash, ...user } = doc.data();
    return res.json({ success: true, user: { id: doc.id, ...user } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

// POST /api/auth/logout
async function logout(req, res) {
  try {
    const db = getDb();
    await db.collection('audit_logs').add({
      user_id: req.user.id,
      action: 'LOGOUT',
      entity: 'users',
      created_at: FieldValue.serverTimestamp(),
    });
    return res.json({ success: true, message: 'Logged out successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { register, login, getMe, logout };
