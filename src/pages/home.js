export function renderHome(container) {
  container.innerHTML = `
    <div class="hero" style="position:relative; padding:4rem 0 2.5rem; text-align:center; min-height:260px; overflow:hidden;">
      <canvas id="bg-particles" style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:0; pointer-events:none;"></canvas>
      <div style="position:relative; z-index:1;">
        <h1>Brownian Motion of Aircraft Engine Soot</h1>
        <p class="lead" style="max-width: 700px; margin: 0 auto;">
          An interactive exploration of Langevin dynamics for modeling the diffusion of nanoscale soot particles emitted by jet engines.
        </p>
      </div>
    </div>

    <!-- Section 1: Introduction -->
    <div class="section">
      <span class="section-label">Introduction</span>
      <h2>What Is Soot and Why Does It Matter?</h2>
      <p>
        The continuous growth of global aviation has raised concerns about the environmental and health impacts of engine emissions. One primary byproduct of incomplete hydrocarbon combustion in jet engines is <strong>soot</strong> &mdash; non-volatile particulate matter (nvPM) released directly from engine nozzles.
      </p>
      <p>
        Aircraft soot consists of nanoscale aggregates typically ranging from <strong>10 to 100 nm</strong>, depending on engine thrust, environmental conditions, and fuel mixture. Given their extremely small size, these particles can:
      </p>
      <div class="grid-3">
        <div class="card">
          <h3>Health Risks</h3>
          <p>Penetrate deep into human pulmonary regions, posing cardiovascular and respiratory risks due to their nanoscale transport properties.</p>
        </div>
        <div class="card">
          <h3>Climate Impact</h3>
          <p>Alter the Earth's radiative forcing when dispersed in the upper atmosphere, contributing to broader climate change through enhanced light absorption.</p>
        </div>
        <div class="card">
          <h3>Contrail Formation</h3>
          <p>Act as nucleation sites for the formation of contrails and cirrus clouds, further affecting atmospheric and weather processes.</p>
        </div>
      </div>
    </div>

    <!-- Section 2: Brownian Motion History -->
    <div class="section">
      <span class="section-label">Historical Background</span>
      <h2>From Pollen Grains to Atoms</h2>
      <p>
        In 1827, botanist Robert Brown observed that pollen grains suspended in water displayed irregular, jittery motion under a microscope. This phenomenon remained unexplained for nearly 80 years until <strong>Albert Einstein</strong> showed in 1905 that the random motion results from collisions with surrounding molecules. Einstein's theory linked particle motion to molecular thermal kinetic energy and predicted the diffusion coefficient.
      </p>
      <p>
        A few years later, <strong>Jean Perrin</strong> experimentally confirmed this theory by measuring particle displacements and using them to determine Avogadro's number &mdash; providing one of the strongest early proofs for the existence of atoms.
      </p>
    </div>

    <!-- Section 3: Langevin Dynamics -->
    <div class="section">
      <span class="section-label">Theoretical Framework</span>
      <h2>The Langevin Equation</h2>
      <p>
        The motion of a soot particle is governed by the <strong>Langevin equation</strong>, introduced by Paul Langevin in 1908. It describes particle motion by balancing deterministic viscous drag with stochastic forces from random molecular collisions:
      </p>
      <div class="equation-block">
        $$ m\\dot{\\mathbf{v}} = -f(\\mathbf{v} - \\mathbf{w}) + \\sum \\mathbf{F}_{\\text{ext}} + \\sum \\mathbf{F}_{i,j} + \\mathbf{F}_{B} $$
      </div>
      <p>
        where \\(m\\) is particle mass, \\(f\\) is the friction coefficient, \\(\\mathbf{v}\\) is the particle velocity, \\(\\mathbf{w}\\) is the fluid velocity, and \\(\\mathbf{F}_{B}\\) is the stochastic Brownian force.
      </p>
      <p>
        In this simulation, we neglect external and inter-particle forces to isolate pure Brownian motion. The Langevin equation is then analytically integrated over a finite time step \\(\\Delta t\\), yielding discrete update equations:
      </p>

      <div class="grid-2">
        <div class="card">
          <h3>Velocity Update</h3>
          <div class="equation-block">
            $$ \\mathbf{v}(t + \\Delta t) = \\mathbf{V} + \\mathbf{v}(t) \\, e^{-\\alpha \\Delta t} $$
          </div>
          <p style="font-size:0.85rem;">The particle velocity decays exponentially due to viscous drag, while \\(\\mathbf{V}\\) adds a stochastic kick from molecular collisions.</p>
        </div>
        <div class="card">
          <h3>Position Update</h3>
          <div class="equation-block">
            $$ \\mathbf{r}(t + \\Delta t) = \\mathbf{R} + \\mathbf{r}(t) + \\frac{\\mathbf{v}(t)}{\\alpha}(1 - e^{-\\alpha \\Delta t}) $$
          </div>
          <p style="font-size:0.85rem;">Position is updated using the stochastic displacement \\(\\mathbf{R}\\) plus the deterministic drift from the current velocity.</p>
        </div>
      </div>

      <p style="margin-top:1.5rem;">
        The <strong>mass-normalized friction coefficient</strong> \\(\\alpha\\) characterizes how quickly the particle velocity decays:
      </p>
      <div class="equation-block">
        $$ \\alpha = \\frac{18\\mu}{\\rho_p \\, d_p^2} $$
      </div>
      <p>
        where \\(\\mu\\) is the dynamic viscosity, \\(\\rho_p\\) is the particle density (1800 kg/m&sup3; for soot), and \\(d_p\\) is the particle diameter.
      </p>
    </div>

    <!-- Section 4: Stochastic Terms -->
    <div class="section">
      <span class="section-label">Stochastic Forcing</span>
      <h2>The G, H, I Variance Parameters</h2>
      <p>
        The stochastic terms \\(\\mathbf{V}\\) and \\(\\mathbf{R}\\) arise from the continuous bombardment of the particle by surrounding fluid molecules. They are modeled using independent Gaussian random variables \\(Y_1, \\ldots, Y_6\\) with zero mean and unit variance:
      </p>

      <div class="equation-block">
        $$ \\mathbf{V} = \\sqrt{G} \\begin{pmatrix} Y_1 \\\\ Y_2 \\\\ Y_3 \\end{pmatrix}, \\qquad
        \\mathbf{R} = \\frac{H}{\\sqrt{G}} \\begin{pmatrix} Y_1 \\\\ Y_2 \\\\ Y_3 \\end{pmatrix} + \\sqrt{I - \\frac{H^2}{G}} \\begin{pmatrix} Y_4 \\\\ Y_5 \\\\ Y_6 \\end{pmatrix} $$
      </div>

      <p>The parameters \\(G\\), \\(H\\), and \\(I\\) define the variances and covariance of these stochastic terms:</p>

      <div class="grid-3">
        <div class="card" style="text-align:center;">
          <h3 style="color:var(--accent);">G</h3>
          <p style="font-size:0.78rem; color:var(--text-dim);">Variance of stochastic velocity</p>
          <div class="equation-block" style="margin:0.75rem 0;">
            $$ G = \\frac{k_B T}{m}\\left(1 - e^{-2\\alpha \\Delta t}\\right) $$
          </div>
        </div>
        <div class="card" style="text-align:center;">
          <h3 style="color:var(--accent);">H</h3>
          <p style="font-size:0.78rem; color:var(--text-dim);">Velocity–displacement covariance</p>
          <div class="equation-block" style="margin:0.75rem 0;">
            $$ H = \\frac{k_B T}{m}\\alpha^{-1}\\left(1 - e^{-\\alpha \\Delta t}\\right)^2 $$
          </div>
        </div>
        <div class="card" style="text-align:center;">
          <h3 style="color:var(--accent);">I</h3>
          <p style="font-size:0.78rem; color:var(--text-dim);">Variance of stochastic displacement</p>
          <div class="equation-block" style="margin:0.75rem 0;">
            $$ I = \\frac{k_B T}{m}\\alpha^{-2}\\left(2\\alpha\\Delta t - 3 + 4e^{-\\alpha\\Delta t} - e^{-2\\alpha\\Delta t}\\right) $$
          </div>
        </div>
      </div>
    </div>

    <!-- Section 5: Validation -->
    <div class="section">
      <span class="section-label">Validation</span>
      <h2>Stokes&ndash;Einstein Comparison</h2>
      <p>
        To validate the simulation, the diffusion coefficient estimated from trajectories is compared against the <strong>Stokes&ndash;Einstein prediction</strong>. The mean square displacement (MSD) is computed from simulated trajectories:
      </p>
      <div class="equation-block">
        $$ \\overline{x^2} = \\frac{1}{M} \\sum_{n=1}^{M} \\left\\| \\mathbf{r}_n(t) - \\mathbf{r}_n(0) \\right\\|^2 $$
      </div>
      <p>
        For diffusive motion in three dimensions, MSD is linearly related to the diffusion coefficient:
      </p>
      <div class="equation-block">
        $$ \\langle x^2(t) \\rangle = 6Dt $$
      </div>
      <p>
        The theoretical Stokes&ndash;Einstein diffusion coefficient provides the baseline for comparison:
      </p>
      <div class="equation-block">
        $$ D_{\\text{Stokes-Einstein}} = \\frac{k_B T}{3 \\pi \\mu \\, d_p} $$
      </div>
      <p>
        Furthermore, by rearranging this relation, we can estimate <strong>Avogadro's number</strong> purely from microscopic stochastic motion:
      </p>
      <div class="equation-block">
        $$ N_A = \\frac{RT}{3\\pi\\mu \\, d_p \\, D} $$
      </div>
    </div>

    <!-- Section 6: Model Assumptions -->
    <div class="section">
      <span class="section-label">Assumptions</span>
      <h2>Model Limitations</h2>
      <p>The following simplifying assumptions make the model computationally tractable but physically idealized:</p>
      <ul class="assumptions-list">
        <li><strong>Spherical particles</strong> &mdash; Soot is modeled as perfect spheres, though real aircraft soot exists as complex, fractal-like aggregates.</li>
        <li><strong>Isolated motion</strong> &mdash; Inter-particle interactions (collisions, agglomeration) and external forces (gravity, electric fields) are neglected.</li>
        <li><strong>Uniform fluid</strong> &mdash; The medium is assumed stationary, uniform, and non-turbulent &mdash; far from the complex, non-equilibrium flow of an actual jet exhaust plume.</li>
        <li><strong>Gaussian white noise</strong> &mdash; Thermal molecular collisions are modeled as perfectly Gaussian-distributed random forcing.</li>
      </ul>
    </div>

    <!-- CTA -->
    <div style="text-align:center; padding: 2rem 0;">
      <p style="margin-bottom: 1rem;">Ready to explore the physics?</p>
      <a href="#/cases" class="btn" style="display:inline-block; text-decoration:none; width:auto; padding: 0.75rem 2rem;">View Case Studies &rarr;</a>
    </div>

  `;

  initHeroCanvas();
}

function initHeroCanvas() {
  const canvas = document.getElementById('bg-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const heroEl = canvas.parentElement;

  const dpr = window.devicePixelRatio || 1;

  const resize = () => {
    const rect = heroEl.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  // Use CSS dimensions for particle positions
  const w = () => heroEl.getBoundingClientRect().width;
  const h = () => heroEl.getBoundingClientRect().height;

  const particles = [];
  for (let i = 0; i < 100; i++) {
    particles.push({
      x: Math.random() * w(),
      y: Math.random() * h(),
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 2.5 + 1,
      opacity: Math.random() * 0.5 + 0.3
    });
  }

  function animate() {
    if (!document.getElementById('bg-particles')) return;
    const cw = w();
    const ch = h();
    ctx.clearRect(0, 0, cw, ch);

    particles.forEach(p => {
      p.x += p.vx + (Math.random() - 0.5) * 1.8;
      p.y += p.vy + (Math.random() - 0.5) * 1.8;

      if (p.x < 0) p.x = cw;
      if (p.x > cw) p.x = 0;
      if (p.y < 0) p.y = ch;
      if (p.y > ch) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(110, 231, 183, ' + p.opacity + ')';
      ctx.fill();
    });

    // Faint connecting lines between nearby particles
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = 'rgba(110, 231, 183, ' + (0.12 * (1 - dist / 100)) + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(animate);
  }
  animate();
}
