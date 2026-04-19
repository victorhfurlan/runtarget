require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Strava Token Management ────────────────────────────────────
let cachedAccessToken = null;
let tokenExpiresAt = 0;

async function getAccessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (cachedAccessToken && now < tokenExpiresAt - 60) {
    return cachedAccessToken;
  }

  try {
    const response = await axios.post('https://www.strava.com/oauth/token', {
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      refresh_token: process.env.STRAVA_REFRESH_TOKEN,
      grant_type: 'refresh_token'
    });

    cachedAccessToken = response.data.access_token;
    tokenExpiresAt = response.data.expires_at;

    // Update refresh token if rotated
    if (response.data.refresh_token) {
      process.env.STRAVA_REFRESH_TOKEN = response.data.refresh_token;
    }

    return cachedAccessToken;
  } catch (error) {
    console.error('Erro ao obter token Strava:', error.response?.data || error.message);
    throw new Error('Falha na autenticação com Strava');
  }
}

// ─── Helper: Strava API Request ─────────────────────────────────
async function stravaGet(endpoint, params = {}) {
  const token = await getAccessToken();
  const response = await axios.get(`https://www.strava.com/api/v3${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
    params
  });
  return response.data;
}

// ─── API Routes ─────────────────────────────────────────────────

// Athlete profile
app.get('/api/athlete', async (req, res) => {
  try {
    const athlete = await stravaGet('/athlete');
    res.json(athlete);
  } catch (error) {
    console.error('Erro /api/athlete:', error.message);
    res.status(500).json({ error: 'Falha ao buscar perfil do atleta' });
  }
});

// Athlete stats
app.get('/api/stats', async (req, res) => {
  try {
    const athlete = await stravaGet('/athlete');
    const stats = await stravaGet(`/athletes/${athlete.id}/stats`);
    res.json(stats);
  } catch (error) {
    console.error('Erro /api/stats:', error.message);
    res.status(500).json({ error: 'Falha ao buscar estatísticas' });
  }
});

// Recent activities (runs only)
app.get('/api/activities', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const perPage = Math.min(parseInt(req.query.per_page) || 30, 200);

    const activities = await stravaGet('/athlete/activities', {
      page,
      per_page: perPage
    });

    // Filter only runs
    const runs = activities.filter(a => a.type === 'Run');
    res.json(runs);
  } catch (error) {
    console.error('Erro /api/activities:', error.message);
    res.status(500).json({ error: 'Falha ao buscar atividades' });
  }
});

// Activities within date range
app.get('/api/activities/range', async (req, res) => {
  try {
    const { after, before } = req.query;
    const params = { per_page: 200 };

    if (after) params.after = Math.floor(new Date(after).getTime() / 1000);
    if (before) params.before = Math.floor(new Date(before).getTime() / 1000);

    const activities = await stravaGet('/athlete/activities', params);
    const runs = activities.filter(a => a.type === 'Run');
    res.json(runs);
  } catch (error) {
    console.error('Erro /api/activities/range:', error.message);
    res.status(500).json({ error: 'Falha ao buscar atividades por período' });
  }
});

// Single activity detail
app.get('/api/activity/:id', async (req, res) => {
  try {
    const activityId = req.params.id;
    if (!/^\d+$/.test(activityId)) {
      return res.status(400).json({ error: 'ID de atividade inválido' });
    }
    const activity = await stravaGet(`/activities/${activityId}`, {
      include_all_efforts: true
    });
    res.json(activity);
  } catch (error) {
    console.error('Erro /api/activity:', error.message);
    res.status(500).json({ error: 'Falha ao buscar atividade' });
  }
});

// Dashboard summary (aggregated data)
app.get('/api/dashboard', async (req, res) => {
  try {
    const athlete = await stravaGet('/athlete');
    const stats = await stravaGet(`/athletes/${athlete.id}/stats`);

    // Get last 60 days of activities
    const sixtyDaysAgo = Math.floor((Date.now() - 60 * 24 * 60 * 60 * 1000) / 1000);
    const activities = await stravaGet('/athlete/activities', {
      after: sixtyDaysAgo,
      per_page: 200
    });
    const runs = activities.filter(a => a.type === 'Run');

    // Calculate weekly frequency
    const weeks = {};
    runs.forEach(run => {
      const date = new Date(run.start_date_local);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      if (!weeks[weekKey]) weeks[weekKey] = [];
      weeks[weekKey].push(run);
    });

    const weekKeys = Object.keys(weeks).sort();
    const weeklyData = weekKeys.map(key => {
      const weekRuns = weeks[key];
      const totalDistance = weekRuns.reduce((s, r) => s + r.distance, 0);
      const totalTime = weekRuns.reduce((s, r) => s + r.moving_time, 0);
      const avgPace = totalDistance > 0 ? (totalTime / 60) / (totalDistance / 1000) : 0;
      const avgHR = weekRuns.filter(r => r.average_heartrate)
        .reduce((s, r, _, arr) => s + r.average_heartrate / arr.length, 0);
      const totalElevation = weekRuns.reduce((s, r) => s + (r.total_elevation_gain || 0), 0);

      return {
        week: key,
        runs: weekRuns.length,
        distance: totalDistance,
        time: totalTime,
        avgPace: Math.round(avgPace * 100) / 100,
        avgHeartrate: Math.round(avgHR),
        elevation: totalElevation
      };
    });

    // Highlights
    const bestPace = runs.length > 0
      ? runs.reduce((best, r) => {
          const pace = r.distance > 0 ? (r.moving_time / 60) / (r.distance / 1000) : Infinity;
          return pace < best.pace ? { pace, run: r } : best;
        }, { pace: Infinity, run: null })
      : null;

    const longestRun = runs.length > 0
      ? runs.reduce((longest, r) => r.distance > longest.distance ? r : longest, runs[0])
      : null;

    const highestElevation = runs.length > 0
      ? runs.reduce((highest, r) =>
          (r.total_elevation_gain || 0) > (highest.total_elevation_gain || 0) ? r : highest, runs[0])
      : null;

    // Totals from recent period
    const totalDistance = runs.reduce((s, r) => s + r.distance, 0);
    const totalTime = runs.reduce((s, r) => s + r.moving_time, 0);
    const avgPace = totalDistance > 0 ? (totalTime / 60) / (totalDistance / 1000) : 0;
    const avgHR = runs.filter(r => r.average_heartrate).length > 0
      ? runs.filter(r => r.average_heartrate)
          .reduce((s, r) => s + r.average_heartrate, 0) / runs.filter(r => r.average_heartrate).length
      : 0;
    const totalElevation = runs.reduce((s, r) => s + (r.total_elevation_gain || 0), 0);
    const weeklyFrequency = weekKeys.length > 0
      ? Math.round((runs.length / weekKeys.length) * 10) / 10
      : 0;

    // Performance trend (compare last 2 weeks)
    let performanceTrend = 0;
    if (weekKeys.length >= 2) {
      const lastWeek = weeklyData[weeklyData.length - 1];
      const prevWeek = weeklyData[weeklyData.length - 2];
      if (prevWeek.avgPace > 0 && lastWeek.avgPace > 0) {
        performanceTrend = Math.round(((prevWeek.avgPace - lastWeek.avgPace) / prevWeek.avgPace) * 100 * 10) / 10;
      }
    }

    res.json({
      athlete: {
        id: athlete.id,
        firstname: athlete.firstname,
        lastname: athlete.lastname,
        profile: athlete.profile,
        city: athlete.city,
        country: athlete.country
      },
      allTimeStats: stats,
      summary: {
        totalDistance,
        totalTime,
        avgPace: Math.round(avgPace * 100) / 100,
        avgHeartrate: Math.round(avgHR),
        totalElevation: Math.round(totalElevation),
        totalRuns: runs.length,
        weeklyFrequency,
        performanceTrend
      },
      weeklyData,
      highlights: {
        bestPace: bestPace?.run ? {
          pace: Math.round(bestPace.pace * 100) / 100,
          distance: bestPace.run.distance,
          date: bestPace.run.start_date_local,
          name: bestPace.run.name
        } : null,
        longestRun: longestRun ? {
          distance: longestRun.distance,
          date: longestRun.start_date_local,
          name: longestRun.name
        } : null,
        highestElevation: highestElevation ? {
          elevation: highestElevation.total_elevation_gain,
          date: highestElevation.start_date_local,
          name: highestElevation.name
        } : null
      },
      recentRuns: runs.slice(0, 10).map(r => ({
        id: r.id,
        name: r.name,
        distance: r.distance,
        moving_time: r.moving_time,
        elapsed_time: r.elapsed_time,
        total_elevation_gain: r.total_elevation_gain,
        average_heartrate: r.average_heartrate,
        max_heartrate: r.max_heartrate,
        start_date_local: r.start_date_local,
        pace: r.distance > 0 ? Math.round(((r.moving_time / 60) / (r.distance / 1000)) * 100) / 100 : 0
      }))
    });
  } catch (error) {
    console.error('Erro /api/dashboard:', error.message);
    res.status(500).json({ error: 'Falha ao montar dashboard' });
  }
});

// ─── Fallback to SPA ────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Start Server ───────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🏃 RunTarget rodando em http://localhost:${PORT}\n`);
});
