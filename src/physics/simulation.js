import { K_B, R_GAS, RHO_SOOT } from './constants.js';

// Box-Muller transform to generate Gaussian (normal) random numbers
function randomGaussian() {
  let u = 0, v = 0;
  while(u === 0) u = Math.random(); // Converting [0,1) to (0,1)
  while(v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function randomGaussian3D() {
  return [randomGaussian(), randomGaussian(), randomGaussian()];
}

export function getCoeffs(alpha, dt, T, m) {
  const eadt = Math.exp(-alpha * dt);
  const ea2dt = Math.exp(-2 * alpha * dt);
  const G = (K_B * T / m) * (1 - ea2dt);
  const H = (K_B * T / m) * (1 / alpha) * Math.pow((1 - eadt), 2);
  const I = (K_B * T / m) * (1 / Math.pow(alpha, 2)) * (2 * alpha * dt - 3 + 4 * eadt - ea2dt);
  return { G, H, I, eadt };
}

export function simulateParticle(N, dt, visc, T, dp) {
  const Vp = (Math.PI / 6) * Math.pow(dp, 3);
  const m = RHO_SOOT * Vp;
  const alpha = 18 * visc / (RHO_SOOT * Math.pow(dp, 2));

  const { G, H, I, eadt } = getCoeffs(alpha, dt, T, m);
  
  const sqrtG = Math.sqrt(G);
  const sqrtIH2G = Math.sqrt(Math.max(I - (H * H) / G, 0.0));

  let v = [0, 0, 0];
  let r = [0, 0, 0];
  
  const traj = [ [...r] ]; // Array of [x,y,z]

  for (let i = 1; i < N; i++) {
    const Y1 = randomGaussian3D();
    const Y2 = randomGaussian3D();

    const dV = [Y1[0]*sqrtG, Y1[1]*sqrtG, Y1[2]*sqrtG];
    const dR = [
      Y1[0] * (H / sqrtG) + Y2[0] * sqrtIH2G,
      Y1[1] * (H / sqrtG) + Y2[1] * sqrtIH2G,
      Y1[2] * (H / sqrtG) + Y2[2] * sqrtIH2G
    ];

    v = [
      v[0] * eadt + dV[0],
      v[1] * eadt + dV[1],
      v[2] * eadt + dV[2]
    ];

    r = [
      r[0] + dR[0] + (v[0] / alpha) * (1 - eadt),
      r[1] + dR[1] + (v[1] / alpha) * (1 - eadt),
      r[2] + dR[2] + (v[2] / alpha) * (1 - eadt)
    ];

    traj.push([...r]);
  }

  return traj;
}

export function stokesEinsteinD(T, visc, dp) {
  const f = 3 * Math.PI * visc * dp;
  return K_B * T / f;
}

export function computeMSD(trajectories) {
  // trajectories is an array of particle trajectories
  // each trajectory is an array of [x,y,z] positions
  if (!trajectories || trajectories.length === 0) return [];
  
  const N = trajectories[0].length;
  const n_trials = trajectories.length;
  const msd = new Array(N).fill(0);

  for (let t = 0; t < N; t++) {
    let sumSq = 0;
    for (let p = 0; p < n_trials; p++) {
      const p0 = trajectories[p][0];
      const pt = trajectories[p][t];
      const dx = pt[0] - p0[0];
      const dy = pt[1] - p0[1];
      const dz = pt[2] - p0[2];
      sumSq += (dx*dx + dy*dy + dz*dz);
    }
    msd[t] = sumSq / n_trials;
  }
  return msd;
}

export function calculateDest(msd, dt) {
  // Fit slope of MSD = 6 * D * t
  // Simple linear regression through origin for t > 0
  let sumXY = 0;
  let sumX2 = 0;
  for (let i = 1; i < msd.length; i++) {
    const t = i * dt;
    sumXY += t * msd[i];
    sumX2 += t * t;
  }
  if (sumX2 === 0) return 0;
  const slope = sumXY / sumX2;
  return slope / 6.0;
}

export function estimateAvogadro(T, visc, dp, D_est) {
  // N_A = RT / (3 * pi * visc * dp * D_est)
  return (R_GAS * T) / (3 * Math.PI * visc * dp * D_est);
}

// Function to run multiple particles (useful for worker)
export function runSimulationBatch(n_particles, steps, dt, visc, T, dp) {
  const trajectories = [];
  for (let i = 0; i < n_particles; i++) {
    trajectories.push(simulateParticle(steps, dt, visc, T, dp));
  }
  return trajectories;
}
