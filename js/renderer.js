/**
 * Magic Book v14 Masterpiece — ZERO STRIPES + 2x ALIVE + Stone Tsukubai Fountain on P.5 · WebGL2 Retina Renderer
 * - ZERO STRIPES ON P.5 & ALL 6 WORLDS:
 *     * Lossless 540x960 grayscale PNG depth maps (./depth/p1_depth_smooth.png..p6_depth_smooth.png, LINEAR, CLAMP_TO_EDGE)
 *     * SINGLE-PASS 5-tap cross-blurred parallax (offset 0.004, amplitude * 0.85, OVERSCAN = 1.045) — ZERO 3-step relief tearing!
 *     * LOW-FREQUENCY MACRO WIND ONLY (pUv.x * 1.35, pUv.y * 0.95; ZERO high-frequency sines; architecture 100% rigid via uLivingMasks.a!)
 *     * Subtle ±0.5/255 dithering before outColor to eliminate 8-bit banding.
 * - 2x MORE ALIVE ON P.2..P.6 (Strictly inside reveal, photorealistic, zero kitsch):
 *     * ALL 6 WORLDS: smooth warm candle-flame breath (±6% + subtle amber tint) inside lanterns & windows (zero pixel blocks!).
 *     * P.5 Bamboo Hollow Retreat:
 *         - Stone tsukubai fountain (bottom-left): silky arcing water stream from bamboo spout (0.098, 0.794) to splash (0.118, 0.828)
 *           + 3 concentric oval ripple rings inside the stone bowl centered at (0.122, 0.828), rx=0.056, ry=0.015!
 *         - Curling warm steam from veranda tea kettle (0.194, 0.738 -> 0.655).
 *         - Lively flowing right brook + middle cascade between bridges + drifting valley mist + smooth bamboo macro-wind.
 *     * P.2 Sakura Lane: golden living reflections on wet cobblestone street (y=0.66..0.96, x=0.25..0.78), lantern/pagoda breath,
 *         smooth sakura macro-wind, distant 2..3.5 px micro-petals strictly on Stage 3+.
 *     * P.3 Moonlit Ryokan Garden: silky ripple & moonlit-gold reflections across full koi pond + delicate water rings +
 *         simultaneous curling steam over onsen AND both foreground matcha cups + shoji breath + maple macro-wind.
 *     * P.4 Waterside Tea Café: flowing silky dual-phase ribbons on distant cliffside waterfall (same silk technique as P.1!) +
 *         living golden canal highlights + tea cup steam + gorge valley mist + café/boat lantern flicker.
 *     * P.6 Moonlight Sanctuary: flowing stream under red bridge + thick soft hot-spring terrace steam + 5-tier pagoda breath +
 *         maple macro-wind + 12 multi-depth sky lanterns after Stage 4.
 */
(function (global) {
  "use strict";

  const MAX_POINTS = 20;
  const MAX_EMBERS = 96;
  const MAX_SKY_LANTERNS = 32;
  const MAX_MICRO_SAKURA = 26;
  const MAX_RIPPLES = 12;
  const OVERSCAN = 1.045;

  const VERT_QUAD = `#version 300 es
  precision highp float;
  in vec2 aPos;
  out vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }`;

  const FRAG_SCENE = `#version 300 es
  precision highp float;

  in vec2 vUv;
  out vec4 outColor;

  uniform sampler2D uTwilight;
  uniform sampler2D uMaster;
  uniform sampler2D uCinema;
  uniform sampler2D uLivingMasks; // R=sky, G=water/river, B=warm_emission, A=foliage_wind_mask
  uniform sampler2D uWaterMasks;  // Page 1 B=upperStreaks, A=lowerWater
  uniform sampler2D uDepth;       // Lossless smooth PNG optical depth (1=foreground, 0=far sky/mountains)

  uniform float uTime;
  uniform vec2  uResolution;
  uniform float uHasVideo;
  uniform float uHasDepth;
  uniform int   uWorldMode;       // 0 = Page 1 Lantern Falls Cinema, 1 = Pages 2..6 Full Cinema Video
  uniform int   uPageNum;         // 1..6 for tailored living elements
  uniform vec2  uParallax;        // Smooth combined gyro + autonomous figure-8 camera parallax
  uniform float uWindAmp;         // Page-specific organic macro foliage wind amplitude

  uniform vec4  uPointPos[20];    // x=artX, y=artY_GL, z=radius, w=progress 0..1
  uniform float uGlintAlpha[20];
  uniform float uBeaconAlpha;     // 0..1 (ramps up gently after 5.0s idle!)

  uniform float uUpperFallsReveal;
  uniform float uLowerFallsReveal;
  uniform float uRiverReveal;
  uniform float uWaterAnyReveal;
  uniform float uSkyReveal;
  uniform float uCometTrigger;
  uniform float uFinalUnity;

  uniform vec4  uRipples[12];     // x, yGL, ageSec, maxRad
  uniform int   uRippleCount;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise2(p);
      p = p * 2.03 + vec2(13.7, 8.9);
      a *= 0.5;
    }
    return v;
  }

  vec2 fitCoverUv(vec2 screenUv, vec2 res) {
    float viewAspect = res.x / max(res.y, 1.0);
    float artAspect = 1080.0 / 1920.0;
    vec2 uv = screenUv;
    if (viewAspect > artAspect) {
      float scale = artAspect / viewAspect;
      uv.y = (uv.y - 0.5) * scale + 0.5;
    } else {
      float scale = viewAspect / artAspect;
      uv.x = (uv.x - 0.5) * scale + 0.5;
    }
    return uv;
  }

  // Smooth 5-tap cross-blur on lossless PNG depth map (offset 0.004) — ZERO stripes!
  float sampleSmoothDepth(vec2 uv) {
    vec2 o = vec2(0.004, 0.004);
    float c = texture(uDepth, uv).r;
    float l = texture(uDepth, clamp(uv - vec2(o.x, 0.0), 0.002, 0.998)).r;
    float r = texture(uDepth, clamp(uv + vec2(o.x, 0.0), 0.002, 0.998)).r;
    float u = texture(uDepth, clamp(uv + vec2(0.0, o.y), 0.002, 0.998)).r;
    float d = texture(uDepth, clamp(uv - vec2(0.0, o.y), 0.002, 0.998)).r;
    return (c * 2.0 + l + r + u + d) / 6.0;
  }

  // Silky dual-phase falling waterfall ribbons (shared by Page 1 upper falls & Page 4 distant waterfall!)
  vec3 computeWaterfallSilk(vec2 uv, vec3 baseCol, float streakMask, float reveal, float advStrength, float ribbonStrength) {
    if (streakMask < 0.01 || reveal < 0.01) return baseCol;
    float speed = 0.24;
    float ph1 = fract(uTime * speed);
    float ph2 = fract(uTime * speed + 0.5);
    float w1 = sin(ph1 * 3.14159265);
    float w2 = sin(ph2 * 3.14159265);

    vec2 f1 = vec2(uv.x * 28.0, uv.y * 9.5 + ph1 * 2.6);
    vec2 f2 = vec2(uv.x * 28.0 + 3.7, uv.y * 9.5 + ph2 * 2.6);
    float r1 = fbm(vec2(f1.x * 1.35, f1.y * 1.4));
    float r2 = fbm(vec2(f2.x * 1.35, f2.y * 1.4));
    float silk = (r1 * w1 + r2 * w2) / max(w1 + w2, 0.001);

    float ph3 = fract(uTime * 0.16 + 0.25);
    float ph4 = fract(uTime * 0.16 + 0.75);
    float w3 = sin(ph3 * 3.14159265);
    float w4 = sin(ph4 * 3.14159265);
    float v1 = noise2(vec2(uv.x * 48.0, uv.y * 14.5 + ph3 * 3.3));
    float v2 = noise2(vec2(uv.x * 48.0 + 7.1, uv.y * 14.5 + ph4 * 3.3));
    float veil = (v1 * w3 + v2 * w4) / max(w3 + w4, 0.001);

    float d1 = (ph1 - 0.5) * advStrength * streakMask * reveal;
    float d2 = (ph2 - 0.5) * advStrength * streakMask * reveal;
    vec3 s1 = texture(uMaster, clamp(uv + vec2(0.0, d1), 0.002, 0.998)).rgb;
    vec3 s2 = texture(uMaster, clamp(uv + vec2(0.0, d2), 0.002, 0.998)).rgb;
    vec3 adv = (s1 * w1 + s2 * w2) / max(w1 + w2, 0.001);

    float ribbon = smoothstep(0.32, 0.78, silk * 0.66 + veil * 0.34);
    vec3 outCol = mix(baseCol, adv, streakMask * reveal * 0.84);
    outCol += vec3(0.84, 0.93, 0.97) * (ribbon - 0.34) * ribbonStrength * streakMask * reveal;
    return outCol;
  }

  // Page 1: Upper waterfall ribbons + warm silver-gold ledge mist
  vec3 computeUpperWaterfallSilk(vec2 uv, vec3 baseCol, float streakMask, float reveal) {
    if (streakMask < 0.01 || reveal < 0.01) return baseCol;
    vec3 outCol = computeWaterfallSilk(uv, baseCol, streakMask, reveal, 0.025, 0.30);
    float topY = 1.0 - uv.y;
    float ledge = smoothstep(0.39, 0.445, topY) * smoothstep(0.478, 0.448, topY);
    float mp1 = fract(uTime * 0.12);
    float mp2 = fract(uTime * 0.12 + 0.5);
    float mw1 = sin(mp1 * 3.14159265);
    float mw2 = sin(mp2 * 3.14159265);
    float m1 = fbm(vec2(uv.x * 11.0 - uTime * 0.06, uv.y * 12.0 - mp1 * 1.7));
    float m2 = fbm(vec2(uv.x * 11.0 - uTime * 0.06 + 4.3, uv.y * 12.0 - mp2 * 1.7));
    float mist = (m1 * mw1 + m2 * mw2) / max(mw1 + mw2, 0.001);
    outCol += vec3(1.00, 0.89, 0.70) * smoothstep(0.30, 0.75, mist) * ledge * streakMask * reveal * 0.30;
    return outCol;
  }

  // Living rippling water with golden & moonlit reflections (Page 1 river & Pages 3/4/5/6 ponds/canals/streams)
  vec3 computeLivingWater(vec2 uv, vec3 baseCol, float wMask, float activeAmt, float strength) {
    if (wMask < 0.01 || activeAmt < 0.01) return baseCol;
    float topY = 1.0 - uv.y;
    float persp = clamp((topY - 0.58) / 0.42, 0.0, 1.0);
    float flowT = uTime * 1.45;

    float wA = sin(uv.y * 120.0 + flowT * 1.30 + uv.x * 15.0);
    float wB = sin(uv.y * 205.0 + flowT * 1.95 - uv.x * 22.0 + 1.4);
    float wC = fbm(vec2(uv.x * 15.0 + uTime * 0.14, uv.y * 20.0 + uTime * 0.48)) * 2.0 - 1.0;

    float amp = strength * (0.50 + 0.65 * persp) * wMask * activeAmt;
    float dispX = (wA * 0.0038 + wB * 0.0022 + wC * 0.0028) * amp;
    float dispY = (wB * 0.0013 + wC * 0.0015) * amp;

    vec2 ripUv = clamp(uv + vec2(dispX, dispY), 0.002, 0.998);
    vec3 ripCol = texture(uMaster, ripUv).rgb;

    float lum = dot(ripCol, vec3(0.299, 0.587, 0.114));
    float warmness = clamp((ripCol.r - ripCol.b) * 2.2, 0.0, 1.0);
    float crest = smoothstep(0.18, 0.92, 0.5 + 0.35 * wA + 0.25 * wB + 0.30 * wC);

    vec3 shimmerTint = mix(vec3(0.64, 0.88, 0.94), vec3(1.00, 0.84, 0.46), warmness);
    vec3 liquid = ripCol * (0.89 + 0.24 * crest);
    liquid += shimmerTint * crest * smoothstep(0.10, 0.52, lum) * 0.22 * strength;
    return mix(baseCol, liquid, wMask * activeAmt * clamp(0.76 * strength, 0.0, 0.92));
  }

  // Soft curling rising steam plume helper (dual-phase upward fbm advection, zero seams)
  float risingSteamPlume(vec2 uv, vec2 centerTopDown, vec2 spread, float speed) {
    float topY = 1.0 - uv.y;
    vec2 rel = (vec2(uv.x, topY) - centerTopDown) / spread;
    float env = exp(-dot(rel, rel) * 1.45);
    if (env < 0.02) return 0.0;
    float ph1 = fract(uTime * speed);
    float ph2 = fract(uTime * speed + 0.5);
    float w1 = sin(ph1 * 3.14159265);
    float w2 = sin(ph2 * 3.14159265);
    float sway = sin(uTime * 0.62 + uv.y * 9.5) * 0.20;
    float s1 = fbm(vec2((uv.x + sway * 0.036) * 14.0, (uv.y - ph1 * 0.50) * 11.0));
    float s2 = fbm(vec2((uv.x + sway * 0.036) * 14.0 + 4.1, (uv.y - ph2 * 0.50) * 11.0));
    float wisp = (s1 * w1 + s2 * w2) / max(w1 + w2, 0.001);
    return smoothstep(0.34, 0.76, wisp) * env;
  }

  // Page 5: Photorealistic stone tsukubai fountain — arcing silky water stream + 3 concentric oval bowl ripples!
  vec3 computeP5StoneFountain(vec2 uv, vec3 baseCol, float activeAmt) {
    if (activeAmt < 0.01) return baseCol;
    float topY = 1.0 - uv.y;
    // Fast bounding box around bottom-left stone tsukubai fountain (x: 0.04..0.21, y: 0.77..0.87)
    if (uv.x < 0.035 || uv.x > 0.215 || topY < 0.770 || topY > 0.865) return baseCol;

    vec2 pTop = vec2(uv.x, topY);
    vec3 col = baseCol;

    // 1. Arcing silky water stream from bamboo spout lip (0.098, 0.794) -> splash impact (0.118, 0.828)
    float tStream = clamp((topY - 0.793) / 0.036, 0.0, 1.0);
    float inY = smoothstep(0.791, 0.796, topY) * smoothstep(0.832, 0.825, topY);
    if (inY > 0.005) {
      // Smooth gravity parabola curving gently right as it falls into the stone basin
      float arcX = 0.098 + 0.012 * tStream + 0.008 * tStream * tStream;
      float halfW = mix(0.0058, 0.0036, tStream);
      float dx = abs(pTop.x - arcX);
      float coreMask = exp(-(dx * dx) / (halfW * halfW)) * inY;

      // Downward-gliding silky highlight filaments & water droplets
      float flow1 = 0.5 + 0.5 * sin(uTime * 11.5 - tStream * 22.0 + pTop.x * 160.0);
      float flow2 = 0.5 + 0.5 * sin(uTime * 16.5 - tStream * 34.0 - pTop.x * 110.0 + 1.3);
      float silkN = fbm(vec2(pTop.x * 85.0, topY * 55.0 - uTime * 3.4));
      float glint = smoothstep(0.28, 0.92, flow1 * 0.48 + flow2 * 0.26 + silkN * 0.42);

      // Subtle downward UV advection on the painted stream itself for real optical flow
      float phA = fract(uTime * 1.15);
      float phB = fract(uTime * 1.15 + 0.5);
      float wA = sin(phA * 3.14159265);
      float wB = sin(phB * 3.14159265);
      vec3 advA = texture(uMaster, clamp(uv + vec2(0.0, (phA - 0.5) * 0.016), 0.002, 0.998)).rgb;
      vec3 advB = texture(uMaster, clamp(uv + vec2(0.0, (phB - 0.5) * 0.016), 0.002, 0.998)).rgb;
      vec3 advCol = (advA * wA + advB * wB) / max(wA + wB, 0.001);

      col = mix(col, advCol, coreMask * activeAmt * 0.72);
      col += vec3(0.92, 0.96, 1.00) * coreMask * (0.16 + 0.46 * glint) * activeAmt;
    }

    // 2. Splash point shimmer & 3 concentric oval ripple rings inside stone bowl water surface
    // Bowl water oval verified on p5_master.jpg: center (0.122, 0.828), semi-axes rx=0.056, ry=0.015
    vec2 bowlRel = (pTop - vec2(0.122, 0.828)) / vec2(0.056, 0.015);
    float bowlR = length(bowlRel);
    float bowlMask = 1.0 - smoothstep(0.76, 1.00, bowlR);
    if (bowlMask > 0.005) {
      // Ripple origin is exact splash impact point (0.118, 0.828)
      vec2 splashRel = (pTop - vec2(0.118, 0.828)) / vec2(0.052, 0.014);
      float sr = length(splashRel);

      float rings = 0.0;
      for (int k = 0; k < 3; k++) {
        float cyc = fract(uTime * 0.52 + float(k) * 0.3333);
        float rad = 0.08 + cyc * 0.92;
        float ring = exp(-pow((sr - rad) / 0.068, 2.0));
        float env = smoothstep(0.0, 0.14, cyc) * pow(1.0 - cyc, 1.15);
        rings += ring * env;
      }

      // Soft warm-silver splash highlight right at impact point
      float splashPulse = 0.74 + 0.26 * sin(uTime * 9.2) + 0.12 * sin(uTime * 15.0 + 0.7);
      float splashGlow = exp(-(sr * sr) * 14.0) * splashPulse;

      // Delicate water surface distortion inside the stone bowl
      float wDisp = sin(sr * 18.0 - uTime * 4.8) * 0.0014 * bowlMask * activeAmt;
      vec3 bowlTex = texture(uMaster, clamp(uv + vec2(wDisp, wDisp * 0.5), 0.002, 0.998)).rgb;
      col = mix(col, bowlTex, bowlMask * activeAmt * 0.65);

      vec3 rippleTint = mix(vec3(0.84, 0.91, 0.96), vec3(1.00, 0.91, 0.74), 0.45);
      col += rippleTint * rings * bowlMask * activeAmt * 0.46;
      col += vec3(0.98, 0.97, 0.94) * splashGlow * bowlMask * activeAmt * 0.38;
    }

    return col;
  }

  // Page 1 sky stars + crescent moon + shooting star
  vec3 computeSkyLifePage1(vec2 uv, float skyMask, float skyReveal) {
    if (skyMask < 0.05) return vec3(0.0);
    float starAmt = 0.22 + 0.78 * skyReveal;
    vec3 addLight = vec3(0.0);

    for (int i = 0; i < 48; i++) {
      float fi = float(i);
      vec2 pos = vec2(
        fract(sin(fi * 127.1 + 13.7) * 43758.5453),
        0.74 + fract(sin(fi * 269.5 + 41.3) * 23421.631) * 0.245
      );
      vec2 d = (uv - pos) * vec2(1080.0, 1920.0);
      float dist2 = dot(d, d);
      if (dist2 > 22.0) continue;
      if (length((pos - vec2(0.62, 0.912)) * vec2(1.0, 1.77)) < 0.055) continue;
      if (texture(uLivingMasks, pos).r < 0.55) continue;
      float size = 1.0 + fract(sin(fi * 71.3) * 1941.1) * 1.1;
      float core = exp(-dist2 / (size * size));
      float twinkle = 0.54 + 0.46 * sin(fi * 1.73 + uTime * (1.1 + fract(fi * 0.37) * 1.4));
      vec3 tint = mix(vec3(0.86, 0.93, 1.0), vec3(1.0, 0.94, 0.80), fract(fi * 0.618));
      addLight += tint * core * twinkle * starAmt * 0.90;
    }

    vec2 md = (uv - vec2(0.62, 0.912)) * vec2(1.0, 1.777);
    float moonBreath = 0.88 + 0.12 * sin(uTime * 0.8);
    addLight += vec3(0.98, 0.92, 0.78) * exp(-length(md) * 12.2) * (0.08 + 0.20 * skyReveal) * moonBreath;

    if (uCometTrigger >= 0.0 && skyReveal > 0.2) {
      float since = max(0.0, uTime - uCometTrigger);
      float period = 10.5;
      float localT = mod(since, period);
      float cometDur = 1.35;
      if (localT < cometDur) {
        float cProg = localT / cometDur;
        float cyc = floor(since / period);
        vec2 p0 = vec2(0.14 + fract(sin(cyc * 19.7 + 1.3) * 4375.5) * 0.36, 0.938 + fract(sin(cyc * 47.3) * 2317.1) * 0.042);
        vec2 dir = normalize(vec2(0.86, -0.34));
        vec2 head = p0 + dir * (cProg * 0.30);
        vec2 rel = uv - head;
        float along = dot(rel, -dir);
        float perp = abs(dot(rel, vec2(-dir.y, dir.x))) * 1080.0;
        if (along >= -0.004 && along <= 0.075) {
          float env = smoothstep(0.0, 0.18, cProg) * smoothstep(1.0, 0.72, cProg);
          float tail = exp(-max(0.0, along) / 0.024) * smoothstep(-0.004, 0.001, along);
          float line = exp(-(perp * perp) / (1.55 * 1.55));
          addLight += vec3(1.0, 0.97, 0.88) * line * tail * env * 1.15;
        }
      }
    }
    return addLight * skyMask;
  }

  // Pages 2..6 delicate twinkling night stars ONLY in true night sky
  vec3 computeSubtleStars(vec2 uv, float skyMask, float skyReveal) {
    if (skyMask < 0.22) return vec3(0.0);
    vec3 add = vec3(0.0);
    float amt = 0.18 + skyReveal * 0.62;
    for (int i = 0; i < 30; i++) {
      float fi = float(i);
      vec2 pos = vec2(
        fract(sin(fi * 149.3 + 7.1) * 43758.5453),
        0.72 + fract(sin(fi * 293.7 + 29.4) * 23421.631) * 0.26
      );
      vec2 d = (uv - pos) * vec2(1080.0, 1920.0);
      float dist2 = dot(d, d);
      if (dist2 > 20.0) continue;
      if (texture(uLivingMasks, pos).r < 0.55) continue;
      float sz = 0.95 + fract(sin(fi * 83.1) * 1941.1) * 0.95;
      float core = exp(-dist2 / (sz * sz));
      float tw = 0.52 + 0.48 * sin(fi * 2.1 + uTime * (0.95 + fract(fi * 0.41) * 1.25));
      vec3 tint = mix(vec3(0.86, 0.93, 1.0), vec3(1.0, 0.94, 0.80), fract(fi * 0.618));
      add += tint * core * tw * amt;
    }
    return add * skyMask;
  }

  void main() {
    vec2 screenArtUv = fitCoverUv(vUv, uResolution);
    // Smooth overscan (1.045) guarantees ZERO edge clipping under full 3D depth parallax!
    vec2 baseUv = (screenArtUv - 0.5) / 1.045 + 0.5;
    vec2 aspect = vec2(1.0, 1920.0 / 1080.0);

    // =========================================================================
    // 1. SINGLE-PASS SMOOTH 5-TAP PARALLAX (Lossless PNG Depth — ZERO STRIPES!)
    // =========================================================================
    vec2 pUv = baseUv;
    float depth = 0.5;
    if (uHasDepth > 0.5) {
      depth = sampleSmoothDepth(baseUv);
      pUv = clamp(baseUv - uParallax * (depth - 0.36) * 0.85, 0.002, 0.998);
    }

    vec4 living = texture(uLivingMasks, pUv);
    float skyMask   = living.r;
    float waterMask = living.g;
    float warmMask  = living.b;
    float windMask  = living.a; // Architecture-protected smooth foliage/bamboo mask (buildings 100% rigid!)

    // =========================================================================
    // 2. LOW-FREQUENCY MACRO WIND ONLY (ZERO high-frequency sines -> ZERO vertical slicing!)
    // =========================================================================
    vec2 artUv = pUv;
    if (windMask > 0.005 && uWindAmp > 0.0001) {
      float wMacro  = sin(uTime * 0.85 + pUv.x * 1.35 + pUv.y * 0.95);
      float wGentle = sin(uTime * 1.28 - pUv.x * 1.10 + pUv.y * 0.72 + 1.15);
      float gust    = 0.76 + 0.24 * sin(uTime * 0.36 + pUv.x * 0.85);
      float sx = (wMacro * 0.72 + wGentle * 0.28) * gust * uWindAmp * windMask;
      float sy = sin(uTime * 0.92 + pUv.x * 1.05) * 0.20 * uWindAmp * windMask;
      artUv = clamp(pUv + vec2(sx, sy), 0.002, 0.998);
    }

    // Smooth low-frequency organic reveal feathering (locked to 3D parallax layer pUv!)
    float orgNoise = (noise2(pUv * vec2(8.5, 15.0)) - 0.5) * 0.034;
    float reveal = 0.0;
    float bloomRim = 0.0;
    float glintLight = 0.0;
    float glintCore = 0.0;
    float beaconLight = 0.0;

    for (int i = 0; i < 20; i++) {
      vec4 pt = uPointPos[i];
      if (pt.z <= 0.001) continue;
      float prog = pt.w;
      vec2 delta = (pUv - pt.xy) * aspect;
      float dist = length(delta);

      if (prog > 0.001) {
        float curR = pt.z * prog;
        float feather = max(0.08, pt.z * 0.48);
        float dOrg = dist + orgNoise;
        float b = 1.0 - smoothstep(curR - feather, curR + feather * 0.35, dOrg);
        float rim = exp(-pow((dOrg - curR * 0.85) / (feather * 0.42), 2.0))
                  * smoothstep(0.0, 0.14, prog) * smoothstep(1.0, 0.55, prog);
        reveal = max(reveal, b);
        bloomRim += rim;
      }

      float gA = uGlintAlpha[i];
      if (gA > 0.01) {
        // Instant warm breathing golden firefly from t = 0.0s (~0.42 Hz gentle breath, 100% intuitive without text!)
        float breath = 0.76 + 0.24 * sin(uTime * 2.64 + float(i) * 1.43);
        vec2 drift = vec2(
          sin(uTime * 1.45 + float(i) * 2.13) * 0.0018,
          cos(uTime * 1.25 + float(i) * 1.71) * 0.0022
        );
        vec2 gDelta = delta - drift;
        float gDist = length(gDelta);
        float core = exp(-(gDist * gDist) / (0.0080 * 0.0080));
        float innerGlow = exp(-(gDist * gDist) / (0.019 * 0.019)) * 0.52;
        float softHalo = exp(-(gDist * gDist) / (0.038 * 0.038)) * 0.30;
        float crossX = exp(-abs(gDelta.y) * 250.0) * exp(-abs(gDelta.x) * 44.0) * 0.42;
        float crossY = exp(-abs(gDelta.x) * 250.0) * exp(-abs(gDelta.y) * 44.0) * 0.42;
        float breatheCyc = fract(uTime * 0.42 + float(i) * 0.21);
        float breatheRad = 0.010 + breatheCyc * 0.032;
        float breatheRing = exp(-pow((gDist - breatheRad) / 0.0055, 2.0))
                          * (1.0 - breatheCyc) * smoothstep(0.0, 0.16, breatheCyc) * 0.44;
        glintLight += (core * 1.05 + innerGlow + softHalo + crossX + crossY + breatheRing) * breath * gA;
        glintCore += core * breath * gA;

        // 3.5-second Adaptive Gentle Beacon (subtle concentric reinforcement if untouched)
        if (uBeaconAlpha > 0.01) {
          float cyc1 = fract(uTime * 0.44 + float(i) * 0.19);
          float cyc2 = fract(uTime * 0.44 + float(i) * 0.19 + 0.5);
          float rad1 = 0.012 + cyc1 * 0.064;
          float rad2 = 0.012 + cyc2 * 0.064;
          float ring1 = exp(-pow((dist - rad1) / 0.0075, 2.0)) * (1.0 - cyc1) * smoothstep(0.0, 0.14, cyc1);
          float ring2 = exp(-pow((dist - rad2) / 0.0075, 2.0)) * (1.0 - cyc2) * smoothstep(0.0, 0.14, cyc2);
          float warmAura = exp(-(dist * dist) / (0.042 * 0.042)) * (0.28 + 0.18 * sin(uTime * 2.5 + float(i)));
          beaconLight += (ring1 * 0.92 + ring2 * 0.70 + warmAura) * gA * uBeaconAlpha;
        }
      }
    }

    reveal = clamp(max(reveal, uFinalUnity), 0.0, 1.0);

    vec3 twilightCol = texture(uTwilight, artUv).rgb;
    vec3 masterCol   = texture(uMaster, artUv).rgb;
    vec3 cinemaCol   = uHasVideo > 0.5 ? texture(uCinema, artUv).rgb : masterCol;
    vec3 livingCol   = masterCol;

    if (uWorldMode == 0) {
      vec4 wMasks = texture(uWaterMasks, pUv);
      float upperStreaks = wMasks.b;
      float lowerGorgeZone = smoothstep(0.45, 0.50, 1.0 - pUv.y) * smoothstep(0.79, 0.72, 1.0 - pUv.y)
                           * smoothstep(0.24, 0.34, pUv.x) * smoothstep(0.76, 0.66, pUv.x);
      livingCol = mix(masterCol, cinemaCol, lowerGorgeZone * uLowerFallsReveal * uHasVideo);
      livingCol = computeUpperWaterfallSilk(pUv, livingCol, upperStreaks, uUpperFallsReveal);
      float riverActive = clamp(uRiverReveal * 0.90 + reveal * waterMask * 0.38, 0.0, 1.0);
      livingCol = computeLivingWater(pUv, livingCol, waterMask, riverActive, 1.10);
    } else {
      if (uHasVideo > 0.5) {
        float motionDiff = length(cinemaCol - masterCol);
        float staticWeight = 1.0 - smoothstep(0.025, 0.095, motionDiff);
        livingCol = mix(cinemaCol, masterCol, staticWeight * 0.24);
      } else {
        livingCol = masterCol;
      }
    }

    // =========================================================================
    // 3. ALL 6 WORLDS: GENTLE ±6% CANDLE-FLAME BREATH IN LANTERNS & WINDOWS
    //    (Strictly inside reveal, smooth continuous spatial phase -> ZERO pixel blocks!)
    // =========================================================================
    float warmDetector = clamp((livingCol.r - livingCol.b) * 1.45, 0.0, 1.0)
                       * smoothstep(0.38, 0.86, max(livingCol.r, livingCol.g));
    float lanternWeight = max(warmDetector, warmMask * smoothstep(0.30, 0.70, livingCol.r));
    if (lanternWeight > 0.02 && reveal > 0.02) {
      float ph = noise2(pUv * vec2(4.2, 7.5)) * 6.28318;
      float osc = 0.68 * sin(uTime * 1.75 + ph) + 0.32 * sin(uTime * 3.15 + ph * 1.65);
      float amp = (uPageNum == 6) ? 0.072 : 0.060; // ±6% warm candle-flame breath!
      float breath = 1.0 + amp * osc;
      vec3 warmTint = vec3(1.0 + 0.020 * osc, 1.0 + 0.008 * osc, 1.0 - 0.016 * osc);
      livingCol *= mix(vec3(1.0), warmTint * breath, lanternWeight * reveal);
    }

    vec3 color = mix(twilightCol, livingCol, reveal);
    color += vec3(1.00, 0.82, 0.44) * min(bloomRim, 1.1) * 0.22;

    // =========================================================================
    // 4. VOLUMETRIC DEPTH GLOW & VELVETY ATMOSPHERIC HAZE
    // =========================================================================
    if (uHasDepth > 0.5) {
      float farHaze = (1.0 - smoothstep(0.08, 0.48, depth)) * (1.0 - skyMask * 0.60);
      if (farHaze > 0.01) {
        float hazeDrift = 0.78 + 0.22 * noise2(vec2(pUv.x * 4.2 + uTime * 0.03, pUv.y * 4.6));
        color = mix(color, vec3(0.09, 0.14, 0.24), farHaze * hazeDrift * 0.15);
      }

      if (reveal > 0.05) {
        vec2 go = vec2(0.014, 0.008);
        vec3 g1 = texture(uMaster, clamp(artUv + vec2( go.x,  0.0), 0.002, 0.998)).rgb;
        vec3 g2 = texture(uMaster, clamp(artUv + vec2(-go.x,  0.0), 0.002, 0.998)).rgb;
        vec3 g3 = texture(uMaster, clamp(artUv + vec2( 0.0,  go.y), 0.002, 0.998)).rgb;
        vec3 g4 = texture(uMaster, clamp(artUv + vec2( 0.0, -go.y), 0.002, 0.998)).rgb;
        vec3 avgN = (g1 + g2 + g3 + g4) * 0.25;
        float haloWarm = clamp((avgN.r - avgN.b) * 1.4, 0.0, 1.0) * smoothstep(0.36, 0.80, avgN.r);
        color += vec3(1.00, 0.78, 0.38) * haloWarm * reveal * (0.42 + 0.58 * depth) * 0.14;
      }
    }

    // =========================================================================
    // 5. PER-WORLD 2x LIVING NATURE SHADERS (Strictly gated inside reveal!)
    // =========================================================================
    float topY = 1.0 - pUv.y;

    if (uPageNum == 1) {
      float mistAmt = max(uUpperFallsReveal, uLowerFallsReveal) * reveal;
      if (mistAmt > 0.02) {
        float band = smoothstep(0.30, 0.45, topY) * smoothstep(0.77, 0.58, topY);
        float cen  = exp(-pow((pUv.x - 0.52) / 0.30, 2.0));
        float mf   = fbm(vec2(pUv.x * 4.4 - uTime * 0.03, pUv.y * 5.2 - uTime * 0.02));
        color += vec3(0.98, 0.90, 0.76) * smoothstep(0.36, 0.82, mf) * band * cen * mistAmt * 0.14;
      }
      color += computeSkyLifePage1(pUv, skyMask, uSkyReveal);
    } else {
      color += computeSubtleStars(pUv, skyMask, max(uSkyReveal, uFinalUnity));

      if (uPageNum == 2 && reveal > 0.02) {
        // P.2 SAKURA LANE: Golden living reflections on wet cobblestone street (y=0.66..0.96, x=0.25..0.78)
        float cobbleEnv = smoothstep(0.64, 0.71, topY) * smoothstep(0.98, 0.92, topY)
                        * smoothstep(0.22, 0.31, pUv.x) * smoothstep(0.81, 0.72, pUv.x);
        if (cobbleEnv > 0.01) {
          float warmRoad = clamp((livingCol.r - livingCol.b) * 1.9, 0.0, 1.0) * smoothstep(0.16, 0.62, livingCol.r);
          float stoneSpec = fbm(vec2(pUv.x * 26.0, pUv.y * 42.0 + uTime * 0.32));
          float shimmer = smoothstep(0.42, 0.86, stoneSpec)
                        * (0.58 + 0.42 * sin(uTime * 2.1 + pUv.y * 55.0 + pUv.x * 18.0));
          color += vec3(1.00, 0.80, 0.42) * shimmer * (0.28 + 0.72 * warmRoad) * cobbleEnv * reveal * 0.24;
        }
      } else if (uPageNum == 3 && reveal > 0.02) {
        // P.3 MOONLIT RYOKAN GARDEN:
        // 1) Silky ripple & moonlit-gold reflections across ENTIRE koi pond + occasional thin water rings
        float pondActive = reveal * max(0.45, uWaterAnyReveal);
        color = computeLivingWater(pUv, color, waterMask, pondActive, 0.95);
        if (waterMask > 0.05) {
          float ringWave = 0.0;
          // Two gentle periodic oval water rings over the koi pond
          vec2 c1 = (vec2(pUv.x, topY) - vec2(0.73, 0.77)) / vec2(0.11, 0.042);
          float cyc1 = fract(uTime * 0.22);
          ringWave += exp(-pow((length(c1) - (0.10 + cyc1 * 0.90)) / 0.055, 2.0))
                    * smoothstep(0.0, 0.14, cyc1) * (1.0 - cyc1);
          vec2 c2 = (vec2(pUv.x, topY) - vec2(0.60, 0.66)) / vec2(0.09, 0.036);
          float cyc2 = fract(uTime * 0.22 + 0.52);
          ringWave += exp(-pow((length(c2) - (0.10 + cyc2 * 0.90)) / 0.055, 2.0))
                    * smoothstep(0.0, 0.14, cyc2) * (1.0 - cyc2);
          color += vec3(0.86, 0.93, 1.00) * ringWave * waterMask * pondActive * 0.22;
        }
        // 2) Clear curling steam simultaneously over wooden onsen AND both foreground matcha cups!
        float sOnsen = risingSteamPlume(pUv, vec2(0.82, 0.50), vec2(0.14, 0.11), 0.14);
        float sCup1  = risingSteamPlume(pUv, vec2(0.42, 0.80), vec2(0.050, 0.070), 0.17);
        float sCup2  = risingSteamPlume(pUv, vec2(0.50, 0.81), vec2(0.050, 0.070), 0.155);
        color += vec3(0.97, 0.94, 0.88) * (sOnsen * 0.30 + (sCup1 + sCup2) * 0.28) * reveal;
      } else if (uPageNum == 4 && reveal > 0.02) {
        // P.4 WATERSIDE TEA CAFE:
        // 1) Flowing silky ribbons on distant cliffside waterfall (x=0.705..0.805, y=0.495..0.605) — same silk tech as P.1!
        float wfBox = smoothstep(0.695, 0.722, pUv.x) * smoothstep(0.815, 0.785, pUv.x)
                    * smoothstep(0.490, 0.508, topY)  * smoothstep(0.612, 0.592, topY);
        float wfLum = smoothstep(0.24, 0.56, dot(masterCol, vec3(0.299, 0.587, 0.114)));
        float wfMask = wfBox * wfLum;
        float wfActive = reveal * max(0.50, uWaterAnyReveal);
        color = computeWaterfallSilk(pUv, color, wfMask, wfActive, 0.022, 0.34);

        // 2) Drifting valley gorge mist around waterfall & upper bridge
        float mistBand = smoothstep(0.36, 0.46, topY) * smoothstep(0.64, 0.54, topY)
                       * smoothstep(0.38, 0.54, pUv.x) * smoothstep(0.92, 0.78, pUv.x);
        float mDrift = fbm(vec2(pUv.x * 5.8 - uTime * 0.075, pUv.y * 6.8 - uTime * 0.032));
        color += vec3(0.88, 0.93, 0.98) * smoothstep(0.34, 0.80, mDrift) * mistBand * wfActive * 0.22;

        // 3) Living canal with golden lantern & boat highlights
        color = computeLivingWater(pUv, color, waterMask, reveal * max(0.55, uWaterAnyReveal), 0.95);

        // 4) Delicate curling steam over waterside tea table cups
        float teaLeft  = risingSteamPlume(pUv, vec2(0.135, 0.600), vec2(0.048, 0.055), 0.16);
        float teaRight = risingSteamPlume(pUv, vec2(0.885, 0.625), vec2(0.042, 0.048), 0.15);
        color += vec3(0.98, 0.93, 0.86) * (teaLeft * 0.26 + teaRight * 0.18) * reveal;
      } else if (uPageNum == 5 && reveal > 0.02) {
        // P.5 BAMBOO HOLLOW RETREAT (ZERO STRIPES + 2x ALIVE!):
        float waterAct = reveal * max(0.55, uWaterAnyReveal);

        // 1) Stone tsukubai fountain: silky arcing stream + 3 concentric oval ripple rings in stone bowl!
        color = computeP5StoneFountain(pUv, color, waterAct);

        // 2) Curling warm steam from veranda tea kettle (0.194, 0.738 -> 0.655)
        float kettleSteam = risingSteamPlume(pUv, vec2(0.194, 0.692), vec2(0.052, 0.068), 0.165);
        color += vec3(0.97, 0.93, 0.87) * kettleSteam * reveal * 0.32;

        // 3) Lively flowing right brook (waterMask + bottom-right stream envelope)
        float rightBrookEnv = smoothstep(0.62, 0.70, pUv.x) * smoothstep(0.98, 0.91, pUv.x)
                            * smoothstep(0.72, 0.78, topY)  * smoothstep(0.94, 0.87, topY);
        float brookLum = smoothstep(0.14, 0.42, dot(masterCol, vec3(0.299, 0.587, 0.114)));
        float brookMask = max(waterMask, rightBrookEnv * brookLum * 0.85);
        color = computeLivingWater(pUv, color, brookMask, waterAct, 1.05);

        // 4) Middle cascade between bamboo bridges (x=0.50..0.61, y=0.55..0.67)
        float cascEnv = smoothstep(0.49, 0.52, pUv.x) * smoothstep(0.62, 0.59, pUv.x)
                      * smoothstep(0.54, 0.57, topY)  * smoothstep(0.68, 0.65, topY);
        float cascMask = cascEnv * smoothstep(0.18, 0.48, dot(masterCol, vec3(0.299, 0.587, 0.114)));
        color = computeWaterfallSilk(pUv, color, cascMask, waterAct, 0.018, 0.32);

        // 5) Gentle drifting valley mist between bamboo depth layers
        float midDepthBand = smoothstep(0.12, 0.30, depth) * (1.0 - smoothstep(0.50, 0.72, depth));
        float vertBand = smoothstep(0.12, 0.26, topY) * smoothstep(0.64, 0.44, topY);
        float forestMist = fbm(vec2(pUv.x * 4.2 + uTime * 0.048, pUv.y * 4.8 - uTime * 0.016));
        color += vec3(0.78, 0.89, 0.88) * smoothstep(0.35, 0.80, forestMist) * midDepthBand * vertBand * reveal * 0.18;
      } else if (uPageNum == 6 && reveal > 0.02) {
        // P.6 MOONLIGHT SANCTUARY:
        float waterAct = reveal * max(0.55, uWaterAnyReveal);

        // 1) Flowing stream under the red bridge
        color = computeLivingWater(pUv, color, waterMask, waterAct, 1.00);

        // 2) Rich, thick soft steam rising over hot-spring terraces
        float stL = risingSteamPlume(pUv, vec2(0.31, 0.64), vec2(0.17, 0.14), 0.14);
        float stC = risingSteamPlume(pUv, vec2(0.50, 0.66), vec2(0.20, 0.15), 0.12);
        float stR = risingSteamPlume(pUv, vec2(0.70, 0.63), vec2(0.17, 0.14), 0.15);
        color += vec3(0.96, 0.92, 0.87) * (stL * 0.30 + stC * 0.32 + stR * 0.30) * waterAct;
      }
    }

    // Refined expanding golden touch ripples (fades cleanly within 1.45s)
    for (int r = 0; r < 12; r++) {
      if (r >= uRippleCount) break;
      vec4 rp = uRipples[r];
      if (rp.z >= 0.0 && rp.z < 1.45) {
        float frac = rp.z / 1.45;
        float rad = rp.w * (1.0 - pow(1.0 - frac, 2.2));
        vec2 d = (pUv - rp.xy) * aspect;
        if (1.0 - rp.y > 0.72) d.y *= 1.85;
        float dist = length(d);
        float ring = exp(-pow((dist - rad) / 0.011, 2.0));
        float fade = (1.0 - frac) * (1.0 - frac) * smoothstep(0.0, 0.08, frac);
        color += vec3(1.00, 0.86, 0.54) * ring * fade * 0.40;
      }
    }

    // Active stage glints + 5-second Adaptive Gentle Beacon
    color += vec3(1.00, 0.82, 0.42) * min(glintLight, 1.45) * 0.84;
    color += vec3(1.00, 0.94, 0.74) * min(glintCore, 1.0) * 0.24;
    color += vec3(1.00, 0.85, 0.48) * min(beaconLight, 1.35) * 0.68;

    // Subtle ±0.5/255 dithering to eliminate 8-bit tonal banding on night gradients
    float dither = (hash12(gl_FragCoord.xy + fract(uTime) * 17.0) - 0.5) / 255.0;
    outColor = vec4(clamp(color + dither, 0.0, 1.0), 1.0);
  }`;

  // Helper vertex projection matching OVERSCAN = 1.045
  const PROJ_SNIPPET = `
    vec2 sUv = (artPos - 0.5) * 1.045 + 0.5;
    float viewAspect = uResolution.x / max(uResolution.y, 1.0);
    float artAspect = 1080.0 / 1920.0;
    if (viewAspect > artAspect) {
      sUv.y = (sUv.y - 0.5) * (viewAspect / artAspect) + 0.5;
    } else {
      sUv.x = (sUv.x - 0.5) * (artAspect / viewAspect) + 0.5;
    }
  `;

  // Pass 2: Brief subtle golden tap micro-sparks ONLY on touch (0.65s fade, ZERO persistent yellow dots!)
  const VERT_EMBERS = `#version 300 es
  precision highp float;
  in vec4 aP0;
  in float aWarm;
  uniform vec2 uResolution;
  out float vAlpha;
  out float vWarmth;
  void main() {
    vec2 artPos = aP0.xy;
    ${PROJ_SNIPPET}
    vAlpha = aP0.w;
    vWarmth = aWarm;
    gl_Position = vec4(sUv * 2.0 - 1.0, 0.0, 1.0);
    gl_PointSize = aP0.z * (uResolution.x / 390.0);
  }`;

  const FRAG_EMBERS = `#version 300 es
  precision highp float;
  in float vAlpha;
  in float vWarmth;
  out vec4 outColor;
  void main() {
    if (vAlpha < 0.01) discard;
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;
    float core = exp(-(r * r) * 16.0);
    float halo = exp(-(r * r) * 3.8) * 0.30;
    vec3 col = mix(vec3(1.00, 0.76, 0.30), vec3(1.00, 0.92, 0.62), vWarmth);
    float a = (core + halo) * vAlpha * 0.78;
    outColor = vec4(col * a, a);
  }`;

  // Pass 3: Luminous Multi-Depth Floating Paper Sky Lanterns (Page 1 & Page 6 Stage 4!)
  const VERT_LANTERNS = `#version 300 es
  precision highp float;
  in vec4 aL0;
  in vec2 aL1;
  uniform vec2 uResolution;
  out float vAlpha;
  out float vFlicker;
  out float vTilt;
  void main() {
    vec2 artPos = aL0.xy;
    ${PROJ_SNIPPET}
    vAlpha = aL0.w;
    vFlicker = aL1.x;
    vTilt = aL1.y;
    gl_Position = vec4(sUv * 2.0 - 1.0, 0.0, 1.0);
    gl_PointSize = aL0.z * (uResolution.x / 390.0);
  }`;

  const FRAG_LANTERNS = `#version 300 es
  precision highp float;
  in float vAlpha;
  in float vFlicker;
  in float vTilt;
  out vec4 outColor;
  void main() {
    if (vAlpha < 0.01) discard;
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float cs = cos(vTilt), sn = sin(vTilt);
    p = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);

    float rHalo = length(p);
    float halo = exp(-rHalo * rHalo * 3.8) * 0.42 * vFlicker;

    float taper = mix(0.32, 0.20, clamp((p.y + 0.38) / 0.78, 0.0, 1.0));
    vec2 lp = vec2(p.x / taper, (p.y + 0.02) / 0.42);
    float bodyDist = pow(pow(abs(lp.x), 2.6) + pow(abs(lp.y), 2.6), 1.0 / 2.6);
    float bodyMask = 1.0 - smoothstep(0.86, 1.06, bodyDist);

    float flameDist = length(vec2(lp.x * 1.15, (lp.y - 0.38) * 1.35));
    float flame = exp(-flameDist * flameDist * 2.8) * vFlicker;

    vec3 domeCol = vec3(0.96, 0.48, 0.14);
    vec3 midCol  = vec3(1.00, 0.74, 0.26);
    vec3 coreCol = vec3(1.00, 0.96, 0.78);
    vec3 bodyCol = mix(domeCol, midCol, clamp(0.45 + 0.55 * (lp.y * 0.5 + 0.5), 0.0, 1.0));
    bodyCol = mix(bodyCol, coreCol, clamp(flame * 0.92, 0.0, 1.0));
    bodyCol *= (0.92 + 0.08 * cos(lp.x * 6.28318));

    vec3 haloCol = vec3(1.00, 0.68, 0.24) * halo;
    vec3 finalRgb = haloCol + bodyCol * bodyMask * (0.95 * vFlicker);
    float finalA = clamp(halo * 0.85 + bodyMask * 0.96, 0.0, 1.0) * vAlpha;
    outColor = vec4(finalRgb * vAlpha, finalA);
  }`;

  // Pass 4: TINY Distant Semi-Transparent Micro-Sakura Petals (2.0..3.5 CSS px, P.2 ONLY after Stage 3)
  const VERT_SAKURA = `#version 300 es
  precision highp float;
  in vec4 aS0; // x=artX, y=artY_GL, z=sizePx (2..3.5 CSS px), w=alpha (0.22..0.46)
  in float aAngle;
  uniform vec2 uResolution;
  out float vAlpha;
  out float vAngle;
  void main() {
    vec2 artPos = aS0.xy;
    ${PROJ_SNIPPET}
    vAlpha = aS0.w;
    vAngle = aAngle;
    gl_Position = vec4(sUv * 2.0 - 1.0, 0.0, 1.0);
    gl_PointSize = aS0.z * (uResolution.x / 390.0);
  }`;

  const FRAG_SAKURA = `#version 300 es
  precision highp float;
  in float vAlpha;
  in float vAngle;
  out vec4 outColor;
  void main() {
    if (vAlpha < 0.01) discard;
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float cs = cos(vAngle), sn = sin(vAngle);
    p = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs);
    vec2 ep = vec2(p.x * 1.45, p.y * 1.0);
    float r = length(ep);
    if (r > 1.0) discard;
    float mask = smoothstep(1.0, 0.25, r);
    vec3 col = mix(vec3(0.96, 0.80, 0.84), vec3(1.00, 0.94, 0.94), 0.45 + 0.55 * (1.0 - r));
    float a = mask * vAlpha;
    outColor = vec4(col * a, a);
  }`;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh) || "Shader compile error");
    }
    return sh;
  }

  function link(gl, vsSrc, fsSrc) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || "Program link error");
    }
    return prog;
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      if (typeof window !== "undefined" && window.location && window.location.protocol !== "file:") {
        img.crossOrigin = "anonymous";
      }
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load ${url}`));
      img.src = url;
    });
  }

  function makeTexture(gl, source) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return tex;
  }

  function makeDummyBlackTexture(gl) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return tex;
  }

  class MagicBookV10Renderer {
    constructor(canvas, videoMap, worlds) {
      this.canvas = canvas;
      this.videoMap = videoMap;
      this.worlds = worlds;
      this.gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
      if (!this.gl) throw new Error("WebGL2 unavailable");

      this.ready = false;
      this.startPerf = performance.now();

      this.activePageNum = 1;
      this.pageTextures = {};
      this.pageLoadPromises = {};

      this.pointPos = new Float32Array(MAX_POINTS * 4);
      this.glintAlpha = new Float32Array(MAX_POINTS);
      this.beaconAlpha = 0.0;

      this.parallaxX = 0.0;
      this.parallaxY = 0.0;

      this.upperFallsReveal = 0;
      this.lowerFallsReveal = 0;
      this.riverReveal = 0;
      this.waterAnyReveal = 0;
      this.blossomReveal = 0;
      this.skyReveal = 0;
      this.cometTrigger = -1.0;
      this.finalUnity = 0;

      this.embers = [];
      this.skyLanterns = [];
      this.microSakura = [];
      this.ripples = [];

      this.emberP0 = new Float32Array(MAX_EMBERS * 4);
      this.emberWarm = new Float32Array(MAX_EMBERS);
      this.lanternL0 = new Float32Array(MAX_SKY_LANTERNS * 4);
      this.lanternL1 = new Float32Array(MAX_SKY_LANTERNS * 2);
      this.sakuraS0 = new Float32Array(MAX_MICRO_SAKURA * 4);
      this.sakuraAngle = new Float32Array(MAX_MICRO_SAKURA);
      this.rippleBuf = new Float32Array(MAX_RIPPLES * 4);

      this._initMicroSakuraPool();
    }

    _initMicroSakuraPool() {
      this.microSakura = [];
      for (let i = 0; i < 22; i++) {
        const cluster = i % 3;
        const baseX = cluster === 0
          ? 0.08 + Math.random() * 0.28
          : cluster === 1
            ? 0.64 + Math.random() * 0.28
            : 0.34 + Math.random() * 0.32;
        this.microSakura.push({
          anchorX: baseX,
          yGL: 0.44 + Math.random() * 0.50,
          fallSpeed: 0.016 + Math.random() * 0.016,
          driftX: (Math.random() - 0.35) * 0.010,
          swayAmp: 0.008 + Math.random() * 0.016,
          swayFreq: 0.55 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          spinSpeed: (Math.random() - 0.5) * 2.2,
          size: 2.0 + Math.random() * 1.5, // Strictly 2.0..3.5 CSS px!
          alpha: 0.24 + Math.random() * 0.22,
        });
      }
    }

    async init() {
      const gl = this.gl;
      this.sceneProg   = link(gl, VERT_QUAD, FRAG_SCENE);
      this.emberProg   = link(gl, VERT_EMBERS, FRAG_EMBERS);
      this.lanternProg = link(gl, VERT_LANTERNS, FRAG_LANTERNS);
      this.sakuraProg  = link(gl, VERT_SAKURA, FRAG_SAKURA);
      this.dummyTex    = makeDummyBlackTexture(gl);

      this.quadVao = gl.createVertexArray();
      gl.bindVertexArray(this.quadVao);
      const qBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, qBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(this.sceneProg, "aPos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      this.emberVao = gl.createVertexArray();
      gl.bindVertexArray(this.emberVao);
      this.bufP0 = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufP0);
      gl.bufferData(gl.ARRAY_BUFFER, this.emberP0.byteLength, gl.DYNAMIC_DRAW);
      const locP0 = gl.getAttribLocation(this.emberProg, "aP0");
      gl.enableVertexAttribArray(locP0);
      gl.vertexAttribPointer(locP0, 4, gl.FLOAT, false, 0, 0);

      this.bufWarm = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufWarm);
      gl.bufferData(gl.ARRAY_BUFFER, this.emberWarm.byteLength, gl.DYNAMIC_DRAW);
      const locWarm = gl.getAttribLocation(this.emberProg, "aWarm");
      gl.enableVertexAttribArray(locWarm);
      gl.vertexAttribPointer(locWarm, 1, gl.FLOAT, false, 0, 0);

      this.lanternVao = gl.createVertexArray();
      gl.bindVertexArray(this.lanternVao);
      this.bufL0 = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufL0);
      gl.bufferData(gl.ARRAY_BUFFER, this.lanternL0.byteLength, gl.DYNAMIC_DRAW);
      const locL0 = gl.getAttribLocation(this.lanternProg, "aL0");
      gl.enableVertexAttribArray(locL0);
      gl.vertexAttribPointer(locL0, 4, gl.FLOAT, false, 0, 0);

      this.bufL1 = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufL1);
      gl.bufferData(gl.ARRAY_BUFFER, this.lanternL1.byteLength, gl.DYNAMIC_DRAW);
      const locL1 = gl.getAttribLocation(this.lanternProg, "aL1");
      gl.enableVertexAttribArray(locL1);
      gl.vertexAttribPointer(locL1, 2, gl.FLOAT, false, 0, 0);

      this.sakuraVao = gl.createVertexArray();
      gl.bindVertexArray(this.sakuraVao);
      this.bufS0 = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufS0);
      gl.bufferData(gl.ARRAY_BUFFER, this.sakuraS0.byteLength, gl.DYNAMIC_DRAW);
      const locS0 = gl.getAttribLocation(this.sakuraProg, "aS0");
      gl.enableVertexAttribArray(locS0);
      gl.vertexAttribPointer(locS0, 4, gl.FLOAT, false, 0, 0);

      this.bufSAng = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSAng);
      gl.bufferData(gl.ARRAY_BUFFER, this.sakuraAngle.byteLength, gl.DYNAMIC_DRAW);
      const locSAng = gl.getAttribLocation(this.sakuraProg, "aAngle");
      gl.enableVertexAttribArray(locSAng);
      gl.vertexAttribPointer(locSAng, 1, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      const u = (n) => gl.getUniformLocation(this.sceneProg, n);
      this.uScene = {
        uTwilight: u("uTwilight"),
        uMaster: u("uMaster"),
        uCinema: u("uCinema"),
        uLivingMasks: u("uLivingMasks"),
        uWaterMasks: u("uWaterMasks"),
        uDepth: u("uDepth"),
        uTime: u("uTime"),
        uResolution: u("uResolution"),
        uHasVideo: u("uHasVideo"),
        uHasDepth: u("uHasDepth"),
        uWorldMode: u("uWorldMode"),
        uPageNum: u("uPageNum"),
        uParallax: u("uParallax"),
        uWindAmp: u("uWindAmp"),
        uPointPos: u("uPointPos"),
        uGlintAlpha: u("uGlintAlpha"),
        uBeaconAlpha: u("uBeaconAlpha"),
        uUpperFallsReveal: u("uUpperFallsReveal"),
        uLowerFallsReveal: u("uLowerFallsReveal"),
        uRiverReveal: u("uRiverReveal"),
        uWaterAnyReveal: u("uWaterAnyReveal"),
        uSkyReveal: u("uSkyReveal"),
        uCometTrigger: u("uCometTrigger"),
        uFinalUnity: u("uFinalUnity"),
        uRipples: u("uRipples"),
        uRippleCount: u("uRippleCount"),
      };
      this.uEmberRes   = gl.getUniformLocation(this.emberProg, "uResolution");
      this.uLanternRes = gl.getUniformLocation(this.lanternProg, "uResolution");
      this.uSakuraRes  = gl.getUniformLocation(this.sakuraProg, "uResolution");

      await this.ensurePageLoaded(1);
      for (let p = 2; p <= this.worlds.length; p++) {
        this.ensurePageLoaded(p).catch(() => {});
      }

      this.resize();
      this.ready = true;
    }

    ensurePageLoaded(pageNum) {
      if (this.pageTextures[pageNum]) return Promise.resolve(this.pageTextures[pageNum]);
      if (this.pageLoadPromises[pageNum]) return this.pageLoadPromises[pageNum];

      const w = this.worlds[pageNum - 1];
      const jobs = [
        loadImage(w.twilightUrl),
        loadImage(w.masterUrl),
        loadImage(w.masksUrl),
        loadImage(w.depthUrl),
      ];
      if (w.waterMasksUrl) jobs.push(loadImage(w.waterMasksUrl));

      const p = Promise.all(jobs).then((imgs) => {
        const gl = this.gl;
        const entry = {
          twilight: makeTexture(gl, imgs[0]),
          master: makeTexture(gl, imgs[1]),
          cinemaTex: makeTexture(gl, imgs[1]),
          hasVideo: false,
          videoFramesUploaded: 0,
          masks: makeTexture(gl, imgs[2]),
          depth: makeTexture(gl, imgs[3]),
          depthUrl: w.depthUrl,
          hasDepth: true,
          waterMasks: imgs[4] ? makeTexture(gl, imgs[4]) : this.dummyTex,
        };
        this.pageTextures[pageNum] = entry;
        return entry;
      });
      this.pageLoadPromises[pageNum] = p;
      return p;
    }

    setActivePage(pageNum) {
      this.activePageNum = pageNum;
      this.resetAllVisualFX();
    }

    resize() {
      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    viewportToArt(clientX, clientY) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const viewAspect = vw / Math.max(vh, 1);
      const artAspect = 1080 / 1920;
      let sx = clientX / Math.max(vw, 1);
      let sy = 1.0 - clientY / Math.max(vh, 1);
      if (viewAspect > artAspect) {
        sy = (sy - 0.5) * (artAspect / viewAspect) + 0.5;
      } else {
        sx = (sx - 0.5) * (viewAspect / artAspect) + 0.5;
      }
      sx = (sx - 0.5) / OVERSCAN + 0.5;
      sy = (sy - 0.5) / OVERSCAN + 0.5;
      return {
        x: Math.max(0, Math.min(1, sx)),
        yTopDown: Math.max(0, Math.min(1, 1.0 - sy)),
        yGL: Math.max(0, Math.min(1, sy)),
      };
    }

    artToViewport(artX, artYTopDown) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const viewAspect = vw / Math.max(vh, 1);
      const artAspect = 1080 / 1920;
      let sx = (artX - 0.5) * OVERSCAN + 0.5;
      let sy = ((1.0 - artYTopDown) - 0.5) * OVERSCAN + 0.5;
      if (viewAspect > artAspect) {
        sy = (sy - 0.5) * (viewAspect / artAspect) + 0.5;
      } else {
        sx = (sx - 0.5) * (artAspect / viewAspect) + 0.5;
      }
      return { x: sx * vw, y: (1.0 - sy) * vh };
    }

    spawnRipple(artX, artYTopDown, nowSec, maxRad) {
      if (this.ripples.length >= MAX_RIPPLES) this.ripples.shift();
      this.ripples.push({
        x: artX,
        yGL: 1.0 - artYTopDown,
        born: nowSec,
        maxRad: maxRad || 0.13,
      });
    }

    spawnTouchSpark(artX, artYTopDown, nowSec) {
      const yGL = 1.0 - artYTopDown;
      for (let i = 0; i < 8; i++) {
        if (this.embers.length >= MAX_EMBERS) this.embers.shift();
        const angle = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const spd = 0.018 + Math.random() * 0.032;
        this.embers.push({
          x: artX,
          y: yGL,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd * 0.56 + 0.012,
          born: nowSec,
          life: 0.48 + Math.random() * 0.30,
          size: 3.2 + Math.random() * 3.4,
          warmth: Math.random(),
        });
      }
    }

    launchSkyLantern(artX, artYTopDown, nowSec, count, loopForever) {
      const n = count || 1;
      for (let i = 0; i < n; i++) {
        if (this.skyLanterns.length >= MAX_SKY_LANTERNS) this.skyLanterns.shift();
        const spreadX = n > 1 ? (i - (n - 1) * 0.5) * 0.065 + (Math.random() - 0.5) * 0.032 : 0;
        const spreadY = n > 1 ? (Math.random() - 0.5) * 0.06 : 0;
        const startYGL = Math.max(0.22, Math.min(0.92, (1.0 - artYTopDown) - 0.04 + spreadY));
        const depth = 0.48 + Math.random() * 0.58;
        this.skyLanterns.push({
          anchorX: Math.max(0.08, Math.min(0.92, artX + spreadX)),
          yGL: startYGL,
          startYGL,
          riseSpeed: (0.010 + Math.random() * 0.011) * depth,
          swayAmp: 0.012 + Math.random() * 0.022,
          swayFreq: 0.40 + Math.random() * 0.36,
          phase: Math.random() * Math.PI * 2,
          baseSize: 19.5 * depth + Math.random() * 7.5,
          born: nowSec,
          loopForever: !!loopForever,
        });
      }
    }

    resetAllVisualFX() {
      this.embers = [];
      this.skyLanterns = [];
      this.ripples = [];
    }

    _updateEmbers(nowSec, dt) {
      let count = 0;
      for (let i = this.embers.length - 1; i >= 0; i--) {
        const e = this.embers[i];
        const age = nowSec - e.born;
        if (age >= e.life) {
          this.embers.splice(i, 1);
          continue;
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.vx *= 0.93;
        e.vy = e.vy * 0.93 + 0.006 * dt;
        const frac = age / e.life;
        const alpha = (1.0 - frac) * (1.0 - frac) * 0.85;
        if (count < MAX_EMBERS) {
          this.emberP0[count * 4 + 0] = e.x;
          this.emberP0[count * 4 + 1] = e.y;
          this.emberP0[count * 4 + 2] = e.size * (1.0 - frac * 0.45);
          this.emberP0[count * 4 + 3] = alpha;
          this.emberWarm[count] = e.warmth;
          count++;
        }
      }
      return count;
    }

    _updateSkyLanterns(nowSec, dt) {
      let count = 0;
      for (let i = this.skyLanterns.length - 1; i >= 0; i--) {
        const l = this.skyLanterns[i];
        l.yGL += l.riseSpeed * dt;
        if (l.yGL > 1.04) {
          if (l.loopForever) {
            l.yGL = 0.64 + Math.random() * 0.14;
            l.anchorX = 0.10 + Math.random() * 0.80;
            l.born = nowSec;
          } else {
            this.skyLanterns.splice(i, 1);
            continue;
          }
        }
        const age = Math.max(0, nowSec - l.born);
        const fadeIn = Math.min(1.0, age / 0.65);
        const fadeTop = Math.min(1.0, Math.max(0.0, (1.03 - l.yGL) / 0.10));
        const altScale = Math.max(0.52, 1.04 - Math.max(0, l.yGL - 0.55) * 0.72);
        const lx = l.anchorX + Math.sin(nowSec * l.swayFreq + l.phase) * l.swayAmp;
        const tilt = Math.cos(nowSec * l.swayFreq + l.phase) * 0.11;
        const flicker = 0.90 + 0.10 * Math.sin(nowSec * 3.8 + l.phase * 2.1) + 0.05 * Math.sin(nowSec * 7.2 + l.phase);

        if (count < MAX_SKY_LANTERNS) {
          this.lanternL0[count * 4 + 0] = lx;
          this.lanternL0[count * 4 + 1] = l.yGL;
          this.lanternL0[count * 4 + 2] = l.baseSize * altScale;
          this.lanternL0[count * 4 + 3] = fadeIn * fadeTop * 0.92;
          this.lanternL1[count * 2 + 0] = flicker;
          this.lanternL1[count * 2 + 1] = tilt;
          count++;
        }
      }
      return count;
    }

    _updateMicroSakura(nowSec, dt, world) {
      if (!world || !world.hasDistantSakura || this.blossomReveal < 0.05) return 0;
      let count = 0;
      for (let i = 0; i < this.microSakura.length && count < MAX_MICRO_SAKURA; i++) {
        const s = this.microSakura[i];
        s.yGL -= s.fallSpeed * dt;
        s.anchorX += s.driftX * dt;
        if (s.yGL < 0.42 || s.anchorX < 0.04 || s.anchorX > 0.96) {
          s.yGL = 0.88 + Math.random() * 0.08;
          const c = i % 3;
          s.anchorX = c === 0 ? 0.08 + Math.random() * 0.28 : (c === 1 ? 0.64 + Math.random() * 0.28 : 0.36 + Math.random() * 0.28);
        }
        const envTop = Math.min(1.0, Math.max(0.0, (0.96 - s.yGL) / 0.12));
        const envBot = Math.min(1.0, Math.max(0.0, (s.yGL - 0.42) / 0.14));
        const sx = s.anchorX + Math.sin(nowSec * s.swayFreq + s.phase) * s.swayAmp;
        this.sakuraS0[count * 4 + 0] = sx;
        this.sakuraS0[count * 4 + 1] = s.yGL;
        this.sakuraS0[count * 4 + 2] = s.size;
        this.sakuraS0[count * 4 + 3] = s.alpha * envTop * envBot * this.blossomReveal;
        this.sakuraAngle[count] = nowSec * s.spinSpeed + s.phase;
        count++;
      }
      return count;
    }

    _syncRipples(nowSec) {
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        if (nowSec - this.ripples[i].born > 1.5) this.ripples.splice(i, 1);
      }
      const n = Math.min(this.ripples.length, MAX_RIPPLES);
      for (let i = 0; i < n; i++) {
        const r = this.ripples[i];
        this.rippleBuf[i * 4 + 0] = r.x;
        this.rippleBuf[i * 4 + 1] = r.yGL;
        this.rippleBuf[i * 4 + 2] = Math.max(0, nowSec - r.born);
        this.rippleBuf[i * 4 + 3] = r.maxRad;
      }
      return n;
    }

    _uploadActiveVideo(entry) {
      const v = this.videoMap[this.activePageNum];
      if (v && v.readyState >= 2 && v.videoWidth > 0) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, entry.cinemaTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
        entry.hasVideo = true;
        entry.videoFramesUploaded++;
      }
    }

    render(timeSec, dt, overrideW, overrideH) {
      if (!this.ready) return;
      const entry = this.pageTextures[this.activePageNum];
      if (!entry) return;

      const world = this.worlds[this.activePageNum - 1];
      const gl = this.gl;
      const w = overrideW || this.canvas.width;
      const h = overrideH || this.canvas.height;

      this._uploadActiveVideo(entry);
      const ripCount = this._syncRipples(timeSec);

      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      gl.useProgram(this.sceneProg);

      const bindTex = (unit, tex, loc) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1i(loc, unit);
      };
      bindTex(0, entry.twilight, this.uScene.uTwilight);
      bindTex(1, entry.master,   this.uScene.uMaster);
      bindTex(2, entry.cinemaTex, this.uScene.uCinema);
      bindTex(3, entry.masks,    this.uScene.uLivingMasks);
      bindTex(4, entry.waterMasks || this.dummyTex, this.uScene.uWaterMasks);
      bindTex(5, entry.depth || this.dummyTex, this.uScene.uDepth);

      gl.uniform1f(this.uScene.uTime, timeSec);
      gl.uniform2f(this.uScene.uResolution, w, h);
      gl.uniform1f(this.uScene.uHasVideo, entry.hasVideo ? 1.0 : 0.0);
      gl.uniform1f(this.uScene.uHasDepth, entry.hasDepth ? 1.0 : 0.0);
      gl.uniform1i(this.uScene.uWorldMode, world.isPage1Cinema ? 0 : 1);
      gl.uniform1i(this.uScene.uPageNum, world.page);
      gl.uniform2f(this.uScene.uParallax, this.parallaxX, this.parallaxY);
      gl.uniform1f(this.uScene.uWindAmp, world.windAmp || 0.0036);
      gl.uniform4fv(this.uScene.uPointPos, this.pointPos);
      gl.uniform1fv(this.uScene.uGlintAlpha, this.glintAlpha);
      gl.uniform1f(this.uScene.uBeaconAlpha, this.beaconAlpha);

      gl.uniform1f(this.uScene.uUpperFallsReveal, this.upperFallsReveal);
      gl.uniform1f(this.uScene.uLowerFallsReveal, this.lowerFallsReveal);
      gl.uniform1f(this.uScene.uRiverReveal, this.riverReveal);
      gl.uniform1f(this.uScene.uWaterAnyReveal, this.waterAnyReveal);
      gl.uniform1f(this.uScene.uSkyReveal, this.skyReveal);
      gl.uniform1f(this.uScene.uCometTrigger, this.cometTrigger);
      gl.uniform1f(this.uScene.uFinalUnity, this.finalUnity);
      gl.uniform4fv(this.uScene.uRipples, this.rippleBuf);
      gl.uniform1i(this.uScene.uRippleCount, ripCount);

      gl.bindVertexArray(this.quadVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      const pCount = this._updateEmbers(timeSec, dt || 0.016);
      if (pCount > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.emberProg);
        gl.uniform2f(this.uEmberRes, w, h);
        gl.bindVertexArray(this.emberVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufP0);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.emberP0.subarray(0, pCount * 4));
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufWarm);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.emberWarm.subarray(0, pCount));
        gl.drawArrays(gl.POINTS, 0, pCount);
      }

      const lCount = this._updateSkyLanterns(timeSec, dt || 0.016);
      if (lCount > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.lanternProg);
        gl.uniform2f(this.uLanternRes, w, h);
        gl.bindVertexArray(this.lanternVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufL0);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lanternL0.subarray(0, lCount * 4));
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufL1);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lanternL1.subarray(0, lCount * 2));
        gl.drawArrays(gl.POINTS, 0, lCount);
      }

      const sCount = this._updateMicroSakura(timeSec, dt || 0.016, world);
      if (sCount > 0) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.sakuraProg);
        gl.uniform2f(this.uSakuraRes, w, h);
        gl.bindVertexArray(this.sakuraVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufS0);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sakuraS0.subarray(0, sCount * 4));
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufSAng);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sakuraAngle.subarray(0, sCount));
        gl.drawArrays(gl.POINTS, 0, sCount);
      }

      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }

    getPageVideoDiagnostics(pageNum) {
      const v = this.videoMap[pageNum];
      const entry = this.pageTextures[pageNum];
      return {
        page: pageNum,
        src: v ? v.getAttribute("src") : null,
        readyState: v ? v.readyState : 0,
        paused: v ? v.paused : true,
        videoWidth: v ? v.videoWidth : 0,
        videoHeight: v ? v.videoHeight : 0,
        currentTime: v ? Number((v.currentTime || 0).toFixed(3)) : 0,
        framesUploaded: entry ? entry.videoFramesUploaded : 0,
        hasDepth: entry ? Boolean(entry.hasDepth) : false,
        depthUrl: entry ? entry.depthUrl : null,
      };
    }

    captureLeafSnapshot(timeSec) {
      this.render(timeSec, 0);
      try {
        return this.canvas.toDataURL("image/jpeg", 0.90);
      } catch (_) {
        return null;
      }
    }

    exportPostcardDataUrl(timeSec) {
      const prevW = this.canvas.width;
      const prevH = this.canvas.height;
      this.canvas.width = 1080;
      this.canvas.height = 1920;
      this.render(timeSec, 0, 1080, 1920);
      const url = this.canvas.toDataURL("image/png");
      this.canvas.width = prevW;
      this.canvas.height = prevH;
      this.render(timeSec, 0, prevW, prevH);
      return url;
    }
  }

  global.MagicBookV10Renderer = MagicBookV10Renderer;
})(window);
