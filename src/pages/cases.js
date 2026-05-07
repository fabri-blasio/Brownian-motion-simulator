import Chart from 'chart.js/auto';
import { runSimulationBatch, computeMSD, calculateDest, stokesEinsteinD } from '../physics/simulation.js';
import { MEDIUMS } from '../physics/constants.js';

// Cache results so re-visiting doesn't re-compute
let cachedResults = null;

export function renderCases(container) {
  container.innerHTML = `
    <h1>Guided Case Studies</h1>
    <p class="lead">Four systematic studies isolating key physical variables to understand how temperature, viscosity, timestep, and particle size affect Brownian diffusion.</p>

    <!-- Parameters Table -->
    <div class="card" style="margin-bottom:2rem; overflow-x:auto;">
      <h3>Simulation Parameters Overview</h3>
      <table style="width:100%; border-collapse:collapse; font-size:0.85rem; margin-top:1rem;">
        <thead>
          <tr style="border-bottom:1px solid var(--border-color); text-align:left;">
            <th style="padding:0.5rem; color:var(--text-muted);">Parameter</th>
            <th style="padding:0.5rem; color:var(--accent);">Task I</th>
            <th style="padding:0.5rem; color:var(--accent);">Task II</th>
            <th style="padding:0.5rem; color:var(--accent);">Task III</th>
            <th style="padding:0.5rem; color:var(--accent);">Task IV</th>
          </tr>
        </thead>
        <tbody style="color:var(--text-muted);">
          <tr style="border-bottom:1px solid rgba(255,255,255,0.03);">
            <td style="padding:0.5rem;">Medium</td><td style="padding:0.5rem;">Water</td><td style="padding:0.5rem;">Air</td><td style="padding:0.5rem;">Air</td><td style="padding:0.5rem;">Air</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.03);">
            <td style="padding:0.5rem;">Temperature</td><td style="padding:0.5rem;">300 K</td><td style="padding:0.5rem;">300 K</td><td style="padding:0.5rem;">1800 K</td><td style="padding:0.5rem;">1800 K</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.03);">
            <td style="padding:0.5rem;">Diameter</td><td style="padding:0.5rem;">500 nm</td><td style="padding:0.5rem;">500 nm</td><td style="padding:0.5rem;">500 nm</td><td style="padding:0.5rem;">20–80 nm</td>
          </tr>
          <tr style="border-bottom:1px solid rgba(255,255,255,0.03);">
            <td style="padding:0.5rem;">Viscosity (Pa&middot;s)</td>
            <td style="padding:0.5rem; font-family:var(--font-mono); font-size:0.78rem;">0.853&times;10&sup3;</td>
            <td style="padding:0.5rem; font-family:var(--font-mono); font-size:0.78rem;">1.85&times;10&#8315;&sup5;</td>
            <td style="padding:0.5rem; font-family:var(--font-mono); font-size:0.78rem;">5.87&times;10&#8315;&sup5;</td>
            <td style="padding:0.5rem; font-family:var(--font-mono); font-size:0.78rem;">5.87&times;10&#8315;&sup5;</td>
          </tr>
          <tr>
            <td style="padding:0.5rem;">&Delta;t (s)</td><td style="padding:0.5rem;">5, 10, 35, 50</td><td style="padding:0.5rem;">5</td><td style="padding:0.5rem;">5</td><td style="padding:0.5rem;">5</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Task I -->
    <div class="case-card" id="task1-section">
      <div class="case-header">
        <span class="case-tag">Task I</span>
        <h2>The Baseline &mdash; Timestep Resolution</h2>
      </div>
      <div class="case-body">
        <div class="case-params">
          <span class="case-param">Water</span>
          <span class="case-param">300 K</span>
          <span class="case-param">500 nm</span>
          <span class="case-param">&Delta;t = 5, 10, 35, 50 s</span>
        </div>
        <p>
          This baseline study evaluates the Brownian motion of soot particles in water while varying the numerical timestep. Decreasing the timestep produces more detailed trajectories due to higher temporal resolution, but increases computational cost. The MSD should follow a linear trend consistent with Stokes&ndash;Einstein theory; deviations at larger timesteps indicate accumulated numerical error.
        </p>
        <div id="task1-stats" class="stat-row"></div>
      </div>
      <div class="case-chart">
        <div style="height:320px;"><canvas id="chart-task1"></canvas></div>
      </div>
      <div class="case-body">
        <p style="font-size:0.85rem;">
          <strong>Observation:</strong> The MSD values for all timesteps approximate a linear relationship with time, consistent with diffusive behavior. Smaller timesteps (e.g. &Delta;t = 5 s) track the Stokes&ndash;Einstein prediction most closely. At longer simulation times, stochastic fluctuations and accumulated numerical error produce visible deviations from the theoretical line.
        </p>
      </div>
    </div>

    <!-- Task II -->
    <div class="case-card" id="task2-section">
      <div class="case-header">
        <span class="case-tag">Task II</span>
        <h2>Medium Shift &mdash; Water vs Air</h2>
      </div>
      <div class="case-body">
        <div class="case-params">
          <span class="case-param">Water &amp; Air</span>
          <span class="case-param">300 K</span>
          <span class="case-param">500 nm</span>
          <span class="case-param">&Delta;t = 5 s</span>
        </div>
        <p>
          By switching the suspension medium from water to air while keeping all other parameters constant, we observe a <strong>massive increase in diffusion</strong>. Air has a viscosity roughly two orders of magnitude lower than water, providing far less resistance to particle motion. This results in displacement magnitudes jumping from the order of 10&#8315;&sup4; m (water) to 10&#8315;&sup3; m (air).
        </p>
        <div id="task2-stats" class="stat-row"></div>
      </div>
      <div class="case-chart">
        <div style="height:320px;"><canvas id="chart-task2"></canvas></div>
      </div>
      <div class="case-body">
        <p style="font-size:0.85rem;">
          <strong>Observation:</strong> Despite the large difference in MSD magnitude, the linear relationship with time is preserved in both media. The viscosity of the medium changes the <em>rate</em> of diffusion but not the random nature of the motion, confirming that the underlying Langevin framework remains valid across both fluid environments.
        </p>
      </div>
    </div>

    <!-- Task III -->
    <div class="case-card" id="task3-section">
      <div class="case-header">
        <span class="case-tag">Task III</span>
        <h2>Jet Exhaust Temperature &mdash; 300 K vs 1800 K</h2>
      </div>
      <div class="case-body">
        <div class="case-params">
          <span class="case-param">Air</span>
          <span class="case-param">300 K &amp; 1800 K</span>
          <span class="case-param">500 nm</span>
          <span class="case-param">&Delta;t = 5 s</span>
        </div>
        <p>
          Increasing the temperature from ambient (300 K) to jet exhaust conditions (1800 K) significantly increases the thermal kinetic energy of the surrounding fluid molecules. This results in <strong>more energetic molecular collisions</strong>, increasing the stochastic forcing on the particle and producing higher diffusion coefficients. However, the elevated temperature also increases the viscosity of air, partially counteracting the thermal effect.
        </p>
        <div id="task3-stats" class="stat-row"></div>
      </div>
      <div class="case-chart">
        <div style="height:320px;"><canvas id="chart-task3"></canvas></div>
      </div>
      <div class="case-body">
        <p style="font-size:0.85rem;">
          <strong>Observation:</strong> Both simulations show linear MSD growth. The 1800 K simulation produces a steeper slope, reflecting a higher diffusion coefficient. The trajectories at elevated temperature appear more erratic, which is consistent with the increased thermal energy driving more vigorous Brownian motion.
        </p>
      </div>
    </div>

    <!-- Task IV -->
    <div class="case-card" id="task4-section">
      <div class="case-header">
        <span class="case-tag">Task IV</span>
        <h2>Size Matters &mdash; Diameter vs Diffusion</h2>
      </div>
      <div class="case-body">
        <div class="case-params">
          <span class="case-param">Air (Jet Exhaust)</span>
          <span class="case-param">1800 K</span>
          <span class="case-param">20, 40, 60, 80 nm</span>
          <span class="case-param">&Delta;t = 5 s</span>
        </div>
        <p>
          The Stokes&ndash;Einstein equation predicts an <strong>inverse relationship</strong> between particle diameter and diffusion coefficient: \\(D \\propto 1/d_p\\). Smaller particles experience less viscous drag relative to thermal forcing, and therefore diffuse faster. This task verifies this relationship by simulating particles of varying diameters under identical jet exhaust conditions.
        </p>
        <div id="task4-stats" class="stat-row"></div>
      </div>
      <div class="case-chart">
        <div style="height:320px;"><canvas id="chart-task4"></canvas></div>
      </div>
      <div class="case-body">
        <p style="font-size:0.85rem;">
          <strong>Observation:</strong> The simulated diffusion coefficients closely match the Stokes&ndash;Einstein predictions across all tested diameters, with errors below 6%. The inverse trend \\(D \\propto 1/d_p\\) is clearly reproduced, confirming that the Langevin framework correctly captures size-dependent diffusion behavior.
        </p>
      </div>
    </div>

    <!-- CTA -->
    <div style="text-align:center; padding: 2rem 0;">
      <p style="margin-bottom: 1rem;">Want to try your own parameters?</p>
      <a href="#/sandbox" class="btn" style="display:inline-block; text-decoration:none; width:auto; padding: 0.75rem 2rem;">Open Sandbox &rarr;</a>
    </div>
  `;

  setTimeout(() => runAllTasks(), 150);
}

const N_TRIALS = 50;
const T_TOTAL = 2000;

function runAllTasks() {
  if (cachedResults) {
    renderTask1(cachedResults.t1);
    renderTask2(cachedResults.t2);
    renderTask3(cachedResults.t3);
    renderTask4(cachedResults.t4);
    return;
  }

  cachedResults = { t1: null, t2: null, t3: null, t4: null };

  // Task 1
  const dts = [5, 10, 35, 50];
  const t1data = [];
  dts.forEach(dt => {
    const steps = Math.floor(T_TOTAL / dt);
    const trajs = runSimulationBatch(N_TRIALS, steps, dt, MEDIUMS.water.visc, 300, 500e-9);
    const msd = computeMSD(trajs);
    const D_est = calculateDest(msd, dt);
    const D_theory = stokesEinsteinD(300, MEDIUMS.water.visc, 500e-9);
    const error = Math.abs(D_est - D_theory) / D_theory * 100;
    t1data.push({ dt, steps, msd, D_est, D_theory, error });
  });
  cachedResults.t1 = t1data;
  renderTask1(t1data);

  // Task 2
  const steps2 = Math.floor(T_TOTAL / 5);
  const msdWater = computeMSD(runSimulationBatch(N_TRIALS, steps2, 5, MEDIUMS.water.visc, 300, 500e-9));
  const msdAir = computeMSD(runSimulationBatch(N_TRIALS, steps2, 5, MEDIUMS.air_sl.visc, 300, 500e-9));
  const D_water = calculateDest(msdWater, 5);
  const D_air = calculateDest(msdAir, 5);
  cachedResults.t2 = { msdWater, msdAir, D_water, D_air, steps: steps2 };
  renderTask2(cachedResults.t2);

  // Task 3
  const msdCold = computeMSD(runSimulationBatch(N_TRIALS, steps2, 5, MEDIUMS.air_sl.visc, 300, 500e-9));
  const msdHot = computeMSD(runSimulationBatch(N_TRIALS, steps2, 5, MEDIUMS.jet_exhaust.visc, 1800, 500e-9));
  const D_cold = calculateDest(msdCold, 5);
  const D_hot = calculateDest(msdHot, 5);
  cachedResults.t3 = { msdCold, msdHot, D_cold, D_hot, steps: steps2 };
  renderTask3(cachedResults.t3);

  // Task 4
  const sizes = [20, 40, 60, 80];
  const t4data = [];
  sizes.forEach(size => {
    const dp = size * 1e-9;
    const steps = Math.floor(T_TOTAL / 5);
    const trajs = runSimulationBatch(N_TRIALS, steps, 5, MEDIUMS.jet_exhaust.visc, 1800, dp);
    const msd = computeMSD(trajs);
    const D_est = calculateDest(msd, 5);
    const D_theory = stokesEinsteinD(1800, MEDIUMS.jet_exhaust.visc, dp);
    const error = Math.abs(D_est - D_theory) / D_theory * 100;
    t4data.push({ size, D_est, D_theory, error });
  });
  cachedResults.t4 = t4data;
  renderTask4(t4data);
}

const chartColors = ['#6ee7b7', '#38bdf8', '#fbbf24', '#f87171', '#a78bfa'];
const chartDefaults = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
  scales: {
    x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' }, title: { display: true, color: '#94a3b8' } },
    y: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' }, title: { display: true, color: '#94a3b8' } }
  }
};

function renderTask1(data) {
  const ctx = document.getElementById('chart-task1');
  if (!ctx) return;

  const statsEl = document.getElementById('task1-stats');
  if (statsEl) {
    statsEl.innerHTML = data.map(d =>
      '<div class="stat-box"><div class="stat-label">&Delta;t = ' + d.dt + ' s</div>' +
      '<div class="stat-value">' + d.D_est.toExponential(3) + '</div>' +
      '<div class="stat-sub">Error: ' + d.error.toFixed(1) + '%</div></div>'
    ).join('');
  }

  const datasets = data.map((d, i) => {
    const timeAxis = Array.from({ length: d.steps }, (_, j) => j * d.dt);
    return {
      label: '\u0394t = ' + d.dt + ' s',
      data: timeAxis.map((t, j) => ({ x: t, y: d.msd[j] })),
      borderColor: chartColors[i],
      borderWidth: 1.5, pointRadius: 0, tension: 0.1
    };
  });

  const refTime = Array.from({ length: 30 }, (_, i) => i * (T_TOTAL / 30));
  const D_theory = data[0].D_theory;
  datasets.push({
    label: 'Stokes\u2013Einstein (6Dt)',
    data: refTime.map(t => ({ x: t, y: 6 * D_theory * t })),
    borderColor: '#ffffff', borderDash: [6, 4], borderWidth: 1.5, pointRadius: 0
  });

  new Chart(ctx, {
    type: 'line', data: { datasets },
    options: { ...chartDefaults, scales: { ...chartDefaults.scales, x: { ...chartDefaults.scales.x, type: 'linear', title: { display: true, text: 'Time (s)', color: '#94a3b8' } }, y: { ...chartDefaults.scales.y, title: { display: true, text: 'MSD (m\u00b2)', color: '#94a3b8' } } } }
  });
}

function renderTask2(data) {
  const ctx = document.getElementById('chart-task2');
  if (!ctx) return;

  const statsEl = document.getElementById('task2-stats');
  if (statsEl) {
    statsEl.innerHTML =
      '<div class="stat-box"><div class="stat-label">D (Water)</div><div class="stat-value">' + data.D_water.toExponential(3) + '</div></div>' +
      '<div class="stat-box"><div class="stat-label">D (Air)</div><div class="stat-value accent">' + data.D_air.toExponential(3) + '</div></div>' +
      '<div class="stat-box"><div class="stat-label">Ratio Air/Water</div><div class="stat-value accent">' + (data.D_air / data.D_water).toFixed(1) + '\u00d7</div></div>';
  }

  const timeAxis = Array.from({ length: data.steps }, (_, i) => i * 5);
  new Chart(ctx, {
    type: 'line',
    data: {
      datasets: [
        { label: 'Water', data: timeAxis.map((t, i) => ({ x: t, y: data.msdWater[i] })), borderColor: '#38bdf8', borderWidth: 1.5, pointRadius: 0 },
        { label: 'Air (Sea Level)', data: timeAxis.map((t, i) => ({ x: t, y: data.msdAir[i] })), borderColor: '#6ee7b7', borderWidth: 1.5, pointRadius: 0 }
      ]
    },
    options: { ...chartDefaults, scales: { ...chartDefaults.scales, x: { ...chartDefaults.scales.x, type: 'linear', title: { display: true, text: 'Time (s)', color: '#94a3b8' } }, y: { ...chartDefaults.scales.y, type: 'logarithmic', title: { display: true, text: 'MSD (m\u00b2) \u2014 Log Scale', color: '#94a3b8' } } } }
  });
}

function renderTask3(data) {
  const ctx = document.getElementById('chart-task3');
  if (!ctx) return;

  const statsEl = document.getElementById('task3-stats');
  if (statsEl) {
    statsEl.innerHTML =
      '<div class="stat-box"><div class="stat-label">D (300 K)</div><div class="stat-value">' + data.D_cold.toExponential(3) + '</div></div>' +
      '<div class="stat-box"><div class="stat-label">D (1800 K)</div><div class="stat-value accent">' + data.D_hot.toExponential(3) + '</div></div>' +
      '<div class="stat-box"><div class="stat-label">Increase</div><div class="stat-value accent">' + (data.D_hot / data.D_cold).toFixed(1) + '\u00d7</div></div>';
  }

  const timeAxis = Array.from({ length: data.steps }, (_, i) => i * 5);
  new Chart(ctx, {
    type: 'line',
    data: {
      datasets: [
        { label: 'Air (300 K)', data: timeAxis.map((t, i) => ({ x: t, y: data.msdCold[i] })), borderColor: '#38bdf8', borderWidth: 1.5, pointRadius: 0 },
        { label: 'Air Jet Exhaust (1800 K)', data: timeAxis.map((t, i) => ({ x: t, y: data.msdHot[i] })), borderColor: '#f87171', borderWidth: 1.5, pointRadius: 0 }
      ]
    },
    options: { ...chartDefaults, scales: { ...chartDefaults.scales, x: { ...chartDefaults.scales.x, type: 'linear', title: { display: true, text: 'Time (s)', color: '#94a3b8' } }, y: { ...chartDefaults.scales.y, title: { display: true, text: 'MSD (m\u00b2)', color: '#94a3b8' } } } }
  });
}

function renderTask4(data) {
  const ctx = document.getElementById('chart-task4');
  if (!ctx) return;

  const statsEl = document.getElementById('task4-stats');
  if (statsEl) {
    statsEl.innerHTML = data.map(d =>
      '<div class="stat-box"><div class="stat-label">' + d.size + ' nm</div>' +
      '<div class="stat-value">' + d.D_est.toExponential(3) + '</div>' +
      '<div class="stat-sub">Error: ' + d.error.toFixed(1) + '%</div></div>'
    ).join('');
  }

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.map(d => d.size + ' nm'),
      datasets: [
        { label: 'Simulated D', data: data.map(d => d.D_est), backgroundColor: 'rgba(110,231,183,0.7)', borderColor: '#6ee7b7', borderWidth: 1 },
        { label: 'Theoretical D', data: data.map(d => d.D_theory), backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.4)', borderWidth: 1 }
      ]
    },
    options: { ...chartDefaults, scales: { ...chartDefaults.scales, x: { ...chartDefaults.scales.x, title: { display: true, text: 'Particle Diameter', color: '#94a3b8' } }, y: { ...chartDefaults.scales.y, title: { display: true, text: 'D (m\u00b2/s)', color: '#94a3b8' } } } }
  });
}
