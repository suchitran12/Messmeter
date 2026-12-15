// public/js/adminView.js
// Administrator Dashboard: Overview, Smart Menu Management, Food Inventory, Complaints & Announcements

const adminView = {
  menuCache: [],
  inventoryCache: [],
  complaintsCache: [],
  overviewCharts: {},

  init() {
    this.setupListeners();
  },

  setupListeners() {
    // Menu Manager filters & modal
    document.getElementById('admin-menu-day-filter')?.addEventListener('change', () => this.renderMenuTable());
    document.getElementById('admin-menu-shift-filter')?.addEventListener('change', () => this.renderMenuTable());
    document.getElementById('admin-menu-search')?.addEventListener('input', () => this.renderMenuTable());
    document.getElementById('btn-open-add-menu')?.addEventListener('click', () => this.openMenuModal());
    document.getElementById('menu-editor-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleSaveMenuItem();
    });

    // Inventory filters & modal
    document.getElementById('inventory-search')?.addEventListener('input', () => this.renderInventoryTable());
    document.getElementById('btn-open-add-inventory')?.addEventListener('click', () => this.openInventoryModal());
    document.getElementById('inventory-editor-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleSaveInventoryItem();
    });
    document.getElementById('btn-deduct-current-meal')?.addEventListener('click', async () => {
      await this.handleDeductCurrentMeal();
    });

    // Complaints filters & modal
    document.getElementById('admin-cmp-status-filter')?.addEventListener('change', () => this.renderComplaintsList());
    document.getElementById('admin-cmp-cat-filter')?.addEventListener('change', () => this.renderComplaintsList());
    document.getElementById('complaint-resolve-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleResolveComplaint();
    });

    // Announcements form
    document.getElementById('admin-announcement-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleCreateAnnouncement();
    });
  },

  async render(panel = 'admin-overview') {
    if (!api.getAdminToken()) return;

    if (panel === 'admin-overview') {
      await this.renderOverview();
    } else if (panel === 'admin-menu') {
      await this.renderMenuManager();
    } else if (panel === 'admin-inventory') {
      await this.renderInventory();
    } else if (panel === 'admin-complaints') {
      await this.renderComplaintsAndNotices();
    }
  },

  async renderOverview() {
    const [analyticsRes, invRes, cmpRes, annRes, headRes] = await Promise.all([
      api.getAnalytics(),
      api.getInventory(),
      api.getComplaints(),
      api.getAnnouncements('all'),
      api.getHeadcount(app.simState.simulatedDay, 'dinner')
    ]);

    const analytics = analyticsRes.data || {};
    const kpis = analytics.kpis || {};
    const invData = invRes.data || { items: [], lowStockAlerts: [] };
    const complaints = cmpRes.data || [];
    const announcements = annRes.data || [];
    const headcount = headRes.data || {};

    // Update sidebar badges
    app.updateAdminBadges(invData.lowStockAlerts.length, kpis.activeComplaintsCount || 0);

    const kpiEl = document.getElementById('admin-overview-kpis');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-icon orange">🎓</div>
          <div>
            <div class="kpi-label">Registered Students</div>
            <div class="kpi-value">${kpis.totalRegisteredStudents || 0}</div>
            <div class="kpi-subtext">${headcount.predictedHeadcount || 0} expected tonight</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon blue">💬</div>
          <div>
            <div class="kpi-label">Feedback Submissions</div>
            <div class="kpi-value">${kpis.totalFeedbackSubmissions || 0}</div>
            <div class="kpi-subtext">Avg Rating: ★ ${kpis.averageMealRating || 0} / 5</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon green">😊</div>
          <div>
            <div class="kpi-label">Student Satisfaction</div>
            <div class="kpi-value">${kpis.studentSatisfactionPct || 0}%</div>
            <div class="kpi-subtext">Reviews rated 4★ or 5★</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon ${invData.lowStockAlerts.length > 0 ? 'red' : 'green'}">📦</div>
          <div>
            <div class="kpi-label">Low-Stock Alerts</div>
            <div class="kpi-value">${invData.lowStockAlerts.length}</div>
            <div class="kpi-subtext">${invData.items.length} tracked ingredients</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon amber">🎧</div>
          <div>
            <div class="kpi-label">Open Complaints</div>
            <div class="kpi-value">${kpis.activeComplaintsCount || 0}</div>
            <div class="kpi-subtext">${analytics.complaintStats?.resolved || 0} resolved tickets</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon green">♻️</div>
          <div>
            <div class="kpi-label">Waste Prevented</div>
            <div class="kpi-value">${kpis.totalFoodWastePreventedKg || 0} kg</div>
            <div class="kpi-subtext">₹${(kpis.estimatedMessCostSavedRupees || 0).toLocaleString()} saved</div>
          </div>
        </div>
      `;
    }

    const alertBanner = document.getElementById('admin-lowstock-alert-banner');
    if (alertBanner) {
      if (invData.lowStockAlerts.length) {
        alertBanner.className = 'card';
        alertBanner.style.borderColor = 'var(--danger)';
        alertBanner.style.background = 'var(--danger-light)';
        alertBanner.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
            <div>
              <strong style="color: var(--danger-dark);">⚠️ Low-Stock Inventory Alert (${invData.lowStockAlerts.length} items)</strong>
              <div style="font-size: 0.85rem; color: var(--text-main); margin-top: 0.2rem;">
                Immediate restock needed for: ${invData.lowStockAlerts.map(i => `<strong>${this.escapeHtml(i.name)}</strong> (${i.quantity} ${i.unit} / min ${i.minThreshold} ${i.unit})`).join(' • ')}
              </div>
            </div>
            <button class="btn btn-danger btn-sm" onclick="app.navigateToPanel('admin-inventory')">Restock Inventory →</button>
          </div>
        `;
      } else {
        alertBanner.className = 'hidden';
      }
    }

    this.renderOverviewCharts(analytics);

    // Open complaints preview
    const openCmpEl = document.getElementById('admin-overview-complaints');
    if (openCmpEl) {
      const openList = complaints.filter(c => c.status === 'Pending' || c.status === 'In Progress').slice(0, 4);
      openCmpEl.innerHTML = openList.length
        ? openList.map(c => `
            <div style="padding: 0.75rem 0; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; gap: 0.6rem;">
              <div>
                <strong style="font-size: 0.88rem;">${this.escapeHtml(c.subject)}</strong>
                <div style="font-size: 0.75rem; color: var(--text-muted);">${this.escapeHtml(c.studentName)} (${c.roll}) • ${c.category}</div>
              </div>
              <button class="btn btn-outline btn-sm" onclick="adminView.openComplaintModal('${c.id}')">Manage</button>
            </div>
          `).join('')
        : `<div style="color: var(--text-muted); font-size: 0.86rem;">All student complaints are resolved!</div>`;
    }

    // Active announcements preview
    const annEl = document.getElementById('admin-overview-announcements');
    if (annEl) {
      annEl.innerHTML = announcements.slice(0, 4).map(a => `
        <div style="padding: 0.7rem 0; border-bottom: 1px solid var(--border);">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
            <strong style="font-size: 0.88rem;">${this.escapeHtml(a.title)}</strong>
            <span class="pill pill-orange">${a.targetAudience}</span>
          </div>
          <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.2rem;">${this.escapeHtml(a.message)}</div>
        </div>
      `).join('');
    }
  },

  renderOverviewCharts(analytics) {
    if (typeof Chart === 'undefined') return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#e7e5e4' : '#1c1917';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(28,25,23,0.07)';

    const wasteCtx = document.getElementById('admin-overview-waste-chart');
    if (wasteCtx) {
      if (this.overviewCharts.waste) this.overviewCharts.waste.destroy();
      const trends = analytics.dailyTrends || [];
      this.overviewCharts.waste = new Chart(wasteCtx, {
        type: 'line',
        data: {
          labels: trends.map(t => t.date.slice(5)),
          datasets: [{
            label: 'Total Daily Waste (kg)',
            data: trends.map(t => t.totalWasteKg),
            borderColor: '#ff6b2c',
            backgroundColor: 'rgba(255, 107, 44, 0.16)',
            fill: true,
            tension: 0.35,
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: { display: true, text: '14-Day Kitchen Waste Trajectory (kg)', color: textColor, font: { weight: 'bold' } },
            legend: { labels: { color: textColor } }
          },
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }
          }
        }
      });
    }

    const rateCtx = document.getElementById('admin-overview-ratings-chart');
    if (rateCtx) {
      if (this.overviewCharts.ratings) this.overviewCharts.ratings.destroy();
      const shifts = analytics.mealShiftRatings || [];
      this.overviewCharts.ratings = new Chart(rateCtx, {
        type: 'bar',
        data: {
          labels: shifts.map(s => s.shift),
          datasets: [{
            label: 'Avg Star Rating',
            data: shifts.map(s => s.avgRating),
            backgroundColor: ['#f59e0b', '#ff6b2c', '#0ea5e9', '#10b981'],
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: { display: true, text: 'Average Rating by Meal Shift (1–5★)', color: textColor, font: { weight: 'bold' } },
            legend: { display: false }
          },
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: { min: 0, max: 5, ticks: { color: textColor }, grid: { color: gridColor } }
          }
        }
      });
    }
  },

  // --- Smart Menu Management ---
  async renderMenuManager() {
    const res = await api.getWeeklyMenu();
    this.menuCache = res.data || [];
    this.renderMenuTable();
  },

  renderMenuTable() {
    const tbody = document.getElementById('admin-menu-table-body');
    if (!tbody) return;

    const dayFilter = document.getElementById('admin-menu-day-filter')?.value || 'all';
    const shiftFilter = document.getElementById('admin-menu-shift-filter')?.value || 'all';
    const search = (document.getElementById('admin-menu-search')?.value || '').trim().toLowerCase();

    const filtered = this.menuCache.filter(m => {
      if (dayFilter !== 'all' && m.day.toLowerCase() !== dayFilter.toLowerCase()) return false;
      if (shiftFilter !== 'all' && m.shift.toLowerCase() !== shiftFilter.toLowerCase()) return false;
      if (search && !`${m.mainDish} ${m.description}`.toLowerCase().includes(search)) return false;
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">No menu items match your filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(m => `
      <tr>
        <td>
          <strong>${m.day}</strong><br>
          <span class="shift-badge shift-${m.shift}" style="display: inline-block; margin-top: 0.25rem;">${m.shiftName}</span>
          <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 0.2rem;">${m.timing}</div>
        </td>
        <td>
          <strong>${this.escapeHtml(m.mainDish)}</strong>
          <div style="font-size: 0.76rem; color: var(--text-muted); max-width: 300px;">${this.escapeHtml((m.items || []).join(', '))}</div>
        </td>
        <td>
          <span class="pill pill-orange">${m.calories} kcal</span>
          <div style="font-size: 0.72rem; color: var(--text-muted); margin-top: 0.25rem;">${this.escapeHtml((m.dietaryTags || []).join(' • '))}</div>
        </td>
        <td style="font-size: 0.78rem;">
          Rice: <strong>${m.perStudentRice}g</strong><br>
          Dal: <strong>${m.perStudentDal}g</strong> • Veg: <strong>${m.perStudentVeg}g</strong>
        </td>
        <td>
          <span class="pill ${m.available !== false ? 'pill-green' : 'pill-red'}">
            ${m.available !== false ? 'Active' : 'Paused'}
          </span>
        </td>
        <td>
          <div style="display: flex; gap: 0.35rem; flex-wrap: wrap;">
            <button class="btn btn-outline btn-sm" onclick="adminView.openMenuModal('${m.id}')">✏️ Edit</button>
            <button class="btn btn-ghost btn-sm" onclick="adminView.toggleMenuAvailability('${m.id}', ${m.available === false})">
              ${m.available !== false ? 'Pause' : 'Enable'}
            </button>
            <button class="btn btn-danger btn-sm" onclick="adminView.deleteMenuItem('${m.id}')">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  openMenuModal(mealId = '') {
    const modal = document.getElementById('menu-editor-modal');
    const title = document.getElementById('menu-editor-title');
    if (!modal) return;

    if (mealId) {
      const meal = this.menuCache.find(m => m.id === mealId);
      if (!meal) return;
      title.textContent = '✏️ Edit Menu Item';
      document.getElementById('menu-edit-id').value = meal.id;
      document.getElementById('menu-edit-day').value = meal.day;
      document.getElementById('menu-edit-shift').value = meal.shift;
      document.getElementById('menu-edit-dish').value = meal.mainDish;
      document.getElementById('menu-edit-desc').value = meal.description || '';
      document.getElementById('menu-edit-items').value = (meal.items || []).join(', ');
      document.getElementById('menu-edit-tags').value = (meal.dietaryTags || []).join(', ');
      document.getElementById('menu-edit-calories').value = meal.calories || 550;
      document.getElementById('menu-edit-rice').value = meal.perStudentRice ?? 75;
      document.getElementById('menu-edit-dal').value = meal.perStudentDal ?? 40;
      document.getElementById('menu-edit-veg').value = meal.perStudentVeg ?? 85;
    } else {
      title.textContent = '🍽️ Add New Meal Item';
      document.getElementById('menu-editor-form').reset();
      document.getElementById('menu-edit-id').value = '';
      document.getElementById('menu-edit-day').value = app.simState.simulatedDay;
    }
    modal.classList.add('active');
  },

  closeMenuModal() {
    document.getElementById('menu-editor-modal')?.classList.remove('active');
  },

  async handleSaveMenuItem() {
    const id = document.getElementById('menu-edit-id').value;
    const payload = {
      day: document.getElementById('menu-edit-day').value,
      shift: document.getElementById('menu-edit-shift').value,
      mainDish: document.getElementById('menu-edit-dish').value.trim(),
      description: document.getElementById('menu-edit-desc').value.trim(),
      items: document.getElementById('menu-edit-items').value,
      dietaryTags: document.getElementById('menu-edit-tags').value,
      calories: Number(document.getElementById('menu-edit-calories').value),
      perStudentRice: Number(document.getElementById('menu-edit-rice').value),
      perStudentDal: Number(document.getElementById('menu-edit-dal').value),
      perStudentVeg: Number(document.getElementById('menu-edit-veg').value)
    };

    const res = id
      ? await api.updateMenuItem(id, payload)
      : await api.createMenuItem(payload);

    if (res.success) {
      app.showToast(`✅ ${id ? 'Menu updated' : 'New meal added'} and synced to Student Portal!`, 'success');
      this.closeMenuModal();
      await this.renderMenuManager();
    } else {
      app.showToast(res.error || 'Failed to save menu item', 'error');
    }
  },

  async toggleMenuAvailability(id, nextState) {
    const res = await api.updateMenuItem(id, { available: nextState });
    if (res.success) {
      app.showToast(`Menu item ${nextState ? 'enabled' : 'paused'}.`, 'info');
      await this.renderMenuManager();
    }
  },

  async deleteMenuItem(id) {
    if (!confirm('Delete this meal from the weekly mess menu?')) return;
    const res = await api.deleteMenuItem(id);
    if (res.success) {
      app.showToast('Menu item deleted.', 'info');
      await this.renderMenuManager();
    } else {
      app.showToast(res.error || 'Failed to delete menu item', 'error');
    }
  },

  // --- Food Inventory Management ---
  async renderInventory() {
    const res = await api.getInventory();
    if (!res.success) return;
    const { items, lowStockAlerts, usageLogs } = res.data;
    this.inventoryCache = items || [];

    app.updateAdminBadges(lowStockAlerts.length);

    const totalValue = Math.round(items.reduce((s, i) => s + i.quantity * (i.costPerUnit || 0), 0));
    const kpiEl = document.getElementById('inventory-kpis');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-icon orange">🥫</div>
          <div><div class="kpi-label">Total Ingredients</div><div class="kpi-value">${items.length}</div><div class="kpi-subtext">Active pantry items</div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon ${lowStockAlerts.length ? 'red' : 'green'}">🚨</div>
          <div><div class="kpi-label">Low-Stock Alerts</div><div class="kpi-value">${lowStockAlerts.length}</div><div class="kpi-subtext">Items at/below threshold</div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon green">💰</div>
          <div><div class="kpi-label">Stock Valuation</div><div class="kpi-value">₹${totalValue.toLocaleString()}</div><div class="kpi-subtext">Current pantry value</div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon blue">📜</div>
          <div><div class="kpi-label">Usage Transactions</div><div class="kpi-value">${usageLogs.length}</div><div class="kpi-subtext">Restocks &amp; kitchen pulls</div></div>
        </div>
      `;
    }

    const alertsCard = document.getElementById('inventory-low-alerts-card');
    if (alertsCard) {
      if (lowStockAlerts.length) {
        alertsCard.innerHTML = `
          <div class="card" style="border-color: var(--danger); background: var(--danger-light);">
            <div class="card-header" style="border-color: rgba(239,68,68,0.25);">
              <div class="card-title" style="color: var(--danger-dark);">⚠️ Low-Stock Threshold Alerts</div>
              <span class="pill pill-red">${lowStockAlerts.length} Action Needed</span>
            </div>
            <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
              ${lowStockAlerts.map(i => `
                <div style="background: var(--bg-card); border: 1px solid var(--danger); border-radius: var(--radius-md); padding: 0.65rem 0.9rem; display: flex; align-items: center; gap: 0.75rem;">
                  <div>
                    <strong style="font-size: 0.86rem;">${this.escapeHtml(i.name)}</strong>
                    <div style="font-size: 0.75rem; color: var(--danger-dark);">${i.quantity} ${i.unit} left (min ${i.minThreshold} ${i.unit})</div>
                  </div>
                  <button class="btn btn-primary btn-sm" onclick="adminView.adjustStock('${i.id}', 25, 'Quick restock from alert')">+25 ${i.unit}</button>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      } else {
        alertsCard.innerHTML = '';
      }
    }

    this.renderInventoryTable();

    const logEl = document.getElementById('inventory-usage-log');
    if (logEl) {
      logEl.innerHTML = usageLogs.slice(0, 20).map(l => `
        <div style="padding: 0.65rem 0; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
          <div>
            <strong style="font-size: 0.85rem;">${this.escapeHtml(l.ingredientName)}</strong>
            <div style="font-size: 0.74rem; color: var(--text-muted);">${this.escapeHtml(l.reason)} • ${this.escapeHtml(l.recordedBy)}</div>
          </div>
          <span class="pill ${l.delta > 0 ? 'pill-green' : 'pill-amber'}">
            ${l.delta > 0 ? '+' : ''}${l.delta} ${l.unit}
          </span>
        </div>
      `).join('');
    }
  },

  renderInventoryTable() {
    const tbody = document.getElementById('inventory-table-body');
    if (!tbody) return;
    const q = (document.getElementById('inventory-search')?.value || '').trim().toLowerCase();

    const filtered = this.inventoryCache.filter(i => !q || `${i.name} ${i.category} ${i.supplier}`.toLowerCase().includes(q));

    tbody.innerHTML = filtered.map(i => {
      const pct = Math.min(100, Math.round((i.quantity / Math.max(1, i.minThreshold * 2)) * 100));
      const barColor = i.status === 'critical' ? '#ef4444' : i.status === 'low' ? '#f59e0b' : '#10b981';
      const pillCls = i.status === 'critical' ? 'pill-red' : i.status === 'low' ? 'pill-amber' : 'pill-green';

      return `
        <tr>
          <td>
            <strong>${this.escapeHtml(i.name)}</strong>
            <div style="font-size: 0.74rem; color: var(--text-muted);">${this.escapeHtml(i.category)} • ${this.escapeHtml(i.supplier)}</div>
          </td>
          <td>
            <strong>${i.quantity} ${i.unit}</strong>
            <div class="stock-bar" style="margin-top: 0.25rem;">
              <div class="stock-bar-fill" style="width: ${pct}%; background: ${barColor};"></div>
            </div>
          </td>
          <td>${i.minThreshold} ${i.unit}</td>
          <td><span class="pill ${pillCls}">${i.status.toUpperCase()}</span></td>
          <td>
            <div style="display: flex; gap: 0.25rem;">
              <button class="btn btn-outline btn-sm" onclick="adminView.adjustStock('${i.id}', -5, 'Kitchen usage')">-5</button>
              <button class="btn btn-outline btn-sm" onclick="adminView.adjustStock('${i.id}', 10, 'Pantry restock')">+10</button>
            </div>
          </td>
          <td>
            <div style="display: flex; gap: 0.3rem;">
              <button class="btn btn-ghost btn-sm" onclick="adminView.openInventoryModal('${i.id}')">✏️</button>
              <button class="btn btn-danger btn-sm" onclick="adminView.deleteInventoryItem('${i.id}')">🗑️</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  },

  openInventoryModal(id = '') {
    const modal = document.getElementById('inventory-editor-modal');
    const title = document.getElementById('inv-editor-title');
    if (!modal) return;

    if (id) {
      const item = this.inventoryCache.find(i => i.id === id);
      if (!item) return;
      title.textContent = '✏️ Edit Ingredient Stock';
      document.getElementById('inv-edit-id').value = item.id;
      document.getElementById('inv-edit-name').value = item.name;
      document.getElementById('inv-edit-category').value = item.category;
      document.getElementById('inv-edit-unit').value = item.unit;
      document.getElementById('inv-edit-qty').value = item.quantity;
      document.getElementById('inv-edit-threshold').value = item.minThreshold;
      document.getElementById('inv-edit-cost').value = item.costPerUnit || 0;
      document.getElementById('inv-edit-supplier').value = item.supplier || '';
    } else {
      title.textContent = '📦 Add New Ingredient';
      document.getElementById('inventory-editor-form').reset();
      document.getElementById('inv-edit-id').value = '';
    }
    modal.classList.add('active');
  },

  closeInventoryModal() {
    document.getElementById('inventory-editor-modal')?.classList.remove('active');
  },

  async handleSaveInventoryItem() {
    const id = document.getElementById('inv-edit-id').value;
    const payload = {
      name: document.getElementById('inv-edit-name').value.trim(),
      category: document.getElementById('inv-edit-category').value,
      unit: document.getElementById('inv-edit-unit').value,
      quantity: Number(document.getElementById('inv-edit-qty').value),
      minThreshold: Number(document.getElementById('inv-edit-threshold').value),
      costPerUnit: Number(document.getElementById('inv-edit-cost').value),
      supplier: document.getElementById('inv-edit-supplier').value.trim()
    };

    const res = id
      ? await api.updateInventoryItem(id, payload)
      : await api.addInventoryItem(payload);

    if (res.success) {
      app.showToast(`✅ Ingredient ${id ? 'updated' : 'added'} in inventory!`, 'success');
      this.closeInventoryModal();
      await this.renderInventory();
    } else {
      app.showToast(res.error || 'Failed to save ingredient', 'error');
    }
  },

  async adjustStock(id, delta, reason) {
    const res = await api.updateInventoryItem(id, { delta, reason });
    if (res.success) {
      app.showToast(`Stock updated (${delta > 0 ? '+' : ''}${delta}).`, 'info');
      await this.renderInventory();
    } else {
      app.showToast(res.error || 'Failed to adjust stock', 'error');
    }
  },

  async deleteInventoryItem(id) {
    if (!confirm('Remove this ingredient from inventory?')) return;
    const res = await api.deleteInventoryItem(id);
    if (res.success) {
      app.showToast('Ingredient removed.', 'info');
      await this.renderInventory();
    }
  },

  async handleDeductCurrentMeal() {
    const day = app.simState.simulatedDay;
    const shift = supervisorView.selectedShift || 'dinner';
    const res = await api.deductScaledMealInventory(day, shift);
    if (res.success) {
      app.showToast(`⚖️ Deducted scaled ingredients for ${day} ${shift} (${res.headcount} expected diners)!`, 'success');
      await this.renderInventory();
    } else {
      app.showToast(res.error || 'Failed to deduct meal stock', 'error');
    }
  },

  // --- Complaints & Announcements ---
  async renderComplaintsAndNotices() {
    const [cmpRes, annRes] = await Promise.all([
      api.getComplaints(),
      api.getAnnouncements('all')
    ]);
    this.complaintsCache = cmpRes.data || [];
    this.renderComplaintsList();

    const annEl = document.getElementById('admin-announcements-list');
    if (annEl) {
      const list = annRes.data || [];
      annEl.innerHTML = list.map(a => `
        <div style="padding: 0.75rem 0; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: flex-start; gap: 0.6rem;">
          <div>
            <strong style="font-size: 0.88rem;">${this.escapeHtml(a.title)}</strong>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin: 0.2rem 0;">${this.escapeHtml(a.message)}</div>
            <span class="pill pill-neutral">${a.type} • ${a.targetAudience}</span>
          </div>
          <button class="btn btn-danger btn-sm" onclick="adminView.deleteAnnouncement('${a.id}')">🗑️</button>
        </div>
      `).join('') || `<div style="color: var(--text-muted);">No announcements yet.</div>`;
    }
  },

  renderComplaintsList() {
    const listEl = document.getElementById('admin-complaints-list');
    if (!listEl) return;

    const statusF = document.getElementById('admin-cmp-status-filter')?.value || 'all';
    const catF = document.getElementById('admin-cmp-cat-filter')?.value || 'all';

    const filtered = this.complaintsCache.filter(c => {
      if (statusF !== 'all' && c.status !== statusF) return false;
      if (catF !== 'all' && c.category !== catF) return false;
      return true;
    });

    const openCount = this.complaintsCache.filter(c => c.status === 'Pending' || c.status === 'In Progress').length;
    app.updateAdminBadges(undefined, openCount);

    if (!filtered.length) {
      listEl.innerHTML = `<div style="text-align: center; padding: 2rem; color: var(--text-muted);">No complaints matching selected filters.</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(c => {
      const statusCls = c.status === 'Resolved' ? 'pill-green' : c.status === 'In Progress' ? 'pill-blue' : c.status === 'Dismissed' ? 'pill-neutral' : 'pill-amber';
      const prioCls = c.priority === 'High' ? 'pill-red' : c.priority === 'Medium' ? 'pill-amber' : 'pill-neutral';
      return `
        <div style="border: 1px solid var(--border); background: var(--bg-alt); border-radius: var(--radius-md); padding: 1rem; margin-bottom: 0.8rem;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem; flex-wrap: wrap;">
            <div>
              <strong style="font-size: 0.95rem;">${this.escapeHtml(c.subject)}</strong>
              <div style="font-size: 0.76rem; color: var(--text-muted); margin-top: 0.15rem;">
                By <strong>${this.escapeHtml(c.studentName)}</strong> (${c.roll}, Room ${c.room}) • ${c.category} • ${c.shift.toUpperCase()}
              </div>
            </div>
            <div style="display: flex; gap: 0.35rem; align-items: center;">
              <span class="pill ${prioCls}">${c.priority}</span>
              <span class="pill ${statusCls}">${c.status}</span>
            </div>
          </div>
          <p style="font-size: 0.84rem; color: var(--text-main); margin: 0.6rem 0;">${this.escapeHtml(c.description)}</p>
          ${c.adminResolution ? `
            <div style="background: var(--success-light); color: var(--success-dark); padding: 0.55rem 0.75rem; border-radius: var(--radius-sm); font-size: 0.8rem; margin-bottom: 0.6rem;">
              <strong>Resolution:</strong> ${this.escapeHtml(c.adminResolution)}
            </div>
          ` : ''}
          <div style="display: flex; justify-content: flex-end;">
            <button class="btn btn-primary btn-sm" onclick="adminView.openComplaintModal('${c.id}')">Update Status &amp; Resolve</button>
          </div>
        </div>
      `;
    }).join('');
  },

  openComplaintModal(id) {
    const c = this.complaintsCache.find(x => x.id === id);
    if (!c) {
      app.navigateToPanel('admin-complaints');
      return;
    }
    document.getElementById('cmp-resolve-id').value = c.id;
    document.getElementById('cmp-resolve-status').value = c.status;
    document.getElementById('cmp-resolve-notes').value = c.adminResolution || '';
    document.getElementById('cmp-modal-summary').innerHTML = `
      <strong>${this.escapeHtml(c.subject)}</strong><br>
      <span style="color: var(--text-muted);">${this.escapeHtml(c.studentName)} (${c.roll}) • ${c.category} • ${c.priority} Priority</span>
      <p style="margin-top: 0.4rem;">${this.escapeHtml(c.description)}</p>
    `;
    document.getElementById('complaint-resolve-modal')?.classList.add('active');
  },

  closeComplaintModal() {
    document.getElementById('complaint-resolve-modal')?.classList.remove('active');
  },

  async handleResolveComplaint() {
    const id = document.getElementById('cmp-resolve-id').value;
    const status = document.getElementById('cmp-resolve-status').value;
    const adminResolution = document.getElementById('cmp-resolve-notes').value.trim();

    const res = await api.updateComplaint(id, { status, adminResolution });
    if (res.success) {
      app.showToast(`✅ Complaint status updated to ${status}!`, 'success');
      this.closeComplaintModal();
      await this.renderComplaintsAndNotices();
    } else {
      app.showToast(res.error || 'Failed to update complaint', 'error');
    }
  },

  async handleCreateAnnouncement() {
    const title = document.getElementById('ann-title').value.trim();
    const type = document.getElementById('ann-type').value;
    const targetAudience = document.getElementById('ann-audience').value;
    const message = document.getElementById('ann-message').value.trim();

    const res = await api.createAnnouncement({ title, type, targetAudience, message });
    if (res.success) {
      app.showToast('📢 Announcement published to students!', 'success');
      document.getElementById('admin-announcement-form')?.reset();
      await this.renderComplaintsAndNotices();
      await app.loadNotifications();
    } else {
      app.showToast(res.error || 'Failed to publish announcement', 'error');
    }
  },

  async deleteAnnouncement(id) {
    const res = await api.deleteAnnouncement(id);
    if (res.success) {
      app.showToast('Announcement deleted.', 'info');
      await this.renderComplaintsAndNotices();
      await app.loadNotifications();
    }
  },

  escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
};
