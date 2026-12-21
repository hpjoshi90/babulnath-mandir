import * as THREE from 'three';

const EYE_HEIGHT = 1.75;
const WALK_SPEED = 11.5;
const FLY_SPEED = 24.0;
const BOUNDS = 142;

/**
 * First-person Walk & Fly controller supporting Desktop (WASD/Arrows, drag-look,
 * pointer-lock on double-click, Space/Shift vertical in Fly, F/L/R/1-5 hotkeys)
 * and Mobile/Touch (left virtual joystick + right touch-drag look).
 */
export function createControls(camera, domElement, terrain, presets, callbacks) {
  let mode = 'walk'; // 'walk' | 'fly'
  let yaw = 0;
  let pitch = 0;

  const keys = new Set();
  const joyVec = { x: 0, y: 0 };

  // Smooth preset transition state
  let anim = null;

  // While held (riding the lift) movement is suspended but the visitor can still look around
  let held = false;
  let lastLook = -Infinity;

  function applyEuler() {
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.rotation.z = 0;
  }

  function lookAtPoint(pos, target) {
    camera.position.copy(pos);
    const dir = new THREE.Vector3().subVectors(target, pos).normalize();
    yaw = Math.atan2(-dir.x, -dir.z);
    pitch = Math.asin(Math.max(-0.98, Math.min(0.98, dir.y)));
    applyEuler();
  }

  function goToPreset(id, instant = false) {
    const p = presets[id];
    if (!p) return;
    setMode(p.mode || 'walk');
    callbacks.onPresetChange?.(id);

    const dir = new THREE.Vector3().subVectors(p.target, p.pos).normalize();
    const targetYaw = Math.atan2(-dir.x, -dir.z);
    const targetPitch = Math.asin(Math.max(-0.98, Math.min(0.98, dir.y)));

    if (instant) {
      anim = null;
      camera.position.copy(p.pos);
      yaw = targetYaw;
      pitch = targetPitch;
      applyEuler();
      return;
    }

    anim = {
      startPos: camera.position.clone(),
      endPos: p.pos.clone(),
      startYaw: yaw,
      endYaw: targetYaw,
      startPitch: pitch,
      endPitch: targetPitch,
      t: 0,
      duration: 0.75,
    };
  }

  function setMode(nextMode) {
    mode = nextMode === 'fly' ? 'fly' : 'walk';
    if (mode === 'walk') {
      const groundY = terrain.getWalkableHeight(camera.position.x, camera.position.z, camera.position.y);
      if (camera.position.y > groundY + EYE_HEIGHT + 12) {
        camera.position.y = groundY + EYE_HEIGHT;
      }
    }
    callbacks.onModeChange?.(mode);
  }

  function toggleMode() {
    if (held) return;
    setMode(mode === 'walk' ? 'fly' : 'walk');
  }

  function hold() {
    anim = null;
    setMode('walk');
    held = true;
  }

  function release() {
    held = false;
  }

  /** Eases the view towards a heading, yielding to any manual look within the last 1.5 s. */
  function turnTowards(targetYaw, targetPitch, dt, rate = 3.2) {
    if (performance.now() - lastLook < 1500) return;
    const k = 1 - Math.exp(-dt * rate);
    yaw += Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw)) * k;
    pitch += (targetPitch - pitch) * k;
    applyEuler();
  }

  // --- Mouse Drag & Pointer Lock Look ---
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;

  domElement.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    anim = null;
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  window.addEventListener('pointermove', (e) => {
    if (document.pointerLockElement === domElement) {
      anim = null;
      lastLook = performance.now();
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(-1.45, Math.min(1.45, pitch - e.movementY * 0.0022));
      applyEuler();
      return;
    }
    if (!isDragging || e.pointerType === 'touch') return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    lastLook = performance.now();
    yaw -= dx * 0.004;
    pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * 0.004));
    applyEuler();
  });

  domElement.addEventListener('dblclick', (e) => {
    if (callbacks.isInteractive?.(e)) return; // two quick taps on a bell are just two strikes
    if (document.pointerLockElement !== domElement && domElement.requestPointerLock) {
      domElement.requestPointerLock()?.catch?.(() => {});
    }
  });

  // --- Touch Look (right half / canvas) & Virtual Joystick (left) ---
  let lookTouchId = null;
  let touchLastX = 0;
  let touchLastY = 0;

  domElement.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      if (lookTouchId === null) {
        lookTouchId = t.identifier;
        touchLastX = t.clientX;
        touchLastY = t.clientY;
        anim = null;
      }
    }
  }, { passive: true });

  domElement.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        const dx = t.clientX - touchLastX;
        const dy = t.clientY - touchLastY;
        touchLastX = t.clientX;
        touchLastY = t.clientY;
        lastLook = performance.now();
        yaw -= dx * 0.005;
        pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * 0.005));
        applyEuler();
      }
    }
  }, { passive: true });

  const endLook = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) lookTouchId = null;
    }
  };
  domElement.addEventListener('touchend', endLook);
  domElement.addEventListener('touchcancel', endLook);

  // Virtual Joystick wiring
  const joyZone = document.getElementById('joystick-zone');
  const joyKnob = document.getElementById('joystick-knob');
  let joyTouchId = null;
  let joyOriginX = 0;
  let joyOriginY = 0;
  const maxR = 38;

  if (joyZone && joyKnob) {
    joyZone.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      const rect = joyZone.getBoundingClientRect();
      joyOriginX = rect.left + rect.width * 0.5;
      joyOriginY = rect.top + rect.height * 0.5;
      anim = null;
    }, { passive: true });

    joyZone.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          let dx = t.clientX - joyOriginX;
          let dy = t.clientY - joyOriginY;
          const dist = Math.hypot(dx, dy);
          if (dist > maxR) {
            dx = (dx / dist) * maxR;
            dy = (dy / dist) * maxR;
          }
          joyVec.x = dx / maxR;
          joyVec.y = dy / maxR;
          joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        }
      }
    }, { passive: true });

    const resetJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          joyTouchId = null;
          joyVec.x = 0;
          joyVec.y = 0;
          joyKnob.style.transform = 'translate(-50%, -50%)';
        }
      }
    };
    joyZone.addEventListener('touchend', resetJoy);
    joyZone.addEventListener('touchcancel', resetJoy);
  }

  // --- Keyboard ---
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    keys.add(code);
    if (e.repeat) return;
    if (code === 'KeyF') toggleMode();
    else if (code === 'KeyL') callbacks.onToggleLight?.();
    else if (code === 'KeyR') goToPreset('1');
    else if (code === 'Digit1') goToPreset('1');
    else if (code === 'Digit2') goToPreset('2');
    else if (code === 'Digit3') goToPreset('3');
    else if (code === 'Digit4') goToPreset('4');
    else if (code === 'Digit5') goToPreset('5');
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  window.addEventListener('blur', () => keys.clear());

  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  const move = new THREE.Vector3();

  function update(dt) {
    if (held) return;

    // Handle smooth preset flight
    if (anim) {
      anim.t = Math.min(1, anim.t + dt / anim.duration);
      const s = anim.t * anim.t * (3 - 2 * anim.t);
      camera.position.lerpVectors(anim.startPos, anim.endPos, s);
      // Shortest-angle yaw interpolation
      let dYaw = ((anim.endYaw - anim.startYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      yaw = anim.startYaw + dYaw * s;
      pitch = anim.startPitch + (anim.endPitch - anim.startPitch) * s;
      applyEuler();
      if (anim.t >= 1) anim = null;
      return;
    }

    let fInput = 0;
    let rInput = 0;
    let uInput = 0;

    if (keys.has('KeyW') || keys.has('ArrowUp')) fInput += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) fInput -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) rInput += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) rInput -= 1;

    // Add mobile virtual joystick
    fInput -= joyVec.y;
    rInput += joyVec.x;

    if (mode === 'fly') {
      if (keys.has('Space') || keys.has('KeyE')) uInput += 1;
      if (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyQ')) uInput -= 1;
    }

    if (fInput !== 0 || rInput !== 0 || uInput !== 0) {
      const speed = mode === 'fly' ? FLY_SPEED : WALK_SPEED;
      forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
      if (mode === 'fly') {
        forward.set(
          -Math.sin(yaw) * Math.cos(pitch),
          Math.sin(pitch),
          -Math.cos(yaw) * Math.cos(pitch)
        ).normalize();
      }
      right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

      move.set(0, 0, 0);
      move.addScaledVector(forward, fInput);
      move.addScaledVector(right, rInput);
      if (mode === 'fly') move.y += uInput;

      if (move.lengthSq() > 1) move.normalize();
      camera.position.addScaledVector(move, speed * dt);
    }

    // Clamp to neighborhood bounds
    camera.position.x = Math.max(-BOUNDS, Math.min(BOUNDS, camera.position.x));
    camera.position.z = Math.max(-BOUNDS, Math.min(BOUNDS, camera.position.z));

    const groundY = terrain.getWalkableHeight(camera.position.x, camera.position.z, camera.position.y);
    if (mode === 'walk') {
      const targetY = groundY + EYE_HEIGHT;
      camera.position.y += (targetY - camera.position.y) * Math.min(1, dt * 12);
    } else {
      camera.position.y = Math.max(groundY + 1.5, Math.min(165, camera.position.y));
    }
  }

  return {
    update,
    setMode,
    toggleMode,
    getMode: () => mode,
    goToPreset,
    lookAtPoint,
    getYaw: () => yaw,
    hold,
    release,
    isHeld: () => held,
    turnTowards,
  };
}
