import Chart from 'chart.js/auto';
import { runSimulationBatch, computeMSD, calculateDest, estimateAvogadro, stokesEinsteinD } from '../physics/simulation.js';
import { MEDIUMS } from '../physics/constants.js';

const TRUE_NA = 6.022e23;

export function renderAvogadro(container) {
  container.innerHTML = `
    <h1>Estimating Avogadro's Number</h1>
    <p class="lead">
      One of the most remarkable aspects of Brownian motion is that observing microscopic stochastic particle behavior
      can reveal macroscopic physical constants. By measuring the diffusion coefficient from simulated trajectories and
      rearranging the Stokes&ndash;Einstein relation, we can estimate Avogadro's number.
    </p>

    <div class="section">
      <span class="section-label">Theory</span>
      <h2>From Diffusion to Avogadro</h2>
      <p>
        The Stokes&ndash;Einstein equation relates the diffusion coefficient to fundamental constants. By rearranging:
      </p>
      <div class="equation-block">
        $$ N_A = \\frac{RT}{3\\pi\\mu\\,d_p\\,D} $$
      </div>
      <p>
        where \\(R\\) is the universal gas constant, \\(T\\) is temperature, \\(\\mu\\) is viscosity, \\(d_p\\) is particle diameter,
        and \\(D\\) is the diffusion coefficient estimated from the MSD slope. If the simulation is physically accurate,
        the estimated \\(N_A\\) should converge to the accepted value of \\(6.022 \\times 10^{23}\\) mol\\(^{-1}\\).
      </p>
    </div>

    <!-- Independent Simulation Controls -->
    <div class="section">
      <span class="section-label">Simulation</span>
      <h2>Run Your Own Estimation</h2>

      <div class="grid-2">
        <div class="card">
          <h3>Parameters</h3>
          <div class="control-group">
            <label>Medium</label>
            <select id="av-medium">
              <option value="water" selected>Water (300 K)</option>
              <option value="air_sl">Air Sea Level (300 K)</option>
              <option value="jet_exhaust">Jet Exhaust (1800 K)</option>
            </select>
          </div>
          <div class="control-group">
            <div class="control-header">
              <label>Temperature <em>T</em></label>
              <span class="control-value" id="av-val-temp">300 K</span>
            </div>
            <input type="range" id="av-temp" min="200" max="2000" step="10" value="300" />
          </div>
          <div class="control-group">
            <div class="control-header">
              <label>Particle Diameter <em>d<sub>p</sub></em></label>
              <span class="control-value" id="av-val-dp">500 nm</span>
            </div>
            <input type="range" id="av-dp" min="20" max="500" step="10" value="500" />
          </div>
          <div class="control-group">
            <div class="control-header">
              <label>Particles per timestep run</label>
              <span class="control-value" id="av-val-np">100</span>
            </div>
            <input type="range" id="av-np" min="20" max="300" step="10" value="100" />
          </div>
          <button id="av-run" class="btn">Estimate Avogadro's Number</button>
        </div>

        <div class="card" style="display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center;">
          <div style="margin-bottom:1.5rem;">
            <div class="stat-label">Accepted Value</div>
            <div style="font-size:2rem; font-family:var(--font-mono); font-weight:700; color:var(--text-main);">
              6.022 &times; 10<sup>23</sup>
            </div>
            <div class="stat-sub">mol<sup>&minus;1</sup></div>
          </div>
          <div>
            <div class="stat-label">Simulation Estimate</div>
            <div id="av-live-na" style="font-size:2rem; font-family:var(--font-mono); font-weight:700; color:var(--accent);">
              &mdash;
            </div>
            <div id="av-error" class="stat-sub"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Timestep sweep chart -->
    <div class="section">
      <span class="section-label">Convergence Analysis</span>
      <h2>Estimated N<sub>A</sub> vs Timestep</h2>
      <p>
        The chart below sweeps across timesteps from 1 s to 50 s using the current parameters.
        The horizontal dashed line marks the accepted value. Smaller timesteps generally produce
        more accurate estimates, as the numerical integration more closely approximates the continuous Langevin dynamics.
      </p>
      <div class="card">
        <div style="height:380px;">
          <canvas id="chart-avogadro"></canvas>
        </div>
      </div>
    </div>

    <!-- Results Table -->
    <div class="section">
      <div class="card" id="av-results-table" style="display:none;">
        <h3>Detailed Results</h3>
        <div id="av-table-content" style="overflow-x:auto;"></div>
      </div>
    </div>
  `;

  bindAvogadroEvents();
}

function bindAvogadroEvents() {
  const temp = document.getElementById('av-temp');
  const dp = document.getElementById('av-dp');
  const np = document.getElementById('av-np');
  const med = document.getElementById('av-medium');
  const runBtn = document.getElementById('av-run');

  const updateVals = () => {
    document.getElementById('av-val-temp').innerText = temp.value + ' K';
    document.getElementById('av-val-dp').innerText = dp.value + ' nm';
    document.getElementById('av-val-np').innerText = np.value;
  };

  temp.addEventListener('input', updateVals);
  dp.addEventListener('input', updateVals);
  np.addEventListener('input', updateVals);

  med.addEventListener('change', () => {
    temp.value = MEDIUMS[med.value].defaultTemp;
    updateVals();
  });

  runBtn.addEventListener('click', () => {
    runBtn.disabled = true;
    runBtn.innerText = 'Computing...';
    setTimeout(() => {
      runAvogadroSweep();
      runBtn.disabled = false;
      runBtn.innerText = 'Estimate Avogadro\'s Number';
    }, 50);
  });
}

let avChart = null;

function runAvogadroSweep() {
  const T = parseFloat(document.getElementById('av-temp').value);
  const dp = parseFloat(document.getElementById('av-dp').value) * 1e-9;
  const nTrials = parseInt(document.getElementById('av-np').value);
  const medKey = document.getElementById('av-medium').value;
  const visc = MEDIUMS[medKey].visc;
  const T_total = 1000;

  const dts = [1, 3, 5, 10, 15, 20, 30, 50];
  const results = [];

  dts.forEach(dt => {
    const steps = Math.floor(T_total / dt);
    if (steps < 10) return; // skip if too few steps
    const trajs = runSimulationBatch(nTrials, steps, dt, visc, T, dp);
    const msd = computeMSD(trajs);
    const D_est = calculateDest(msd, dt);
    const D_theory = stokesEinsteinD(T, visc, dp);
    const Na_est = estimateAvogadro(T, visc, dp, D_est);
    const error = Math.abs(Na_est - TRUE_NA) / TRUE_NA * 100;
    results.push({ dt, D_est, D_theory, Na_est, error });
  });

  // Update live display with the finest timestep
  if (results.length > 0) {
    const best = results[0];
    const liveEl = document.getElementById('av-live-na');
    const errorEl = document.getElementById('av-error');
    liveEl.innerText = best.Na_est.toExponential(4);
    errorEl.innerText = 'Error: ' + best.error.toFixed(2) + '%';
    errorEl.style.color = best.error < 5 ? 'var(--success)' : (best.error < 15 ? 'var(--warning)' : 'var(--danger)');
  }

  // Render chart
  const ctx = document.getElementById('chart-avogadro');
  if (!ctx) return;

  if (avChart) avChart.destroy();

  avChart = new Chart(ctx, {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'Estimated N_A',
          data: results.map(r => ({ x: r.dt, y: r.Na_est })),
          borderColor: '#6ee7b7', backgroundColor: '#6ee7b7',
          borderWidth: 2, pointRadius: 5, pointHoverRadius: 7
        },
        {
          label: 'Accepted N_A (6.022\u00d710\u00b2\u00b3)',
          data: [{ x: 0, y: TRUE_NA }, { x: 55, y: TRUE_NA }],
          borderColor: 'rgba(255,255,255,0.5)', borderDash: [6, 4],
          borderWidth: 1.5, pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
      scales: {
        x: {
          type: 'linear', min: 0, max: 55,
          ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' },
          title: { display: true, text: 'Timestep \u0394t (s)', color: '#94a3b8' }
        },
        y: {
          ticks: { color: '#64748b', callback: function(v) { return v.toExponential(1); } },
          grid: { color: 'rgba(255,255,255,0.04)' },
          title: { display: true, text: 'N_A (mol\u207b\u00b9)', color: '#94a3b8' }
        }
      }
    }
  });

  // Render results table
  const tableDiv = document.getElementById('av-results-table');
  const tableContent = document.getElementById('av-table-content');
  tableDiv.style.display = 'block';

  let html = '<table style="width:100%; border-collapse:collapse; font-size:0.82rem; margin-top:0.5rem;">';
  html += '<thead><tr style="border-bottom:1px solid var(--border-color); text-align:left;">';
  html += '<th style="padding:0.5rem; color:var(--text-muted);">\u0394t (s)</th>';
  html += '<th style="padding:0.5rem; color:var(--text-muted);">D_est (m\u00b2/s)</th>';
  html += '<th style="padding:0.5rem; color:var(--text-muted);">D_theory (m\u00b2/s)</th>';
  html += '<th style="padding:0.5rem; color:var(--text-muted);">N_A estimate</th>';
  html += '<th style="padding:0.5rem; color:var(--text-muted);">Error (%)</th>';
  html += '</tr></thead><tbody>';

  results.forEach(r => {
    const errColor = r.error < 5 ? 'var(--success)' : (r.error < 15 ? 'var(--warning)' : 'var(--danger)');
    html += '<tr style="border-bottom:1px solid rgba(255,255,255,0.03);">';
    html += '<td style="padding:0.5rem; font-family:var(--font-mono);">' + r.dt + '</td>';
    html += '<td style="padding:0.5rem; font-family:var(--font-mono);">' + r.D_est.toExponential(4) + '</td>';
    html += '<td style="padding:0.5rem; font-family:var(--font-mono);">' + r.D_theory.toExponential(4) + '</td>';
    html += '<td style="padding:0.5rem; font-family:var(--font-mono);">' + r.Na_est.toExponential(4) + '</td>';
    html += '<td style="padding:0.5rem; font-family:var(--font-mono); color:' + errColor + ';">' + r.error.toFixed(2) + '</td>';
    html += '</tr>';
  });

  html += '</tbody></table>';
  tableContent.innerHTML = html;
}
