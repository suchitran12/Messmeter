// public/js/studentView.js
// Student Dashboard: Today's Menu, Weekly Menu, Opt-Out Engine, Digital Pass QR, Ratings, Feedback History, Complaints & Announcements

const studentView = {
  currentDayFilter: null,
  shiftFilter: 'all',
  searchQuery: '',
  selectedMealForOptOut: null,
  selectedStars: 5,
  selectedTag: 'Delicious',

  init() {
    this.setupEventListeners();
  },

  setupEventListeners() {
    // Star rating selection
    document.querySelectorAll('.star-icon').forEach(star => {
      star.addEventListener('click', (e) => {
        const val = Number(e.currentTarget.dataset.value);
        this.setStarRating(val);
      });
    });

    // Tag chips selection
    document.querySelectorAll('.tag-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        document.querySelectorAll('.tag-chip').forEach(c => c.classList.remove('active'));
        e.currentTarget.classList.add('active');
        this.selectedTag = e.currentTarget.dataset.tag;
      });
    });

    // Rating submit form
    const ratingForm = document.getElementById('dish-rating-form');
    if (ratingForm) {
      ratingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleRatingSubmit();
      });
    }

    // Opt-out reason modal submit
    const confirmOptBtn = document.getElementById('btn-confirm-optout');
    if (confirmOptBtn) {
      confirmOptBtn.addEventListener('click', async () => {
        await this.confirmOptOut();
      });
    }

    // Weekly menu filters
    const shiftSel = document.getElementById('student-shift-filter');
    if (shiftSel) {
      shiftSel.addEventListener('change', (e) => {
        this.shiftFilter = e.target.value;
        this.renderWeeklyMenu(app.currentStudent);
      });
    }

    const searchInput = document.getElementById('student-menu-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.trim().toLowerCase();
        this.renderWeeklyMenu(app.currentStudent);
      });
    }

    // Complaint form submission
    const cmpForm = document.getElementById('student-complaint-form');
    if (cmpForm) {
      cmpForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleComplaintSubmit();
      });
    }
  },

  setStarRating(val) {
    this.selectedStars = val;
    document.querySelectorAll('.star-icon').forEach(star => {
      const starVal = Number(star.dataset.value);
      if (starVal <= val) star.classList.add('filled');
      else star.classList.remove('filled');
    });
  },

  async render(panel = 'student-overview') {
    const student = app.currentStudent;
    if (!student) return;

    if (panel === 'student-overview') {
      await this.renderOverview(student);
    } else if (panel === 'student-menu') {
      await this.renderWeeklyMenu(student);
      await this.renderPoll(student);
    } else if (panel === 'student-feedback') {
      await this.renderRatings(student);
    } else if (panel === 'student-complaints') {
      await this.renderComplaints(student);
    } else if (panel === 'student-pass') {
      await this.renderPassAndWalletPage(student);
    }
  },

  async renderOverview(student) {
    const [todayRes, optOutsRes, annRes, analyticsRes, myRatingsRes] = await Promise.all([
      api.getTodayMenu(),
      api.getOptOuts({ studentId: student.id }),
      api.getAnnouncements('students'),
      api.getAnalytics(),
      api.getRatings(student.id)
    ]);

    const todayMeals = todayRes.data || [];
    const studentOptOuts = optOutsRes.data || [];
    const announcements = annRes.data || [];
    const analytics = analyticsRes.data || {};
    const kpis = analytics.kpis || {};
    const myRatings = myRatingsRes.data || [];

    // 1. Overview KPIs
    const kpiEl = document.getElementById('student-overview-kpis');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-icon orange">💰</div>
          <div>
            <div class="kpi-label">Rebate Wallet</div>
            <div class="kpi-value">₹${student.walletBalance || 0}</div>
            <div class="kpi-subtext">${studentOptOuts.length} advance meal skips</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon green">⭐</div>
          <div>
            <div class="kpi-label">Campus Satisfaction</div>
            <div class="kpi-value">${kpis.studentSatisfactionPct || 0}%</div>
            <div class="kpi-subtext">Avg ${kpis.averageMealRating || 0} / 5.0 across ${kpis.totalFeedbackSubmissions || 0} reviews</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon blue">📝</div>
          <div>
            <div class="kpi-label">My Feedback History</div>
            <div class="kpi-value">${myRatings.length}</div>
            <div class="kpi-subtext">Dish ratings submitted</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon amber">🌱</div>
          <div>
            <div class="kpi-label">Campus Waste Prevented</div>
            <div class="kpi-value">${kpis.totalFoodWastePreventedKg || 0} kg</div>
            <div class="kpi-subtext">₹${(kpis.estimatedMessCostSavedRupees || 0).toLocaleString()} mess savings</div>
          </div>
        </div>
      `;
    }

    // 2. Announcements Banner
    const annEl = document.getElementById('student-announcements-banner');
    if (annEl) {
      if (announcements.length === 0) {
        annEl.innerHTML = `<div style="color: var(--text-muted); font-size: 0.88rem;">No active announcements right now.</div>`;
      } else {
        annEl.innerHTML = `
          <div class="card-header" style="margin-bottom: 0.75rem; padding-bottom: 0.55rem;">
            <div class="card-title">📢 Mess Notifications &amp; Announcements</div>
            <span class="pill pill-orange">${announcements.length} Active</span>
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0.75rem;">
            ${announcements.slice(0, 3).map(a => {
              const badgeCls = a.type === 'warning' ? 'pill-amber' : a.type === 'success' ? 'pill-green' : a.type === 'special' ? 'pill-orange' : 'pill-blue';
              return `
                <div style="background: var(--bg-alt); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 0.85rem;">
                  <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem;">
                    <strong style="font-size: 0.88rem;">${a.title}</strong>
                    <span class="pill ${badgeCls}">${a.pinned ? '📌 Pinned' : a.type}</span>
                  </div>
                  <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.45;">${a.message}</p>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }
    }

    // 3. Today's Meals Grid
    const subEl = document.getElementById('student-today-subtitle');
    if (subEl) {
      subEl.textContent = `Showing ${app.simState.simulatedDay}'s menu • Simulated Time: ${app.formatTime12h(app.simState.simulatedTime)}`;
    }
    const todayGrid = document.getElementById('student-today-meals-grid');
    if (todayGrid) {
      todayGrid.innerHTML = this.buildMealCardsHtml(todayMeals, studentOptOuts);
    }

    // 4. Meal Pass, Wallet & Satisfaction Mini
    await this.renderMealPass(student, 'student-pass-container');
    this.renderWallet(student, 'student-wallet-display');

    const satMini = document.getElementById('student-satisfaction-mini');
    if (satMini && analytics.qualityAverages) {
      const qa = analytics.qualityAverages;
      satMini.innerHTML = [
        { label: 'Taste & Flavor', val: qa.taste },
        { label: 'Kitchen Hygiene', val: qa.hygiene },
        { label: 'Serving Temperature', val: qa.temperature },
        { label: 'Portion Size', val: qa.portion }
      ].map(m => `
        <div style="margin-bottom: 0.65rem;">
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; font-weight: 600; margin-bottom: 0.2rem;">
            <span>${m.label}</span>
            <span style="color: var(--primary);">${m.val} / 5 ★</span>
          </div>
          <div class="poll-bar-container" style="margin-top: 0;">
            <div class="poll-bar-fill" style="width: ${Math.round((m.val / 5) * 100)}%;"></div>
          </div>
        </div>
      `).join('');
    }
  },

  renderWallet(student, targetId = 'student-wallet-display') {
    const walletEl = document.getElementById(targetId);
    if (!walletEl) return;
    walletEl.innerHTML = `
      <div class="wallet-card">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 0.78rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.92;">
            💰 MessMeter Rebate Wallet
          </span>
          <span style="background: rgba(255,255,255,0.22); padding: 0.2rem 0.6rem; border-radius: 9999px; font-size: 0.72rem; font-weight: 700;">
            Active Credit
          </span>
        </div>
        <div class="wallet-balance-num">₹${student.walletBalance || 0}</div>
        <div class="wallet-desc">
          ₹30 credited for every advance meal skip (6h prior notice). Automatically deducted from your monthly hostel mess fee.
        </div>
      </div>
    `;
  },

  async renderMealPass(student, targetId = 'student-pass-container') {
    const passContainer = document.getElementById(targetId);
    if (!passContainer) return;

    const sim = app.simState;
    const [h] = sim.simulatedTime.split(':').map(Number);
    let currentShift = 'breakfast';
    if (h >= 10 && h < 15) currentShift = 'lunch';
    else if (h >= 15 && h < 18) currentShift = 'snack';
    else if (h >= 18) currentShift = 'dinner';

    const optOutRes = await api.getOptOuts({
      studentId: student.id,
      day: sim.simulatedDay,
      shift: currentShift
    });

    const isOptedOut = optOutRes.data && optOutRes.data.length > 0;
    const shiftNames = { breakfast: 'Breakfast', lunch: 'Lunch', snack: 'Evening Snack', dinner: 'Dinner' };
    const qrSvg = this.generatePassQRSvg(isOptedOut);

    passContainer.innerHTML = `
      <div class="meal-pass-card ${isOptedOut ? 'invalid-pass' : 'valid-pass'}">
        <div class="pass-header">
          <span style="font-size: 0.75rem; font-weight: 800; color: var(--text-muted);">CAMPUS MESS PASS</span>
          <span class="pass-status-pill ${isOptedOut ? 'opted-out' : 'valid'}">
            ${isOptedOut ? '🚫 OPTED OUT' : '✅ AUTHORIZED'}
          </span>
        </div>
        <div class="qr-code-box">${qrSvg}</div>
        <div>
          <div style="font-weight: 800; font-size: 1.05rem;">${student.name}</div>
          <div style="font-size: 0.8rem; color: var(--text-muted);">
            Roll: <strong>${student.roll}</strong> • Room <strong>${student.room}</strong>
          </div>
          <div style="font-size: 0.75rem; color: var(--text-light); margin-top: 0.15rem;">
            ${student.branch} • Year ${student.year} • ${student.dietaryPreference}
          </div>
        </div>
        <div style="margin-top: 0.8rem; padding-top: 0.65rem; border-top: 1px dashed var(--border-strong); font-size: 0.78rem;">
          <div>Shift: <strong>${sim.simulatedDay} ${shiftNames[currentShift]}</strong></div>
          <div style="margin-top: 0.2rem; color: ${isOptedOut ? 'var(--danger)' : 'var(--success-dark)'}; font-weight: 600;">
            ${isOptedOut ? '❌ Skipped in advance (+₹30 Rebate Credited)' : '🟢 Valid for cafeteria turnstile scan'}
          </div>
        </div>
      </div>
    `;
  },

  generatePassQRSvg(isOptedOut) {
    const color = isOptedOut ? '#ef4444' : '#ff6b2c';
    return `
      <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect width="100" height="100" fill="#ffffff" />
        <rect x="5" y="5" width="26" height="26" fill="${color}" rx="3"/>
        <rect x="9" y="9" width="18" height="18" fill="#ffffff" rx="2"/>
        <rect x="13" y="13" width="10" height="10" fill="${color}" rx="1"/>
        <rect x="69" y="5" width="26" height="26" fill="${color}" rx="3"/>
        <rect x="73" y="9" width="18" height="18" fill="#ffffff" rx="2"/>
        <rect x="77" y="13" width="10" height="10" fill="${color}" rx="1"/>
        <rect x="5" y="69" width="26" height="26" fill="${color}" rx="3"/>
        <rect x="9" y="73" width="18" height="18" fill="#ffffff" rx="2"/>
        <rect x="13" y="77" width="10" height="10" fill="${color}" rx="1"/>
        <rect x="36" y="8" width="8" height="8" fill="${color}" />
        <rect x="48" y="8" width="6" height="8" fill="${color}" />
        <rect x="58" y="12" width="6" height="6" fill="${color}" />
        <rect x="36" y="20" width="12" height="6" fill="${color}" />
        <rect x="36" y="36" width="28" height="28" fill="#1c1917" rx="3"/>
        <text x="50" y="53" font-size="9" font-weight="900" fill="#ffffff" text-anchor="middle" font-family="sans-serif">
          ${isOptedOut ? 'SKIP' : 'PASS'}
        </text>
        <rect x="70" y="36" width="8" height="10" fill="${color}" />
        <rect x="82" y="42" width="10" height="6" fill="${color}" />
        <rect x="36" y="70" width="10" height="8" fill="${color}" />
        <rect x="50" y="74" width="8" height="6" fill="${color}" />
        <rect x="62" y="68" width="6" height="12" fill="${color}" />
        <rect x="72" y="72" width="10" height="8" fill="${color}" />
      </svg>
    `;
  },

  buildMealCardsHtml(meals, studentOptOuts) {
    if (!meals.length) {
      return `<div class="card" style="grid-column: 1 / -1; text-align: center; color: var(--text-muted);">No meals match the selected filter.</div>`;
    }

    return meals.map(meal => {
      const isOptedOut = studentOptOuts.some(
        o => o.day.toLowerCase() === meal.day.toLowerCase() && o.shift.toLowerCase() === meal.shift.toLowerCase()
      );
      const cutoff = meal.cutoffStatus || { allowed: true, hoursRemaining: 8 };
      const isCutoffPassed = !cutoff.allowed;

      const tagsHtml = (meal.dietaryTags || []).map(tag => {
        let cls = 'dietary-tag';
        if (tag.toLowerCase().includes('veg') && !tag.toLowerCase().includes('non')) cls += ' veg';
        else if (tag.toLowerCase().includes('non-veg')) cls += ' non-veg';
        return `<span class="${cls}">${tag}</span>`;
      }).join('') + `<span class="dietary-tag calories">${meal.calories} kcal</span>`;

      const itemsHtml = (meal.items || []).map(i => `<li>${this.escapeHtml(i)}</li>`).join('');
      const imgSrc = meal.image || (meal.shift === 'snack' ? 'images/snacks.jpg' : `images/${meal.shift}.jpg`);

      const cutoffNoticeHtml = isCutoffPassed
        ? `<div class="cutoff-notice locked"><span>🔒 Cutoff Locked</span><span>6h prior to ${meal.timing.split(' - ')[0]}</span></div>`
        : `<div class="cutoff-notice open"><span>⏱️ Opt-Out Open</span><span>${cutoff.hoursRemaining ? `${cutoff.hoursRemaining}h left` : 'Active'}</span></div>`;

      const safeDish = String(meal.mainDish).replace(/'/g, "\\'");
      const actionBtnHtml = isOptedOut
        ? `<button class="btn-opt-toggle btn-cancel-skip" ${isCutoffPassed ? 'disabled title="Cannot cancel past cutoff"' : ''} onclick="studentView.handleCancelOptOut('${meal.day}', '${meal.shift}')">🔄 Cancel Skip</button>`
        : `<button class="btn-opt-toggle btn-skip" ${isCutoffPassed ? 'disabled title="Cutoff deadline passed"' : ''} onclick="studentView.openOptOutModal('${meal.day}', '${meal.shift}', '${safeDish}')">🚫 Skip (+₹30)</button>`;

      return `
        <article class="meal-card ${isOptedOut ? 'opted-out' : ''}">
          <div class="meal-card-media">
            <img src="${imgSrc.replace(/^\//, '')}" alt="${this.escapeHtml(meal.mainDish)}">
            <div class="meal-media-overlay">
              <span class="shift-badge shift-${meal.shift}">${meal.shiftName}</span>
              <span class="meal-timing-chip">🕒 ${meal.timing}</span>
            </div>
          </div>

          <div class="meal-card-body">
            <div class="dish-heading">${this.escapeHtml(meal.mainDish)}</div>
            <div class="dish-desc">${this.escapeHtml(meal.description)}</div>
            <div class="dietary-tags-row">${tagsHtml}</div>
            <div class="items-list">
              <strong style="font-size: 0.72rem; text-transform: uppercase; color: var(--text-light);">Includes:</strong>
              <ul>${itemsHtml}</ul>
            </div>
            ${cutoffNoticeHtml}
          </div>

          <div class="meal-card-footer">
            <span style="font-size: 0.78rem; font-weight: 700; color: ${isOptedOut ? 'var(--danger)' : 'var(--success-dark)'};">
              ${isOptedOut ? '❌ Skipped (+₹30)' : '✅ Attending'}
            </span>
            ${actionBtnHtml}
          </div>
        </article>
      `;
    }).join('');
  },

  async renderWeeklyMenu(student) {
    const dayPillsContainer = document.getElementById('menu-day-pills');
    const mealsGridContainer = document.getElementById('meals-grid-container');
    if (!dayPillsContainer || !mealsGridContainer) return;

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const activeDay = this.currentDayFilter || app.simState.simulatedDay;

    dayPillsContainer.innerHTML = days.map(d => {
      const isSimDay = d.toLowerCase() === app.simState.simulatedDay.toLowerCase();
      const isActive = d.toLowerCase() === activeDay.toLowerCase();
      return `
        <button class="day-pill ${isActive ? 'active' : ''} ${isSimDay ? 'today' : ''}" onclick="studentView.selectDay('${d}')">
          ${d} ${isSimDay ? '(Today)' : ''}
        </button>
      `;
    }).join('');

    const [menuRes, optOutsRes] = await Promise.all([
      api.getWeeklyMenu(),
      api.getOptOuts({ studentId: student.id })
    ]);

    const allMeals = menuRes.data || [];
    const studentOptOuts = optOutsRes.data || [];

    const filteredMeals = allMeals.filter(m => {
      if (m.day.toLowerCase() !== activeDay.toLowerCase()) return false;
      if (this.shiftFilter !== 'all' && m.shift.toLowerCase() !== this.shiftFilter) return false;
      if (this.searchQuery) {
        const hay = `${m.mainDish} ${m.description} ${(m.items || []).join(' ')}`.toLowerCase();
        if (!hay.includes(this.searchQuery)) return false;
      }
      return true;
    });

    mealsGridContainer.innerHTML = this.buildMealCardsHtml(filteredMeals, studentOptOuts);
  },

  selectDay(day) {
    this.currentDayFilter = day;
    this.renderWeeklyMenu(app.currentStudent);
  },

  openOptOutModal(day, shift, dishName) {
    this.selectedMealForOptOut = { day, shift, dishName };
    const modal = document.getElementById('optout-modal');
    const modalDish = document.getElementById('modal-optout-dish-name');
    const modalMeal = document.getElementById('modal-optout-meal-info');
    if (modal && modalDish) {
      modalDish.textContent = dishName;
      modalMeal.textContent = `${day} • ${shift.toUpperCase()}`;
      modal.classList.add('active');
    }
  },

  closeOptOutModal() {
    this.selectedMealForOptOut = null;
    const modal = document.getElementById('optout-modal');
    if (modal) modal.classList.remove('active');
  },

  async confirmOptOut() {
    if (!this.selectedMealForOptOut) return;
    const { day, shift } = this.selectedMealForOptOut;
    const reasonSelect = document.getElementById('optout-reason-select');
    const reason = reasonSelect ? reasonSelect.value : 'Personal skip';

    const res = await api.submitOptOut({
      studentId: app.currentStudent.id,
      day,
      shift,
      reason
    });

    if (res.success) {
      app.showToast(`🎉 Opted out of ${day} ${shift}! ₹30 credited to your wallet.`, 'success');
      this.closeOptOutModal();
      await app.refreshData();
    } else {
      app.showToast(`⚠️ ${res.error || 'Failed to opt out'}`, 'error');
    }
  },

  async handleCancelOptOut(day, shift) {
    if (!confirm(`Re-enroll in ${day} ${shift}? The ₹30 rebate will be deducted.`)) return;

    const res = await api.cancelOptOut({
      studentId: app.currentStudent.id,
      day,
      shift
    });

    if (res.success) {
      app.showToast(`✅ Re-enrolled in ${day} ${shift}!`, 'success');
      await app.refreshData();
    } else {
      app.showToast(`⚠️ ${res.error || 'Failed to re-enroll'}`, 'error');
    }
  },

  async renderRatings(student = app.currentStudent) {
    const dishSelect = document.getElementById('rating-dish-select');
    const reviewsFeed = document.getElementById('community-reviews-feed');
    const myHistoryEl = document.getElementById('my-feedback-history');
    const myCountEl = document.getElementById('my-feedback-count');

    const [menuRes, ratingsRes, myRatingsRes] = await Promise.all([
      api.getWeeklyMenu(),
      api.getRatings(),
      api.getRatings(student ? student.id : '')
    ]);

    if (dishSelect) {
      const currentVal = dishSelect.value;
      const dishes = Array.from(new Set((menuRes.data || []).map(m => m.mainDish)));
      dishSelect.innerHTML = dishes.map(d => `<option value="${this.escapeHtml(d)}">${this.escapeHtml(d)}</option>`).join('');
      if (currentVal && dishes.includes(currentVal)) {
        dishSelect.value = currentVal;
      } else {
        const target = dishes.find(d => d.includes('Lauki Kofta'));
        if (target) dishSelect.value = target;
      }
    }

    const renderCards = (list, emptyMsg) => {
      if (!list || !list.length) {
        return `<div style="text-align: center; color: var(--text-muted); padding: 1.5rem; font-size: 0.85rem;">${emptyMsg}</div>`;
      }
      return list.map(r => `
        <div style="background: var(--bg-alt); border-radius: var(--radius-md); padding: 0.85rem 1rem; margin-bottom: 0.65rem; border: 1px solid var(--border);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem; gap: 0.5rem;">
            <strong style="font-size: 0.88rem;">${this.escapeHtml(r.dishName)}</strong>
            <span style="color: #f59e0b; font-size: 0.88rem; font-weight: 800; white-space: nowrap;">
              ${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}
            </span>
          </div>
          <div style="font-size: 0.82rem; color: var(--text-muted); line-height: 1.45;">"${this.escapeHtml(r.comment)}"</div>
          ${r.qualityBreakdown ? `
            <div style="display: flex; gap: 0.6rem; flex-wrap: wrap; font-size: 0.72rem; color: var(--text-light); margin-top: 0.35rem;">
              <span>Taste: ${r.qualityBreakdown.taste}/5</span>
              <span>Hygiene: ${r.qualityBreakdown.hygiene}/5</span>
              <span>Temp: ${r.qualityBreakdown.temperature}/5</span>
              <span>Portion: ${r.qualityBreakdown.portion}/5</span>
            </div>
          ` : ''}
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.45rem; font-size: 0.74rem; color: var(--text-light);">
            <span>${this.escapeHtml(r.studentName)} (${r.roll}) • ${r.date || ''}</span>
            <span class="pill pill-neutral">${this.escapeHtml(r.tag)}</span>
          </div>
        </div>
      `).join('');
    };

    if (myHistoryEl) {
      const myList = myRatingsRes.data || [];
      if (myCountEl) myCountEl.textContent = `${myList.length} Reviews`;
      myHistoryEl.innerHTML = renderCards(myList, 'You have not submitted any meal reviews yet. Share your first rating on the left!');
    }

    if (reviewsFeed) {
      reviewsFeed.innerHTML = renderCards((ratingsRes.data || []).slice(0, 8), 'No campus reviews yet.');
    }
  },

  async handleRatingSubmit() {
    const dishSelect = document.getElementById('rating-dish-select');
    const shiftSelect = document.getElementById('rating-shift-select');
    const commentInput = document.getElementById('rating-comment-input');

    const dishName = dishSelect ? dishSelect.value : '';
    const comment = commentInput ? commentInput.value.trim() : '';

    if (!dishName || !comment) {
      app.showToast('Please select a dish and write your review comment.', 'error');
      return;
    }

    const res = await api.submitRating({
      dishName,
      shift: shiftSelect ? shiftSelect.value : 'dinner',
      studentId: app.currentStudent.id,
      stars: this.selectedStars,
      qualityBreakdown: {
        taste: Number(document.getElementById('qb-taste')?.value) || this.selectedStars,
        hygiene: Number(document.getElementById('qb-hygiene')?.value) || this.selectedStars,
        temperature: Number(document.getElementById('qb-temp')?.value) || this.selectedStars,
        portion: Number(document.getElementById('qb-portion')?.value) || this.selectedStars
      },
      tag: this.selectedTag,
      comment
    });

    if (res.success) {
      app.showToast('⭐ Meal review submitted and added to your history!', 'success');
      if (commentInput) commentInput.value = '';
      await this.renderRatings(app.currentStudent);
    } else {
      app.showToast(res.error || 'Failed to submit rating', 'error');
    }
  },

  async renderComplaints(student = app.currentStudent) {
    const listEl = document.getElementById('student-complaints-list');
    const countEl = document.getElementById('student-complaints-count');
    if (!listEl) return;

    const res = await api.getComplaints({ studentId: student.id });
    const list = res.data || [];
    if (countEl) countEl.textContent = `${list.length} Tickets`;

    if (!list.length) {
      listEl.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 2rem;">No complaints submitted by ${this.escapeHtml(student.name)} yet.</div>`;
      return;
    }

    listEl.innerHTML = list.map(c => {
      const statusCls = c.status === 'Resolved' ? 'pill-green' : c.status === 'In Progress' ? 'pill-blue' : c.status === 'Dismissed' ? 'pill-neutral' : 'pill-amber';
      return `
        <div style="border: 1px solid var(--border); background: var(--bg-alt); border-radius: var(--radius-md); padding: 1rem; margin-bottom: 0.75rem;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; margin-bottom: 0.4rem;">
            <div>
              <strong style="font-size: 0.94rem;">${this.escapeHtml(c.subject)}</strong>
              <div style="font-size: 0.75rem; color: var(--text-light);">${c.category} • ${c.shift.toUpperCase()} • Priority: ${c.priority}</div>
            </div>
            <span class="pill ${statusCls}">${c.status}</span>
          </div>
          <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 0.5rem;">${this.escapeHtml(c.description)}</p>
          ${c.adminResolution ? `
            <div style="background: var(--success-light); color: var(--success-dark); padding: 0.6rem 0.75rem; border-radius: var(--radius-sm); font-size: 0.8rem;">
              <strong>Admin Resolution (${this.escapeHtml(c.resolvedBy || 'Mess Admin')}):</strong> ${this.escapeHtml(c.adminResolution)}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  },

  async handleComplaintSubmit() {
    const category = document.getElementById('cmp-category')?.value;
    const priority = document.getElementById('cmp-priority')?.value;
    const shift = document.getElementById('cmp-shift')?.value;
    const subject = document.getElementById('cmp-subject')?.value.trim();
    const description = document.getElementById('cmp-description')?.value.trim();

    if (!subject || subject.length < 4 || !description || description.length < 10) {
      app.showToast('Please enter a subject (4+ chars) and detailed description (10+ chars).', 'error');
      return;
    }

    const res = await api.submitComplaint({
      studentId: app.currentStudent.id,
      category,
      priority,
      shift,
      subject,
      description
    });

    if (res.success) {
      app.showToast('📣 Complaint ticket submitted! Mess Admins have been notified.', 'success');
      document.getElementById('student-complaint-form')?.reset();
      await this.renderComplaints(app.currentStudent);
    } else {
      app.showToast(res.error || 'Failed to submit complaint', 'error');
    }
  },

  async renderPassAndWalletPage(student) {
    await this.renderMealPass(student, 'student-pass-full');
    this.renderWallet(student, 'student-wallet-full');

    const histEl = document.getElementById('student-optouts-history');
    if (!histEl) return;

    const res = await api.getOptOuts({ studentId: student.id });
    const list = res.data || [];

    if (!list.length) {
      histEl.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 1.5rem;">No active meal opt-outs recorded for this week.</div>`;
      return;
    }

    histEl.innerHTML = list.map(o => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.7rem 0; border-bottom: 1px solid var(--border); gap: 0.5rem;">
        <div>
          <strong style="font-size: 0.88rem;">${o.day} • ${o.shift.toUpperCase()}</strong>
          <div style="font-size: 0.78rem; color: var(--text-muted);">${this.escapeHtml(o.reason)}</div>
        </div>
        <span class="pill pill-green">+₹${o.rebateCredited || 30} Rebate</span>
      </div>
    `).join('');
  },

  async renderPoll(student) {
    const pollContainer = document.getElementById('sunday-poll-container');
    if (!pollContainer) return;

    const res = await api.getPoll();
    const poll = res.data;
    if (!poll) return;

    const hasVoted = poll.votedStudentIds && poll.votedStudentIds.includes(student.id);

    pollContainer.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">🗳️ ${this.escapeHtml(poll.title)}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.2rem;">
              ${this.escapeHtml(poll.description)} • Closes ${poll.closesAt}
            </div>
          </div>
          <span class="pill pill-orange">${poll.totalVotes} Total Votes</span>
        </div>

        <div style="margin: 0.75rem 0;">
          ${poll.options.map(opt => {
            const pct = poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
            return `
              <div class="poll-option-item" onclick="studentView.castVote('${poll.id}', '${opt.id}')">
                <div class="poll-option-header">
                  <span>${opt.image} ${this.escapeHtml(opt.dishName)}</span>
                  <span style="color: var(--primary); font-weight: 800;">${pct}% (${opt.votes} votes)</span>
                </div>
                <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.2rem;">${this.escapeHtml(opt.side)}</div>
                <div class="poll-bar-container">
                  <div class="poll-bar-fill" style="width: ${pct}%;"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div style="font-size: 0.8rem; text-align: center; color: var(--text-muted);">
          ${hasVoted ? "✅ You have already cast your vote for this week's Sunday Feast!" : '💡 Tap an option above to cast your vote.'}
        </div>
      </div>
    `;
  },

  async castVote(pollId, optionId) {
    const res = await api.votePoll(pollId, optionId, app.currentStudent.id);
    if (res.success) {
      app.showToast('🗳️ Vote recorded for Sunday Special Feast!', 'success');
      await this.renderPoll(app.currentStudent);
    } else {
      app.showToast(res.error || 'Failed to submit vote', 'error');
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
