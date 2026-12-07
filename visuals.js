'use strict';

(() => {
  const api = window.YHG3D;
  if (!api || typeof THREE === 'undefined') return;

  const {
    renderer, scene, skyDome, ground,
    marbleMat, palaceRedMat, pillarRedMat, goldRoofMat, bronzeMat,
    HALL_Y, HALL_Z, journal, MOODS,
    makeTex, onTick, onMoodChange
  } = api;

  // =========================================================================
  // 风格一：写实电影感 · 宫廷金秋 (Photorealistic Imperial Golden-Hour Cinema)
  // =========================================================================

  // 1. 电影级曝光与 360° 宫廷金秋穹顶环境反射贴图 (IBL)
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const envDome = new THREE.Mesh(
      new THREE.SphereGeometry(28, 28, 18),
      new THREE.MeshBasicMaterial({
        side: THREE.BackSide,
        map: makeTex(128, 128, (c, w, h) => {
          const g = c.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, '#2c588a');
          g.addColorStop(0.36, '#9cbcd6');
          g.addColorStop(0.49, '#ffe2aa');
          g.addColorStop(0.56, '#d99e44');
          g.addColorStop(0.76, '#6e251a');
          g.addColorStop(1, '#261d17');
          c.fillStyle = g;
          c.fillRect(0, 0, w, h);
        })
      })
    );
    envScene.add(envDome);
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(5.2, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff3cc })
    );
    sunOrb.position.set(-16, 10, 11);
    envScene.add(sunOrb);
    const bounceCard = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 12),
      new THREE.MeshBasicMaterial({ color: 0x9bc4ec, side: THREE.DoubleSide })
    );
    bounceCard.position.set(16, 8, -10);
    bounceCard.lookAt(0, 0, 0);
    envScene.add(bounceCard);
    const oldEnv = scene.environment;
    scene.environment = pmrem.fromScene(envScene, 0.032).texture;
    if (oldEnv && oldEnv.dispose) oldEnv.dispose();
    pmrem.dispose();
  } catch (e) {}

  // 2. 电影级三点补光（低角度暖金主阳 + 对向清冷天光阴影补光）
  const skyFillLight = new THREE.DirectionalLight(0x8fb8e6, 0.42);
  skyFillLight.position.set(32, 24, -22);
  scene.add(skyFillLight);

  const censerWarmGlow = new THREE.PointLight(0xffb866, 0.65, 14, 1.5);
  censerWarmGlow.position.set(0, 3.2, 2.2);
  scene.add(censerWarmGlow);

  // 3. 高精写实 PBR 材质细腻度异步升级（首帧先出画面，空闲时再烘焙 1024px 青砖墁地，不阻塞进场）
  const scheduleHighResBrick = window.requestIdleCallback
    ? fn => window.requestIdleCallback(fn, { timeout: 220 })
    : fn => setTimeout(fn, 45);

  scheduleHighResBrick(() => {
    if (!ground || !ground.material) return;
    const imperialBrickDiffuse = makeTex(1024, 1024, (c, w, h) => {
      c.fillStyle = '#48453e';
      c.fillRect(0, 0, w, h);
      const rows = 16, cols = 8;
      const bh = h / rows, bw = w / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (bw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const bx = col * bw + offset;
          const by = r * bh;
          const seed = Math.abs((r * 73 + col * 139 + 17) % 100);
          const luma = 96 + (seed % 32) - 14;
          const warm = (seed % 11) - 4;
          const grad = c.createLinearGradient(bx, by, bx + bw, by + bh);
          grad.addColorStop(0, `rgb(${luma + warm + 4},${luma + warm + 1},${luma - 5})`);
          grad.addColorStop(0.55, `rgb(${luma + warm},${luma + warm - 2},${luma - 7})`);
          grad.addColorStop(1, `rgb(${luma + warm - 7},${luma + warm - 8},${luma - 12})`);
          c.fillStyle = grad;
          c.fillRect(bx + 2.5, by + 2.5, bw - 5, bh - 5);
          for (let k = 0; k < 22; k++) {
            c.fillStyle = k % 3 === 0 ? 'rgba(255,246,226,0.065)' : 'rgba(20,18,14,0.085)';
            const gx = bx + 4 + ((seed * 19 + k * 41) % Math.max(4, bw - 8));
            const gy = by + 4 + ((seed * 29 + k * 23) % Math.max(4, bh - 8));
            c.fillRect(gx, gy, 2 + (k % 3), 2);
          }
          c.strokeStyle = 'rgba(235,226,208,0.12)';
          c.lineWidth = 1;
          c.strokeRect(bx + 3, by + 3, bw - 6, bh - 6);
        }
      }
    }, 24, 24);

    const imperialBrickRough = makeTex(512, 512, (c, w, h) => {
      c.fillStyle = '#f2f2f2';
      c.fillRect(0, 0, w, h);
      const rows = 16, cols = 8;
      const bh = h / rows, bw = w / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (bw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const bx = col * bw + offset;
          const by = r * bh;
          const seed = Math.abs((r * 53 + col * 97) % 60);
          const v = 132 + seed;
          c.fillStyle = `rgb(${v},${v},${v})`;
          c.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
        }
      }
    }, 24, 24, false);

    const imperialBrickBump = makeTex(512, 512, (c, w, h) => {
      c.fillStyle = '#1a1a1a';
      c.fillRect(0, 0, w, h);
      const rows = 16, cols = 8;
      const bh = h / rows, bw = w / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (bw * 0.5);
        for (let col = -1; col <= cols; col++) {
          c.fillStyle = '#dcdcdc';
          c.fillRect(col * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
        }
      }
    }, 24, 24, false);

    ground.material.map = imperialBrickDiffuse;
    ground.material.roughnessMap = imperialBrickRough;
    ground.material.bumpMap = imperialBrickBump;
    ground.material.bumpScale = 0.065;
    ground.material.roughness = 0.88;
    ground.material.metalness = 0.06;
    ground.material.envMapIntensity = 0.85;
    ground.material.needsUpdate = true;
  });

  // 3B. 黄琉璃瓦、朱砂宫墙、大漆红柱、汉白玉与青铜器高光细节拉满
  if (goldRoofMat) {
    goldRoofMat.roughness = 0.36;
    goldRoofMat.metalness = 0.44;
    goldRoofMat.bumpScale = 0.14;
    goldRoofMat.envMapIntensity = 0.85;
    goldRoofMat.needsUpdate = true;
  }
  if (pillarRedMat) {
    pillarRedMat.roughness = 0.24;
    pillarRedMat.metalness = 0.12;
    pillarRedMat.envMapIntensity = 1.25;
    pillarRedMat.needsUpdate = true;
  }
  if (palaceRedMat) {
    palaceRedMat.roughness = 0.78;
    palaceRedMat.envMapIntensity = 0.65;
    palaceRedMat.needsUpdate = true;
  }
  if (marbleMat) {
    marbleMat.roughness = 0.5;
    marbleMat.metalness = 0.04;
    marbleMat.envMapIntensity = 0.9;
    marbleMat.needsUpdate = true;
  }
  if (bronzeMat) {
    bronzeMat.roughness = 0.28;
    bronzeMat.metalness = 0.84;
    bronzeMat.envMapIntensity = 1.35;
    bronzeMat.needsUpdate = true;
  }

  // 5. 物理大气 GLSL 天空穹顶（低角度金秋太阳光晕、地平线暖金瑞霭、夜空繁星）
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#2b5582') },
    uMidColor: { value: new THREE.Color('#8db0cc') },
    uBotColor: { value: new THREE.Color('#f5d9a8') },
    uSunDir: { value: new THREE.Vector3(-34, 19, 20).normalize() },
    uSunColor: { value: new THREE.Color('#ffdf9e') },
    uSunStrength: { value: 1.2 },
    uNightFactor: { value: 0.0 },
    uTime: { value: 0 }
  };

  const skyShaderMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: [
      'varying vec3 vWorldPos;',
      'void main() {',
      '  vec4 wp = modelMatrix * vec4(position, 1.0);',
      '  vWorldPos = wp.xyz;',
      '  gl_Position = projectionMatrix * viewMatrix * wp;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uTopColor;',
      'uniform vec3 uMidColor;',
      'uniform vec3 uBotColor;',
      'uniform vec3 uSunDir;',
      'uniform vec3 uSunColor;',
      'uniform float uSunStrength;',
      'uniform float uNightFactor;',
      'uniform float uTime;',
      'varying vec3 vWorldPos;',
      'float hash(vec3 p) {',
      '  p = fract(p * 0.3183099 + 0.1);',
      '  p *= 17.0;',
      '  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));',
      '}',
      'void main() {',
      '  vec3 dir = normalize(vWorldPos);',
      '  float h = clamp(dir.y, 0.0, 1.0);',
      '  vec3 col = mix(uBotColor, uMidColor, smoothstep(0.0, 0.34, h));',
      '  col = mix(col, uTopColor, smoothstep(0.26, 0.88, h));',
      '  float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);',
      '  col += uSunColor * pow(sunDot, 7.0) * 0.38 * uSunStrength;',
      '  col += uSunColor * pow(sunDot, 120.0) * 1.25 * uSunStrength;',
      '  col += vec3(1.0, 0.98, 0.9) * smoothstep(0.9982, 0.9996, sunDot) * 1.35 * uSunStrength;',
      '  if (uNightFactor > 0.05 && dir.y > 0.08) {',
      '    vec2 skyUV = vec2(atan(dir.z,dir.x)/6.2831853+.5, asin(dir.y)/3.1415927+.5);',
      '    vec2 cell = skyUV * vec2(896.,448.);',
      '    float s = hash(vec3(floor(cell),.7));',
      '    if (s > .991) {',
      '      float radius = length(fract(cell)-.5);',
      '      float sparkle = (1.-smoothstep(.045,.24,radius))*(.62+.20*sin(uTime*.85+s*630.));',
      '      col += vec3(.68,.78,1.) * sparkle * uNightFactor * smoothstep(.08,.30,dir.y);',
      '    }',
      '  }',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  });
  if (skyDome) skyDome.material = skyShaderMat;

  // 6. 庭院斜阳体积丁达尔光束（穿过金秋银杏树冠斜洒向宝鼎与丹陛）
  const rayTex = makeTex(128, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255, 236, 182, 0)');
    g.addColorStop(0.2, 'rgba(255, 230, 168, 0.34)');
    g.addColorStop(0.65, 'rgba(255, 212, 134, 0.18)');
    g.addColorStop(1, 'rgba(255, 212, 134, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // 横向羽化边缘
    c.globalCompositeOperation = 'destination-in';
    const hg = c.createLinearGradient(0, 0, w, 0);
    hg.addColorStop(0, 'rgba(0,0,0,0)');
    hg.addColorStop(0.5, 'rgba(0,0,0,1)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = hg;
    c.fillRect(0, 0, w, h);
  });
  const godRayMat = new THREE.MeshBasicMaterial({
    map: rayTex,
    color: 0xffe4a6,
    transparent: true,
    opacity: 0.11,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const godRays = [];
  const raySpecs = [
    [-8.2, 7.0, 3.8, 2.2, 5.2, 16, -0.58, 0.28],
    [-3.6, 6.6, 0.6, 2.5, 5.8, 17, -0.58, 0.26],
    [2.0, 7.4, -3.2, 2.8, 6.2, 18, -0.56, 0.24]
  ];
  for (const [rx, ry, rz, rTop, rBot, rh, rotZ, rotX] of raySpecs) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, rh, 18, 1, true), godRayMat);
    m.position.set(rx, ry, rz);
    m.rotation.set(rotX, 0.2, rotZ);
    scene.add(m);
    godRays.push({ mesh: m, baseY: ry, phase: rx * 0.4 + rz * 0.2 });
  }

  // 7. 高空缓动水墨流云（12 片柔和云带）
  const cloudTex = makeTex(256, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const puffs = [
      [w * 0.5, h * 0.52, 68, 32],
      [w * 0.32, h * 0.58, 52, 24],
      [w * 0.68, h * 0.56, 56, 26],
      [w * 0.44, h * 0.42, 46, 24],
      [w * 0.58, h * 0.44, 44, 22]
    ];
    for (const [cx, cy, rx, ry] of puffs) {
      const g = c.createRadialGradient(cx, cy, 4, cx, cy, rx);
      g.addColorStop(0, 'rgba(255, 250, 240, 0.48)');
      g.addColorStop(0.55, 'rgba(255, 244, 224, 0.18)');
      g.addColorStop(1, 'rgba(255, 244, 224, 0)');
      c.fillStyle = g;
      c.save();
      c.translate(cx, cy);
      c.scale(1, ry / rx);
      c.beginPath();
      c.arc(0, 0, rx, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  });
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudTex, transparent: true, opacity: 0.52,
    depthWrite: false, side: THREE.DoubleSide
  });
  const clouds = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.3;
    const rad = 52 + (i % 3) * 18;
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(36 + (i % 3) * 10, 15 + (i % 2) * 5), cloudMat);
    cm.position.set(Math.cos(ang) * rad, 34 + (i % 3) * 7, Math.sin(ang) * rad);
    cm.lookAt(0, 26, 0);
    scene.add(cm);
    clouds.push({ mesh: cm, ang, rad, speed: 0.008 + (i % 3) * 0.004 });
  }

  // 8. 360° 远景北京西山黛青层峦天际线
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x4b5c6e, roughness: 0.96, metalness: 0.02
  });
  const mountainRing = new THREE.Group();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const dist = 88 + (i % 3) * 14;
    const h = 11 + ((i * 17) % 12);
    const r = 26 + ((i * 13) % 16);
    const peak = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mountainMat);
    peak.scale.set(1.25, h / r, 0.92);
    peak.position.set(Math.cos(a) * dist, -2.5, Math.sin(a) * dist);
    peak.rotation.y = i * 0.6;
    mountainRing.add(peak);
  }
  scene.add(mountainRing);

  // 9. 建筑墙根与石雕柔和接触阴影 (Contact AO)
  const aoStripTex = makeTex(64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(12, 8, 5, 0.56)');
    g.addColorStop(0.65, 'rgba(12, 8, 5, 0.24)');
    g.addColorStop(1, 'rgba(12, 8, 5, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const aoMat = new THREE.MeshBasicMaterial({
    map: aoStripTex, transparent: true, opacity: 0.76, depthWrite: false
  });
  const aoSpecs = [
    [0, 0.02, HALL_Z, 36.0, 23.5],
    [0, 0.02, 2.2, 4.6, 4.6],
    [0, 0.02, 22.2, 10.8, 10.8],
    [-21.5, 0.02, 4.5, 10.8, 21.5],
    [21.5, 0.02, 4.5, 10.8, 21.5],
    [-5.4, 0.02, -4.9, 3.3, 3.7],
    [5.4, 0.02, -4.9, 3.3, 3.7],
    [5.2, 0.02, -1.6, 4.1, 4.1],
    [-5.2, 0.02, -1.6, 3.7, 3.7]
  ];
  for (const [ax, ay, az, aw, ad] of aoSpecs) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(aw, ad), aoMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(ax, ay, az);
    scene.add(m);
  }

  // 10. 宫灯、石灯与大殿酥油灯柔和光晕 (Additive Glow Sprites)
  const glowTex = makeTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 242, 192, 0.94)');
    g.addColorStop(0.28, 'rgba(255, 180, 74, 0.46)');
    g.addColorStop(0.65, 'rgba(235, 108, 36, 0.12)');
    g.addColorStop(1, 'rgba(235, 108, 36, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const lanternGlowMat = new THREE.SpriteMaterial({
    map: glowTex, transparent: true, opacity: 0.42,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const glowPositions = [
    [-5.8, HALL_Y + 5.25, -9.05, 2.5],
    [5.8, HALL_Y + 5.25, -9.05, 2.5],
    [-6.8, 1.58, 6.2, 1.8],
    [6.8, 1.58, 6.2, 1.8],
    [-6.8, 1.58, 15.2, 1.8],
    [6.8, 1.58, 15.2, 1.8],
    [-2.8, HALL_Y + 2.02, -19.75, 1.05],
    [-1.9, HALL_Y + 2.02, -19.75, 1.05],
    [1.9, HALL_Y + 2.02, -19.75, 1.05],
    [2.8, HALL_Y + 2.02, -19.75, 1.05]
  ];
  const glowSprites = [];
  for (const [gx, gy, gz, gs] of glowPositions) {
    const sp = new THREE.Sprite(lanternGlowMat);
    sp.position.set(gx, gy, gz);
    sp.scale.set(gs, gs, 1);
    scene.add(sp);
    glowSprites.push({ sp, baseScale: gs, phase: gx * 0.7 + gz * 0.3 });
  }

  // 11. 随天色改变亮度的殿内与庭院浮尘
  const dustCount = 72;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    if (i < 40) {
      // 大殿内圣光金尘
      dustPos[i * 3] = (Math.random() - 0.5) * 14;
      dustPos[i * 3 + 1] = HALL_Y + 0.8 + Math.random() * 5.6;
      dustPos[i * 3 + 2] = -21.5 + Math.random() * 11.5;
    } else {
      // 庭院金秋斜阳浮尘
      dustPos[i * 3] = (Math.random() - 0.5) * 20;
      dustPos[i * 3 + 1] = 1.2 + Math.random() * 7.2;
      dustPos[i * 3 + 2] = -4 + Math.random() * 16;
    }
    dustSeeds[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: glowTex, color: 0xffe6a3, size: 0.10,
    transparent: true, opacity: 0.78,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const hallDust = new THREE.Points(dustGeo, dustMat);
  scene.add(hallDust);

  // 12. 京冬飞雪：3D 飘雪粒子 + 庭院薄雪霜地 + 宫墙/栏杆/屋檐积雪
  const snowTex = makeTex(64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    g.addColorStop(0.42, 'rgba(236, 245, 255, 0.72)');
    g.addColorStop(1, 'rgba(220, 236, 255, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const snowCount = 680;
  const snowPos = new Float32Array(snowCount * 3);
  const snowMeta = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 62;
    snowPos[i * 3 + 1] = 0.4 + Math.random() * 23;
    snowPos[i * 3 + 2] = -24 + Math.random() * 52;
    snowMeta[i * 3] = 1.05 + Math.random() * 1.45;
    snowMeta[i * 3 + 1] = Math.random() * Math.PI * 2;
    snowMeta[i * 3 + 2] = 0.25 + Math.random() * 0.45;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    map: snowTex, color: 0xf7fbff, size: 0.22,
    transparent: true, opacity: 0.88, depthWrite: false
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.visible = false;
  scene.add(snowPoints);

  const winterSnowGroup = new THREE.Group();
  winterSnowGroup.visible = false;

  // 庭院青砖薄雪覆盖贴图（中轴御路略微清扫露砖，两侧庭院积雪更厚）
  const frostGroundTex = makeTex(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const bg = c.createRadialGradient(w * 0.5, h * 0.5, w * 0.06, w * 0.5, h * 0.5, w * 0.5);
    bg.addColorStop(0, 'rgba(240, 246, 252, 0.54)');
    bg.addColorStop(0.55, 'rgba(235, 243, 250, 0.72)');
    bg.addColorStop(1, 'rgba(225, 235, 246, 0.25)');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const px = ((i * 137) % w);
      const py = ((i * 223) % h);
      const r = 14 + (i % 28);
      const pg = c.createRadialGradient(px, py, 2, px, py, r);
      pg.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
      pg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      c.fillStyle = pg;
      c.beginPath();
      c.arc(px, py, r, 0, Math.PI * 2);
      c.fill();
    }
    const pathGrad = c.createLinearGradient(w * 0.43, 0, w * 0.57, 0);
    pathGrad.addColorStop(0, 'rgba(240,246,252,0)');
    pathGrad.addColorStop(0.5, 'rgba(95,105,118,0.34)');
    pathGrad.addColorStop(1, 'rgba(240,246,252,0)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = pathGrad;
    c.fillRect(w * 0.43, 0, w * 0.14, h);
    c.globalCompositeOperation = 'source-over';
  });
  const frostGround = new THREE.Mesh(
    new THREE.PlaneGeometry(58, 66),
    new THREE.MeshStandardMaterial({
      map: frostGroundTex, transparent: true, opacity: 0.92,
      roughness: 0.88, metalness: 0.02, depthWrite: false
    })
  );
  frostGround.rotation.x = -Math.PI / 2;
  frostGround.position.set(0, 0.024, 2);
  frostGround.receiveShadow = true;
  winterSnowGroup.add(frostGround);

  const snowBankMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8fd, roughness: 0.86, metalness: 0.02,
    emissive: 0x1d2938, emissiveIntensity: 0.2
  });

  // 宫墙顶、台基栏板、配殿檐口与正殿滴水积雪条
  const snowBars = [
    [-27.5, 5.08, -2, 1.48, 0.16, 68.5],
    [27.5, 5.08, -2, 1.48, 0.16, 68.5],
    [0, 5.74, -34, 56.8, 0.18, 1.5],
    [-9.2, HALL_Y + 0.9, -7.85, 10.0, 0.09, 0.26],
    [9.2, HALL_Y + 0.9, -7.85, 10.0, 0.09, 0.26],
    [0, HALL_Y + 7.36, -7.45, 28.6, 0.16, 0.48],
    [-18.0, 6.26, 4.5, 0.42, 0.14, 19.6],
    [18.0, 6.26, 4.5, 0.42, 0.14, 19.6],
    [7.8, 2.66, 0.6, 3.2, 0.1, 1.2]
  ];
  for (const [bx, by, bz, bw, bh, bd] of snowBars) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), snowBankMat);
    bar.position.set(bx, by, bz);
    bar.receiveShadow = true;
    winterSnowGroup.add(bar);
  }

  // 庭院树下、宝鼎周边、阶梯两侧与墙角柔和积雪丘
  const moundGeo = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const snowMounds = [
    [-7.25, 0.02, 3.5, 2.7, 0.24, 2.5],
    [7.25, 0.02, 4.6, 2.9, 0.25, 2.6],
    [-10.8, 0.02, 14.5, 3.1, 0.26, 2.8],
    [11.0, 0.02, 14.5, 3.0, 0.25, 2.7],
    [-5.8, 0.02, -4.4, 2.1, 0.22, 1.8],
    [5.8, 0.02, -4.4, 2.1, 0.22, 1.8],
    [-15.2, 0.02, -4.5, 3.8, 0.34, 3.2],
    [15.2, 0.02, -4.5, 3.8, 0.34, 3.2],
    [-18.5, 0.02, 15.8, 4.2, 0.36, 3.6],
    [18.5, 0.02, 15.8, 4.2, 0.36, 3.6],
    [-2.0, 0.02, 2.2, 1.35, 0.16, 1.5],
    [2.0, 0.02, 2.2, 1.35, 0.16, 1.5]
  ];
  for (const [mx, my, mz, sx, sy, sz] of snowMounds) {
    const m = new THREE.Mesh(moundGeo, snowBankMat);
    m.position.set(mx, my, mz);
    m.scale.set(sx, sy, sz);
    m.receiveShadow = true;
    winterSnowGroup.add(m);
  }
  // 四盏庭院石灯顶部盖雪
  for (const [lx, lz] of [[-6.8, 6.2], [6.8, 6.2], [-6.8, 15.2], [6.8, 15.2]]) {
    const capSnow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.22, 4), snowBankMat);
    capSnow.rotation.y = Math.PI / 4;
    capSnow.position.set(lx, 2.02, lz);
    winterSnowGroup.add(capSnow);
  }
  scene.add(winterSnowGroup);

  function syncVisualMood(m) {
    if (!m) return;
    skyUniforms.uTopColor.value.set(m.skyTop);
    skyUniforms.uMidColor.value.set(m.skyMid);
    skyUniforms.uBotColor.value.set(m.skyBot);
    skyUniforms.uSunColor.value.setHex(m.sunColor);
    skyUniforms.uSunDir.value.set(m.sunPos[0], m.sunPos[1], m.sunPos[2]).normalize();
    const isNight = m.id === 'night';
    const isDusk = m.id === 'dusk';
    const isWinter = m.id === 'winter';
    renderer.toneMappingExposure = isNight ? 0.47 : isDusk ? 0.84 : isWinter ? 0.82 : 0.74;
    skyUniforms.uSunStrength.value = isNight ? 0.36 : isDusk ? 1.35 : isWinter ? 0.92 : 1.2;
    skyUniforms.uNightFactor.value = isNight ? 1.0 : 0.0;
    skyFillLight.intensity = isNight ? 0.18 : isDusk ? 0.28 : isWinter ? 0.62 : 0.44;
    skyFillLight.color.setHex(isDusk ? 0x7c8cc4 : isWinter ? 0xcce0f5 : 0x90b9e8);
    godRayMat.opacity = isNight ? 0.0 : isDusk ? 0.1 : isWinter ? 0.04 : 0.055;
    godRayMat.color.setHex(isDusk ? 0xffb36b : isWinter ? 0xe8f2ff : 0xffe4a6);
    cloudMat.opacity = isNight ? 0.14 : isDusk ? 0.46 : isWinter ? 0.68 : 0.52;
    cloudMat.color.setHex(isDusk ? 0xffb580 : isNight ? 0x3b4d6b : isWinter ? 0xf2f7fc : 0xfff8ea);
    mountainMat.color.setHex(isNight ? 0x111a29 : isDusk ? 0x52312c : isWinter ? 0xa9bdd0 : 0x586b7e);
    lanternGlowMat.opacity = isNight ? 0.94 : isDusk ? 0.74 : isWinter ? 0.78 : 0.34;
    dustMat.opacity = isNight ? 0.36 : isDusk ? 0.42 : isWinter ? 0.22 : 0.28;
    dustMat.color.setHex(isNight ? 0xdfd397 : isDusk ? 0xebc68a : isWinter ? 0xeef5ff : 0xdbd8c6);
    snowPoints.visible = isWinter;
    winterSnowGroup.visible = isWinter;
  }
  const initMood = (MOODS || []).find(x => x.id === (journal && journal.mood)) || (MOODS && MOODS[0]);
  syncVisualMood(initMood);
  if (Array.isArray(onMoodChange)) onMoodChange.push(syncVisualMood);

  onTick.push((t, dt) => {
    skyUniforms.uTime.value = t;
    for (const c of clouds) {
      c.ang += c.speed * dt;
      c.mesh.position.x = Math.cos(c.ang) * c.rad;
      c.mesh.position.z = Math.sin(c.ang) * c.rad;
      c.mesh.lookAt(0, 26, 0);
    }
    for (const r of godRays) {
      r.mesh.position.y = r.baseY + Math.sin(t * 0.45 + r.phase) * 0.12;
    }
    for (const gs of glowSprites) {
      const f = 0.94 + 0.08 * Math.sin(t * 4.5 + gs.phase);
      gs.sp.scale.set(gs.baseScale * f, gs.baseScale * f, 1);
    }
    const pos = dustGeo.attributes.position.array;
    for (let i = 0; i < dustCount; i++) {
      pos[i * 3] += Math.sin(t * 0.55 + dustSeeds[i]) * dt * 0.09;
      pos[i * 3 + 1] += dt * 0.075;
      const maxY = i < 40 ? (HALL_Y + 6.5) : 8.4;
      const minY = i < 40 ? (HALL_Y + 0.8) : 1.2;
      if (pos[i * 3 + 1] > maxY) pos[i * 3 + 1] = minY;
    }
    dustGeo.attributes.position.needsUpdate = true;

    if (snowPoints.visible) {
      const sp = snowGeo.attributes.position.array;
      for (let i = 0; i < snowCount; i++) {
        const idx = i * 3;
        const speedY = snowMeta[idx];
        const phase = snowMeta[idx + 1];
        const amp = snowMeta[idx + 2];
        sp[idx] += (Math.sin(t * 0.9 + phase) * amp + 0.22) * dt;
        sp[idx + 1] -= speedY * dt;
        sp[idx + 2] += Math.cos(t * 0.7 + phase) * amp * 0.5 * dt;
        if (sp[idx + 1] < 0.2) {
          sp[idx + 1] = 22.5 + (i % 5) * 0.5;
          sp[idx] = (Math.random() - 0.5) * 62;
          sp[idx + 2] = -24 + Math.random() * 52;
        }
        if (sp[idx] > 32) sp[idx] = -31;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }
  });
})();
