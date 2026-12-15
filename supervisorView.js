// public/js/supervisorView.js
// Mess Operations, Scaling Calculator, Turnstile Scanner, NGO Beacon, & Food Waste Management

const supervisorView = {
  selectedDay: null,
  selectedShift: 'dinner',

  init() {
    this.setupEventListeners();
  },

  setupEventListeners() {
    const daySelect = document.getElementById('sup-day-select');
    const shiftSelect = document.getElementById('sup-shift-select');

    if (daySelect) {
      daySelect.addEventListener('change', (e) => {
        this.selectedDay = e.target.value;
        this.renderHeadcountAndScaling();
      });
    }

    if (shiftSelect) {
      shiftSelect.addEventListener('change', (e) => {
        this.selectedShift = e.target.value;
        this.renderHeadcountAndScaling();
      });
    }

    const wasteForm = document.getElementById('food-waste-log-form');
    if (wasteForm) {
      wasteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleWasteLogSubmit();
      });
      wasteForm.querySelectorAll('input[type="number"]').forEach(input => {
        input.addEventListener('input', () => this.updateWastePreview());
      });
    }

    const scannerForm = document.getElementById('turnstile-scanner-form');
    if (scannerForm) {
      scannerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleScanStudent();
      });
    }
  },

  async render(panel = 'admin-operations') {
    const daySelect = document.getElementById('sup-day-select');
    const shiftSelect = document.getElementById('sup-shift-select');

    if (daySelect && !this.selectedDay) {
      this.selectedDay = app.simState.simulatedDay;
      daySelect.value = this.selectedDay;
    }
    if (shiftSelect && !this.selectedShift) {
      this.selectedShift = 'dinner';
      shiftSelect.value = this.selectedShift;
    }

    if (panel === 'admin-waste') {
      await Promise.all([
        this.renderWasteStatsAndInsights(),
        this.renderWasteLogs()
      ]);
      this.updateWastePreview();
    } else {
      await Promise.all([
        this.renderHeadcountAndScaling(),
        this.renderNGOBeacons(),
        this.populateScannerDropdown()
      ]);
    }
  },

  async renderHeadcountAndScaling() {
    const day = this.selectedDay || app.simState.simulatedDay;
    const shift = this.selectedShift || 'dinner';

    const res = await api.getHeadcount(day, shift);
    if (!res.success) return;

    const data = res.data;

    const headcountContainer = document.getElementById('headcount-summary-container');
    if (headcountContainer) {
      headcountContainer.innerHTML = `
        <div class="kpi-grid" style="margin-bottom: 1rem;">
          <div class="kpi-card">
            <div class="kpi-icon blue">🏠</div>
            <div>
              <div class="kpi-label">Hostel Capacity</div>
              <div class="kpi-value">${data.totalEnrolled}</div>
              <div class="kpi-subtext">Enrolled students</div>
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-icon red">🚫</div>
            <div>
              <div class="kpi-label">Advance Opt-Outs</div>
              <div class="kpi-value">-${data.optedOutCount}</div>
              <div class="kpi-subtext">&gt;6h prior notice</div>
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-icon green">🍽️</div>
            <div>
              <div class="kpi-label">Predicted Diners</div>
              <div class="kpi-value">${data.predictedHeadcount}</div>
              <div class="kpi-subtext">${data.attendancePercentage}% attendance</div>
            </div>
          </div>
          <div class="kpi-card">
            <div class="kpi-icon orange">⚖️</div>
            <div>
              <div class="kpi-label">Ingredients Saved</div>
              <div class="kpi-value">${data.summary.totalIngredientsSavedKg} kg</div>
              <div class="kpi-subtext">₹${data.summary.estimatedCostSavingsRupees} saved</div>
            </div>
          </div>
        </div>

        <div style="background: var(--bg-alt); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 1rem;">
          <div style="display: flex; justify-content: space-between; font-size: 0.85rem; font-weight: 700; margin-bottom: 0.45rem; flex-wrap: wrap; gap: 0.5rem;">
            <span>Production Target: <strong>${data.meal ? data.meal.mainDish : 'Scheduled Meal'}</strong></span>
            <span style="color: var(--primary);">${data.predictedHeadcount} / ${data.totalEnrolled} Diners (${data.attendancePercentage}%)</span>
          </div>
          <div style="height: 12px; background: var(--danger-light); border-radius: 6px; overflow: hidden;">
            <div style="width: ${data.attendancePercentage}%; height: 100%; background: linear-gradient(90deg, var(--primary), #10b981); transition: width 0.4s ease;"></div>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.76rem; color: var(--text-muted); margin-top: 0.4rem;">
            <span>🟢 Cook for ${data.predictedHeadcount} diners (+5% buffer)</span>
            <span>🔴 ${data.optedOutCount} portions eliminated (${data.summary.estimatedWastePreventedKg} kg waste avoided)</span>
          </div>
        </div>
      `;
    }

    const tableContainer = document.getElementById('scaling-table-body');
    if (tableContainer) {
      const ing = data.ingredients;
      tableContainer.innerHTML = `
        <tr>
          <td><strong>🌾 Raw Basmati Rice</strong><br><small style="color: var(--text-muted);">80g / student</small></td>
          <td>${ing.rice.standardKg} ${ing.rice.unit}</td>
          <td style="font-weight: 800; color: var(--primary);">${ing.rice.optimizedKg} ${ing.rice.unit}</td>
          <td><span class="pill pill-green">-${ing.rice.savedKg} ${ing.rice.unit}</span></td>
          <td>₹${Math.round(ing.rice.savedKg * 70)}</td>
        </tr>
        <tr>
          <td><strong>🥣 Dal / Lentils</strong><br><small style="color: var(--text-muted);">40g / student</small></td>
          <td>${ing.dal.standardKg} ${ing.dal.unit}</td>
          <td style="font-weight: 800; color: var(--primary);">${ing.dal.optimizedKg} ${ing.dal.unit}</td>
          <td><span class="pill pill-green">-${ing.dal.savedKg} ${ing.dal.unit}</span></td>
          <td>₹${Math.round(ing.dal.savedKg * 110)}</td>
        </tr>
        <tr>
          <td><strong>🥦 Fresh Vegetables</strong><br><small style="color: var(--text-muted);">120g / student</small></td>
          <td>${ing.vegetables.standardKg} ${ing.vegetables.unit}</td>
          <td style="font-weight: 800; color: var(--primary);">${ing.vegetables.optimizedKg} ${ing.vegetables.unit}</td>
          <td><span class="pill pill-green">-${ing.vegetables.savedKg} ${ing.vegetables.unit}</span></td>
          <td>₹${Math.round(ing.vegetables.savedKg * 50)}</td>
        </tr>
        <tr>
          <td><strong>🫓 Whole Wheat Atta</strong><br><small style="color: var(--text-muted);">70g / student</small></td>
          <td>${ing.attaFlour.standardKg} ${ing.attaFlour.unit}</td>
          <td style="font-weight: 800; color: var(--primary);">${ing.attaFlour.optimizedKg} ${ing.attaFlour.unit}</td>
          <td><span class="pill pill-green">-${ing.attaFlour.savedKg} ${ing.attaFlour.unit}</span></td>
          <td>₹${Math.round(ing.attaFlour.savedKg * 42)}</td>
        </tr>
        <tr>
          <td><strong>🌻 Cooking Oil</strong><br><small style="color: var(--text-muted);">15ml / student</small></td>
          <td>${ing.cookingOil.standardKg} ${ing.cookingOil.unit}</td>
          <td style="font-weight: 800; color: var(--primary);">${ing.cookingOil.optimizedKg} ${ing.cookingOil.unit}</td>
          <td><span class="pill pill-green">-${ing.cookingOil.savedKg} ${ing.cookingOil.unit}</span></td>
          <td>₹${Math.round(ing.cookingOil.savedKg * 140)}</td>
        </tr>
        <tr>
          <td><strong>🌶️ Spices &amp; Seasonings</strong><br><small style="color: var(--text-muted);">10g / student</small></td>
          <td>${ing.spices.standardKg} ${ing.spices.unit}</td>
          <td style="font-weight: 800; color: var(--primary);">${ing.spices.optimizedKg} ${ing.spices.unit}</td>
          <td><span class="pill pill-green">-${ing.spices.savedKg} ${ing.spices.unit}</span></td>
          <td>₹${Math.round(ing.spices.savedKg * 220)}</td>
        </tr>
      `;
    }

    const optOutListEl = document.getElementById('optout-roster-list');
    if (optOutListEl) {
      if (!data.optOuts.length) {
        optOutListEl.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 1.5rem; font-size: 0.85rem;">No students have opted out of this meal yet.</div>`;
      } else {
        optOutListEl.innerHTML = data.optOuts.map(o => `
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.6rem 0.4rem; border-bottom: 1px solid var(--border); font-size: 0.85rem;">
            <div>
              <strong>${o.studentName}</strong> <span style="color: var(--text-muted); font-size: 0.8rem;">(${o.roll})</span>
              <div style="font-size: 0.74rem; color: var(--text-muted);">${o.reason}</div>
            </div>
            <span class="pill pill-red">Skipped (+₹30)</span>
          </div>
        `).join('');
      }
    }
  },

  async renderWasteStatsAndInsights() {
    const [analyticsRes, insightsRes] = await Promise.all([
      api.getAnalytics(),
      api.getWasteInsights()
    ]);

    const kpis = analyticsRes.data?.kpis || {};
    const insights = insightsRes.data || { frequentlyWastedItems: [], suggestions: [] };

    const kpiEl = document.getElementById('waste-stats-kpis');
    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-icon red">🗑️</div>
          <div>
            <div class="kpi-label">Total Logged Waste</div>
            <div class="kpi-value">${kpis.totalWasteLoggedKg || 0} kg</div>
            <div class="kpi-subtext">14-day cumulative record</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon green">🌱</div>
          <div>
            <div class="kpi-label">Waste Prevented</div>
            <div class="kpi-value">${kpis.totalFoodWastePreventedKg || 0} kg</div>
            <div class="kpi-subtext">70% drop post-MessMeter</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon amber">💸</div>
          <div>
            <div class="kpi-label">Cost Lost to Waste</div>
            <div class="kpi-value">₹${(kpis.totalCostLostRupees || 0).toLocaleString()}</div>
            <div class="kpi-subtext">Logged kitchen + plate loss</div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon orange">🥗</div>
          <div>
            <div class="kpi-label">Meals Rescued (NGO)</div>
            <div class="kpi-value">${(kpis.totalMealsRescued || 0).toLocaleString()}</div>
            <div class="kpi-subtext">Surplus diverted &gt;15 kg</div>
          </div>
        </div>
      `;
    }

    const freqEl = document.getElementById('frequently-wasted-list');
    if (freqEl) {
      freqEl.innerHTML = (insights.frequentlyWastedItems || []).map(item => `
        <div style="margin-bottom: 0.75rem;">
          <div style="display: flex; justify-content: space-between; font-size: 0.84rem; font-weight: 700; margin-bottom: 0.25rem;">
            <span>${item.name}</span>
            <span>${item.kg} kg (${item.pct}%)</span>
          </div>
          <div class="poll-bar-container" style="margin-top: 0;">
            <div class="poll-bar-fill" style="width: ${item.pct}%; background: ${item.color};"></div>
          </div>
        </div>
      `).join('');
    }

    const sugEl = document.getElementById('waste-suggestions-list');
    if (sugEl) {
      sugEl.innerHTML = (insights.suggestions || []).map(s => {
        const cls = s.priority === 'High' ? 'pill-red' : s.priority === 'Medium' ? 'pill-amber' : 'pill-green';
        return `
          <div style="border: 1px solid var(--border); background: var(--bg-alt); border-radius: var(--radius-md); padding: 0.8rem; margin-bottom: 0.65rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
              <strong style="font-size: 0.86rem;">${s.title}</strong>
              <span class="pill ${cls}">${s.priority}</span>
            </div>
            <div style="font-size: 0.76rem; font-weight: 700; color: var(--success-dark); margin-bottom: 0.2rem;">Impact: ${s.impact}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted);">${s.detail}</div>
          </div>
        `;
      }).join('');
    }
  },

  updateWastePreview() {
    const form = document.getElementById('food-waste-log-form');
    if (!form) return;

    const rice = Number(form.riceKg.value) || 0;
    const dal = Number(form.dalKg.value) || 0;
    const sabzi = Number(form.sabziKg.value) || 0;
    const roti = Number(form.rotiKg.value) || 0;
    const plate = Number(form.plateWasteKg.value) || 0;

    const unservedSurplus = +(rice + dal + sabzi + roti).toFixed(1);
    const totalWaste = +(unservedSurplus + plate).toFixed(1);
    const financialLoss = Math.round(totalWaste * 65);

    const previewEl = document.getElementById('waste-preview-badge');
    const beaconAlertEl = document.getElementById('waste-beacon-threshold-alert');

    if (previewEl) {
      previewEl.innerHTML = `Total Waste: <strong>${totalWaste} kg</strong> (Surplus: ${unservedSurplus} kg, Plate: ${plate} kg) • Financial Loss: <strong>₹${financialLoss}</strong>`;
    }

    if (beaconAlertEl) {
      if (unservedSurplus > 15) {
        beaconAlertEl.style.display = 'block';
        beaconAlertEl.innerHTML = `🚨 <strong>Surplus (${unservedSurplus} kg) exceeds 15 kg threshold!</strong> Submitting will auto-dispatch an NGO Food Rescue Beacon.`;
      } else {
        beaconAlertEl.style.display = 'none';
      }
    }
  },

  async handleWasteLogSubmit() {
    const form = document.getElementById('food-waste-log-form');
    if (!form) return;

    const payload = {
      date: form.date.value || new Date().toISOString().split('T')[0],
      shift: form.shift.value,
      shiftName: form.shift.options[form.shift.selectedIndex].text,
      riceKg: form.riceKg.value,
      dalKg: form.dalKg.value,
      sabziKg: form.sabziKg.value,
      rotiKg: form.rotiKg.value,
      plateWasteKg: form.plateWasteKg.value,
      supervisor: form.supervisor.value || 'Rajesh K. (Chief Mess Officer)',
      notes: form.notes.value
    };

    const res = await api.submitWasteLog(payload);
    if (res.success) {
      app.showToast('✅ Food waste entry logged into MessMeter!', 'success');
      if (res.autoBeacon) {
        app.showToast(`🚨 Auto NGO Rescue Beacon Dispatched to ${res.autoBeacon.ngoName}!`, 'info');
      }
      form.riceKg.value = '0.8';
      form.dalKg.value = '0.5';
      form.sabziKg.value = '0.9';
      form.rotiKg.value = '0.4';
      form.plateWasteKg.value = '0.8';
      form.notes.value = '';
      this.updateWastePreview();
      await Promise.all([
        this.renderWasteLogs(),
        this.renderWasteStatsAndInsights(),
        this.renderNGOBeacons()
      ]);
    } else {
      app.showToast(res.error || 'Failed to log waste', 'error');
    }
  },

  async renderWasteLogs() {
    const tableBody = document.getElementById('waste-logs-table-body');
    if (!tableBody) return;

    const res = await api.getWasteLogs();
    const logs = (res.data || []).slice(0, 12);

    tableBody.innerHTML = logs.map(l => `
      <tr>
        <td><strong>${l.date}</strong></td>
        <td><span class="shift-badge shift-${l.shift}">${l.shiftName || l.shift}</span></td>
        <td><strong>${l.totalWasteKg} kg</strong></td>
        <td>${l.unservedSurplusKg} kg</td>
        <td>${l.plateWasteKg} kg</td>
        <td style="color: var(--danger); font-weight: 700;">₹${l.costLostRupees}</td>
        <td>
          ${l.ngoBeaconTriggered
            ? '<span class="pill pill-red">🚨 Beacon Dispatched</span>'
            : '<span class="pill pill-neutral">Standard</span>'
          }
        </td>
      </tr>
    `).join('');
  },

  async renderNGOBeacons() {
    const beaconContainer = document.getElementById('ngo-beacon-monitor');
    if (!beaconContainer) return;

    const res = await api.getBeaconData();
    const { directory, dispatches } = res.data;
    const recentDispatch = dispatches[0];

    beaconContainer.innerHTML = `
      <div class="beacon-card ${recentDispatch ? 'active-alert' : ''}">
        <div class="beacon-header">
          <div>
            <div style="font-size: 1.02rem; font-weight: 800; color: var(--danger-dark);">
              🚨 Surplus Food NGO Rescue Beacon
            </div>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 0.2rem;">
              Auto-alerts feeding partners when unserved surplus exceeds 15 kg.
            </div>
          </div>
          <span class="beacon-status">${recentDispatch ? recentDispatch.status : 'MONITORING'}</span>
        </div>

        ${recentDispatch ? `
          <div style="background: var(--bg-card); border-radius: var(--radius-md); padding: 0.9rem; border: 1px solid var(--border); margin: 0.85rem 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
              <div>
                <strong style="color: var(--danger-dark); font-size: 0.92rem;">${recentDispatch.ngoName}</strong>
                <div style="font-size: 0.75rem; color: var(--text-muted);">ETA: <strong>${recentDispatch.eta || '25 mins'}</strong></div>
              </div>
              <span style="font-size: 1.05rem; font-weight: 800; color: var(--danger);">${recentDispatch.surplusKg} kg</span>
            </div>
            <div style="font-size: 0.78rem; color: var(--text-muted);">
              Temp: ${recentDispatch.temperatureC}°C (HACCP Compliant) • ${recentDispatch.notes}
            </div>
          </div>
        ` : `<div style="margin: 0.75rem 0; font-size: 0.82rem; color: var(--text-muted);">No active surplus dispatches.</div>`}

        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
          <div style="font-size: 0.75rem; color: var(--text-muted);">
            🤝 Partners: ${directory.map(n => n.name.split(' ')[0]).join(', ')}
          </div>
          <button id="btn-manual-beacon" class="btn btn-danger btn-sm">📢 Trigger Manual Beacon</button>
        </div>
      </div>
    `;

    document.getElementById('btn-manual-beacon')?.addEventListener('click', () => this.triggerManualBeacon());
  },

  async triggerManualBeacon() {
    const surplusKg = prompt('Enter unserved surplus food quantity in kg for NGO pickup:', '18.5');
    if (!surplusKg || Number.isNaN(Number(surplusKg)) || Number(surplusKg) <= 0) return;

    const res = await api.triggerBeacon({
      surplusKg: Number(surplusKg),
      date: app.simState.simulatedDay,
      shift: this.selectedShift,
      dishes: ['Excess Prepared Mess Buffet'],
      notes: 'Manual rescue beacon dispatched by Mess Admin.'
    });

    if (res.success) {
      app.showToast(`🚨 Rescue Beacon dispatched to ${res.data.ngoName}!`, 'success');
      await this.renderNGOBeacons();
    }
  },

  async populateScannerDropdown() {
    const select = document.getElementById('scanner-quick-student');
    if (!select || select.options.length > 1) return;

    const res = await api.getStudents();
    (res.data || []).forEach(stu => {
      const opt = document.createElement('option');
      opt.value = stu.roll;
      opt.textContent = `${stu.roll} - ${stu.name} (${stu.room})`;
      select.appendChild(opt);
    });

    select.addEventListener('change', (e) => {
      const input = document.getElementById('scanner-roll-input');
      if (input && e.target.value) input.value = e.target.value;
    });
  },

  async handleScanStudent() {
    const input = document.getElementById('scanner-roll-input');
    const display = document.getElementById('turnstile-display-area');
    if (!input || !display) return;

    const rollNumber = input.value.trim();
    if (!rollNumber) {
      app.showToast('Please enter or select a student roll number', 'error');
      return;
    }

    const day = this.selectedDay || app.simState.simulatedDay;
    const shift = this.selectedShift || 'dinner';

    const res = await api.verifyPass(rollNumber, day, shift);
    const result = res.data;

    this.playBuzzerSound(result.valid);

    if (result.valid) {
      display.className = 'scanner-display verified';
      display.innerHTML = `
        <div style="font-size: 2rem;">🟢</div>
        <div style="font-size: 1.15rem; font-weight: 800; color: #10b981;">ENTRY AUTHORIZED</div>
        <div style="font-size: 0.96rem; font-weight: 700; color: #ffffff; margin-top: 0.2rem;">${result.student.name} (${result.student.roll})</div>
        <div style="font-size: 0.78rem; color: #a8a29e;">Room ${result.student.room} • ${day} ${shift.toUpperCase()}</div>
      `;
    } else {
      display.className = 'scanner-display denied';
      display.innerHTML = `
        <div style="font-size: 2rem;">🔴</div>
        <div style="font-size: 1.15rem; font-weight: 800; color: #ef4444;">ENTRY DENIED</div>
        <div style="font-size: 0.96rem; font-weight: 700; color: #ffffff; margin-top: 0.2rem;">${result.student ? `${result.student.name} (${result.student.roll})` : rollNumber}</div>
        <div style="font-size: 0.82rem; color: #fca5a5; margin-top: 0.35rem;">⚠️ ${result.message}</div>
      `;
    }
  },

  playBuzzerSound(isSuccess) {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (isSuccess) {
        osc.frequency.setValueAtTime(880, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1320, audioCtx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.25);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.4);
      }
    } catch (e) {
      // Ignore if AudioContext blocked
    }
  }
};
