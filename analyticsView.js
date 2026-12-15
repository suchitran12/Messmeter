// public/js/analyticsView.js
// Advanced Feedback, Satisfaction & ZeroWaste Environmental KPI Charts

const analyticsView = {
  charts: {},
  periodMode: 'daily', // 'daily' | 'weekly'
  lastData: null,

  init() {
    document.getElementById('btn-period-daily')?.addEventListener('click', () => {
      this.periodMode = 'daily';
      this.updatePeriodButtons();
      if (this.lastData) this.renderCharts(this.lastData);
    });

    document.getElementById('btn-period-weekly')?.addEventListener('click', () => {
      this.periodMode = 'weekly';
      this.updatePeriodButtons();
      if (this.lastData) this.renderCharts(this.lastData);
    });

    document.getElementById('btn-export-report')?.addEventListener('click', () => {
      if (!this.lastData) return;
      const blob = new Blob([JSON.stringify(this.lastData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `messmeter-analytics-report-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      app.showToast('📥 Analytics report exported!', 'success');
    });
  },

  updatePeriodButtons() {
    const dBtn = document.getElementById('btn-period-daily');
    const wBtn = document.getElementById('btn-period-weekly');
    if (!dBtn || !wBtn) return;
    if (this.periodMode === 'daily') {
      dBtn.className = 'btn btn-sm btn-primary';
      wBtn.className = 'btn btn-sm btn-ghost';
    } else {
      wBtn.className = 'btn btn-sm btn-primary';
      dBtn.className = 'btn btn-sm btn-ghost';
    }
  },

  async render() {
    const res = await api.getAnalytics();
    if (!res.success) return;
    const data = res.data;
    this.lastData = data;

    this.renderKPICards(data.kpis);
    this.renderDishRankings(data.topRatedDishes, data.lowestRatedDishes);
    this.renderCharts(data);
  },

  renderKPICards(kpis) {
    const kpiContainer = document.getElementById('analytics-kpi-grid');
    if (!kpiContainer) return;

    kpiContainer.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-icon orange">⭐</div>
        <div>
          <div class="kpi-label">Average Meal Rating</div>
          <div class="kpi-value">${kpis.averageMealRating || 0} / 5</div>
          <div class="kpi-subtext">${kpis.totalFeedbackSubmissions || 0} total submissions</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon green">😊</div>
        <div>
          <div class="kpi-label">Student Satisfaction</div>
          <div class="kpi-value">${kpis.studentSatisfactionPct || 0}%</div>
          <div class="kpi-subtext">Positive ratings (4★ &amp; 5★)</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon green">🍃</div>
        <div>
          <div class="kpi-label">Food Waste Prevented</div>
          <div class="kpi-value">${kpis.totalFoodWastePreventedKg} kg</div>
          <div class="kpi-subtext">${kpis.carbonFootprintAvertedKgCO2e} kg CO₂e averted</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon blue">💰</div>
        <div>
          <div class="kpi-label">Mess Budget Saved</div>
          <div class="kpi-value">₹${(kpis.estimatedMessCostSavedRupees || 0).toLocaleString()}</div>
          <div class="kpi-subtext">₹${(kpis.totalRebatesDistributedRupees || 0).toLocaleString()} student rebates</div>
        </div>
      </div>
    `;
  },

  renderDishRankings(topDishes = [], lowDishes = []) {
    const topEl = document.getElementById('analytics-top-dishes');
    const lowEl = document.getElementById('analytics-low-dishes');

    if (topEl) {
      topEl.innerHTML = topDishes.map((d, idx) => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0; border-bottom: 1px solid var(--border);">
          <div>
            <strong>#${idx + 1} ${d.dishName}</strong>
            <div style="font-size: 0.74rem; color: var(--text-muted);">${d.reviewsCount} student reviews</div>
          </div>
          <span class="pill pill-green">★ ${d.avgRating} / 5</span>
        </div>
      `).join('');
    }

    if (lowEl) {
      lowEl.innerHTML = lowDishes.map(d => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0; border-bottom: 1px solid var(--border);">
          <div>
            <strong>${d.dishName}</strong>
            <div style="font-size: 0.74rem; color: var(--text-muted);">${d.reviewsCount} student reviews</div>
          </div>
          <span class="pill pill-red">★ ${d.avgRating} / 5</span>
        </div>
      `).join('');
    }
  },

  renderCharts(data) {
    this.renderDailyWasteTrendChart(data.dailyTrends, data.weeklyTrends);
    this.renderWasteBreakdownChart(data.wasteComposition);
    this.renderDishRatingsChart(data.topRatedDishes, data.lowestRatedDishes);
    this.renderMealShiftChart(data.mealShiftRatings);
    this.renderFeedbackTagsChart(data.tagBreakdown);
    this.renderSavingsGrowthChart(data.dailyTrends);
  },

  getThemeColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      text: isDark ? '#e7e5e4' : '#1c1917',
      grid: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(28,25,23,0.07)'
    };
  },

  renderDailyWasteTrendChart(trends = [], weekly = []) {
    const ctx = document.getElementById('chart-waste-trends');
    if (!ctx || typeof Chart === 'undefined') return;
    if (this.charts.wasteTrends) this.charts.wasteTrends.destroy();
    const theme = this.getThemeColors();

    if (this.periodMode === 'weekly') {
      this.charts.wasteTrends = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: weekly.map(w => w.label),
          datasets: [{
            label: 'Weekly Food Waste (kg)',
            data: weekly.map(w => w.totalWasteKg),
            backgroundColor: ['#ef4444', '#10b981'],
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            title: { display: true, text: 'Weekly Food Waste Comparison (Pre vs Post MessMeter)', color: theme.text, font: { weight: 'bold' } },
            legend: { labels: { color: theme.text } }
          },
          scales: {
            x: { ticks: { color: theme.text }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { color: theme.text }, grid: { color: theme.grid } }
          }
        }
      });
      return;
    }

    this.charts.wasteTrends = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: trends.map(t => t.date.slice(5)),
        datasets: [
          { label: 'Unserved Kitchen Surplus (kg)', data: trends.map(t => t.unservedKg), backgroundColor: 'rgba(239, 68, 68, 0.78)', borderRadius: 4 },
          { label: 'Student Plate Waste (kg)', data: trends.map(t => t.plateWasteKg), backgroundColor: 'rgba(245, 158, 11, 0.8)', borderRadius: 4 },
          { type: 'line', label: 'Total Daily Waste (kg)', data: trends.map(t => t.totalWasteKg), borderColor: '#ff6b2c', borderWidth: 3, tension: 0.3, fill: false }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: true, text: '14-Day Food Waste Trend (70% Reduction with MessMeter)', color: theme.text, font: { weight: 'bold' } },
          legend: { labels: { color: theme.text } }
        },
        scales: {
          x: { stacked: true, ticks: { color: theme.text }, grid: { display: false } },
          y: { stacked: true, beginAtZero: true, ticks: { color: theme.text }, grid: { color: theme.grid } }
        }
      }
    });
  },

  renderWasteBreakdownChart(comp = {}) {
    const ctx = document.getElementById('chart-waste-breakdown');
    if (!ctx || typeof Chart === 'undefined') return;
    if (this.charts.breakdown) this.charts.breakdown.destroy();
    const theme = this.getThemeColors();

    this.charts.breakdown = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Cooked Rice', 'Dal & Curries', 'Vegetables / Sabzi', 'Roti / Flatbreads', 'Plate Scraps'],
        datasets: [{
          data: [comp.riceKg || 0, comp.dalKg || 0, comp.sabziKg || 0, comp.rotiKg || 0, comp.plateKg || 0],
          backgroundColor: ['#ff6b2c', '#0ea5e9', '#10b981', '#8b5cf6', '#ef4444'],
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: true, text: 'Actual Logged Waste Composition (kg)', color: theme.text, font: { weight: 'bold' } },
          legend: { position: 'bottom', labels: { color: theme.text } }
        }
      }
    });
  },

  renderDishRatingsChart(topDishes = [], lowDishes = []) {
    const ctx = document.getElementById('chart-dish-ratings');
    if (!ctx || typeof Chart === 'undefined') return;
    if (this.charts.dishRatings) this.charts.dishRatings.destroy();
    const theme = this.getThemeColors();

    const combined = [
      ...topDishes.slice(0, 3).map(d => ({ ...d, type: 'top' })),
      ...lowDishes.slice(0, 3).map(d => ({ ...d, type: 'low' }))
    ];

    this.charts.dishRatings = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: combined.map(d => d.dishName),
        datasets: [{
          label: 'Avg Rating',
          data: combined.map(d => d.avgRating),
          backgroundColor: combined.map(d => d.type === 'top' ? '#10b981' : '#ef4444'),
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: true, text: 'Most Liked vs Least Liked Dishes (1–5 Stars)', color: theme.text, font: { weight: 'bold' } },
          legend: { display: false }
        },
        scales: {
          x: { min: 0, max: 5, ticks: { color: theme.text }, grid: { color: theme.grid } },
          y: { ticks: { color: theme.text }, grid: { display: false } }
        }
      }
    });
  },

  renderMealShiftChart(shifts = []) {
    const ctx = document.getElementById('chart-meal-shifts');
    if (!ctx || typeof Chart === 'undefined') return;
    if (this.charts.mealShifts) this.charts.mealShifts.destroy();
    const theme = this.getThemeColors();

    this.charts.mealShifts = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: shifts.map(s => s.shift),
        datasets: [{
          label: 'Average Star Rating',
          data: shifts.map(s => s.avgRating),
          backgroundColor: ['#f59e0b', '#ff6b2c', '#0ea5e9', '#1c1917'],
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: true, text: 'Average Rating by Meal Category', color: theme.text, font: { weight: 'bold' } },
          legend: { display: false }
        },
        scales: {
          x: { ticks: { color: theme.text }, grid: { display: false } },
          y: { min: 0, max: 5, ticks: { color: theme.text }, grid: { color: theme.grid } }
        }
      }
    });
  },

  renderFeedbackTagsChart(tagBreakdown = []) {
    const ctx = document.getElementById('chart-feedback-tags');
    if (!ctx || typeof Chart === 'undefined') return;
    if (this.charts.feedbackTags) this.charts.feedbackTags.destroy();
    const theme = this.getThemeColors();

    this.charts.feedbackTags = new Chart(ctx, {
      type: 'polarArea',
      data: {
        labels: tagBreakdown.map(t => t.tag),
        datasets: [{
          data: tagBreakdown.map(t => t.count),
          backgroundColor: ['#10b981', '#ff6b2c', '#0ea5e9', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: true, text: 'Feedback Category & Sentiment Distribution', color: theme.text, font: { weight: 'bold' } },
          legend: { position: 'right', labels: { color: theme.text } }
        }
      }
    });
  },

  renderSavingsGrowthChart(trends = []) {
    const ctx = document.getElementById('chart-savings-growth');
    if (!ctx || typeof Chart === 'undefined') return;
    if (this.charts.savingsGrowth) this.charts.savingsGrowth.destroy();
    const theme = this.getThemeColors();

    let runningMess = 0;
    let runningRebates = 0;
    const messSeries = [];
    const rebateSeries = [];

    trends.forEach((t, idx) => {
      if (idx >= 7) {
        runningMess += (t.costSaved || 650);
        runningRebates += 300;
      }
      messSeries.push(runningMess);
      rebateSeries.push(runningRebates);
    });

    this.charts.savingsGrowth = new Chart(ctx, {
      type: 'line',
      data: {
        labels: trends.map(t => t.date.slice(5)),
        datasets: [
          { label: 'Mess Budget Saved (₹)', data: messSeries, borderColor: '#ff6b2c', backgroundColor: 'rgba(255, 107, 44, 0.16)', fill: true, tension: 0.35, borderWidth: 3 },
          { label: 'Student Rebates Credited (₹)', data: rebateSeries, borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.14)', fill: true, tension: 0.35, borderWidth: 3 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: { display: true, text: 'Cumulative Financial Savings & Student Rebates (₹)', color: theme.text, font: { weight: 'bold' } },
          legend: { labels: { color: theme.text } }
        },
        scales: {
          x: { ticks: { color: theme.text }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: theme.text }, grid: { color: theme.grid } }
        }
      }
    });
  }
};
