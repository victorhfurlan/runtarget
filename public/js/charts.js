/* ═══════════════════════════════════════════════════════════════
   RunTarget — Chart Configurations
   ═══════════════════════════════════════════════════════════════ */

const chartColors = {
  green: '#16a34a',
  greenLight: 'rgba(22, 163, 74, 0.1)',
  greenMid: 'rgba(22, 163, 74, 0.3)',
  teal: '#0d9488',
  tealLight: 'rgba(13, 148, 136, 0.1)',
  dark: '#14532d',
  gray: '#9ca3af',
  grayLight: '#e5e7eb',
  white: '#ffffff',
  red: '#ef4444',
  redLight: 'rgba(239, 68, 68, 0.1)',
  yellow: '#fbbf24',
  yellowLight: 'rgba(251, 191, 36, 0.2)',
};

// ─── Common Options ─────────────────────────────────────────────
const commonOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    mode: 'index',
    intersect: false,
  },
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      backgroundColor: 'rgba(15, 35, 24, 0.9)',
      titleColor: '#fff',
      bodyColor: '#d1d5db',
      borderColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      cornerRadius: 8,
      padding: 12,
      titleFont: { family: 'Inter', weight: '600', size: 13 },
      bodyFont: { family: 'Inter', size: 12 },
      displayColors: true,
      boxPadding: 4,
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: {
        font: { family: 'Inter', size: 11 },
        color: '#9ca3af',
      },
      border: { display: false },
    },
    y: {
      grid: {
        color: 'rgba(0,0,0,0.04)',
        drawBorder: false,
      },
      ticks: {
        font: { family: 'Inter', size: 11 },
        color: '#9ca3af',
      },
      border: { display: false },
    },
  },
};

// ─── Performance Chart (Line + Bar) ─────────────────────────────
let performanceChart = null;

function createPerformanceChart(labels, paceData, distData) {
  const ctx = document.getElementById('performanceChart');
  if (!ctx) return;

  if (performanceChart) {
    performanceChart.destroy();
  }

  performanceChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          type: 'line',
          label: 'Ritmo (min/km)',
          data: paceData,
          borderColor: chartColors.green,
          backgroundColor: chartColors.greenLight,
          borderWidth: 2.5,
          pointBackgroundColor: chartColors.white,
          pointBorderColor: chartColors.green,
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 7,
          fill: true,
          tension: 0.4,
          yAxisID: 'y',
          order: 1,
        },
        {
          type: 'bar',
          label: 'Distância (km)',
          data: distData,
          backgroundColor: chartColors.greenMid,
          borderColor: chartColors.green,
          borderWidth: 0,
          borderRadius: 6,
          barPercentage: 0.5,
          yAxisID: 'y1',
          order: 2,
        },
      ],
    },
    options: {
      ...commonOptions,
      scales: {
        x: {
          ...commonOptions.scales.x,
        },
        y: {
          ...commonOptions.scales.y,
          position: 'left',
          reverse: true,
          title: {
            display: true,
            text: 'Ritmo (min/km)',
            font: { family: 'Inter', size: 10, weight: '500' },
            color: '#9ca3af',
          },
        },
        y1: {
          ...commonOptions.scales.y,
          position: 'right',
          grid: { display: false },
          title: {
            display: true,
            text: 'Distância (km)',
            font: { family: 'Inter', size: 10, weight: '500' },
            color: '#9ca3af',
          },
        },
      },
      plugins: {
        ...commonOptions.plugins,
        tooltip: {
          ...commonOptions.plugins.tooltip,
          callbacks: {
            label: function (ctx) {
              if (ctx.dataset.label.includes('Ritmo')) {
                return ` Ritmo: ${formatPace(ctx.raw)}`;
              }
              return ` Distância: ${ctx.raw.toFixed(1)} km`;
            },
          },
        },
      },
    },
  });
}

// ─── Detail Chart (Bar) ─────────────────────────────────────────
let detailChart = null;

function createDetailChart(labels, distData, hrData) {
  const ctx = document.getElementById('detailChart');
  if (!ctx) return;

  if (detailChart) {
    detailChart.destroy();
  }

  detailChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Distância (km)',
          data: distData,
          backgroundColor: function (context) {
            const chart = context.chart;
            const { ctx: c, chartArea } = chart;
            if (!chartArea) return chartColors.greenMid;
            const gradient = c.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
            gradient.addColorStop(0, chartColors.greenLight);
            gradient.addColorStop(1, chartColors.green);
            return gradient;
          },
          borderRadius: 6,
          barPercentage: 0.6,
        },
      ],
    },
    options: {
      ...commonOptions,
      plugins: {
        ...commonOptions.plugins,
        tooltip: {
          ...commonOptions.plugins.tooltip,
          callbacks: {
            label: (ctx) => ` Distância: ${ctx.raw.toFixed(1)} km`,
          },
        },
      },
    },
  });
}

// ─── Heart Rate Chart ───────────────────────────────────────────
let hrChart = null;

function createHRChart(labels, hrData) {
  const ctx = document.getElementById('hrChart');
  if (!ctx) return;

  if (hrChart) {
    hrChart.destroy();
  }

  hrChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'FC Média (bpm)',
          data: hrData,
          backgroundColor: function (context) {
            const value = context.raw;
            if (value > 160) return 'rgba(239, 68, 68, 0.7)';
            if (value > 140) return 'rgba(251, 191, 36, 0.7)';
            return 'rgba(34, 197, 94, 0.7)';
          },
          borderRadius: 4,
          barPercentage: 0.7,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...commonOptions.plugins.tooltip,
          callbacks: {
            label: (ctx) => ` FC: ${ctx.raw} bpm`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            font: { family: 'Inter', size: 9 },
            color: 'rgba(255,255,255,0.4)',
          },
          border: { display: false },
        },
        y: {
          grid: {
            color: 'rgba(255,255,255,0.06)',
            drawBorder: false,
          },
          ticks: {
            font: { family: 'Inter', size: 9 },
            color: 'rgba(255,255,255,0.4)',
          },
          border: { display: false },
          suggestedMin: 100,
        },
      },
    },
  });
}

// ─── Helpers ────────────────────────────────────────────────────
function formatPace(pace) {
  if (!pace || pace === 0 || !isFinite(pace)) return '--:--';
  const min = Math.floor(pace);
  const sec = Math.round((pace - min) * 60);
  return `${min}:${sec.toString().padStart(2, '0')} min/km`;
}
