# Honda CD 70 • Motorcycle Physics & Dynamics Simulator

[![HTML5](https://img.shields.io/badge/HTML5-Vanilla-E34F26?logo=html5&logoColor=white)](index.html)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?logo=javascript&logoColor=black)](cd70_lab.js)
[![Dependencies](https://img.shields.io/badge/Dependencies-Zero%20(Runs%20Offline)-brightgreen)](#quick-start)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An interactive, zero-dependency internal combustion engine and vehicle dynamics simulator dedicated to the **Honda CD 70** commuter motorcycle (Atlas Honda 72cc 4-stroke OHC), built for physics/engineering students and curious developers.

It models real-time **4-stroke engine kinematics**, **thermodynamic heat transfer**, **4T 20W-40 oil viscosity curves**, **convective fin air-cooling**, **independent front/rear drum brakes with longitudinal deceleration weight transfer**, **tire-road friction**, **road speed breakers & suspension ODEs**, and **multi-plate wet clutch wear** directly in the browser.

---

## Quick Start

1. **Clone or download** this repository:
   ```bash
   git clone https://github.com/omerktk/honda-cd70-physics-simulator.git
   cd honda-cd70-physics-simulator
   ```
2. Double-click **`index.html`** in any modern web browser (Chrome, Edge, Firefox, Safari).
3. No build step, backend, or internet connection required — everything runs locally in your browser!

---

## Persistent Visual Cockpit Dock (Sidebar / Footer)

The telemetry indicators and dual simulation canvases stay pinned while you adjust controls:
- **Sidebar Mode (Default):** Pinned along the right edge (`420px` width) with a stacked 2-column HUD grid and both engine & road canvases.
- **Footer Mode:** Click **`[ Dock: Sidebar ]`** to switch to a full-width bottom-docked layout.
- **Minimize / Expand:** Click **`[ Minimize ]`** to collapse into a slim status strip with a live speed/RPM ticker.

---

## Interactive Controls Deck

1. **Powertrain, Throttle & Wet Clutch:** Ignition switch, 4-speed constant-mesh gearbox (`N`, `1`, `2`, `3`, `4`), dual throttle control (rotary twist grip + horizontal slider), and wet clutch friction zone.
2. **Independent Drum Brakes, Slope & Weight:** Front handlebar lever (`0–350 N`), rear foot pedal (`0–350 N`), dynamic weight transfer indicator ($N_F / N_R$), road slope (`-10°` to `+15°`), and rider weight (`40–150 kg`).
3. **Weather, Surface Grip & Suspension:** Ambient temperature (`-10°C` to `+50°C`) with seasonal presets, road surfaces (Dry Asphalt, Wet Tarmac, Loose Gravel, Black Ice), speed breakers (None, `8 cm`, `14 cm`), and suspension tuning (Soft, Stock, Stiff).
4. **4T Engine Oil & Fuel Tank:** 4T 20W-40 viscosity readout, oil health meter, `[ Oil Change ]` service button, fuel tank (`8.5 L` capacity including `1.0 L` reserve), and quick refill controls.

---

## Core Physics & Thermodynamic Models

### 1. 4T Engine Oil Lubrication Dynamics (Walther-MacCoull Model)
$$\nu(T_{\text{oil}}) = \max\left(3.8,\; \min\left(220,\; 14.5 \cdot \left(\frac{100}{T_{\text{oil}}}\right)^{2.4}\right)\right)$$
- **Cold Oil (20°C–30°C, ~145 cSt):** High viscous fluid drag torque resists crankshaft rotation.
- **Optimal Hydrodynamic Film (80°C–110°C, 12–15 cSt):** Full journal bearing protection ($\mu \approx 0.005$).
- **Thermal Shear (>135°C, <5 cSt):** Boundary-layer friction and rapid oil degradation (`100% -> 0%`).
- **Oil Starvation Seizure:** Depleted oil triggers connecting-rod bearing lockup (`OIL_STARVATION`); use **`[ Oil Change ]`** to service.

### 2. Convective Air-Cooling & Newton's Cooling Law
- Velocity-dependent convective heat transfer coefficient:
  $$h(v) = h_0 \cdot \left(1 + 0.18 \cdot v_{\text{speed}}^{0.65}\right)$$
  At standstill (`0 km/h`), airflow factor is `1.0x`; at cruising speed (`60–80 km/h`), forced convection reaches `5x–6x`.
- When the engine is **OFF**, thermal mass follows Newton's cooling law:
  $$\frac{dT}{dt} = -\frac{h(v) \cdot A}{M \cdot C_p}(T_{\text{eng}} - T_{\text{amb}})$$

### 3. Independent Drum Brakes & Dynamic Load Transfer
$$\Delta N = \frac{M \cdot a_{\text{decel}} \cdot h_{\text{CG}}}{L_{\text{wheelbase}}}$$
- Under hard braking, front tire normal load ($N_F$) increases up to ~85% while rear tire normal load ($N_R$) unloads below ~15%, making rear wheel lockup easy.
- Hard front braking on low-friction wet tarmac ($\mu < 0.5$) triggers front-wheel washout with sparks and activates the **`[ Pick Up Bike ]`** recovery action.

### 4. Road Speed Breakers & Suspension ODE
- Simulates a mass-spring-damper system over `8 cm` city breakers and `14 cm` severe speed humps with Soft, Stock, and Stiff damping curves, vertical G-force spikes, and chassis pitch oscillations.

---

## Project Structure

```text
honda-cd70-physics-simulator/
├── index.html        # Simulator UI, controls deck, telemetry HUD & cockpit dock
├── cd70_lab.js       # Vehicle dynamics, thermodynamic, lubrication & canvas engine
├── style.css         # Responsive dashboard, cockpit dock & telemetry styling
├── CONTRIBUTING.md   # Contribution guidelines
├── LICENSE           # MIT License
└── README.md         # Engineering formulas & documentation
```

---

## License

Released under the [MIT License](LICENSE).
