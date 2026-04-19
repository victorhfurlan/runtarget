/* ═══════════════════════════════════════════════════════════════
   RunTarget — Main Application Logic
   ═══════════════════════════════════════════════════════════════ */

let dashboardData = null;

// ─── Initialization ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadDashboard();
});

// ─── Load Dashboard ─────────────────────────────────────────────
async function loadDashboard() {
  showLoading(true);

  try {
    const response = await fetch('/api/dashboard');
    if (!response.ok) throw new Error('Falha na API');

    dashboardData = await response.json();
    renderDashboard(dashboardData);
  } catch (error) {
    console.error('Erro ao carregar dashboard:', error);
    showError('Não foi possível conectar ao Strava. Verifique suas credenciais.');
  } finally {
    showLoading(false);
  }
}

// ─── Render Dashboard ───────────────────────────────────────────
function renderDashboard(data) {
  renderAthleteInfo(data.athlete);
  renderMetrics(data.summary);
  renderCharts(data.weeklyData, data.summary);
  renderHighlights(data.highlights);
  renderRecentRuns(data.recentRuns);
  renderHRCard(data.weeklyData, data.summary);
}

// ─── Athlete Info ───────────────────────────────────────────────
function renderAthleteInfo(athlete) {
  const name = `${athlete.firstname} ${athlete.lastname}`;
  const avatar = athlete.profile || '';

  // Header
  document.getElementById('user-name').textContent = name;
  setAvatar('user-avatar', avatar);

  // Chart sections
  document.getElementById('chart-name').textContent = name;
  setAvatar('chart-avatar', avatar);

  document.getElementById('detail-name').textContent = name;
  setAvatar('detail-avatar', avatar);

  // City
  if (athlete.city) {
    document.getElementById('freq-city').textContent = `em ${athlete.city}`;
  }
}

function setAvatar(elementId, url) {
  const el = document.getElementById(elementId);
  if (el && url) {
    el.src = url;
    el.onerror = () => { el.style.display = 'none'; };
  }
}

// ─── Metrics ────────────────────────────────────────────────────
function renderMetrics(summary) {
  // Distance
  const distKm = (summary.totalDistance / 1000).toFixed(2);
  document.getElementById('total-distance').textContent = `${distKm} km`;

  // Time
  document.getElementById('total-time').textContent = formatDuration(summary.totalTime);

  // Pace
  const paceStr = formatPace(summary.avgPace);
  document.getElementById('avg-pace-detail').textContent = paceStr;
  document.getElementById('chart-pace-label').innerHTML =
    `<i class="fas fa-shoe-prints"></i> ${paceStr}`;
  document.getElementById('detail-pace-label').innerHTML =
    `<i class="fas fa-shoe-prints"></i> ${paceStr}`;

  // Heart Rate
  const hr = summary.avgHeartrate || 0;
  document.getElementById('avg-hr-detail').textContent = `${hr} bpm`;

  // Weekly frequency
  document.getElementById('weekly-frequency').textContent = summary.weeklyFrequency;

  // Elevation
  document.getElementById('total-elevation').textContent = `${summary.totalElevation} m`;
  document.getElementById('elev-trend').textContent = `+${summary.totalElevation} m`;

  // Performance trend
  const trend = summary.performanceTrend || 0;
  const trendEl = document.getElementById('pace-trend');
  if (trend > 0) {
    trendEl.textContent = `+${trend}%`;
    trendEl.className = 'metric-trend positive';
  } else if (trend < 0) {
    trendEl.textContent = `${trend}%`;
    trendEl.className = 'metric-trend negative';
  } else {
    trendEl.textContent = '0%';
    trendEl.className = 'metric-trend';
  }
}

// ─── Charts ─────────────────────────────────────────────────────
function renderCharts(weeklyData, summary) {
  if (!weeklyData || weeklyData.length === 0) return;

  const labels = weeklyData.map(w => {
    const d = new Date(w.week);
    return `${d.getDate()} ${getMonthShort(d.getMonth())}`;
  });

  const paceData = weeklyData.map(w => w.avgPace || 0);
  const distData = weeklyData.map(w => +(w.distance / 1000).toFixed(1));
  const hrData = weeklyData.map(w => w.avgHeartrate || 0);

  // Main performance chart
  createPerformanceChart(labels, paceData, distData);

  // Detail chart
  createDetailChart(labels, distData, hrData);

  // Footer stats
  const bestPace = Math.min(...paceData.filter(p => p > 0));
  const totalDist = distData.reduce((s, d) => s + d, 0);
  const avgHR = Math.round(hrData.filter(h => h > 0).reduce((s, h, _, a) => s + h / a.length, 0));
  const totalElev = weeklyData.reduce((s, w) => s + (w.elevation || 0), 0);

  document.getElementById('footer-best-pace').textContent = formatPace(bestPace);
  document.getElementById('footer-total-dist').textContent = `${totalDist.toFixed(1)} km`;
  document.getElementById('footer-avg-hr').textContent = `${avgHR} bpm`;
  document.getElementById('footer-elevation').textContent = `${Math.round(totalElev)} m`;

  // Detail footer
  document.getElementById('detail-footer-pace').textContent = `${formatPace(summary.avgPace)}`;
  document.getElementById('detail-footer-hr').textContent = `${summary.avgHeartrate || '--'} bpm`;
  document.getElementById('detail-footer-zone').textContent = `${Math.round(totalElev)} m`;
  document.getElementById('detail-footer-elev').textContent = `${Math.round(totalElev)} m`;

  // Detail sidebar
  document.getElementById('detail-best-pace').textContent = formatPace(bestPace);
  document.getElementById('detail-avg-hr').textContent = `${avgHR} bpm`;

  const avgSpeed = summary.avgPace > 0 ? (60 / summary.avgPace).toFixed(1) : '--';
  document.getElementById('detail-speed').textContent = `${avgSpeed} km/h`;
}

// ─── Highlights ─────────────────────────────────────────────────
function renderHighlights(highlights) {
  if (highlights.longestRun) {
    const dist = (highlights.longestRun.distance / 1000).toFixed(2);
    const date = formatDateShort(highlights.longestRun.date);
    const day = new Date(highlights.longestRun.date).getDate();
    document.getElementById('highlight-dist-day').textContent = day;
    document.getElementById('highlight-distance').textContent = `${dist} km em ${date}`;
  }

  if (highlights.bestPace) {
    const pace = formatPace(highlights.bestPace.pace);
    const date = formatDateShort(highlights.bestPace.date);
    const day = new Date(highlights.bestPace.date).getDate();
    document.getElementById('highlight-pace-day').textContent = day;
    document.getElementById('highlight-pace').textContent = `${pace} em ${date}`;
  }

  if (highlights.highestElevation) {
    const elev = Math.round(highlights.highestElevation.elevation);
    const date = formatDateShort(highlights.highestElevation.date);
    const day = new Date(highlights.highestElevation.date).getDate();
    document.getElementById('highlight-elev-day').textContent = day;
    document.getElementById('highlight-elevation').textContent = `${elev} m em ${date}`;
  }
}

// ─── Heart Rate Card ────────────────────────────────────────────
function renderHRCard(weeklyData, summary) {
  const hr = summary.avgHeartrate || 0;
  document.getElementById('hr-big-value').innerHTML = `${hr} <span>bpm</span>`;

  // Trend
  if (weeklyData.length >= 2) {
    const last = weeklyData[weeklyData.length - 1]?.avgHeartrate || 0;
    const prev = weeklyData[weeklyData.length - 2]?.avgHeartrate || 0;
    const diff = last - prev;
    const trendEl = document.getElementById('hr-trend-badge');
    trendEl.textContent = diff >= 0 ? `^${diff.toFixed(1)}` : `${diff.toFixed(1)}`;
  }

  // HR Chart
  if (weeklyData.length > 0) {
    const labels = weeklyData.map(w => {
      const d = new Date(w.week);
      return `${d.getDate()}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;
    });
    const hrData = weeklyData.map(w => w.avgHeartrate || 0);
    createHRChart(labels, hrData);
  }

  // Estimate HR zones (simplified)
  const totalMinutes = Math.round(summary.totalTime / 60);
  const z1 = Math.round(totalMinutes * 0.25);
  const z2 = Math.round(totalMinutes * 0.50);
  const z3 = Math.round(totalMinutes * 0.25);

  document.getElementById('zone1-time').textContent = `${z1} min`;
  document.getElementById('zone2-time').textContent = `${z2} min`;
  document.getElementById('zone3-time').textContent = `${z3} min`;
}

// ─── Recent Runs Table ──────────────────────────────────────────
function renderRecentRuns(runs) {
  const tbody = document.getElementById('runs-table-body');
  if (!runs || runs.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="table-loading">Nenhuma corrida encontrada</td></tr>';
    return;
  }

  tbody.innerHTML = runs.map(run => `
    <tr>
      <td>${formatDateShort(run.start_date_local)}</td>
      <td><strong>${escapeHtml(run.name)}</strong></td>
      <td>${(run.distance / 1000).toFixed(2)} km</td>
      <td>${formatDuration(run.moving_time)}</td>
      <td>${formatPace(run.pace)}</td>
      <td>${run.average_heartrate ? run.average_heartrate + ' bpm' : '--'}</td>
      <td>${run.total_elevation_gain ? Math.round(run.total_elevation_gain) + ' m' : '--'}</td>
    </tr>
  `).join('');
}

// ─── UI Helpers ─────────────────────────────────────────────────
function showLoading(show) {
  const el = document.getElementById('loading-screen');
  if (show) {
    el.classList.remove('hidden');
  } else {
    setTimeout(() => el.classList.add('hidden'), 800);
  }
}

function showError(message) {
  const loadingText = document.querySelector('.loading-text');
  const spinner = document.querySelector('.loading-spinner');
  if (loadingText) loadingText.textContent = message;
  if (spinner) spinner.style.borderTopColor = '#ef4444';
}

function updateChart() {
  if (dashboardData) {
    renderCharts(dashboardData.weeklyData, dashboardData.summary);
  }
}

function showFullReport() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Formatting Helpers ─────────────────────────────────────────
function formatDuration(seconds) {
  if (!seconds) return '--:--:--';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function formatPace(pace) {
  if (!pace || pace === 0 || !isFinite(pace)) return '--:--';
  const min = Math.floor(pace);
  const sec = Math.round((pace - min) * 60);
  return `${min}:${sec.toString().padStart(2, '0')} min/km`;
}

function formatDateShort(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  const day = d.getDate();
  const month = getMonthShort(d.getMonth());
  return `${day} de ${month}`;
}

function getMonthShort(index) {
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  return months[index] || '';
}

function escapeHtml(text) {
  if (!text) return '';
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return text.replace(/[&<>"']/g, m => map[m]);
}
