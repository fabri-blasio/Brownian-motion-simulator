# Project: Interactive Brownian Motion & Jet Exhaust Diffusion Web App

## 1. Overview
Build an interactive, multi-page frontend web application (React or Vue) that simulates and visualizes the Brownian motion of aircraft engine soot particles. The app will serve as an educational dashboard to compare classical theoretical physics (Stokes-Einstein theory) against numerical stochastic simulations (Langevin dynamics).

## 2. Tech Stack Recommendations
* **Framework**: React.js with a routing library (e.g., React Router) to handle the multi-page architecture.
* **State Management**: Context API or Zustand to maintain simulation states across pages.
* **Visualization (Particles)**: Three.js (via React Three Fiber) for the 3D particle cloud, with a toggleable 2D HTML5 `<canvas>` fallback.
* **Charting**: Plotly.js or Chart.js for real-time scientific graphing of Mean Square Displacement (MSD) and trajectories.
* **Styling**: Tailwind CSS for a clean, dashboard-style UI.

---

## 3. Physical Assumptions & Model Limitations
To properly contextualize the simulation for the user, the application must explicitly state the assumptions that make this mathematical model computationally viable but physically idealized. Include a dedicated "Model Assumptions" info-panel on the Home and Sandbox pages detailing the following:

* [cite_start]**Particle Shape:** The model assumes all soot particles are perfect spheres[cite: 25]. [cite_start]In reality, aircraft soot exists as complex, non-ideal, fractal-like aggregates[cite: 25, 521].
* [cite_start]**Isolated Motion:** The simulation ignores inter-particle interactions (collisions, agglomeration) and external forces (such as gravity or electric fields) to isolate pure Brownian motion[cite: 70].
* [cite_start]**Fluid Dynamics:** The fluid medium is assumed to be uniform, stationary, and non-turbulent[cite: 518]. [cite_start]It does not account for the highly complex, non-equilibrium flow dynamics of an actual jet engine exhaust plume[cite: 518, 521].
* [cite_start]**Stochastic Forcing:** The random thermal molecular collisions are modeled as perfect Gaussian-distributed white noise[cite: 86].

---

## 4. Site Architecture & Navigation
Implement a persistent top navigation bar with links to four distinct pages:

### Page 1: Home (Context & Theory)
* [cite_start]**Hero Section:** Explain that soot consists of nanoscale aggregates (10-100 nm) released directly from engine nozzles during incomplete combustion[cite: 24].
* **The "Why":** Detail the impacts. [cite_start]Because of their small size, soot particles penetrate deep into human pulmonary regions[cite: 26]. [cite_start]Dispersed in the atmosphere, they alter radiative forcing (climate change) and act as nucleation sites for contrails[cite: 27, 28].
* [cite_start]**The "How":** Explain that modeling this motion requires balancing computational cost with physical accuracy[cite: 37]. [cite_start]The app compares standard Langevin algorithms against Stokes-Einstein theoretical predictions under extreme jet exhaust conditions[cite: 39, 44].

### Page 2: Guided Case Studies (The 4 Tasks)
Create a scrolling, narrative-driven page that walks the user through four specific preset studies to isolate physical variables. Each section should display a static/pre-calculated chart and a brief explanation:
* [cite_start]**Task I (The Baseline):** Water medium, 300 K, 500 nm[cite: 196]. [cite_start]Compares timesteps (5, 10, 35, 50 s)[cite: 159]. [cite_start]Shows how numerical resolution impacts the trajectory[cite: 159].
* [cite_start]**Task II (Medium Shift):** Air medium, 300 K, 500 nm, 5 s timestep[cite: 298, 302]. [cite_start]Shows a massive leap in diffusion because air viscosity is roughly two orders of magnitude lower than water[cite: 293].
* [cite_start]**Task III (Jet Exhaust Temperature):** Air medium, 1800 K, 500 nm, 5 s timestep[cite: 360]. [cite_start]Demonstrates how elevated thermal kinetic energy increases particle mobility[cite: 539].
* [cite_start]**Task IV (Size Matters):** Air medium, 1800 K, varying sizes (20, 40, 60, 80 nm), 5 s timestep[cite: 438]. [cite_start]Plots Diffusion vs. Particle Size, demonstrating the inverse relationship[cite: 512].

### Page 3: Interactive Sandbox
This is the fully unlocked simulator where users can test custom configurations and immediately see the results.
* **Sidebar Controls (Changeable Parameters):**
    * **Medium / Altitude (Viscosity $\mu$):** Dropdown.
        * *Water (300 K):* 0.853e-3 Pa·s
        * *Air (Sea Level, 300 K):* 1.85e-5 Pa·s
        * *Air (Cruising Altitude / Cold):* 1.4e-5 Pa·s (approximate)
        * *Air (Jet Exhaust, 1800 K):* 5.87e-5 Pa·s
    * **Temperature ($T$):** Slider (200 K to 2000 K). Controls the thermal kinetic energy.
    * **Particle Diameter ($d_p$):** Slider (10 nm to 500 nm). Controls the mass and friction coefficient.
    * **Timestep ($\Delta t$):** Slider (1 s to 50 s). Controls the numerical resolution of the simulation[cite: 543].
* **Main UI - Visualizer:** * A toggle switch for "2D View" vs "3D View".
    * Simulates ~500 particles moving away from an origin point.
* **Main UI - "Confidence Gauge":** * A dynamic UI indicator (e.g., a colored bar from Green to Red). [cite_start]Langevin dynamics lose accuracy under extreme conditions (very high temperatures, tiny particles, large timesteps) due to numerical errors from finite timesteps[cite: 517, 518]. If the user selects >1500 K, <40 nm, and >30 s, the gauge should turn red to indicate high error margins.
* [cite_start]**Main UI - Live Charts:** * Plot the simulated Mean Square Displacement (jagged line) versus the theoretical Stokes-Einstein calculation (straight dashed line representing $6Dt$)[cite: 112, 114].

### Page 4: Macroscopic Estimations (Avogadro's Number)
Demonstrate how the macroscopic Avogadro constant ($N_A$) can be derived from microscopic stochastic motion[cite: 34].
* [cite_start]Display the accepted value: 6.022e23 mol⁻¹[cite: 129].
* [cite_start]Show the live $N_A$ estimate based on the current Sandbox parameters[cite: 511].
* **Interactive Chart:** Plot the estimated $N_A$ (Y-axis) vs. Simulation Timestep (X-axis) with a horizontal dashed line at the accepted value to visualize the error percentage visually.

---

## 5. Mathematical Implementation Guide
You must translate the physics logic from these Langevin dynamics into the JavaScript state to power the charts and the visualizer. Use the Box-Muller transform to generate standard normal random variables (since JS lacks a built-in normal distribution generator).

**Base Constants:**
* Universal Gas Constant: $R = 8.314$ J/(mol·K)
* Boltzmann Constant: $k_B = 1.38 \times 10^{-23}$ J/K
* Soot Density: $\rho_p = 1800$ kg/m³

**Per-Timestep Updates ($\Delta t$):**
1. **Particle Mass:** $m = \rho_p \cdot (\frac{\pi}{6}) d_p^3$
2. [cite_start]**Mass-normalized friction coefficient:** $\alpha = \frac{18\mu}{\rho_p d_p^2}$ [cite: 80]
3. **Stochastic Variances** ($G, H, I$):
   * [cite_start]$G = \frac{k_B T}{m}(1 - e^{-2\alpha\Delta t})$ [cite: 95]
   * [cite_start]$H = \frac{k_B T}{m}\alpha^{-1}(1 - e^{-\alpha\Delta t})^2$ [cite: 95]
   * [cite_start]$I = \frac{k_B T}{m}\alpha^{-2}(2\alpha\Delta t - 3 + 4e^{-\alpha\Delta t} - e^{-2\alpha\Delta t})$ [cite: 96]
4. [cite_start]**Integration (Loop):** Generate random Gaussian vectors $Y_1$ and $Y_2$[cite: 92].
   * Velocity increment: $V = \sqrt{G} \cdot Y_1$ [cite: 89]
   * [cite_start]Displacement increment: $R = (\frac{H}{\sqrt{G}}) \cdot Y_1 + \sqrt{I - \frac{H^2}{G}} \cdot Y_2$ [cite: 89]
   * [cite_start]Update Velocity: $v(t+\Delta t) = V + v(t)e^{-\alpha\Delta t}$ [cite: 72]
   * Update Position: $r(t+\Delta t) = R + r(t) + \frac{v(t)}{\alpha}(1 - e^{-\alpha\Delta t})$ [cite: 73]

**Validation Theories:**
* [cite_start]**Mean Square Displacement:** $\langle x^2(t) \rangle = 6 D_{est} t$ (Extract $D_{est}$ from the slope) [cite: 112]
* [cite_start]**Stokes-Einstein Diffusion:** $D_{theory} = \frac{k_B T}{3 \pi \mu d_p}$ [cite: 122]
* [cite_start]**Avogadro Estimation:** $N_{A_{est}} = \frac{RT}{3\pi\mu d_p D_{est}}$ [cite: 127]