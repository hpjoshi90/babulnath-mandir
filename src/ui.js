import { BASE_ELEV_M } from './terrain.js';

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/**
 * Wires the minimal heritage HUD: compass heading, live zone + ASL elevation,
 * Walk/Fly button, Morning Darshan / Evening Aarti toggle, and 1-5 preset buttons.
 */
export function createUI({ controls, lighting }) {
  const zoneEl = document.getElementById('zone-label');
  const elevEl = document.getElementById('elev-label');
  const compassArrow = document.getElementById('compass-arrow');
  const compassText = document.getElementById('compass-text');

  const btnMode = document.getElementById('btn-mode');
  const modeText = document.getElementById('mode-text');
  const btnLight = document.getElementById('btn-light');
  const lightIcon = document.getElementById('light-icon');
  const lightText = document.getElementById('light-text');
  const btnReset = document.getElementById('btn-reset');
  const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));

  function syncMode(mode) {
    const isFly = mode === 'fly';
    modeText.textContent = isFly ? 'Fly' : 'Walk';
    btnMode.querySelector('.btn-icon').textContent = isFly ? '🕊️' : '🚶';
    btnMode.classList.toggle('active', true);
  }

  function syncLight(lightMode) {
    const isEvening = lightMode === 'evening';
    lightIcon.textContent = isEvening ? '🪔' : '☀️';
    lightText.textContent = isEvening ? 'Evening Aarti' : 'Morning Darshan';
    btnLight.classList.toggle('active', isEvening);
  }

  function syncPreset(id) {
    for (const btn of presetBtns) {
      btn.classList.toggle('active', btn.dataset.preset === String(id));
    }
  }

  btnMode.addEventListener('click', () => {
    controls.toggleMode();
  });

  btnLight.addEventListener('click', () => {
    const next = lighting.toggleMode();
    syncLight(next);
  });

  btnReset.addEventListener('click', () => {
    controls.goToPreset('1');
  });

  for (const btn of presetBtns) {
    btn.addEventListener('click', () => {
      controls.goToPreset(btn.dataset.preset);
    });
  }

  function getZoneLabel(pos) {
    if (pos.y > 55) return 'Aerial — Malabar Hill & Babulnath';
    // The four interior stages, South to North along the temple axis
    if (pos.x > -4.4 && pos.x < 8.4 && pos.z > -61 && pos.z < -34.6 && pos.y < 45) {
      if (pos.z < -50.4) return 'Garbhagriha — Inner Sanctum';
      if (pos.z < -47.1) return 'Antaraal — Peacock Vestibule';
      if (pos.z < -41.5) return 'Gudh Mandap — Inner Hall';
      return 'Sabha Mandap — Assembly Hall';
    }
    if (pos.x > -20 && pos.x < 24 && pos.z > -68 && pos.z < -19) {
      return 'Temple Courtyard & Sabhamandap';
    }
    if (pos.x > -14 && pos.x < 14 && pos.z >= -19 && pos.z <= 52) {
      return '108-Step Grand Approach & Flower Bazaar';
    }
    if (pos.x < -30) return 'Malabar Hill Slope';
    return 'Babulnath Marg Neighborhood';
  }

  function update(camera) {
    // Convert Three.js yaw (0 = facing -Z North) to compass bearing 0..359°
    const deg = (((-controls.getYaw() * 180) / Math.PI) % 360 + 360) % 360;
    const card = CARDINALS[Math.round(deg / 45) % 8];
    compassText.textContent = `${card} ${String(Math.round(deg)).padStart(3, '0')}°`;
    compassArrow.style.transform = `rotate(${deg}deg)`;

    zoneEl.textContent = getZoneLabel(camera.position);
    const asl = Math.round(camera.position.y + BASE_ELEV_M);
    elevEl.textContent = `${asl} m ASL`;
  }

  syncLight(lighting.getMode());

  return {
    syncMode,
    syncLight,
    syncPreset,
    update,
  };
}
