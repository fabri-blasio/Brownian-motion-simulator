# Brownian Motion Simulator

An interactive web-based simulator for modeling the Brownian diffusion of aircraft engine soot particles using **Langevin dynamics**.

Test it out here: [Brownian Motion Simulator](https://brownian-motion-simulator.vercel.app/)

![Brownian Motion](https://img.shields.io/badge/Physics-Brownian%20Motion-6ee7b7?style=flat-square)
![Vite](https://img.shields.io/badge/Built%20with-Vite-646cff?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

## Overview

This simulator models the stochastic motion of nanoscale soot particles (10–100 nm) emitted by jet engines. It uses the **Langevin equation** — a stochastic differential equation that balances viscous drag against random thermal forcing — to compute particle trajectories in three dimensions.

The simulated results are validated against the **Stokes–Einstein** theoretical prediction for diffusion coefficients, and can even be used to estimate **Avogadro's number** from first principles.

## Features

### Theory Page
- Comprehensive explanation of Brownian motion theory
- Full derivation of the Langevin equation and its analytical integration
- Interactive animated particle background
- KaTeX-rendered mathematical equations (G, H, I variance parameters, Stokes–Einstein relation)

### Case Studies
Four guided numerical experiments that systematically isolate key physical variables:
- **Task I** — Timestep resolution study (Δt = 5, 10, 35, 50 s) in water
- **Task II** — Medium comparison (water vs. air at 300 K)
- **Task III** — Temperature effects (300 K vs. 1800 K jet exhaust)
- **Task IV** — Particle size sweep (20–80 nm diameter)

### Interactive Sandbox
- Fully configurable simulation parameters (medium, temperature, particle diameter, timestep, particle count)
- Real-time 3D trajectory visualization (Three.js) and 2D projection view
- Live MSD chart comparing simulation against Stokes–Einstein theory
- Model confidence gauge indicating numerical accuracy
- Computed diffusion coefficient with error analysis

### Avogadro's Number Estimation
- Independent simulation module with its own parameter controls
- Derives N_A from microscopic stochastic motion using the Stokes–Einstein relation
- Convergence analysis chart (N_A vs. timestep)
- Detailed results table with per-timestep error breakdown

## Tech Stack

- **Vite** — Fast build tool and dev server
- **Vanilla JavaScript** — No framework overhead
- **Chart.js** — Scientific plotting (MSD charts, bar comparisons)
- **Three.js** — 3D trajectory visualization
- **KaTeX** — LaTeX math rendering in the browser
- **CSS** — Custom dark-mode design system with glassmorphism

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build
```

The app will be available at `http://localhost:3000/`.

## Physics Background

The core simulation solves the Langevin equation:

$$m\dot{\mathbf{v}} = -f(\mathbf{v} - \mathbf{w}) + \mathbf{F}_B$$

where the Brownian force F_B is modeled using Gaussian white noise. The equation is analytically integrated over discrete timesteps using the G, H, I variance framework, producing correlated stochastic velocity and displacement updates.

The diffusion coefficient is validated against:

$$D = \frac{k_B T}{3\pi\mu\,d_p}$$

## Project Structure

```
├── index.html              # Entry point with KaTeX CDN
├── src/
│   ├── main.js             # App initialization
│   ├── router.js            # Hash-based SPA router
│   ├── styles/
│   │   └── index.css        # Design system (dark mode, glassmorphism)
│   ├── pages/
│   │   ├── home.js          # Theory page with particle animation
│   │   ├── cases.js         # Guided case studies
│   │   ├── sandbox.js       # Interactive simulator
│   │   └── avogadro.js      # Avogadro estimation tool
│   └── physics/
│       ├── simulation.js    # Langevin integrator, MSD, diffusion calculations
│       └── constants.js     # Physical constants and medium properties
├── code.py                  # Reference Python implementation
└── template_basic.tex       # LaTeX theory documentation
```

## Author

Created by **Fabrizio Blasio** — [fabrizioblasio.com](https://fabrizioblasio.com) — 2026 
