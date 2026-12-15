// server/db.js
// Persistent JSON database store with query helpers, auth, & business logic

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { generateSeedData } = require('./seedData');

const DB_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DB_DIR, 'database.json');

const SHIFT_META = {
  breakfast: { name: 'Breakfast', timing: '07:30 - 09:30', cutoffTime: '01:30', image: '/images/breakfast.jpg' },
  lunch: { name: 'Lunch', timing: '12:30 - 14:30', cutoffTime: '06:30', image: '/images/lunch.jpg' },
  snack: { name: 'Evening Snack', timing: '17:00 - 18:00', cutoffTime: '11:00', image: '/images/snacks.jpg' },
  dinner: { name: 'Dinner', timing: '19:30 - 21:30', cutoffTime: '13:30', image: '/images/dinner.jpg' }
};

class DatabaseStore {
  constructor() {
    this.data = null;
    this.init();
  }

  init() {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        if (this.ensureSchemaUpgraded()) {
          this.save();
        }
      } catch (err) {
        console.error('Failed to parse existing database.json, reseeding...', err);
        this.reset();
      }
    } else {
      this.reset();
    }
  }

  ensureSchemaUpgraded() {
    let changed = false;
    const seed = generateSeedData();

    const requiredKeys = [
      'students',
      'admins',
      'weeklyMenu',
      'mealShifts',
      'foodWasteLogs',
      'optOuts',
      'dishRatings',
      'activePoll',
      'ngoDirectory',
      'beaconDispatches',
      'inventory',
      'inventoryUsageLogs',
      'complaints',
      'announcements',
      'cookingCoefficients',
      'simulationState'
    ];

    requiredKeys.forEach(key => {
      if (this.data[key] === undefined) {
        this.data[key] = seed[key];
        changed = true;
      }
    });

    // Ensure menu items have images and availability
    if (Array.isArray(this.data.weeklyMenu)) {
      this.data.weeklyMenu.forEach(meal => {
        const meta = SHIFT_META[(meal.shift || '').toLowerCase()];
        if (!meal.image) {
          meal.image = meta ? meta.image : '/images/hero-thali.jpg';
          changed = true;
        }
        if (meal.available === undefined) {
          meal.available = true;
          changed = true;
        }
      });
    }

    // Ensure ratings have shift & qualityBreakdown for analytics
    if (Array.isArray(this.data.dishRatings)) {
      this.data.dishRatings.forEach(r => {
        if (!r.shift) {
          const d = (r.dishName || '').toLowerCase();
          r.shift = d.includes('poha') || d.includes('idli') || d.includes('paratha') || d.includes('dosa') || d.includes('upma') || d.includes('uttapam')
            ? 'breakfast'
            : d.includes('rajma') || d.includes('chhole') || d.includes('kadhi') || d.includes('dal makhani') || d.includes('dum aloo')
              ? 'lunch'
              : d.includes('samosa') || d.includes('pav') || d.includes('bhel') || d.includes('sandwich')
                ? 'snack'
                : 'dinner';
          changed = true;
        }
        if (!r.qualityBreakdown) {
          const base = Number(r.stars) || 4;
          r.qualityBreakdown = {
            taste: base,
            hygiene: Math.min(5, Math.max(3, base)),
            temperature: Math.min(5, Math.max(2, base)),
            portion: Math.min(5, Math.max(3, base))
          };
          changed = true;
        }
      });
    }

    return changed;
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error saving database to file:', err);
    }
  }

  reset() {
    this.data = generateSeedData();
    this.save();
    return this.data;
  }

  // --- Auth Helpers ---
  sanitizeAdmin(admin) {
    if (!admin) return null;
    const { passwordHash, passwordSalt, ...safe } = admin;
    return safe;
  }

  verifyAdminLogin(identifier, password) {
    if (!identifier || !password) return null;
    const q = String(identifier).trim().toLowerCase();
    const admin = (this.data.admins || []).find(
      a => a.username.toLowerCase() === q || a.email.toLowerCase() === q
    );
    if (!admin) return null;

    const derived = crypto.scryptSync(String(password), admin.passwordSalt, 64);
    const stored = Buffer.from(admin.passwordHash, 'hex');
    if (derived.length !== stored.length || !crypto.timingSafeEqual(derived, stored)) {
      return null;
    }
    return this.sanitizeAdmin(admin);
  }

  registerAdmin({ name, email, username, password }) {
    const fullName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedUsername = String(username || '').trim().toLowerCase();
    const rawPassword = String(password || '');

    if (!fullName || !normalizedEmail || !normalizedUsername || !rawPassword) {
      return { success: false, error: 'All administrator registration fields are required.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return { success: false, error: 'Enter a valid email address.' };
    }
    if (!/^[a-z0-9._-]{3,30}$/.test(normalizedUsername)) {
      return { success: false, error: 'Username must be 3–30 characters and use letters, numbers, dots, underscores or hyphens.' };
    }
    if (rawPassword.length < 8) {
      return { success: false, error: 'Password must be at least 8 characters long.' };
    }

    const admins = this.data.admins || (this.data.admins = []);
    if (admins.some(admin => String(admin.email || '').toLowerCase() === normalizedEmail)) {
      return { success: false, error: 'An administrator with this email address already exists.' };
    }
    if (admins.some(admin => String(admin.username || '').toLowerCase() === normalizedUsername)) {
      return { success: false, error: 'This administrator username is already taken.' };
    }

    const passwordSalt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(rawPassword, passwordSalt, 64).toString('hex');
    const admin = {
      id: `ADM-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
      username: normalizedUsername,
      email: normalizedEmail,
      name: fullName,
      role: 'Administrator',
      passwordSalt,
      passwordHash
    };
    admins.push(admin);
    this.save();
    return { success: true, admin: this.sanitizeAdmin(admin) };
  }

  getDemoAdmin() {
    const admin = (this.data.admins || [])[0];
    return this.sanitizeAdmin(admin);
  }

  // --- Student account helpers ---
  sanitizeStudent(student) {
    if (!student) return null;
    const { passwordHash, passwordSalt, ...safe } = student;
    return safe;
  }

  getStudents() {
    return (this.data.students || []).map(student => this.sanitizeStudent(student));
  }

  findStudentByCredentials(identifier) {
    const query = String(identifier || '').trim().toLowerCase();
    return (this.data.students || []).find(student =>
      (student.email && student.email.toLowerCase() === query) ||
      (student.roll && student.roll.toLowerCase() === query)
    ) || null;
  }

  registerStudent({ name, email, roll, password }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedRoll = String(roll || '').trim().toUpperCase();
    const fullName = String(name || '').trim();

    if (!fullName || !normalizedEmail || !normalizedRoll || !password) {
      return { success: false, error: 'All registration fields are required.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return { success: false, error: 'Enter a valid email address.' };
    }
    if (String(password).length < 8) {
      return { success: false, error: 'Password must be at least 8 characters long.' };
    }

    const students = this.data.students || (this.data.students = []);
    if (students.some(student => student.email && student.email.toLowerCase() === normalizedEmail)) {
      return { success: false, error: 'An account with this email address already exists.' };
    }
    if (students.some(student => student.roll && student.roll.toLowerCase() === normalizedRoll.toLowerCase())) {
      return { success: false, error: 'This student roll number is already registered.' };
    }

    const passwordSalt = crypto.randomBytes(16).toString('hex');
    const passwordHash = crypto.scryptSync(String(password), passwordSalt, 64).toString('hex');
    const student = {
      id: `STU-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
      roll: normalizedRoll,
      name: fullName,
      email: normalizedEmail,
      room: '',
      branch: '',
      year: null,
      walletBalance: 0,
      dietaryPreference: 'Vegetarian',
      qrCodeHash: `MESSPASS-${normalizedRoll}-${crypto.randomBytes(5).toString('hex')}`,
      passwordSalt,
      passwordHash
    };
    students.push(student);
    this.save();
    return { success: true, student: this.sanitizeStudent(student) };
  }

  verifyStudentLogin(identifier, password) {
    const student = this.findStudentByCredentials(identifier);
    if (!student) return null;
    // Keep legacy seeded demo profiles usable; newly registered accounts always require a password.
    if (!student.passwordHash || !student.passwordSalt) {
      return password ? null : this.sanitizeStudent(student);
    }
    if (!password) return null;
    const derived = crypto.scryptSync(String(password), student.passwordSalt, 64);
    const stored = Buffer.from(student.passwordHash, 'hex');
    if (derived.length !== stored.length || !crypto.timingSafeEqual(derived, stored)) return null;
    return this.sanitizeStudent(student);
  }

  getStudentById(studentId) {
    if (!studentId) return null;
    const query = String(studentId).trim().toLowerCase();
    return this.data.students.find(
      s => (s.id && s.id.toLowerCase() === query) || (s.roll && s.roll.toLowerCase() === query)
    );
  }

  // --- Menu ---
  getWeeklyMenu() {
    return this.data.weeklyMenu || [];
  }

  getMeal(day, shift) {
    return this.data.weeklyMenu.find(
      m => m.day.toLowerCase() === String(day).toLowerCase() && m.shift.toLowerCase() === String(shift).toLowerCase()
    );
  }

  getMealById(id) {
    return (this.data.weeklyMenu || []).find(m => m.id === id);
  }

  addMenuItem(payload) {
    const day = String(payload.day || '').trim();
    const shift = String(payload.shift || '').trim().toLowerCase();
    const mainDish = String(payload.mainDish || '').trim();

    if (!day || !SHIFT_META[shift] || !mainDish) {
      return { success: false, error: 'Valid day, shift (breakfast/lunch/snack/dinner), and mainDish are required' };
    }

    const meta = SHIFT_META[shift];
    const itemsList = Array.isArray(payload.items)
      ? payload.items.map(i => String(i).trim()).filter(Boolean)
      : String(payload.items || '').split(',').map(i => i.trim()).filter(Boolean);
    const tagsList = Array.isArray(payload.dietaryTags)
      ? payload.dietaryTags.map(t => String(t).trim()).filter(Boolean)
      : String(payload.dietaryTags || 'Vegetarian').split(',').map(t => t.trim()).filter(Boolean);

    const newMeal = {
      id: `menu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      day,
      shift,
      shiftName: meta.name,
      timing: payload.timing || meta.timing,
      cutoffTime: payload.cutoffTime || meta.cutoffTime,
      mainDish,
      description: String(payload.description || `${mainDish} freshly prepared in hostel kitchen.`).trim(),
      items: itemsList.length ? itemsList : [mainDish],
      dietaryTags: tagsList.length ? tagsList : ['Vegetarian'],
      calories: Math.max(50, Number(payload.calories) || 550),
      perStudentRice: Math.max(0, Number(payload.perStudentRice ?? (shift === 'lunch' || shift === 'dinner' ? 75 : 0))),
      perStudentDal: Math.max(0, Number(payload.perStudentDal ?? (shift === 'lunch' || shift === 'dinner' ? 40 : 0))),
      perStudentVeg: Math.max(0, Number(payload.perStudentVeg ?? 80)),
      image: payload.image || meta.image,
      available: payload.available !== false,
      updatedAt: new Date().toISOString()
    };

    this.data.weeklyMenu.push(newMeal);
    this.save();
    return { success: true, meal: newMeal };
  }

  updateMenuItem(id, updates) {
    const idx = (this.data.weeklyMenu || []).findIndex(m => m.id === id);
    if (idx === -1) {
      return { success: false, error: 'Menu item not found' };
    }

    const existing = this.data.weeklyMenu[idx];
    const nextShift = updates.shift ? String(updates.shift).toLowerCase() : existing.shift;
    const meta = SHIFT_META[nextShift] || SHIFT_META[existing.shift];

    let items = existing.items;
    if (updates.items !== undefined) {
      items = Array.isArray(updates.items)
        ? updates.items.map(i => String(i).trim()).filter(Boolean)
        : String(updates.items).split(',').map(i => i.trim()).filter(Boolean);
    }

    let dietaryTags = existing.dietaryTags;
    if (updates.dietaryTags !== undefined) {
      dietaryTags = Array.isArray(updates.dietaryTags)
        ? updates.dietaryTags.map(t => String(t).trim()).filter(Boolean)
        : String(updates.dietaryTags).split(',').map(t => t.trim()).filter(Boolean);
    }

    const updated = {
      ...existing,
      ...(updates.day && { day: updates.day }),
      shift: nextShift,
      shiftName: meta.name,
      timing: updates.timing || (updates.shift ? meta.timing : existing.timing),
      cutoffTime: updates.cutoffTime || (updates.shift ? meta.cutoffTime : existing.cutoffTime),
      ...(updates.mainDish && { mainDish: String(updates.mainDish).trim() }),
      ...(updates.description !== undefined && { description: String(updates.description).trim() }),
      items,
      dietaryTags,
      ...(updates.calories !== undefined && { calories: Math.max(50, Number(updates.calories) || existing.calories) }),
      ...(updates.perStudentRice !== undefined && { perStudentRice: Math.max(0, Number(updates.perStudentRice) || 0) }),
      ...(updates.perStudentDal !== undefined && { perStudentDal: Math.max(0, Number(updates.perStudentDal) || 0) }),
      ...(updates.perStudentVeg !== undefined && { perStudentVeg: Math.max(0, Number(updates.perStudentVeg) || 0) }),
      ...(updates.image && { image: updates.image }),
      ...(updates.available !== undefined && { available: Boolean(updates.available) }),
      updatedAt: new Date().toISOString()
    };

    this.data.weeklyMenu[idx] = updated;
    this.save();
    return { success: true, meal: updated };
  }

  deleteMenuItem(id) {
    const idx = (this.data.weeklyMenu || []).findIndex(m => m.id === id);
    if (idx === -1) {
      return { success: false, error: 'Menu item not found' };
    }
    const [removed] = this.data.weeklyMenu.splice(idx, 1);
    this.save();
    return { success: true, removed };
  }

  // --- Simulation State ---
  getSimulationState() {
    return this.data.simulationState;
  }

  setSimulationState(stateUpdate) {
    this.data.simulationState = {
      ...this.data.simulationState,
      ...stateUpdate
    };
    this.save();
    return this.data.simulationState;
  }

  // --- Cutoff Validation ---
  isWithinCutoff(day, shift) {
    const meal = this.getMeal(day, shift);
    if (!meal) return { allowed: false, reason: 'Meal not found' };

    const { simulatedDay, simulatedTime } = this.data.simulationState;
    const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    const curDayIdx = daysOrder.indexOf(simulatedDay);
    const targetDayIdx = daysOrder.indexOf(meal.day);

    if (curDayIdx === -1 || targetDayIdx === -1) {
      return { allowed: false, reason: 'Invalid day configuration' };
    }

    const [simH, simM] = String(simulatedTime || '12:00').split(':').map(Number);
    const simMinutesFromWeekStart = curDayIdx * 24 * 60 + simH * 60 + simM;

    const shiftStartMinutes = {
      breakfast: 7 * 60 + 30,
      lunch: 12 * 60 + 30,
      snack: 17 * 60,
      dinner: 19 * 60 + 30
    };

    const targetMealStartMinutes = targetDayIdx * 24 * 60 + (shiftStartMinutes[meal.shift.toLowerCase()] || 0);
    const minutesRemaining = targetMealStartMinutes - simMinutesFromWeekStart;
    const hoursRemaining = minutesRemaining / 60;
    const REQUIRED_CUTOFF_HOURS = 6;

    if (minutesRemaining <= 0) {
      return {
        allowed: false,
        reason: 'Meal time has already commenced or passed.',
        hoursRemaining: 0,
        deadlinePassed: true
      };
    }

    if (hoursRemaining < REQUIRED_CUTOFF_HOURS) {
      const hoursLeft = Math.floor(hoursRemaining);
      const minsLeft = Math.round((hoursRemaining - hoursLeft) * 60);
      return {
        allowed: false,
        reason: `Cutoff deadline passed. Advance notice required: 6 hours before meal start (${meal.timing.split(' - ')[0]}). Only ${hoursLeft}h ${minsLeft}m remaining.`,
        hoursRemaining: +hoursRemaining.toFixed(1),
        deadlinePassed: true
      };
    }

    return {
      allowed: true,
      hoursRemaining: +hoursRemaining.toFixed(1),
      deadlinePassed: false
    };
  }

  // --- Opt-Out Engine ---
  getOptOuts(filters = {}) {
    let list = this.data.optOuts || [];
    if (filters.studentId) {
      list = list.filter(o => o.studentId === filters.studentId);
    }
    if (filters.day) {
      list = list.filter(o => o.day.toLowerCase() === filters.day.toLowerCase());
    }
    if (filters.shift) {
      list = list.filter(o => o.shift.toLowerCase() === filters.shift.toLowerCase());
    }
    return list;
  }

  addOptOut({ studentId, day, shift, reason, bypassCutoff = false }) {
    const cutoffCheck = this.isWithinCutoff(day, shift);
    if (!bypassCutoff && !cutoffCheck.allowed) {
      return {
        success: false,
        error: cutoffCheck.reason,
        cutoffCheck
      };
    }

    const student = this.getStudentById(studentId);
    if (!student) {
      return { success: false, error: 'Student not found' };
    }

    const existing = this.data.optOuts.find(
      o => o.studentId === student.id && o.day.toLowerCase() === day.toLowerCase() && o.shift.toLowerCase() === shift.toLowerCase()
    );

    if (existing) {
      return { success: false, error: 'Student has already opted out of this meal', optOut: existing };
    }

    const newOptOut = {
      id: `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentId: student.id,
      studentName: student.name,
      roll: student.roll,
      day,
      shift,
      reason: reason || 'Advance personal skip',
      timestamp: new Date().toISOString(),
      rebateCredited: this.data.cookingCoefficients.costPerSkippedMeal || 30,
      status: 'active'
    };

    this.data.optOuts.push(newOptOut);
    student.walletBalance = (student.walletBalance || 0) + newOptOut.rebateCredited;

    this.save();
    return { success: true, optOut: newOptOut, studentWalletBalance: student.walletBalance };
  }

  cancelOptOut({ studentId, day, shift }) {
    const cutoffCheck = this.isWithinCutoff(day, shift);
    if (!cutoffCheck.allowed) {
      return {
        success: false,
        error: `Cannot opt back in past cutoff: ${cutoffCheck.reason}`
      };
    }

    const index = this.data.optOuts.findIndex(
      o => o.studentId === studentId && o.day.toLowerCase() === day.toLowerCase() && o.shift.toLowerCase() === shift.toLowerCase()
    );

    if (index === -1) {
      return { success: false, error: 'Active opt-out record not found' };
    }

    const removed = this.data.optOuts.splice(index, 1)[0];
    const student = this.getStudentById(studentId);
    if (student) {
      student.walletBalance = Math.max(0, (student.walletBalance || 0) - (removed.rebateCredited || 30));
    }

    this.save();
    return { success: true, removed, studentWalletBalance: student ? student.walletBalance : 0 };
  }

  // --- Headcount Predictor & Ingredient Scaler ---
  getHeadcountAndIngredients(day, shift) {
    const meal = this.getMeal(day, shift);
    const totalEnrolled = this.data.simulationState.totalEnrolledStudents || 50;

    const optOutsForMeal = this.getOptOuts({ day, shift });
    const optedOutCount = optOutsForMeal.length;
    const predictedHeadcount = Math.max(0, totalEnrolled - optedOutCount);
    const attendancePercentage = Math.round((predictedHeadcount / totalEnrolled) * 100);

    const coeff = this.data.cookingCoefficients;
    const safetyMargin = coeff.safetyMarginFactor || 1.05;

    const ricePerStu = meal ? (meal.perStudentRice ?? coeff.riceGramsPerStudent) : coeff.riceGramsPerStudent;
    const dalPerStu = meal ? (meal.perStudentDal ?? coeff.dalGramsPerStudent) : coeff.dalGramsPerStudent;
    const vegPerStu = meal ? (meal.perStudentVeg ?? coeff.vegGramsPerStudent) : coeff.vegGramsPerStudent;

    const baseRiceKg = +((totalEnrolled * ricePerStu * safetyMargin) / 1000).toFixed(2);
    const baseDalKg = +((totalEnrolled * dalPerStu * safetyMargin) / 1000).toFixed(2);
    const baseVegKg = +((totalEnrolled * vegPerStu * safetyMargin) / 1000).toFixed(2);
    const baseAttaKg = +((totalEnrolled * coeff.attaFlourGramsPerStudent * safetyMargin) / 1000).toFixed(2);
    const baseOilLiters = +((totalEnrolled * coeff.oilMlPerStudent * safetyMargin) / 1000).toFixed(2);
    const baseSpicesKg = +((totalEnrolled * coeff.spicesGramsPerStudent * safetyMargin) / 1000).toFixed(2);

    const optRiceKg = +((predictedHeadcount * ricePerStu * safetyMargin) / 1000).toFixed(2);
    const optDalKg = +((predictedHeadcount * dalPerStu * safetyMargin) / 1000).toFixed(2);
    const optVegKg = +((predictedHeadcount * vegPerStu * safetyMargin) / 1000).toFixed(2);
    const optAttaKg = +((predictedHeadcount * coeff.attaFlourGramsPerStudent * safetyMargin) / 1000).toFixed(2);
    const optOilLiters = +((predictedHeadcount * coeff.oilMlPerStudent * safetyMargin) / 1000).toFixed(2);
    const optSpicesKg = +((predictedHeadcount * coeff.spicesGramsPerStudent * safetyMargin) / 1000).toFixed(2);

    const savedRiceKg = +(baseRiceKg - optRiceKg).toFixed(2);
    const savedDalKg = +(baseDalKg - optDalKg).toFixed(2);
    const savedVegKg = +(baseVegKg - optVegKg).toFixed(2);
    const savedAttaKg = +(baseAttaKg - optAttaKg).toFixed(2);
    const totalIngredientsSavedKg = +(savedRiceKg + savedDalKg + savedVegKg + savedAttaKg).toFixed(2);

    const estimatedCostSavingsRupees = optedOutCount * coeff.averageCookedMealCost;
    const estimatedRebatesDistributedRupees = optedOutCount * coeff.costPerSkippedMeal;
    const netMessSavingsRupees = estimatedCostSavingsRupees - estimatedRebatesDistributedRupees;
    const estimatedWastePreventedKg = +(optedOutCount * 0.35).toFixed(1);
    const carbonAvertedKgCO2e = +(estimatedWastePreventedKg * coeff.carbonFootprintPerKgFood).toFixed(1);
    const waterSavedLiters = Math.round(estimatedWastePreventedKg * coeff.waterConservedPerKgFood);

    return {
      day,
      shift,
      meal,
      totalEnrolled,
      optedOutCount,
      predictedHeadcount,
      attendancePercentage,
      optOuts: optOutsForMeal,
      ingredients: {
        rice: { standardKg: baseRiceKg, optimizedKg: optRiceKg, savedKg: savedRiceKg, unit: 'kg' },
        dal: { standardKg: baseDalKg, optimizedKg: optDalKg, savedKg: savedDalKg, unit: 'kg' },
        vegetables: { standardKg: baseVegKg, optimizedKg: optVegKg, savedKg: savedVegKg, unit: 'kg' },
        attaFlour: { standardKg: baseAttaKg, optimizedKg: optAttaKg, savedKg: savedAttaKg, unit: 'kg' },
        cookingOil: { standardKg: baseOilLiters, optimizedKg: optOilLiters, savedKg: +(baseOilLiters - optOilLiters).toFixed(2), unit: 'L' },
        spices: { standardKg: baseSpicesKg, optimizedKg: optSpicesKg, savedKg: +(baseSpicesKg - optSpicesKg).toFixed(2), unit: 'kg' }
      },
      summary: {
        totalIngredientsSavedKg,
        estimatedCostSavingsRupees,
        estimatedRebatesDistributedRupees,
        netMessSavingsRupees,
        estimatedWastePreventedKg,
        carbonAvertedKgCO2e,
        waterSavedLiters
      }
    };
  }

  // --- Cafeteria Meal Pass Verification ---
  verifyMealPass(studentRoll, day, shift) {
    const student = this.getStudentById(studentRoll);
    if (!student) {
      return { valid: false, reason: 'Student Roll Number Not Found in University Registry', status: 'NOT_FOUND', message: 'Student Roll Number Not Found in University Registry' };
    }

    const optOut = this.data.optOuts.find(
      o => o.studentId === student.id && o.day.toLowerCase() === day.toLowerCase() && o.shift.toLowerCase() === shift.toLowerCase()
    );

    if (optOut) {
      return {
        valid: false,
        student,
        status: 'OPTED_OUT',
        message: 'ENTRY DENIED: Student opted out of this meal in advance.',
        optOutDetails: optOut
      };
    }

    return {
      valid: true,
      student,
      status: 'VERIFIED',
      message: 'ENTRY GRANTED: Student is enrolled and meal pass is verified.',
      meal: this.getMeal(day, shift)
    };
  }

  // --- Food Waste Logging & Insights ---
  logFoodWaste(record) {
    const rice = Math.max(0, Number(record.riceKg) || 0);
    const dal = Math.max(0, Number(record.dalKg) || 0);
    const sabzi = Math.max(0, Number(record.sabziKg) || 0);
    const roti = Math.max(0, Number(record.rotiKg) || 0);
    const plate = Math.max(0, Number(record.plateWasteKg) || 0);

    const unservedSurplus = +(rice + dal + sabzi + roti).toFixed(1);
    const totalWaste = +(unservedSurplus + plate).toFixed(1);

    const newLog = {
      id: `fwl-${Date.now()}`,
      date: record.date || new Date().toISOString().split('T')[0],
      shift: record.shift || 'dinner',
      shiftName: record.shiftName || (SHIFT_META[record.shift] ? SHIFT_META[record.shift].name : 'Dinner'),
      totalWasteKg: totalWaste,
      unservedSurplusKg: unservedSurplus,
      plateWasteKg: +plate.toFixed(1),
      breakdown: {
        riceKg: +rice.toFixed(1),
        dalKg: +dal.toFixed(1),
        sabziKg: +sabzi.toFixed(1),
        rotiKg: +roti.toFixed(1),
        otherKg: +plate.toFixed(1)
      },
      costLostRupees: Math.round(totalWaste * 65),
      supervisor: record.supervisor || 'Rajesh K. (Chief Mess Officer)',
      notes: record.notes || 'Recorded via MessMeter Waste Console',
      timestamp: new Date().toISOString()
    };

    newLog.ngoBeaconTriggered = newLog.unservedSurplusKg > 15;
    this.data.foodWasteLogs.unshift(newLog);

    let autoBeacon = null;
    if (newLog.ngoBeaconTriggered) {
      autoBeacon = this.triggerNGOBeacon({
        date: newLog.date,
        shift: newLog.shift,
        surplusKg: newLog.unservedSurplusKg,
        dishes: [`Rice (${rice}kg)`, `Dal (${dal}kg)`, `Sabzi (${sabzi}kg)`, `Roti (${roti}kg)`],
        notes: `Surplus unserved food exceeded 15kg threshold (${newLog.unservedSurplusKg}kg). Automated rescue beacon triggered.`
      });
    }

    this.save();
    return { success: true, log: newLog, autoBeacon };
  }

  getFoodWasteLogs() {
    return this.data.foodWasteLogs || [];
  }

  getWasteInsights() {
    const logs = this.getFoodWasteLogs();
    const ratings = this.getDishRatings();

    const totals = {
      riceKg: 0,
      dalKg: 0,
      sabziKg: 0,
      rotiKg: 0,
      plateKg: 0
    };

    logs.forEach(l => {
      const b = l.breakdown || {};
      totals.riceKg += Number(b.riceKg) || 0;
      totals.dalKg += Number(b.dalKg) || 0;
      totals.sabziKg += Number(b.sabziKg) || 0;
      totals.rotiKg += Number(b.rotiKg) || 0;
      totals.plateKg += Number(l.plateWasteKg || b.otherKg || 0);
    });

    const grandTotal = +(totals.riceKg + totals.dalKg + totals.sabziKg + totals.rotiKg + totals.plateKg).toFixed(1) || 1;
    const frequentlyWastedItems = [
      { key: 'riceKg', name: 'Cooked Rice', kg: +totals.riceKg.toFixed(1), pct: Math.round((totals.riceKg / grandTotal) * 100), color: '#FF6B2C' },
      { key: 'sabziKg', name: 'Vegetables / Sabzi', kg: +totals.sabziKg.toFixed(1), pct: Math.round((totals.sabziKg / grandTotal) * 100), color: '#10B981' },
      { key: 'dalKg', name: 'Dal & Curries', kg: +totals.dalKg.toFixed(1), pct: Math.round((totals.dalKg / grandTotal) * 100), color: '#F59E0B' },
      { key: 'rotiKg', name: 'Roti & Flatbreads', kg: +totals.rotiKg.toFixed(1), pct: Math.round((totals.rotiKg / grandTotal) * 100), color: '#6366F1' },
      { key: 'plateKg', name: 'Student Plate Scraps', kg: +totals.plateKg.toFixed(1), pct: Math.round((totals.plateKg / grandTotal) * 100), color: '#EF4444' }
    ].sort((a, b) => b.kg - a.kg);

    // Compute lowest rated dishes for smart suggestions
    const dishMap = {};
    ratings.forEach(r => {
      if (!dishMap[r.dishName]) dishMap[r.dishName] = { sum: 0, count: 0 };
      dishMap[r.dishName].sum += r.stars;
      dishMap[r.dishName].count += 1;
    });
    const lowDishes = Object.entries(dishMap)
      .map(([dishName, v]) => ({ dishName, avg: +(v.sum / v.count).toFixed(2) }))
      .sort((a, b) => a.avg - b.avg);

    const topWasted = frequentlyWastedItems[0];
    const secondWasted = frequentlyWastedItems[1];
    const lowestDish = lowDishes[0];

    const suggestions = [
      {
        id: 'sug-1',
        priority: 'High',
        title: `Scale down ${topWasted.name} batch buffer`,
        impact: `Up to ${Math.round(topWasted.kg * 0.25)} kg/cycle savings`,
        detail: `${topWasted.name} accounts for ${topWasted.pct}% (${topWasted.kg} kg) of logged waste. Cook in two staggered batches and enforce the 6h opt-out prediction.`
      },
      {
        id: 'sug-2',
        priority: 'Medium',
        title: lowestDish ? `Reformulate or swap "${lowestDish.dishName}" (${lowestDish.avg}★)` : 'Rotate low-rated menu recipes',
        impact: 'Reduces plate waste by ~22%',
        detail: lowestDish
          ? `Students rated "${lowestDish.dishName}" lowest at ${lowestDish.avg}/5 stars, correlating with higher skip rates and plate leftovers.`
          : 'Collect post-meal tags to identify under-seasoned or oily dishes.'
      },
      {
        id: 'sug-3',
        priority: 'Medium',
        title: `Adopt smaller initial serving scoops for ${secondWasted.name}`,
        impact: 'Cuts plate scraps & unserved surplus',
        detail: `Serve 75% standard initial portion of ${secondWasted.name} with free counter refills to eliminate half-eaten plate discards.`
      },
      {
        id: 'sug-4',
        priority: 'Low',
        title: 'Pre-alert NGO partners when opt-outs fall below 10%',
        impact: '100% surplus diversion',
        detail: 'Whenever attendance forecast swings sharply, prepare food-grade insulated containers at 65°C+ for Feeding India or Robin Hood Army.'
      }
    ];

    return {
      totals: {
        riceKg: +totals.riceKg.toFixed(1),
        dalKg: +totals.dalKg.toFixed(1),
        sabziKg: +totals.sabziKg.toFixed(1),
        rotiKg: +totals.rotiKg.toFixed(1),
        plateKg: +totals.plateKg.toFixed(1),
        grandTotalKg: +grandTotal.toFixed(1)
      },
      frequentlyWastedItems,
      suggestions
    };
  }

  // --- Food Inventory Management ---
  getInventory() {
    return (this.data.inventory || []).map(item => {
      let status = 'healthy';
      if (item.quantity <= item.minThreshold * 0.5) status = 'critical';
      else if (item.quantity <= item.minThreshold) status = 'low';
      return { ...item, status };
    });
  }

  getLowStockAlerts() {
    return this.getInventory().filter(i => i.status === 'low' || i.status === 'critical');
  }

  addInventoryItem(payload) {
    const name = String(payload.name || '').trim();
    const unit = String(payload.unit || 'kg').trim();
    const quantity = Number(payload.quantity);
    const minThreshold = Number(payload.minThreshold);

    if (!name || Number.isNaN(quantity) || quantity < 0 || Number.isNaN(minThreshold) || minThreshold < 0) {
      return { success: false, error: 'Valid ingredient name, non-negative quantity, and minimum threshold are required' };
    }

    const newItem = {
      id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name,
      category: String(payload.category || 'Pantry').trim(),
      quantity: +quantity.toFixed(2),
      unit,
      minThreshold: +minThreshold.toFixed(2),
      costPerUnit: Math.max(0, Number(payload.costPerUnit) || 0),
      supplier: String(payload.supplier || 'Hostel Central Store').trim(),
      lastUpdated: new Date().toISOString(),
      isSample: false
    };

    this.data.inventory.push(newItem);
    this.data.inventoryUsageLogs.unshift({
      id: `iul-${Date.now()}`,
      ingredientId: newItem.id,
      ingredientName: newItem.name,
      type: 'restock',
      delta: newItem.quantity,
      unit: newItem.unit,
      shift: 'inventory',
      reason: 'Initial stock added to inventory',
      recordedBy: payload.recordedBy || 'Mess Admin',
      timestamp: new Date().toISOString()
    });

    this.save();
    return { success: true, item: this.getInventory().find(i => i.id === newItem.id) };
  }

  updateInventoryStock(id, payload) {
    const idx = (this.data.inventory || []).findIndex(i => i.id === id);
    if (idx === -1) {
      return { success: false, error: 'Inventory ingredient not found' };
    }

    const item = this.data.inventory[idx];
    const prevQty = item.quantity;
    let nextQty = prevQty;
    let delta = 0;

    if (payload.delta !== undefined && payload.delta !== null && payload.delta !== '') {
      const d = Number(payload.delta);
      if (Number.isNaN(d)) return { success: false, error: 'Invalid stock adjustment value' };
      nextQty = Math.max(0, +(prevQty + d).toFixed(2));
      delta = +(nextQty - prevQty).toFixed(2);
    } else if (payload.quantity !== undefined && payload.quantity !== null && payload.quantity !== '') {
      const q = Number(payload.quantity);
      if (Number.isNaN(q) || q < 0) return { success: false, error: 'Quantity must be non-negative' };
      nextQty = +q.toFixed(2);
      delta = +(nextQty - prevQty).toFixed(2);
    }

    item.quantity = nextQty;
    if (payload.name) item.name = String(payload.name).trim();
    if (payload.category) item.category = String(payload.category).trim();
    if (payload.unit) item.unit = String(payload.unit).trim();
    if (payload.minThreshold !== undefined) item.minThreshold = Math.max(0, Number(payload.minThreshold) || 0);
    if (payload.costPerUnit !== undefined) item.costPerUnit = Math.max(0, Number(payload.costPerUnit) || 0);
    if (payload.supplier) item.supplier = String(payload.supplier).trim();
    item.lastUpdated = new Date().toISOString();

    if (delta !== 0) {
      this.data.inventoryUsageLogs.unshift({
        id: `iul-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        ingredientId: item.id,
        ingredientName: item.name,
        type: delta > 0 ? 'restock' : 'usage',
        delta,
        unit: item.unit,
        shift: payload.shift || 'kitchen',
        reason: payload.reason || (delta > 0 ? 'Stock replenished' : 'Kitchen cooking usage'),
        recordedBy: payload.recordedBy || 'Mess Admin',
        timestamp: new Date().toISOString()
      });
    }

    this.save();
    return { success: true, item: this.getInventory().find(i => i.id === id) };
  }

  deleteInventoryItem(id) {
    const idx = (this.data.inventory || []).findIndex(i => i.id === id);
    if (idx === -1) return { success: false, error: 'Ingredient not found' };
    const [removed] = this.data.inventory.splice(idx, 1);
    this.save();
    return { success: true, removed };
  }

  getInventoryUsageLogs() {
    return this.data.inventoryUsageLogs || [];
  }

  deductScaledIngredientsForMeal(day, shift, recordedBy = 'Mess Admin') {
    const scaled = this.getHeadcountAndIngredients(day, shift);
    const map = [
      { id: 'inv-rice', amount: scaled.ingredients.rice.optimizedKg },
      { id: 'inv-dal', amount: scaled.ingredients.dal.optimizedKg },
      { id: 'inv-veg', amount: scaled.ingredients.vegetables.optimizedKg },
      { id: 'inv-atta', amount: scaled.ingredients.attaFlour.optimizedKg },
      { id: 'inv-oil', amount: scaled.ingredients.cookingOil.optimizedKg },
      { id: 'inv-spices', amount: scaled.ingredients.spices.optimizedKg }
    ];

    const updated = [];
    map.forEach(entry => {
      if (entry.amount > 0) {
        const res = this.updateInventoryStock(entry.id, {
          delta: -entry.amount,
          shift,
          reason: `Scaled deduction for ${day} ${shift} (${scaled.predictedHeadcount} diners)`,
          recordedBy
        });
        if (res.success) updated.push(res.item);
      }
    });

    return { success: true, updated, headcount: scaled.predictedHeadcount };
  }

  // --- Complaints Management ---
  getComplaints(filters = {}) {
    let list = this.data.complaints || [];
    if (filters.studentId) {
      list = list.filter(c => c.studentId === filters.studentId);
    }
    if (filters.status && filters.status !== 'all') {
      list = list.filter(c => c.status.toLowerCase() === filters.status.toLowerCase());
    }
    if (filters.category && filters.category !== 'all') {
      list = list.filter(c => c.category.toLowerCase() === filters.category.toLowerCase());
    }
    return list;
  }

  addComplaint(payload) {
    const student = this.getStudentById(payload.studentId);
    const category = String(payload.category || '').trim();
    const subject = String(payload.subject || '').trim();
    const description = String(payload.description || '').trim();

    if (!student) return { success: false, error: 'Valid student profile is required' };
    if (!category || !subject || !description) {
      return { success: false, error: 'Category, subject, and description are required' };
    }

    const now = new Date().toISOString();
    const complaint = {
      id: `cmp-${Date.now()}`,
      studentId: student.id,
      studentName: student.name,
      roll: student.roll,
      room: student.room,
      category,
      priority: ['Low', 'Medium', 'High'].includes(payload.priority) ? payload.priority : 'Medium',
      shift: payload.shift || 'dinner',
      subject,
      description,
      status: 'Pending',
      adminResolution: '',
      resolvedBy: '',
      createdAt: now,
      updatedAt: now,
      isSample: false
    };

    this.data.complaints.unshift(complaint);
    this.save();
    return { success: true, complaint };
  }

  updateComplaintStatus(id, updates) {
    const idx = (this.data.complaints || []).findIndex(c => c.id === id);
    if (idx === -1) return { success: false, error: 'Complaint not found' };

    const validStatuses = ['Pending', 'In Progress', 'Resolved', 'Dismissed'];
    if (updates.status && !validStatuses.includes(updates.status)) {
      return { success: false, error: 'Invalid complaint status' };
    }

    const existing = this.data.complaints[idx];
    const updated = {
      ...existing,
      ...(updates.status && { status: updates.status }),
      ...(updates.adminResolution !== undefined && { adminResolution: String(updates.adminResolution).trim() }),
      ...(updates.resolvedBy && { resolvedBy: updates.resolvedBy }),
      updatedAt: new Date().toISOString()
    };

    this.data.complaints[idx] = updated;
    this.save();
    return { success: true, complaint: updated };
  }

  // --- Announcements & Notifications ---
  getAnnouncements(audience) {
    let list = this.data.announcements || [];
    if (audience && audience !== 'all') {
      list = list.filter(a => a.targetAudience === 'all' || a.targetAudience === audience);
    }
    return list;
  }

  addAnnouncement(payload) {
    const title = String(payload.title || '').trim();
    const message = String(payload.message || '').trim();
    if (!title || !message) {
      return { success: false, error: 'Announcement title and message are required' };
    }

    const ann = {
      id: `ann-${Date.now()}`,
      title,
      message,
      type: ['info', 'warning', 'special', 'success', 'urgent'].includes(payload.type) ? payload.type : 'info',
      targetAudience: ['all', 'students', 'supervisors'].includes(payload.targetAudience) ? payload.targetAudience : 'all',
      createdBy: payload.createdBy || 'Chief Mess Administrator',
      createdAt: new Date().toISOString(),
      pinned: Boolean(payload.pinned),
      isSample: false
    };

    this.data.announcements.unshift(ann);
    this.save();
    return { success: true, announcement: ann };
  }

  deleteAnnouncement(id) {
    const idx = (this.data.announcements || []).findIndex(a => a.id === id);
    if (idx === -1) return { success: false, error: 'Announcement not found' };
    const [removed] = this.data.announcements.splice(idx, 1);
    this.save();
    return { success: true, removed };
  }

  // --- NGO Beacon Engine ---
  getNGODirectory() {
    return this.data.ngoDirectory || [];
  }

  getBeaconDispatches() {
    return this.data.beaconDispatches || [];
  }

  triggerNGOBeacon({ date, shift, surplusKg, dishes, notes, ngoId }) {
    const defaultNgo = this.data.ngoDirectory[0];
    const selectedNgo = ngoId ? this.data.ngoDirectory.find(n => n.id === ngoId) : defaultNgo;

    const beacon = {
      id: `bcn-${Date.now()}`,
      date: date || this.data.simulationState.simulatedDay,
      shift: shift || 'dinner',
      surplusKg: +surplusKg,
      dishes: Array.isArray(dishes) ? dishes : [dishes || 'Prepared Mess Buffet Surplus'],
      ngoId: selectedNgo ? selectedNgo.id : 'ngo-feeding-india',
      ngoName: selectedNgo ? selectedNgo.name : 'Feeding India',
      status: 'DISPATCHED',
      eta: selectedNgo ? selectedNgo.avgPickupTime : '30 mins',
      temperatureC: 67.2,
      foodSafetyCertified: true,
      timestamp: new Date().toISOString(),
      notes: notes || 'Immediate pickup beacon dispatched. Volunteers in transit.'
    };

    this.data.beaconDispatches.unshift(beacon);
    this.save();
    return beacon;
  }

  // --- Dish Ratings ---
  getDishRatings(filters = {}) {
    let list = this.data.dishRatings || [];
    if (filters.studentId) {
      list = list.filter(r => r.studentId === filters.studentId);
    }
    return list;
  }

  addDishRating({ dishName, shift, studentId, stars, qualityBreakdown, tag, comment }) {
    const student = this.getStudentById(studentId) || { id: 'STU001', name: 'Aarav Sharma', roll: '2024CS101' };
    const cleanStars = Math.max(1, Math.min(5, Number(stars) || 5));

    const qb = qualityBreakdown || {};
    const newRating = {
      id: `rat-${Date.now()}`,
      dishName: String(dishName).trim(),
      shift: shift || 'dinner',
      studentId: student.id,
      studentName: student.name,
      roll: student.roll,
      stars: cleanStars,
      qualityBreakdown: {
        taste: Math.max(1, Math.min(5, Number(qb.taste) || cleanStars)),
        hygiene: Math.max(1, Math.min(5, Number(qb.hygiene) || cleanStars)),
        temperature: Math.max(1, Math.min(5, Number(qb.temperature) || cleanStars)),
        portion: Math.max(1, Math.min(5, Number(qb.portion) || cleanStars))
      },
      tag: tag || 'Feedback',
      comment: String(comment || 'Rated via MessMeter Student Portal').trim(),
      date: new Date().toISOString().split('T')[0],
      isSample: false
    };

    this.data.dishRatings.unshift(newRating);
    this.save();
    return newRating;
  }

  // --- Sunday Polling ---
  getActivePoll() {
    return this.data.activePoll;
  }

  votePoll(pollId, optionId, studentId) {
    const poll = this.data.activePoll;
    if (!poll || poll.id !== pollId) {
      return { success: false, error: 'Poll not found' };
    }

    if (!poll.votedStudentIds) poll.votedStudentIds = [];
    if (poll.votedStudentIds.includes(studentId)) {
      return { success: false, error: 'Student has already voted in this poll' };
    }

    const option = poll.options.find(o => o.id === optionId);
    if (!option) {
      return { success: false, error: 'Option not found' };
    }

    option.votes = (option.votes || 0) + 1;
    poll.totalVotes = (poll.totalVotes || 0) + 1;
    poll.votedStudentIds.push(studentId);

    this.save();
    return { success: true, poll };
  }

  // --- Comprehensive Analytics ---
  getAnalytics() {
    const logs = this.getFoodWasteLogs();
    const ratings = this.getDishRatings();
    const optOuts = this.getOptOuts();
    const students = this.getStudents();
    const complaints = this.getComplaints();
    const inventory = this.getInventory();
    const coeff = this.data.cookingCoefficients;

    // 1. Daily waste trends
    const dailyMap = {};
    logs.forEach(log => {
      if (!dailyMap[log.date]) {
        dailyMap[log.date] = { date: log.date, totalWasteKg: 0, unservedKg: 0, plateWasteKg: 0, costLost: 0, costSaved: 0 };
      }
      dailyMap[log.date].totalWasteKg = +(dailyMap[log.date].totalWasteKg + log.totalWasteKg).toFixed(1);
      dailyMap[log.date].unservedKg = +(dailyMap[log.date].unservedKg + log.unservedSurplusKg).toFixed(1);
      dailyMap[log.date].plateWasteKg = +(dailyMap[log.date].plateWasteKg + log.plateWasteKg).toFixed(1);
      dailyMap[log.date].costLost += log.costLostRupees;
      dailyMap[log.date].costSaved += (log.costSavedRupees || 0);
    });

    const dailyTrends = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

    // Weekly rollup for weekly vs monthly view
    const weeklyTrends = [];
    for (let i = 0; i < dailyTrends.length; i += 7) {
      const slice = dailyTrends.slice(i, i + 7);
      const weekNum = Math.floor(i / 7) + 1;
      weeklyTrends.push({
        label: `Week ${weekNum}`,
        totalWasteKg: +(slice.reduce((s, d) => s + d.totalWasteKg, 0)).toFixed(1),
        costSaved: slice.reduce((s, d) => s + d.costSaved, 0),
        costLost: slice.reduce((s, d) => s + d.costLost, 0)
      });
    }

    // 2. Cumulative savings & environmental impact
    const totalWasteLoggedKg = +(logs.reduce((sum, l) => sum + l.totalWasteKg, 0)).toFixed(1);
    const totalCostLostRupees = logs.reduce((sum, l) => sum + l.costLostRupees, 0);

    const totalOptOutsCount = optOuts.length;
    const totalRebatesDistributedRupees = totalOptOutsCount * coeff.costPerSkippedMeal;
    const estimatedMessCostSavedRupees = totalOptOutsCount * coeff.averageCookedMealCost;
    const estimatedFoodWastePreventedKg = +(totalOptOutsCount * 0.35 + (logs.reduce((sum, l) => sum + (l.costSavedRupees || 0), 0) / 65)).toFixed(1);
    const carbonFootprintAvertedKgCO2e = +(estimatedFoodWastePreventedKg * coeff.carbonFootprintPerKgFood).toFixed(1);
    const waterFootprintSavedLiters = Math.round(estimatedFoodWastePreventedKg * coeff.waterConservedPerKgFood);

    // 3. Dish satisfaction ratings aggregation
    const dishMap = {};
    const shiftMap = {
      breakfast: { shift: 'Breakfast', totalStars: 0, count: 0 },
      lunch: { shift: 'Lunch', totalStars: 0, count: 0 },
      snack: { shift: 'Evening Snack', totalStars: 0, count: 0 },
      dinner: { shift: 'Dinner', totalStars: 0, count: 0 }
    };
    const tagCounts = {};
    const qualitySums = { taste: 0, hygiene: 0, temperature: 0, portion: 0 };

    let totalStarsSum = 0;
    let positiveRatingsCount = 0;

    ratings.forEach(r => {
      totalStarsSum += r.stars;
      if (r.stars >= 4) positiveRatingsCount += 1;

      if (!dishMap[r.dishName]) {
        dishMap[r.dishName] = { dishName: r.dishName, totalStars: 0, count: 0 };
      }
      dishMap[r.dishName].totalStars += r.stars;
      dishMap[r.dishName].count += 1;

      const sk = (r.shift || 'dinner').toLowerCase();
      if (shiftMap[sk]) {
        shiftMap[sk].totalStars += r.stars;
        shiftMap[sk].count += 1;
      }

      const tag = r.tag || 'General';
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;

      const qb = r.qualityBreakdown || {};
      qualitySums.taste += Number(qb.taste) || r.stars;
      qualitySums.hygiene += Number(qb.hygiene) || r.stars;
      qualitySums.temperature += Number(qb.temperature) || r.stars;
      qualitySums.portion += Number(qb.portion) || r.stars;
    });

    const dishScores = Object.values(dishMap).map(d => ({
      dishName: d.dishName,
      avgRating: +(d.totalStars / d.count).toFixed(2),
      reviewsCount: d.count
    })).sort((a, b) => b.avgRating - a.avgRating);

    const avgMealRating = ratings.length ? +(totalStarsSum / ratings.length).toFixed(2) : 0;
    const studentSatisfactionPct = ratings.length ? Math.round((positiveRatingsCount / ratings.length) * 100) : 0;

    const mealShiftRatings = Object.values(shiftMap).map(s => ({
      shift: s.shift,
      avgRating: s.count ? +(s.totalStars / s.count).toFixed(2) : 0,
      count: s.count
    }));

    const qualityAverages = ratings.length
      ? {
          taste: +(qualitySums.taste / ratings.length).toFixed(2),
          hygiene: +(qualitySums.hygiene / ratings.length).toFixed(2),
          temperature: +(qualitySums.temperature / ratings.length).toFixed(2),
          portion: +(qualitySums.portion / ratings.length).toFixed(2)
        }
      : { taste: 0, hygiene: 0, temperature: 0, portion: 0 };

    // Feedback trend by date
    const feedbackByDate = {};
    ratings.forEach(r => {
      const dt = r.date || '2026-11-17';
      if (!feedbackByDate[dt]) feedbackByDate[dt] = { date: dt, totalStars: 0, count: 0 };
      feedbackByDate[dt].totalStars += r.stars;
      feedbackByDate[dt].count += 1;
    });
    const feedbackTrends = Object.values(feedbackByDate)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(d => ({ date: d.date, avgRating: +(d.totalStars / d.count).toFixed(2), count: d.count }));

    const wasteInsights = this.getWasteInsights();

    const complaintStats = {
      total: complaints.length,
      pending: complaints.filter(c => c.status === 'Pending').length,
      inProgress: complaints.filter(c => c.status === 'In Progress').length,
      resolved: complaints.filter(c => c.status === 'Resolved').length
    };

    const lowStockCount = inventory.filter(i => i.status === 'low' || i.status === 'critical').length;

    return {
      kpis: {
        totalRegisteredStudents: students.length,
        totalFeedbackSubmissions: ratings.length,
        averageMealRating: avgMealRating,
        studentSatisfactionPct,
        totalFoodWastePreventedKg: estimatedFoodWastePreventedKg,
        totalWasteLoggedKg,
        totalCostLostRupees,
        estimatedMessCostSavedRupees,
        totalRebatesDistributedRupees,
        carbonFootprintAvertedKgCO2e,
        waterFootprintSavedLiters,
        totalOptOutsCount,
        totalMealsRescued: 3450 + 4120 + 2980 + (this.getBeaconDispatches().length * 45),
        activeComplaintsCount: complaintStats.pending + complaintStats.inProgress,
        lowStockCount
      },
      dailyTrends,
      weeklyTrends,
      wasteComposition: wasteInsights.totals,
      frequentlyWastedItems: wasteInsights.frequentlyWastedItems,
      wasteSuggestions: wasteInsights.suggestions,
      topRatedDishes: dishScores.slice(0, 5),
      lowestRatedDishes: dishScores.slice(-5).reverse(),
      mealShiftRatings,
      qualityAverages,
      tagBreakdown: Object.entries(tagCounts).map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count),
      feedbackTrends,
      complaintStats,
      recentRatings: ratings.slice(0, 10)
    };
  }

  // --- Hackathon Demo Scenario Runner ---
  runHackathonDemoScenario() {
    this.data.simulationState.simulatedDay = 'Tuesday';
    this.data.simulationState.simulatedTime = '12:00';
    this.data.simulationState.totalEnrolledStudents = 50;

    // Deduct previous demo rebates cleanly if re-run so wallet doesn't inflate infinitely
    const prevTuesdayDinner = this.data.optOuts.filter(
      o => o.day.toLowerCase() === 'tuesday' && o.shift.toLowerCase() === 'dinner'
    );
    prevTuesdayDinner.forEach(opt => {
      const stu = this.getStudentById(opt.studentId);
      if (stu) {
        stu.walletBalance = Math.max(0, (stu.walletBalance || 0) - (opt.rebateCredited || 30));
      }
    });

    this.data.optOuts = this.data.optOuts.filter(
      o => !(o.day.toLowerCase() === 'tuesday' && o.shift.toLowerCase() === 'dinner')
    );

    const targetStudents = this.data.students.slice(0, 15);
    const demoOptOuts = targetStudents.map((stu, idx) => ({
      id: `opt-demo-${idx + 1}`,
      studentId: stu.id,
      studentName: stu.name,
      roll: stu.roll,
      day: 'Tuesday',
      shift: 'dinner',
      reason: idx % 3 === 0 ? 'Dining out with classmates' : idx % 3 === 1 ? 'Hackathon coding sprint' : 'Personal skip',
      timestamp: '2026-11-17T12:05:00Z',
      rebateCredited: 30,
      status: 'active'
    }));

    this.data.optOuts.push(...demoOptOuts);
    targetStudents.forEach(stu => {
      stu.walletBalance = (stu.walletBalance || 0) + 30;
    });

    this.save();
    const scaledResults = this.getHeadcountAndIngredients('Tuesday', 'dinner');

    return {
      success: true,
      scenario: 'Hackathon 15-Student Advance Dinner Opt-Out',
      meal: 'Tuesday Dinner - Lauki Kofta Curry',
      simulatedTime: 'Tuesday 12:00 PM',
      cutoffStatus: 'Open (1h 30m before 13:30 cutoff)',
      studentsOptedOutCount: 15,
      predictedHeadcount: scaledResults.predictedHeadcount,
      ingredients: scaledResults.ingredients,
      financialSavingsRupees: scaledResults.summary.estimatedCostSavingsRupees,
      wastePreventedKg: scaledResults.summary.estimatedWastePreventedKg,
      carbonAvertedKgCO2e: scaledResults.summary.carbonAvertedKgCO2e
    };
  }
}

const db = new DatabaseStore();
module.exports = db;
