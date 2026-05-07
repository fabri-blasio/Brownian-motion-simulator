import Chart from 'chart.js/auto';
import * as THREE from 'three';
import { runSimulationBatch, computeMSD, stokesEinsteinD, calculateDest } from '../physics/simulation.js';
import { MEDIUMS } from '../physics/constants.js';

let chartInstance = null;
let threeRenderer = null;

export function renderSandbox(container) {
  container.innerHTML = `
    <h1>Interactive Sandbox</h1>
    <p>Configure custom parameters and run the Langevin dynamics simulation in real-time.</p>

    <div class="sidebar-layout">
      <!-- Sidebar -->
      <div>
        <div class="card">
          <h3>Parameters</h3>

          <div class="control-group">
            <label>Medium / Viscosity</label>
            <select id="sb-medium">
              <option value="water">Water (300 K) &mdash; 0.853&times;10&sup3; Pa&middot;s</option>
              <option value="air_sl">Air Sea Level (300 K) &mdash; 1.85&times;10&#8315;&sup5;</option>
              <option value="air_cruise">Air Cruising Alt. (220 K) &mdash; 1.4&times;10&#8315;&sup5;</option>
              <option value="jet_exhaust" selected>Jet Exhaust (1800 K) &mdash; 5.87&times;10&#8315;&sup5;</option>
            </select>
          </div>

          <div class="control-group">
            <div class="control-header">
              <label>Temperature <em>T</em></label>
              <span class="control-value" id="val-temp">1800 K</span>
            </div>
            <input type="range" id="sb-temp" min="200" max="2000" step="10" value="1800" />
          </div>

          <div class="control-group">
            <div class="control-header">
              <label>Particle Diameter <em>d<sub>p</sub></em></label>
              <span class="control-value" id="val-dp">50 nm</span>
            </div>
            <input type="range" id="sb-dp" min="10" max="500" step="5" value="50" />
          </div>

          <div class="control-group">
            <div class="control-header">
              <label>Timestep &Delta;t</label>
              <span class="control-value" id="val-dt">5 s</span>
            </div>
            <input type="range" id="sb-dt" min="1" max="50" step="1" value="5" />
          </div>

          <div class="control-group">
            <div class="control-header">
              <label>Number of particles</label>
              <span class="control-value" id="val-np">80</span>
            </div>
            <input type="range" id="sb-np" min="10" max="200" step="10" value="80" />
          </div>

          <button id="sb-run" class="btn">Run Simulation</button>

          <div class="gauge-container" style="margin-top:1.25rem;">
            <div class="gauge-label">
              <span>Model Confidence</span>
              <span id="val-conf">High</span>
            </div>
            <div class="gauge-bar">
              <div id="conf-fill" class="gauge-fill"></div>
            </div>
            <p style="font-size:0.72rem; color:var(--text-dim); margin-top:0.3rem; margin-bottom:0;">
              Accuracy decreases at high T, small d<sub>p</sub>, and large &Delta;t.
            </p>
          </div>
        </div>

        <!-- Results stats -->
        <div class="card" id="results-panel" style="display:none;">
          <h3>Results</h3>
          <div id="result-stats"></div>
        </div>
      </div>

      <!-- Main -->
      <div>
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h3 style="margin:0;">Particle Trajectories</h3>
            <select id="sb-view" style="width:140px; padding:0.4rem 0.6rem; font-size:0.82rem;">
              <option value="3d">3D View</option>
              <option value="2d">2D Projection</option>
            </select>
          </div>
          <div id="visualizer-container" style="width:100%; height:420px; background:rgba(0,0,0,0.4); border-radius:var(--radius); overflow:hidden; position:relative;">
            <canvas id="canvas-2d" style="display:none; width:100%; height:100%;"></canvas>
            <div id="canvas-3d" style="width:100%; height:100%;"></div>
          </div>
        </div>

        <div class="card">
          <h3>Mean Square Displacement</h3>
          <p style="font-size:0.82rem; color:var(--text-dim); margin-bottom:0.75rem;">
            Simulated MSD (solid) vs theoretical Stokes&ndash;Einstein prediction \\(\\langle x^2 \\rangle = 6Dt\\) (dashed).
          </p>
          <div style="width:100%; height:300px;">
            <canvas id="sb-chart"></canvas>
          </div>
        </div>

        <div class="card">
          <h3>Model Assumptions</h3>
          <ul class="assumptions-list">
            <li>All soot particles are modeled as perfect spheres (real soot is fractal-like).</li>
            <li>Inter-particle collisions, gravity, and electric fields are neglected.</li>
            <li>Surrounding fluid is stationary, uniform, and non-turbulent.</li>
            <li>Thermal molecular collisions are modeled as Gaussian white noise.</li>
          </ul>
        </div>
      </div>
    </div>
  `;

  bindEvents();
  updateConfidence();
  runSim();
}

function bindEvents() {
  const temp = document.getElementById('sb-temp');
  const dp = document.getElementById('sb-dp');
  const dt = document.getElementById('sb-dt');
  const np = document.getElementById('sb-np');
  const med = document.getElementById('sb-medium');
  const runBtn = document.getElementById('sb-run');
  const viewSelect = document.getElementById('sb-view');

  const updateVals = () => {
    document.getElementById('val-temp').innerText = temp.value + ' K';
    document.getElementById('val-dp').innerText = dp.value + ' nm';
    document.getElementById('val-dt').innerText = dt.value + ' s';
    document.getElementById('val-np').innerText = np.value;
    updateConfidence();
  };

  temp.addEventListener('input', updateVals);
  dp.addEventListener('input', updateVals);
  dt.addEventListener('input', updateVals);
  np.addEventListener('input', updateVals);

  med.addEventListener('change', () => {
    temp.value = MEDIUMS[med.value].defaultTemp;
    updateVals();
  });

  runBtn.addEventListener('click', runSim);

  viewSelect.addEventListener('change', (e) => {
    const is3d = e.target.value === '3d';
    document.getElementById('canvas-3d').style.display = is3d ? 'block' : 'none';
    document.getElementById('canvas-2d').style.display = !is3d ? 'block' : 'none';
  });
}

function updateConfidence() {
  const temp = parseInt(document.getElementById('sb-temp').value);
  const dp = parseInt(document.getElementById('sb-dp').value);
  const dt = parseInt(document.getElementById('sb-dt').value);

  const fill = document.getElementById('conf-fill');
  const lbl = document.getElementById('val-conf');

  let score = 100;
  if (temp > 1000) score -= 15;
  if (temp > 1500) score -= 20;
  if (dp < 100) score -= 15;
  if (dp < 40) score -= 20;
  if (dt > 15) score -= 15;
  if (dt > 30) score -= 20;
  score = Math.max(0, Math.min(100, score));

  if (score > 60) {
    fill.style.background = 'var(--success)';
    lbl.innerText = 'High';
    lbl.style.color = 'var(--success)';
  } else if (score > 30) {
    fill.style.background = 'var(--warning)';
    lbl.innerText = 'Moderate';
    lbl.style.color = 'var(--warning)';
  } else {
    fill.style.background = 'var(--danger)';
    lbl.innerText = 'Low';
    lbl.style.color = 'var(--danger)';
  }
  fill.style.width = score + '%';
}

function runSim() {
  const btn = document.getElementById('sb-run');
  btn.disabled = true;
  btn.innerText = 'Simulating...';

  setTimeout(() => {
    const T = parseFloat(document.getElementById('sb-temp').value);
    const dp = parseFloat(document.getElementById('sb-dp').value) * 1e-9;
    const dt = parseFloat(document.getElementById('sb-dt').value);
    const nParticles = parseInt(document.getElementById('sb-np').value);
    const medKey = document.getElementById('sb-medium').value;
    const visc = MEDIUMS[medKey].visc;

    const T_total = 1000;
    const steps = Math.floor(T_total / dt);

    const trajectories = runSimulationBatch(nParticles, steps, dt, visc, T, dp);
    const msd = computeMSD(trajectories);
    const D_est = calculateDest(msd, dt);
    const D_theory = stokesEinsteinD(T, visc, dp);
    const error = Math.abs(D_est - D_theory) / D_theory * 100;

    // Show results panel
    const panel = document.getElementById('results-panel');
    panel.style.display = 'block';
    document.getElementById('result-stats').innerHTML =
      '<div class="stat-box"><div class="stat-label">D (simulated)</div><div class="stat-value accent">' + D_est.toExponential(3) + '</div><div class="stat-sub">m\u00b2/s</div></div>' +
      '<div class="stat-box"><div class="stat-label">D (theory)</div><div class="stat-value">' + D_theory.toExponential(3) + '</div><div class="stat-sub">m\u00b2/s</div></div>' +
      '<div class="stat-box"><div class="stat-label">Error</div><div class="stat-value ' + (error < 5 ? '' : 'danger') + '">' + error.toFixed(1) + '%</div></div>';

    updateChart(msd, dt, steps, T, visc, dp);
    render3D(trajectories);
    render2D(trajectories);

    btn.disabled = false;
    btn.innerText = 'Run Simulation';
  }, 50);
}

function updateChart(msd, dt, steps, T, visc, dp) {
  const ctx = document.getElementById('sb-chart');
  if (!ctx) return;

  const timeAxis = Array.from({ length: steps }, (_, i) => i * dt);
  const D_theory = stokesEinsteinD(T, visc, dp);

  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'Simulated MSD',
          data: timeAxis.map((t, i) => ({ x: t, y: msd[i] })),
          borderColor: '#6ee7b7', borderWidth: 2, pointRadius: 0
        },
        {
          label: 'Stokes\u2013Einstein (6Dt)',
          data: timeAxis.map(t => ({ x: t, y: 6 * D_theory * t })),
          borderColor: 'rgba(255,255,255,0.5)', borderDash: [6, 4],
          borderWidth: 1.5, pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
      scales: {
        x: { type: 'linear', ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' }, title: { display: true, text: 'Time (s)', color: '#94a3b8' } },
        y: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.04)' }, title: { display: true, text: 'MSD (m\u00b2)', color: '#94a3b8' } }
      }
    }
  });
}

function render2D(trajectories) {
  const canvas = document.getElementById('canvas-2d');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  let maxCoord = 0;
  trajectories.forEach(traj => {
    traj.forEach(pt => {
      maxCoord = Math.max(maxCoord, Math.abs(pt[0]), Math.abs(pt[1]));
    });
  });

  const scale = (Math.min(canvas.width, canvas.height) / 2) / (maxCoord * 1.2 || 1);
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  // Draw subtle grid
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let i = -5; i <= 5; i++) {
    const gx = cx + (i * canvas.width / 10);
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, canvas.height); ctx.stroke();
    const gy = cy + (i * canvas.height / 10);
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(canvas.width, gy); ctx.stroke();
  }

  // Draw origin
  ctx.fillStyle = 'rgba(110,231,183,0.3)';
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();

  // Draw trajectories
  ctx.lineWidth = 1;
  trajectories.forEach((traj, i) => {
    const hue = (i * 137.5) % 360;
    ctx.strokeStyle = 'hsla(' + hue + ', 60%, 65%, 0.35)';
    ctx.beginPath();
    ctx.moveTo(cx + traj[0][0] * scale, cy + traj[0][1] * scale);
    for (let j = 1; j < traj.length; j++) {
      ctx.lineTo(cx + traj[j][0] * scale, cy + traj[j][1] * scale);
    }
    ctx.stroke();

    // Draw final position dot
    const last = traj[traj.length - 1];
    ctx.fillStyle = 'hsla(' + hue + ', 60%, 65%, 0.7)';
    ctx.beginPath();
    ctx.arc(cx + last[0] * scale, cy + last[1] * scale, 2, 0, Math.PI * 2);
    ctx.fill();
  });
}

function render3D(trajectories) {
  const container = document.getElementById('canvas-3d');
  if (!container) return;

  // Clean up previous renderer
  if (threeRenderer) {
    threeRenderer.renderer.dispose();
    threeRenderer.scene.clear();
    container.innerHTML = '';
    threeRenderer = null;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  // Axes
  const axesHelper = new THREE.AxesHelper(5);
  scene.add(axesHelper);

  // Find scale
  let maxCoord = 0;
  trajectories.forEach(traj => {
    traj.forEach(pt => {
      maxCoord = Math.max(maxCoord, Math.abs(pt[0]), Math.abs(pt[1]), Math.abs(pt[2]));
    });
  });
  const scale = 10 / (maxCoord || 1);

  // Add trajectories
  trajectories.forEach((traj, i) => {
    const hue = (i * 137.5) % 360;
    const material = new THREE.LineBasicMaterial({
      color: new THREE.Color('hsl(' + hue + ', 60%, 65%)'),
      transparent: true, opacity: 0.4
    });
    const points = traj.map(pt => new THREE.Vector3(pt[0] * scale, pt[1] * scale, pt[2] * scale));
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    scene.add(new THREE.Line(geometry, material));
  });

  camera.position.set(15, 12, 18);
  camera.lookAt(0, 0, 0);

  threeRenderer = { scene, camera, renderer };

  let angle = 0;
  function animate() {
    if (!document.getElementById('canvas-3d')) return;
    requestAnimationFrame(animate);
    angle += 0.003;
    camera.position.x = 20 * Math.cos(angle);
    camera.position.z = 20 * Math.sin(angle);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  animate();
}
