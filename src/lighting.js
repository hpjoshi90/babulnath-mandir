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
    uniforms: {
      uTopColor: { value: new THREE.Color('#4a86c5') },
      uHorizonColor: { value: new THREE.Color('#f7dfba') },
      uBottomColor: { value: new THREE.Color('#c9b79c') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(uHorizonColor, uTopColor, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizonColor, uBottomColor, clamp(-h * 3.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  // Evening Aarti warm temple lights registered by temple.js
  const aartiLights = [];
  const aartiEmissives = [];
  let mode = 'morning';

  function registerAartiLight(light, baseIntensity) {
    aartiLights.push({ light, baseIntensity, phase: Math.random() * Math.PI * 2 });
    light.intensity = mode === 'evening' ? baseIntensity : baseIntensity * 0.12;
  }

  function registerAartiEmissive(material, nightIntensity = 1.6, dayIntensity = 0.25) {
    aartiEmissives.push({ material, nightIntensity, dayIntensity });
    material.emissiveIntensity = mode === 'evening' ? nightIntensity : dayIntensity;
  }

  function setMode(nextMode) {
    mode = nextMode === 'evening' ? 'evening' : 'morning';

    if (mode === 'morning') {
      skyMat.uniforms.uTopColor.value.set('#3d7ec7');
      skyMat.uniforms.uHorizonColor.value.set('#fae3bf');
      skyMat.uniforms.uBottomColor.value.set('#cbb99d');
      fog.color.set('#eddcc2');
      fog.density = 0.0021;

      hemi.color.set('#fff5e4');
      hemi.groundColor.set('#647059');
      hemi.intensity = 1.0;

      sun.color.set('#ffe4b5');
      sun.intensity = 2.15;
      sun.position.set(90, 105, 65);

      fill.color.set('#a8cef0');
      fill.intensity = 0.45;
    } else {
      // Evening Aarti: twilight Mumbai indigo sky with saffron-amber dusk horizon
      skyMat.uniforms.uTopColor.value.set('#0e1630');
      skyMat.uniforms.uHorizonColor.value.set('#7a3e38');
      skyMat.uniforms.uBottomColor.value.set('#1f1926');
      fog.color.set('#281f33');
      fog.density = 0.0029;

      hemi.color.set('#7b89c4');
      hemi.groundColor.set('#2d201c');
      hemi.intensity = 0.55;

      sun.color.set('#ff9955');
      sun.intensity = 0.65;
      sun.position.set(-100, 38, 55);

      fill.color.set('#4c5c99');
      fill.intensity = 0.35;
    }

    for (const item of aartiLights) {
      item.light.intensity = mode === 'evening' ? item.baseIntensity : item.baseIntensity * 0.12;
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
    update,
  };
}
