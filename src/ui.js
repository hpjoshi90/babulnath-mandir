import { BASE_ELEV_M } from './terrain.js';

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/**
 * Wires the minimal heritage HUD: compass heading, live zone + ASL elevation,
 * Walk/Fly button, Morning Darshan / Evening Aarti toggle, 1-5 preset buttons, sound and plaque
 * switches, and the ₹1 lift prompt.
 */
export function createUI({ controls, lighting, audio, plaques, lift, liftSite }) {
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
    const wide = document.createElement('span'); // second word is dropped on narrow screens
    wide.className = 'wide';
    wide.textContent = isEvening ? ' Aarti' : ' Darshan';
    lightText.replaceChildren(isEvening ? 'Evening' : 'Morning', wide);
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

  // --- Sound, ambience, plaques ---
  const btnSound = document.getElementById('btn-sound');
  const btnAmbient = document.getElementById('btn-ambient');
  const btnPlaques = document.getElementById('btn-plaques');
  const setPressed = (btn, on) => {
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  };

  function syncAudio({ enabled, ambient }) {
    setPressed(btnSound, enabled);
    setPressed(btnAmbient, ambient && enabled);
    document.getElementById('sound-icon').textContent = enabled ? '🔊' : '🔇';
    document.getElementById('sound-text').textContent = enabled ? 'Sound' : 'Muted';
  }

  const syncPlaques = (on) => setPressed(btnPlaques, on);

  btnSound.addEventListener('click', () => audio.toggle());
  btnAmbient.addEventListener('click', () => toggleAmbient());
  btnPlaques.addEventListener('click', () => plaques.toggle());

  /** While muted the ambience button shows as off, so pressing it always means "let me hear it". */
  function toggleAmbient() {
    const { enabled, ambient } = audio.getState();
    return audio.toggleAmbient(!(enabled && ambient));
  }

  // --- ₹1 lift prompt ---
  const prompt = document.getElementById('lift-prompt');
  const promptText = document.getElementById('lift-prompt-text');
  const status = document.getElementById('lift-status');
  let shownLift = '';
  prompt.addEventListener('click', () => lift.trigger());

  const STATUS = {
    calling: () => 'Calling the lift…',
    opening: () => 'Opening the grille…',
    boarding: () => 'Stepping in…',
    closing: () => 'Closing the grille…',
    riding: (up) => (up ? 'Riding up to the courtyard gallery…' : 'Riding down to Babulnath Road…'),
    arriving: (up) => (up ? 'Courtyard gallery' : 'Babulnath Road'),
    alighting: (up) => (up ? 'Courtyard gallery' : 'Babulnath Road'),
  };

  function syncLift() {
    const s = lift.getState();
    const key = s.riding ? `${s.phase}:${s.direction}` : s.canRide ? `prompt:${s.direction}` : '';
    if (key === shownLift) return;
    shownLift = key;
    prompt.hidden = !s.canRide;
    status.hidden = !s.riding;
    if (s.canRide) promptText.textContent = s.direction === 'up' ? 'Ride ₹1 Lift Up [E]' : 'Ride ₹1 Lift Down [E]';
    if (s.riding) status.textContent = STATUS[s.phase](s.direction === 'up');
  }

  // --- Hotkeys for the above ---
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyE') { if (lift.getState().canRide) lift.trigger(); }
    else if (e.code === 'KeyH') plaques.toggle();
    else if (e.code === 'KeyM') audio.toggle();
    else if (e.code === 'KeyN') toggleAmbient();
    else if (e.code === 'Escape') plaques.close();
  });

  // A clicked button must not keep focus, or Space (fly up) would press it again
  document.getElementById('app').addEventListener('click', (e) => {
    if (e.detail > 0) e.target.closest?.('button')?.blur();
  });

  // Publish the bottom bar's real height so the joystick, prompt and hint always sit clear of it
  const bar = document.getElementById('hud-bottom');
  const top = document.querySelector('.hud-top');
  const measure = () => {
    document.documentElement.style.setProperty('--hud-bottom-h', `${bar.offsetHeight}px`);
    document.documentElement.style.setProperty('--hud-top-h', `${top.offsetHeight}px`);
  };
  measure();
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    ro.observe(top);
  } else window.addEventListener('resize', measure);

  function getZoneLabel(pos) {
    const ride = lift.getState();
    if (ride.riding && ride.phase !== 'calling') return `₹1 Lift — ${ride.direction === 'up' ? 'Up to Courtyard Gallery' : 'Down to Babulnath Road'}`;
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
    const { x, zS, zN, upper, shed } = liftSite;
    if (pos.y > upper.y + 0.6 && pos.x > upper.x0 - 0.6 && pos.x < x + 2.6 && pos.z >= -19 && pos.z <= zN) return '₹1 Lift Gallery';
    if (pos.y < shed.y + 4 && pos.x > shed.x0 && pos.x < shed.x1 && pos.z > zS && pos.z < shed.z1) return '₹1 Lift — Babulnath Road Booth';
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

    syncLift();
    zoneEl.textContent = getZoneLabel(camera.position);
    const asl = Math.round(camera.position.y + BASE_ELEV_M);
    elevEl.textContent = `${asl} m ASL`;
  }

  syncLight(lighting.getMode());
  syncAudio(audio.getState());

  return {
    syncAudio,
    syncPlaques,
    toggleAmbient,
    syncMode,
    syncLight,
    syncPreset,
    update,
  };
}
