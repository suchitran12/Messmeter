// public/js/auth.js
// Manages separate Student and Admin role authentication modals and sessions

const auth = {
  role: 'landing', // 'landing' | 'student' | 'admin'
  adminProfile: null,

  async init() {
    // Check if an admin token is already active in sessionStorage
    if (api.getAdminToken()) {
      const sess = await api.checkSession();
      if (sess.authenticated && sess.admin) {
        this.adminProfile = sess.admin;
      } else {
        api.setAdminToken('');
      }
    }
    this.setupListeners();
  },

  setupListeners() {
    const adminForm = document.getElementById('admin-login-form');
    if (adminForm) {
      adminForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('admin-login-user').value.trim();
        const password = document.getElementById('admin-login-pass').value;
        const errEl = document.getElementById('admin-login-error');

        if (!username || !password) {
          if (errEl) {
            errEl.textContent = 'Please enter both username/email and password.';
            errEl.className = 'pill pill-red';
            errEl.style.display = 'block';
          }
          return;
        }

        const res = await api.adminLogin(username, password);
        if (res.success && res.data) {
          if (errEl) errEl.style.display = 'none';
          api.setAdminToken(res.data.token);
          this.adminProfile = res.data.admin;
          this.closeAuthModal();
          app.showToast(`Welcome back, ${this.adminProfile.name}! Admin Console unlocked.`, 'success');
          await app.enterRole('admin', 'admin-overview');
        } else {
          if (errEl) {
            errEl.textContent = res.error || 'Invalid credentials';
            errEl.className = 'pill pill-red';
            errEl.style.display = 'block';
          }
        }
      });
    }

    const adminRegisterForm = document.getElementById('admin-register-form');
    adminRegisterForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        fullName: document.getElementById('admin-register-name').value.trim(),
        email: document.getElementById('admin-register-email').value.trim(),
        username: document.getElementById('admin-register-username').value.trim(),
        password: document.getElementById('admin-register-password').value,
        confirmPassword: document.getElementById('admin-register-confirm').value
      };
      if (payload.password !== payload.confirmPassword) {
        this.setAdminRegistrationMessage('Passwords do not match.', false);
        return;
      }
      const submit = adminRegisterForm.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      try {
        const res = await api.adminRegister(payload);
        if (res.success) {
          adminRegisterForm.reset();
          this.showAdminAuthView('signin');
          const usernameInput = document.getElementById('admin-login-user');
          if (usernameInput) usernameInput.value = payload.username;
          const loginMessage = document.getElementById('admin-login-error');
          if (loginMessage) {
            loginMessage.textContent = 'Admin account created successfully. Sign in with your username or email and password.';
            loginMessage.className = 'pill pill-green';
            loginMessage.style.display = 'block';
          }
        } else {
          this.setAdminRegistrationMessage(res.error || 'Could not create the administrator account.', false);
        }
      } catch (err) {
        this.setAdminRegistrationMessage('Unable to reach the server. Please try again.', false);
      } finally {
        if (submit) submit.disabled = false;
      }
    });

    document.getElementById('admin-back-to-signin')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.showAdminAuthView('signin');
    });

    const demoAdminBtn = document.getElementById('btn-demo-admin-signin');
    if (demoAdminBtn) {
      demoAdminBtn.addEventListener('click', async () => {
        await this.signInDemoAdmin();
      });
    }

    const studentForm = document.getElementById('student-login-form');
    if (studentForm) {
      studentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const rollInput = document.getElementById('student-login-roll').value.trim();
        const selectVal = document.getElementById('student-login-quick-select').value;
        const identifier = rollInput || selectVal;
        const errEl = document.getElementById('student-login-error');

        if (!identifier) {
          if (errEl) {
            errEl.textContent = 'Enter your Roll Number or select a student profile.';
            errEl.style.display = 'block';
          }
          return;
        }

        const password = document.getElementById('student-login-password')?.value || '';
        const res = await api.studentLogin(identifier, password);
        if (res.success && res.data) {
          if (errEl) errEl.style.display = 'none';
          app.currentStudent = res.data.student;
          const globalSelect = document.getElementById('global-student-select');
          if (globalSelect) globalSelect.value = res.data.student.id;
          this.closeAuthModal();
          app.showToast(`Signed in as ${res.data.student.name} (${res.data.student.roll})`, 'success');
          await app.enterRole('student', 'student-overview');
        } else {
          if (errEl) {
            errEl.textContent = res.error || 'Invalid student credentials';
            errEl.className = 'pill pill-red';
            errEl.style.display = 'block';
          }
        }
      });
    }

    const registerForm = document.getElementById('student-register-form');
    registerForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const message = document.getElementById('student-register-message');
      const payload = {
        fullName: document.getElementById('student-register-name').value.trim(),
        email: document.getElementById('student-register-email').value.trim(),
        rollNumber: document.getElementById('student-register-roll').value.trim(),
        password: document.getElementById('student-register-password').value,
        confirmPassword: document.getElementById('student-register-confirm').value
      };
      if (payload.password !== payload.confirmPassword) {
        this.setRegistrationMessage('Passwords do not match.', false);
        return;
      }
      const submit = registerForm.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      try {
        const res = await api.studentRegister(payload);
        if (res.success) {
          registerForm.reset();
          this.showStudentAuthView('signin');
          const loginIdentifier = document.getElementById('student-login-roll');
          const loginPassword = document.getElementById('student-login-password');
          if (loginIdentifier) loginIdentifier.value = payload.email;
          if (loginPassword) loginPassword.value = '';
          const error = document.getElementById('student-login-error');
          if (error) {
            error.textContent = 'Account created successfully. Sign in with your email and password.';
            error.className = 'pill pill-green';
            error.style.display = 'block';
          }
        } else {
          this.setRegistrationMessage(res.error || 'Could not create your account.', false);
        }
      } catch (err) {
        this.setRegistrationMessage('Unable to reach the server. Please try again.', false);
      } finally {
        if (submit) submit.disabled = false;
      }
    });

    document.getElementById('student-back-to-signin')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.showStudentAuthView('signin');
    });
  },

  setRegistrationMessage(message, success) {
    const el = document.getElementById('student-register-message');
    if (!el) return;
    el.textContent = message;
    el.className = `pill ${success ? 'pill-green' : 'pill-red'}`;
    el.style.display = 'block';
  },

  showStudentAuthView(view) {
    const registering = view === 'register';
    const loginForm = document.getElementById('student-login-form');
    const registerForm = document.getElementById('student-register-form');
    loginForm.style.display = registering ? 'none' : 'block';
    registerForm.style.display = registering ? 'block' : 'none';
    document.getElementById('student-signin-option')?.classList.toggle('active', !registering);
    document.getElementById('student-register-option')?.classList.toggle('active', registering);
    const message = document.getElementById('student-register-message');
    if (message) message.style.display = 'none';
    const loginMessage = document.getElementById('student-login-error');
    if (loginMessage) loginMessage.style.display = 'none';
  },

  setAdminRegistrationMessage(message, success) {
    const el = document.getElementById('admin-register-message');
    if (!el) return;
    el.textContent = message;
    el.className = `pill ${success ? 'pill-green' : 'pill-red'}`;
    el.style.display = 'block';
  },

  showAdminAuthView(view) {
    const registering = view === 'register';
    const loginForm = document.getElementById('admin-login-form');
    const registerForm = document.getElementById('admin-register-form');
    if (loginForm) loginForm.style.display = registering ? 'none' : 'block';
    if (registerForm) registerForm.style.display = registering ? 'block' : 'none';
    document.getElementById('admin-signin-option')?.classList.toggle('active', !registering);
    document.getElementById('admin-register-option')?.classList.toggle('active', registering);
    const demo = document.getElementById('admin-demo-signin');
    if (demo) demo.style.display = registering ? 'none' : 'block';
    const message = document.getElementById('admin-register-message');
    if (message) message.style.display = 'none';
    const loginMessage = document.getElementById('admin-login-error');
    if (loginMessage) loginMessage.style.display = 'none';
  },

  async signInDemoAdmin(targetTab = 'admin-overview') {
    const res = await api.demoAdminLogin();
    if (res.success && res.data) {
      api.setAdminToken(res.data.token);
      this.adminProfile = res.data.admin;
      this.closeAuthModal();
      app.showToast(`Signed in to Admin Console as ${this.adminProfile.name}`, 'success');
      await app.enterRole('admin', targetTab);
      return true;
    }
    app.showToast('Could not start demo admin session', 'error');
    return false;
  },

  openAuthModal(mode = 'student') {
    const modal = document.getElementById('auth-modal');
    const stuTab = document.getElementById('auth-tab-student');
    const admTab = document.getElementById('auth-tab-admin');
    const stuPane = document.getElementById('auth-pane-student');
    const admPane = document.getElementById('auth-pane-admin');

    if (!modal) return;

    // Populate student quick select if empty
    const quickSelect = document.getElementById('student-login-quick-select');
    if (quickSelect && quickSelect.options.length <= 1 && app.allStudents.length) {
      app.allStudents.slice(0, 15).forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.roll;
        opt.textContent = `${s.name} (${s.roll} • ${s.room})`;
        quickSelect.appendChild(opt);
      });
    }

    if (mode === 'admin') {
      if (this.adminProfile && api.getAdminToken()) {
        app.enterRole('admin', 'admin-overview');
        return;
      }
      stuTab?.classList.remove('active');
      admTab?.classList.add('active');
      stuPane?.classList.remove('active');
      admPane?.classList.add('active');
    } else {
      admTab?.classList.remove('active');
      stuTab?.classList.add('active');
      admPane?.classList.remove('active');
      stuPane?.classList.add('active');
    }

    if (mode !== 'admin') this.showStudentAuthView('signin');
    else this.showAdminAuthView('signin');
    modal.classList.add('active');
  },

  closeAuthModal() {
    const modal = document.getElementById('auth-modal');
    if (modal) modal.classList.remove('active');
  },

  async logout() {
    if (this.role === 'admin' && api.getAdminToken()) {
      await api.logoutAdmin();
      api.setAdminToken('');
      this.adminProfile = null;
    }
    this.role = 'landing';
    app.showLandingPage();
    app.showToast('Signed out to MESSMETER Home', 'info');
  }
};
