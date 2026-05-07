// Physical constants
export const K_B = 1.38e-23;         // Boltzmann constant [J/K]
export const R_GAS = 8.314462618;    // universal gas constant [J/(mol*K)]
export const RHO_SOOT = 1800;        // soot density [kg/m^3]

// Environments (Mediums)
export const MEDIUMS = {
  water: {
    id: 'water',
    name: 'Water (300 K)',
    visc: 0.853e-3, // Pa*s
    defaultTemp: 300,
  },
  air_sl: {
    id: 'air_sl',
    name: 'Air (Sea Level, 300 K)',
    visc: 1.85e-5, // Pa*s
    defaultTemp: 300,
  },
  air_cruise: {
    id: 'air_cruise',
    name: 'Air (Cruising Altitude, Cold)',
    visc: 1.4e-5, // Pa*s
    defaultTemp: 220,
  },
  jet_exhaust: {
    id: 'jet_exhaust',
    name: 'Air (Jet Exhaust, 1800 K)',
    visc: 5.87e-5, // Pa*s
    defaultTemp: 1800,
  }
};
