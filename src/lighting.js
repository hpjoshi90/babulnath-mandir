import * as THREE from 'three';

/**
 * Manages Morning Darshan & Evening Aarti lighting moods with dynamic sky, fog,
 * directional sun/moon shadows, and warm temple lamp animation.
 */
export function createLighting(scene) {
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x5c6855, 0.95);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe6b8, 2.1);
  sun.position.set(85, 110, 65);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 360;
  const d = 145;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // Warm uplights raking the ivory shikhara from the courtyard; dark by day
  /** Evening-only spotlight from `from` towards `to` (Vector3s). */
  function addUplight(from, to, intensity) {
    const spot = new THREE.SpotLight(0xffa04a, 0, 60, 0.5, 0.7, 1.1);
    spot.position.copy(from);
    spot.target.position.copy(to);
    scene.add(spot, spot.target);
    registerAartiLight(spot, intensity, 0);
  }

  // Subtle fill light from coastal west/south
  const fill = new THREE.DirectionalLight(0x9bc4e8, 0.45);
  fill.position.set(-70, 50, -60);
  scene.add(fill);

  const fog = new THREE.FogExp2(0xeadac3, 0.0022);
  scene.fog = fog;

  // Sky dome gradient shader
  const skyGeo = new THREE.SphereGeometry(520, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color() },
      uHorizonColor: { value: new THREE.Color() },
      uSeaColor: { value: new THREE.Color() },
      uSunColor: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uHaze: { value: 0.2 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    // Zenith gradient, a haze band hugging the horizon, the Arabian Sea below it, and a soft sun glow
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSeaColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uHaze;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        vec3 col = mix(uHorizonColor, uTopColor, 1.0 - exp(-up / uHaze));
        col = mix(col, uSeaColor, smoothstep(0.015, 0.16, -d.y));
        float s = max(dot(d, uSunDir), 0.0);
        col += uSunColor * (0.35 * pow(s, 6.0) + 0.9 * pow(s, 90.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  // Evening Aarti warm temple lights registered by temple.js
  const aartiLights = [];
  const aartiEmissives = [];
  let mode = 'morning';

  /** `dayFactor` scales the light in Morning Darshan; interiors without daylight want it higher. */
  function registerAartiLight(light, baseIntensity, dayFactor = 0.12) {
    aartiLights.push({ light, baseIntensity, dayFactor, phase: Math.random() * Math.PI * 2 });
    light.intensity = mode === 'evening' ? baseIntensity : baseIntensity * dayFactor;
  }

  function registerAartiEmissive(material, nightIntensity = 1.6, dayIntensity = 0.25) {
    aartiEmissives.push({ material, nightIntensity, dayIntensity });
    material.emissiveIntensity = mode === 'evening' ? nightIntensity : dayIntensity;
  }

  function setMode(nextMode) {
    mode = nextMode === 'evening' ? 'evening' : 'morning';

    const sky = skyMat.uniforms;
    if (mode === 'morning') {
      // Warm coastal morning: pale blue zenith dissolving into a cream haze over the Arabian Sea
      sky.uTopColor.value.set('#5d9bd0');
      sky.uHorizonColor.value.set('#f6e3c6');
      sky.uSeaColor.value.set('#a9b9b8');
      sky.uSunColor.value.set('#ffcf8a').multiplyScalar(0.5);
      sky.uHaze.value = 0.26;
      fog.color.set('#ecdcc2');
      fog.density = 0.0027;

      hemi.color.set('#fff3df');
      hemi.groundColor.set('#75725c');
      hemi.intensity = 1.05;

      sun.color.set('#ffdca6');
      sun.intensity = 2.3;
      sun.position.set(90, 92, 70);

      fill.color.set('#a8cef0');
      fill.intensity = 0.45;
    } else {
      // Evening Aarti: indigo dusk with the last saffron light low over the sea
      sky.uTopColor.value.set('#141c3e');
      sky.uHorizonColor.value.set('#a85a44');
      sky.uSeaColor.value.set('#2b2436');
      sky.uSunColor.value.set('#ff7a30').multiplyScalar(0.45);
      sky.uHaze.value = 0.2;
      fog.color.set('#3b2c3c');
      fog.density = 0.0032;

      hemi.color.set('#7b89c4');
      hemi.groundColor.set('#2d201c');
      hemi.intensity = 0.5;

      sun.color.set('#ff9955');
      sun.intensity = 0.55;
      sun.position.set(-100, 38, 55);

      fill.color.set('#4c5c99');
      fill.intensity = 0.35;
    }
    sky.uSunDir.value.copy(sun.position).normalize();

    for (const item of aartiLights) {
      item.light.intensity = mode === 'evening' ? item.baseIntensity : item.baseIntensity * item.dayFactor;
    }
    for (const item of aartiEmissives) {
      item.material.emissiveIntensity = mode === 'evening' ? item.nightIntensity : item.dayIntensity;
    }
  }

  function update(elapsed) {
    if (mode === 'evening') {
      for (let i = 0; i < aartiLights.length; i++) {
        const item = aartiLights[i];
        const flicker = 0.92 + 0.08 * Math.sin(elapsed * 6.5 + item.phase) + 0.04 * Math.sin(elapsed * 13.7 + item.phase * 2.0);
        item.light.intensity = item.baseIntensity * flicker;
      }
    }
  }

  setMode('morning');

  return {
    setMode,
    getMode: () => mode,
    toggleMode: () => {
      setMode(mode === 'morning' ? 'evening' : 'morning');
      return mode;
    },
    registerAartiLight,
    registerAartiEmissive,
    addUplight,
    update,
  };
}
