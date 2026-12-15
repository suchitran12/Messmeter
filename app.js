// public/js/app.js
// Master Application Controller for MESSMETER

const app = {
  currentStudent: null,
  allStudents: [],
  simState: { simulatedDay: 'Tuesday', simulatedTime: '12:00', totalEnrolledStudents: 50 },
  activePanel: 'student-overview',
  lowStockBadgeCount: 0,
  openComplaintsBadgeCount: 0,

  STUDENT_NAV: [
    { id: 'student-overview', icon: '🏠', label: "Today's Overview", subtitle: "Today's menu, satisfaction & quick pass" },
    { id: 'student-menu', icon: '📅', label: 'Weekly Mess Menu', subtitle: '7-day categorized menu & Sunday poll' },
    { id: 'student-feedback', icon: '⭐', label: 'Ratings & History', subtitle: '1–5 star ratings & your review history' },
    { id: 'student-complaints', icon: '📣', label: 'Complaints Desk', subtitle: 'Report issues & track resolutions' },
    { id: 'student-pass', icon: '🪪', label: 'Meal Pass & Wallet', subtitle: 'Digital QR pass & rebate credits' }
  ],

  ADMIN_NAV: [
    { id: 'admin-overview', icon: '🏛️', label: 'Admin Overview', subtitle: 'Live campus mess command center' },
    { id: 'admin-menu', icon: '📋', label: 'Smart Menu Manager', subtitle: 'Add, edit & publish daily/weekly menus' },
    { id: 'admin-inventory', icon: '📦', label: 'Food Inventory', subtitle: 'Stock levels, usage & low-stock alerts', badgeKey: 'lowStock' },
    { id: 'admin-operations', icon: '👨‍🍳', label: 'Operations & Turnstile', subtitle: 'Headcount scaling, scanner & NGO beacon' },
    { id: 'admin-waste', icon: '♻️', label: 'Food Waste Tracker', subtitle: 'Waste logs, trends & reduction tips' },
    { id: 'admin-analytics', icon: '📊', label: 'Feedback & Analytics', subtitle: 'Dish sentiment, weekly & monthly reports' },
    { id: 'admin-complaints', icon: '🎧', label: 'Complaints & Notices', subtitle: 'Resolve student issues & broadcast alerts', badgeKey: 'complaints' }
  ],

  async init() {
    this.initTheme();

    const [simRes, stuRes] = await Promise.all([
      api.getSimulation(),
      api.getStudents()
    ]);

    this.simState = simRes.data || this.simState;
    this.allStudents = stuRes.data || [];
    this.currentStudent = this.allStudents[0] || null;

    await auth.init();
    this.setupGlobalListeners();
    this.setupStudentSelector();
    this.setupSimulationControls();
    this.renderSimClock();

    studentView.init();
    adminView.init();
    supervisorView.init();
    analyticsView.init();

    await this.renderLandingPage();
    await this.loadNotifications();
  },

  initTheme() {
    const saved = localStorage.getItem('messmeter_theme') || 'light';
    this.applyTheme(saved);
  },

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('messmeter_theme', theme);
    const icon = theme === 'dark' ? '☀️' : '🌙';
    const b1 = document.getElementById('btn-theme-toggle');
    const b2 = document.getElementById('landing-theme-toggle');
    if (b1) b1.textContent = icon;
    if (b2) b2.textContent = icon;
  },

  toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    this.applyTheme(next);
    if (this.activePanel === 'admin-analytics' && analyticsView.lastData) {
      analyticsView.renderCharts(analyticsView.lastData);
    } else if (this.activePanel === 'admin-overview') {
      adminView.renderOverview();
    }
  },

  setupGlobalListeners() {
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => this.toggleTheme());
    document.getElementById('landing-theme-toggle')?.addEventListener('click', () => this.toggleTheme());

    document.querySelectorAll('.btn-run-hackathon-demo').forEach(btn => {
      btn.addEventListener('click', () => this.runHackathonDemo());
    });

    // Mobile sidebar drawer
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const closeDrawer = () => {
      sidebar?.classList.remove('open');
      backdrop?.classList.remove('open');
    };
    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      sidebar?.classList.add('open');
      backdrop?.classList.add('open');
    });
    document.getElementById('sidebar-close-btn')?.addEventListener('click', closeDrawer);
    backdrop?.addEventListener('click', closeDrawer);

    // Role switch & back to home
    document.getElementById('btn-logout-role')?.addEventListener('click', () => auth.logout());
    document.getElementById('btn-switch-role')?.addEventListener('click', () => {
      auth.openAuthModal(auth.role === 'admin' ? 'student' : 'admin');
    });

    // Notifications popover
    const notifBtn = document.getElementById('btn-notif-toggle');
    const notifDrop = document.getElementById('notif-dropdown');
    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDrop?.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (notifDrop && !notifDrop.contains(e.target) && e.target !== notifBtn) {
        notifDrop.classList.add('hidden');
      }
    });
  },

  async renderLandingPage() {
    const [analyticsRes, todayRes] = await Promise.all([
      api.getAnalytics(),
      api.getTodayMenu()
    ]);

    const kpis = analyticsRes.data?.kpis || {};
    const statsEl = document.getElementById('landing-stats-strip');
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="hero-stat-box">
          <div class="hero-stat-val orange">${kpis.totalFoodWastePreventedKg || 0} kg</div>
          <div class="hero-stat-lbl">Waste Prevented</div>
        </div>
        <div class="hero-stat-box">
          <div class="hero-stat-val">${kpis.studentSatisfactionPct || 0}%</div>
          <div class="hero-stat-lbl">Satisfaction</div>
        </div>
        <div class="hero-stat-box">
          <div class="hero-stat-val">${(kpis.totalMealsRescued || 0).toLocaleString()}</div>
          <div class="hero-stat-lbl">Meals Rescued</div>
        </div>
        <div class="hero-stat-box">
          <div class="hero-stat-val">${kpis.totalRegisteredStudents || 50}</div>
          <div class="hero-stat-lbl">Enrolled Students</div>
        </div>
      `;
    }

    const menuEl = document.getElementById('landing-today-menu');
    if (menuEl) {
      const meals = todayRes.data || [];
      menuEl.innerHTML = meals.map(m => {
        const imgSrc = (m.image || (m.shift === 'snack' ? 'images/snacks.jpg' : `images/${m.shift}.jpg`)).replace(/^\//, '');
        return `
          <div class="preview-meal-card">
            <img class="preview-meal-img" src="${imgSrc}" alt="${m.mainDish}">
            <div class="preview-meal-body">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
                <span class="shift-badge shift-${m.shift}">${m.shiftName}</span>
                <span style="font-size: 0.76rem; color: var(--text-muted); font-weight: 600;">${m.timing}</span>
              </div>
              <div style="font-weight: 800; font-size: 0.96rem; margin-bottom: 0.3rem;">${m.mainDish}</div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">${m.calories} kcal • ${(m.dietaryTags || []).slice(0, 2).join(', ')}</div>
            </div>
          </div>
        `;
      }).join('');
    }
  },

  showLandingPage() {
    document.getElementById('app-shell')?.classList.add('hidden');
    document.getElementById('landing-page')?.classList.remove('hidden');
    this.renderLandingPage();
  },

  async enterRole(role, initialPanel) {
    auth.role = role;
    document.getElementById('landing-page')?.classList.add('hidden');
    document.getElementById('app-shell')?.classList.remove('hidden');

    const stuSwitchWrap = document.getElementById('global-student-select-wrap');
    if (stuSwitchWrap) {
      stuSwitchWrap.style.display = role === 'student' ? 'block' : 'none';
    }

    this.renderSidebar();
    await this.navigateToPanel(initialPanel || (role === 'admin' ? 'admin-overview' : 'student-overview'));
  },

  renderSidebar() {
    const roleBadge = document.getElementById('sidebar-role-badge');
    const navEl = document.getElementById('sidebar-nav-items');
    if (!navEl || !roleBadge) return;

    if (auth.role === 'admin') {
      const adm = auth.adminProfile || { name: 'Mess Administrator', role: 'Admin' };
      roleBadge.innerHTML = `
        <div class="sidebar-avatar">AD</div>
        <div style="min-width: 0;">
          <div style="font-size: 0.86rem; font-weight: 700; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${adm.name}</div>
          <div style="font-size: 0.72rem; color: #fb923c; font-weight: 600;">Administrator Access</div>
        </div>
      `;
    } else {
      const stu = this.currentStudent || { name: 'Student', roll: '' };
      const initials = stu.name.split(' ').map(w => w[0]).slice(0, 2).join('');
      roleBadge.innerHTML = `
        <div class="sidebar-avatar">${initials}</div>
        <div style="min-width: 0;">
          <div style="font-size: 0.86rem; font-weight: 700; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${stu.name}</div>
          <div style="font-size: 0.72rem; color: #a8a29e;">${stu.roll} • Room ${stu.room || ''}</div>
        </div>
      `;
    }

    const items = auth.role === 'admin' ? this.ADMIN_NAV : this.STUDENT_NAV;
    navEl.innerHTML = `
      <div class="sidebar-section-label">${auth.role === 'admin' ? 'Admin Modules' : 'Student Portal'}</div>
      ${items.map(item => {
        let badgeHtml = '';
        if (item.badgeKey === 'lowStock' && this.lowStockBadgeCount > 0) {
          badgeHtml = `<span class="nav-badge">${this.lowStockBadgeCount}</span>`;
        } else if (item.badgeKey === 'complaints' && this.openComplaintsBadgeCount > 0) {
          badgeHtml = `<span class="nav-badge">${this.openComplaintsBadgeCount}</span>`;
        }
        return `
          <button class="nav-item ${this.activePanel === item.id ? 'active' : ''}" data-panel="${item.id}" onclick="app.navigateToPanel('${item.id}')">
            <span class="nav-item-left">
              <span>${item.icon}</span>
              <span>${item.label}</span>
            </span>
            ${badgeHtml}
          </button>
        `;
      }).join('')}
    `;
  },

  updateAdminBadges(lowStockCount, complaintsCount) {
    if (lowStockCount !== undefined) this.lowStockBadgeCount = lowStockCount;
    if (complaintsCount !== undefined) this.openComplaintsBadgeCount = complaintsCount;
    if (auth.role === 'admin') this.renderSidebar();
  },

  async navigateToPanel(panelId) {
    this.activePanel = panelId;

    // Close mobile drawer
    document.getElementById('app-sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('open');

    // Update sidebar active state
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.panel === panelId);
    });

    // Update topbar title
    const meta = [...this.STUDENT_NAV, ...this.ADMIN_NAV].find(i => i.id === panelId);
    const titleEl = document.getElementById('topbar-view-title');
    const subEl = document.getElementById('topbar-view-subtitle');
    if (meta && titleEl) titleEl.textContent = `${meta.icon} ${meta.label}`;
    if (meta && subEl) subEl.textContent = meta.subtitle;

    // Toggle visible panel
    document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
    document.getElementById(`panel-${panelId}`)?.classList.add('active');

    // Render panel content
    if (panelId.startsWith('student-')) {
      await studentView.render(panelId);
    } else if (panelId === 'admin-operations' || panelId === 'admin-waste') {
      await supervisorView.render(panelId);
    } else if (panelId === 'admin-analytics') {
      await analyticsView.render();
    } else if (panelId.startsWith('admin-')) {
      await adminView.render(panelId);
    }
  },

  setupStudentSelector() {
    const select = document.getElementById('global-student-select');
    if (!select) return;

    select.innerHTML = this.allStudents.map(s => `
      <option value="${s.id}">🎓 ${s.name} (${s.roll})</option>
    `).join('');

    select.addEventListener('change', async (e) => {
      const found = this.allStudents.find(s => s.id === e.target.value);
      if (found) {
        this.currentStudent = found;
        this.renderSidebar();
        this.showToast(`Switched student profile to ${found.name} (${found.roll})`, 'info');
        if (this.activePanel.startsWith('student-')) {
          await studentView.render(this.activePanel);
        }
      }
    });
  },

  async loadNotifications() {
    const res = await api.getAnnouncements('all');
    const list = res.data || [];
    const badge = document.getElementById('notif-badge');
    const dropdown = document.getElementById('notif-dropdown');

    if (badge) {
      badge.textContent = list.length;
      badge.style.display = list.length ? 'inline-flex' : 'none';
    }

    if (dropdown) {
      dropdown.innerHTML = `
        <div style="font-weight: 800; font-size: 0.9rem; margin-bottom: 0.65rem; display: flex; justify-content: space-between; align-items: center;">
          <span>🔔 Mess Notifications</span>
          <span class="pill pill-orange">${list.length}</span>
        </div>
        <div style="max-height: 290px; overflow-y: auto; display: grid; gap: 0.55rem;">
          ${list.map(a => `
            <div style="background: var(--bg-alt); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 0.6rem 0.75rem;">
              <strong style="font-size: 0.82rem;">${a.title}</strong>
              <p style="font-size: 0.76rem; color: var(--text-muted); margin-top: 0.2rem;">${a.message}</p>
            </div>
          `).join('') || '<div style="color: var(--text-muted); font-size: 0.82rem;">No notifications.</div>'}
        </div>
      `;
    }
  },

  renderSimClock() {
    const clockEl = document.getElementById('sim-clock-text');
    if (clockEl) {
      clockEl.innerHTML = `<strong>${this.simState.simulatedDay}</strong>, ${this.formatTime12h(this.simState.simulatedTime)}`;
    }
  },

  formatTime12h(timeStr) {
    if (!timeStr) return '';
    const [h, m] = timeStr.split(':').map(Number);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 || 12;
    return `${displayH}:${String(m).padStart(2, '0')} ${suffix}`;
  },

  setupSimulationControls() {
    const simModal = document.getElementById('sim-time-modal');
    document.getElementById('btn-open-sim-modal')?.addEventListener('click', () => {
      document.getElementById('sim-day-input').value = this.simState.simulatedDay;
      document.getElementById('sim-time-input').value = this.simState.simulatedTime;
      simModal?.classList.add('active');
    });

    document.getElementById('btn-close-sim-modal')?.addEventListener('click', () => {
      simModal?.classList.remove('active');
    });

    document.getElementById('sim-time-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const day = document.getElementById('sim-day-input').value;
      const time = document.getElementById('sim-time-input').value;
      const res = await api.updateSimulation({ simulatedDay: day, simulatedTime: time });
      if (res.success) {
        this.simState = res.data;
        this.renderSimClock();
        simModal?.classList.remove('active');
        this.showToast(`🕒 Simulation clock set to ${day} ${time}! Cutoffs updated.`, 'info');
        await this.refreshData();
      }
    });

    document.querySelectorAll('.preset-time-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const day = e.currentTarget.dataset.day;
        const time = e.currentTarget.dataset.time;
        const res = await api.updateSimulation({ simulatedDay: day, simulatedTime: time });
        if (res.success) {
          this.simState = res.data;
          this.renderSimClock();
          simModal?.classList.remove('active');
          this.showToast(`🕒 Preset applied: ${day} ${time}`, 'info');
          await this.refreshData();
        }
      });
    });

    document.getElementById('btn-reset-db')?.addEventListener('click', async () => {
      if (!confirm('Reset database back to initial Hackathon seed data?')) return;
      await api.resetDatabase();
      this.showToast('Database reset to fresh seed data.', 'info');
      const [simRes, stuRes] = await Promise.all([api.getSimulation(), api.getStudents()]);
      this.simState = simRes.data;
      this.allStudents = stuRes.data || [];
      this.currentStudent = this.allStudents[0] || this.currentStudent;
      this.renderSimClock();
      await this.loadNotifications();
      await this.refreshData();
    });
  },

  async runHackathonDemo() {
    this.showToast('⚡ Executing Hackathon Demo: 15 students opting out of Tuesday Dinner...', 'info');
    const res = await api.runDemoScenario();
    if (!res.success) {
      this.showToast('Failed to run demo scenario', 'error');
      return;
    }

    const demo = res.data;
    this.simState.simulatedDay = 'Tuesday';
    this.simState.simulatedTime = '12:00';
    this.renderSimClock();

    // Ensure admin demo session so judge immediately sees Admin Operations Scaling view
    if (!api.getAdminToken()) {
      const admRes = await api.demoAdminLogin();
      if (admRes.success && admRes.data) {
        api.setAdminToken(admRes.data.token);
        auth.adminProfile = admRes.data.admin;
      }
    }

    supervisorView.selectedDay = 'Tuesday';
    supervisorView.selectedShift = 'dinner';
    await this.enterRole('admin', 'admin-operations');

    const daySelect = document.getElementById('sup-day-select');
    const shiftSelect = document.getElementById('sup-shift-select');
    if (daySelect) daySelect.value = 'Tuesday';
    if (shiftSelect) shiftSelect.value = 'dinner';
    await supervisorView.renderHeadcountAndScaling();

    this.showDemoSummaryModal(demo);
  },

  showDemoSummaryModal(demo) {
    const modal = document.getElementById('demo-result-modal');
    const content = document.getElementById('demo-modal-body');
    if (!modal || !content) return;

    content.innerHTML = `
      <div style="text-align: center; margin-bottom: 1.25rem;">
        <div style="font-size: 2.2rem; margin-bottom: 0.25rem;">🎉</div>
        <h3 style="font-size: 1.25rem; font-weight: 800; color: var(--success-dark);">Hackathon ZeroWaste Scenario Executed!</h3>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem;">
          Meal: <strong>${demo.meal}</strong> • Simulated Time: <strong>${demo.simulatedTime}</strong>
        </p>
      </div>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 1.25rem;">
        <div style="background: var(--danger-light); border-radius: var(--radius-md); padding: 0.8rem; text-align: center;">
          <div style="font-size: 0.72rem; font-weight: 700; color: var(--danger-dark); text-transform: uppercase;">Headcount Drop</div>
          <div style="font-size: 1.35rem; font-weight: 800; color: var(--danger);">50 ➔ 35 Diners</div>
          <div style="font-size: 0.75rem; color: var(--danger-dark);">15 Students Opted Out</div>
        </div>
        <div style="background: var(--success-light); border-radius: var(--radius-md); padding: 0.8rem; text-align: center;">
          <div style="font-size: 0.72rem; font-weight: 700; color: var(--success-dark); text-transform: uppercase;">Raw Rice Scaling</div>
          <div style="font-size: 1.35rem; font-weight: 800; color: var(--success);">4.20kg ➔ 2.94kg</div>
          <div style="font-size: 0.75rem; color: var(--success-dark);">-1.26kg Basmati Rice</div>
        </div>
        <div style="background: var(--primary-light); border-radius: var(--radius-md); padding: 0.8rem; text-align: center;">
          <div style="font-size: 0.72rem; font-weight: 700; color: var(--primary-dark); text-transform: uppercase;">Cost Saved</div>
          <div style="font-size: 1.35rem; font-weight: 800; color: var(--primary);">₹${demo.financialSavingsRupees} Saved</div>
          <div style="font-size: 0.75rem; color: var(--primary-dark);">₹450 Student Rebates</div>
        </div>
        <div style="background: var(--secondary-light); border-radius: var(--radius-md); padding: 0.8rem; text-align: center;">
          <div style="font-size: 0.72rem; font-weight: 700; color: #0369a1; text-transform: uppercase;">Waste Prevented</div>
          <div style="font-size: 1.35rem; font-weight: 800; color: var(--secondary);">${demo.wastePreventedKg} kg Food</div>
          <div style="font-size: 0.75rem; color: #0369a1;">${demo.carbonAvertedKgCO2e} kg CO₂e Averted</div>
        </div>
      </div>
      <div style="display: flex; justify-content: flex-end;">
        <button class="btn btn-primary" onclick="document.getElementById('demo-result-modal').classList.remove('active')">
          Explore Operations Console
        </button>
      </div>
    `;
    modal.classList.add('active');
  },

  async refreshData() {
    if (this.currentStudent) {
      const res = await api.getStudent(this.currentStudent.id);
      if (res.data) this.currentStudent = res.data;
    }

    if (auth.role === 'landing') {
      await this.renderLandingPage();
      return;
    }

    await this.navigateToPanel(this.activePanel);
  },

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${type === 'success' ? '✅' : type === 'error' ? '⚠️' : 'ℹ️'}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3800);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  app.init();
});
