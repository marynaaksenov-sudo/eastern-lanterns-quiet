/**
 * Sound Quest — Chapter I: Eastern Lanterns (Magic Book v16 Persistence + Instant Fireflies)
 * Canonical 6 Living Cinema Worlds:
 *   - Real 100% tripod-locked SDR Cinema MP4 loops + lossless smooth PNG depth maps (./depth/p1..p6_depth_smooth.png)
 *   - V28A Warm Velvet continuous orchestral score (-15.4 LUFS) + 9 Hz Alpha Waves in D major + 6 individual World Ambience decks
 *   - Zero UI Overlap Safe Zone: ALL 97 interactive points strictly y <= 0.775 (and y >= 0.115)
 *   - Poetic Cover ("A Place the Day Can’t Find") & Velvet Preface ("A Light Left On")
 *   - Clean poetic English UI only, 100% offline assets.
 */
(function (global) {
  "use strict";

  const CHAPTER = {
    id: "chapter-1",
    numeral: "Chapter I",
    title: "Eastern Lanterns",
    subtitle: "A Place the Day Can’t Find",
    meta: "6 Living Worlds · Original Orchestral Score",
    coverImage: "./assets/pages/book_cover.jpg",
    coverArtwork512: "./assets/covers/book_cover_512.jpg",
  };

  const WORLDS = [
    // =========================================================================
    // PAGE 1: LANTERN FALLS
    // =========================================================================
    {
      page: 1,
      id: "lantern-falls",
      title: "Lantern Falls",
      isPage1Cinema: true,
      hasSkyLanterns: true,
      hasDistantSakura: false,
      windAmp: 0.0020,
      bloomDur: 1.10,
      videoId: "cinemaVideo1",
      cinemaUrl: "./media/lantern_falls_cinema.mp4",
      depthUrl: "./depth/p1_depth_smooth.png",
      ambienceUrl: "./audio/amb_p1_lantern_falls_deck.mp3",
      ambienceLabel: "Distant valley falls",
      ambienceCats: ["water_upper", "water_lower", "water_river"],
      twilightUrl: "./assets/twilight_base.jpg",
      masterUrl: "./assets/master_photo.jpg",
      masksUrl: "./assets/living_masks.png",
      waterMasksUrl: "./assets/chapter_masks_b.png",
      thumbUrl: "./assets/thumbs/p1_thumb.jpg",
      coverUrl: "./assets/covers/p1_cover.jpg",
      stages: [
        { id: 1, prompt: "Tap the lanterns" },
        { id: 2, prompt: "Light the wooden pavilions" },
        { id: 3, prompt: "Awaken the water" },
        { id: 4, prompt: "Release the sky lanterns" },
      ],
      points: [
        // Stage 1: 5 Key Lantern Clusters
        { id: 0,  stage: 1, cat: "lantern",     x: 0.33, y: 0.742, r: 0.145, hit: 0.095 },
        { id: 1,  stage: 1, cat: "lantern",     x: 0.51, y: 0.715, r: 0.150, hit: 0.095 },
        { id: 2,  stage: 1, cat: "lantern",     x: 0.70, y: 0.742, r: 0.145, hit: 0.095 },
        { id: 3,  stage: 1, cat: "lantern",     x: 0.15, y: 0.648, r: 0.215, hit: 0.100 },
        { id: 4,  stage: 1, cat: "lantern",     x: 0.83, y: 0.655, r: 0.215, hit: 0.100 },
        // Stage 2: 4 Warm Cliffside Wooden Pavilions
        { id: 5,  stage: 2, cat: "pavilion",    x: 0.14, y: 0.278, r: 0.240, hit: 0.105 },
        { id: 6,  stage: 2, cat: "pavilion",    x: 0.35, y: 0.315, r: 0.245, hit: 0.105 },
        { id: 7,  stage: 2, cat: "pavilion",    x: 0.83, y: 0.415, r: 0.235, hit: 0.105 },
        { id: 8,  stage: 2, cat: "pavilion",    x: 0.82, y: 0.265, r: 0.245, hit: 0.105 },
        // Stage 3: 4 Living Water Points (y <= 0.765)
        { id: 9,  stage: 3, cat: "water_upper", x: 0.59, y: 0.375, r: 0.185, hit: 0.100 },
        { id: 10, stage: 3, cat: "water_upper", x: 0.56, y: 0.438, r: 0.195, hit: 0.100 },
        { id: 11, stage: 3, cat: "water_lower", x: 0.51, y: 0.585, r: 0.275, hit: 0.115 },
        { id: 12, stage: 3, cat: "water_river", x: 0.50, y: 0.765, r: 0.440, hit: 0.130 },
        // Stage 4: 3 Twilight Sky Lantern Launch Points
        { id: 13, stage: 4, cat: "sky_lantern", x: 0.26, y: 0.135, r: 0.340, hit: 0.120 },
        { id: 14, stage: 4, cat: "sky_lantern", x: 0.62, y: 0.115, r: 0.350, hit: 0.120 },
        { id: 15, stage: 4, cat: "sky_lantern", x: 0.84, y: 0.135, r: 0.330, hit: 0.120 },
      ],
    },

    // =========================================================================
    // PAGE 2: SAKURA LANE (Wet cobblestone golden reflections + smooth canopy macro-wind + distant 2..3.5px micro-petals)
    // =========================================================================
    {
      page: 2,
      id: "sakura-lane",
      title: "Sakura Lane",
      isPage1Cinema: false,
      hasSkyLanterns: false,
      hasDistantSakura: true,
      windAmp: 0.0036,
      bloomDur: 0.74,
      videoId: "cinemaVideo2",
      cinemaUrl: "./media/p2_cinema.mp4",
      depthUrl: "./depth/p2_depth_smooth.png",
      ambienceUrl: "./audio/amb_p2_sakura_lane_deck.mp3",
      ambienceLabel: "Quiet blossom night breeze",
      ambienceCats: ["blossom"],
      twilightUrl: "./assets/pages/p2_twilight.jpg",
      masterUrl: "./assets/pages/p2_master.jpg",
      masksUrl: "./assets/pages/p2_masks.png",
      waterMasksUrl: null,
      thumbUrl: "./assets/thumbs/p2_thumb.jpg",
      coverUrl: "./assets/covers/p2_cover.jpg",
      stages: [
        { id: 1, prompt: "Light the street lanterns" },
        { id: 2, prompt: "Warm the teahouse windows" },
        { id: 3, prompt: "Awaken the cherry blossoms" },
        { id: 4, prompt: "Illuminate the golden pagoda" },
      ],
      points: [
        // Stage 1: Light the street lanterns (5)
        { id: 0,  stage: 1, cat: "lantern",  x: 0.310, y: 0.475, r: 0.240, hit: 0.095 },
        { id: 1,  stage: 1, cat: "lantern",  x: 0.240, y: 0.585, r: 0.240, hit: 0.095 },
        { id: 2,  stage: 1, cat: "lantern",  x: 0.285, y: 0.630, r: 0.230, hit: 0.095 },
        { id: 3,  stage: 1, cat: "lantern",  x: 0.715, y: 0.535, r: 0.245, hit: 0.095 },
        { id: 4,  stage: 1, cat: "lantern",  x: 0.760, y: 0.630, r: 0.250, hit: 0.095 },
        // Stage 2: Warm the teahouse windows (4)
        { id: 5,  stage: 2, cat: "pavilion", x: 0.185, y: 0.700, r: 0.280, hit: 0.105 },
        { id: 6,  stage: 2, cat: "pavilion", x: 0.520, y: 0.675, r: 0.295, hit: 0.105 },
        { id: 7,  stage: 2, cat: "pavilion", x: 0.680, y: 0.385, r: 0.260, hit: 0.105 },
        { id: 8,  stage: 2, cat: "pavilion", x: 0.840, y: 0.700, r: 0.290, hit: 0.105 },
        // Stage 3: Awaken the cherry blossoms (4)
        { id: 9,  stage: 3, cat: "blossom",  x: 0.210, y: 0.165, r: 0.310, hit: 0.110 },
        { id: 10, stage: 3, cat: "blossom",  x: 0.820, y: 0.185, r: 0.310, hit: 0.110 },
        { id: 11, stage: 3, cat: "blossom",  x: 0.400, y: 0.560, r: 0.260, hit: 0.105 },
        { id: 12, stage: 3, cat: "blossom",  x: 0.630, y: 0.610, r: 0.265, hit: 0.105 },
        // Stage 4: Illuminate the golden pagoda (4)
        { id: 13, stage: 4, cat: "sky_glow", x: 0.505, y: 0.185, r: 0.300, hit: 0.100 },
        { id: 14, stage: 4, cat: "sky_glow", x: 0.505, y: 0.255, r: 0.300, hit: 0.100 },
        { id: 15, stage: 4, cat: "sky_glow", x: 0.505, y: 0.315, r: 0.320, hit: 0.100 },
        { id: 16, stage: 4, cat: "pavilion", x: 0.505, y: 0.370, r: 0.350, hit: 0.105 },
      ],
    },

    // =========================================================================
    // PAGE 3: MOONLIT RYOKAN GARDEN (Full koi pond ripple/rings + onsen & two matcha cups steam + shoji breath)
    // =========================================================================
    {
      page: 3,
      id: "moonlit-ryokan-garden",
      title: "Moonlit Ryokan Garden",
      isPage1Cinema: false,
      hasSkyLanterns: false,
      hasDistantSakura: false,
      windAmp: 0.0038,
      bloomDur: 0.74,
      videoId: "cinemaVideo3",
      cinemaUrl: "./media/p3_cinema.mp4",
      depthUrl: "./depth/p3_depth_smooth.png",
      ambienceUrl: "./audio/amb_p3_ryokan_garden_deck.mp3",
      ambienceLabel: "Still koi pond & garden",
      ambienceCats: ["water"],
      twilightUrl: "./assets/pages/p3_twilight.jpg",
      masterUrl: "./assets/pages/p3_master.jpg",
      masksUrl: "./assets/pages/p3_masks.png",
      waterMasksUrl: null,
      thumbUrl: "./assets/thumbs/p3_thumb.jpg",
      coverUrl: "./assets/covers/p3_cover.jpg",
      stages: [
        { id: 1, prompt: "Light the stone lanterns" },
        { id: 2, prompt: "Warm the veranda & tea" },
        { id: 3, prompt: "Awaken the koi pond" },
        { id: 4, prompt: "Awaken the steaming onsen & teahouse" },
      ],
      points: [
        // Stage 1: Light the stone lanterns (4)
        { id: 0,  stage: 1, cat: "lantern",  x: 0.140, y: 0.245, r: 0.255, hit: 0.100 },
        { id: 1,  stage: 1, cat: "lantern",  x: 0.855, y: 0.145, r: 0.265, hit: 0.100 },
        { id: 2,  stage: 1, cat: "lantern",  x: 0.145, y: 0.665, r: 0.250, hit: 0.100 },
        { id: 3,  stage: 1, cat: "lantern",  x: 0.610, y: 0.568, r: 0.245, hit: 0.100 },
        // Stage 2: Warm the veranda & tea (4 — y <= 0.765)
        { id: 4,  stage: 2, cat: "pavilion", x: 0.175, y: 0.752, r: 0.290, hit: 0.105 },
        { id: 5,  stage: 2, cat: "pavilion", x: 0.420, y: 0.765, r: 0.290, hit: 0.105 },
        { id: 6,  stage: 2, cat: "pavilion", x: 0.505, y: 0.765, r: 0.290, hit: 0.105 },
        { id: 7,  stage: 2, cat: "pavilion", x: 0.295, y: 0.758, r: 0.310, hit: 0.110 },
        // Stage 3: Awaken the koi pond (4 — y <= 0.765)
        { id: 8,  stage: 3, cat: "water",    x: 0.555, y: 0.715, r: 0.265, hit: 0.105 },
        { id: 9,  stage: 3, cat: "water",    x: 0.620, y: 0.655, r: 0.255, hit: 0.105 },
        { id: 10, stage: 3, cat: "water",    x: 0.715, y: 0.735, r: 0.275, hit: 0.110 },
        { id: 11, stage: 3, cat: "water",    x: 0.795, y: 0.765, r: 0.320, hit: 0.110 },
        // Stage 4: Awaken the steaming onsen & teahouse (4)
        { id: 12, stage: 4, cat: "pavilion", x: 0.255, y: 0.475, r: 0.290, hit: 0.105 },
        { id: 13, stage: 4, cat: "pavilion", x: 0.370, y: 0.475, r: 0.290, hit: 0.105 },
        { id: 14, stage: 4, cat: "water",    x: 0.745, y: 0.592, r: 0.310, hit: 0.105 },
        { id: 15, stage: 4, cat: "sky_glow", x: 0.845, y: 0.562, r: 0.360, hit: 0.110 },
      ],
    },

    // =========================================================================
    // PAGE 4: WATERSIDE TEA CAFE (Silky distant waterfall ribbons + living canal + cup steam + gorge mist)
    // =========================================================================
    {
      page: 4,
      id: "waterside-tea-cafe",
      title: "Waterside Tea Café",
      isPage1Cinema: false,
      hasSkyLanterns: false,
      hasDistantSakura: false,
      windAmp: 0.0036,
      bloomDur: 0.74,
      videoId: "cinemaVideo4",
      cinemaUrl: "./media/p4_cinema.mp4",
      depthUrl: "./depth/p4_depth_smooth.png",
      ambienceUrl: "./audio/amb_p4_tea_cafe_deck.mp3",
      ambienceLabel: "Calm canal & far mist",
      ambienceCats: ["water"],
      twilightUrl: "./assets/pages/p4_twilight.jpg",
      masterUrl: "./assets/pages/p4_master.jpg",
      masksUrl: "./assets/pages/p4_masks.png",
      waterMasksUrl: null,
      thumbUrl: "./assets/thumbs/p4_thumb.jpg",
      coverUrl: "./assets/covers/p4_cover.jpg",
      stages: [
        { id: 1, prompt: "Light the waterside tables" },
        { id: 2, prompt: "Illuminate the wooden bridge" },
        { id: 3, prompt: "Warm the café & lantern boat" },
        { id: 4, prompt: "Awaken the misty waterfall" },
      ],
      points: [
        // Stage 1: Light the waterside tables (4 — y <= 0.762)
        { id: 0,  stage: 1, cat: "lantern",  x: 0.145, y: 0.640, r: 0.245, hit: 0.100 },
        { id: 1,  stage: 1, cat: "lantern",  x: 0.235, y: 0.762, r: 0.265, hit: 0.105 },
        { id: 2,  stage: 1, cat: "lantern",  x: 0.370, y: 0.730, r: 0.245, hit: 0.105 },
        { id: 3,  stage: 1, cat: "lantern",  x: 0.855, y: 0.660, r: 0.265, hit: 0.105 },
        // Stage 2: Illuminate the wooden bridge (4)
        { id: 4,  stage: 2, cat: "lantern",  x: 0.365, y: 0.655, r: 0.235, hit: 0.095 },
        { id: 5,  stage: 2, cat: "lantern",  x: 0.455, y: 0.630, r: 0.240, hit: 0.095 },
        { id: 6,  stage: 2, cat: "lantern",  x: 0.545, y: 0.630, r: 0.240, hit: 0.095 },
        { id: 7,  stage: 2, cat: "lantern",  x: 0.625, y: 0.655, r: 0.250, hit: 0.095 },
        // Stage 3: Warm the cafe & lantern boat (4 — y <= 0.770)
        { id: 8,  stage: 3, cat: "pavilion", x: 0.145, y: 0.490, r: 0.280, hit: 0.105 },
        { id: 9,  stage: 3, cat: "pavilion", x: 0.270, y: 0.465, r: 0.265, hit: 0.105 },
        { id: 10, stage: 3, cat: "pavilion", x: 0.305, y: 0.325, r: 0.295, hit: 0.105 },
        { id: 11, stage: 3, cat: "water",    x: 0.665, y: 0.770, r: 0.380, hit: 0.120 },
        // Stage 4: Awaken the misty waterfall (4)
        { id: 12, stage: 4, cat: "water",    x: 0.770, y: 0.515, r: 0.300, hit: 0.105 },
        { id: 13, stage: 4, cat: "water",    x: 0.765, y: 0.575, r: 0.300, hit: 0.105 },
        { id: 14, stage: 4, cat: "water",    x: 0.715, y: 0.555, r: 0.320, hit: 0.110 },
        { id: 15, stage: 4, cat: "sky_glow", x: 0.760, y: 0.465, r: 0.380, hit: 0.110 },
      ],
    },

    // =========================================================================
    // PAGE 5: BAMBOO HOLLOW RETREAT (ZERO stripes + Living stone tsukubai fountain + tea kettle steam + brook & cascade)
    // =========================================================================
    {
      page: 5,
      id: "bamboo-hollow-retreat",
      title: "Bamboo Hollow Retreat",
      isPage1Cinema: false,
      hasSkyLanterns: false,
      hasDistantSakura: false,
      windAmp: 0.0046,
      bloomDur: 0.74,
      videoId: "cinemaVideo5",
      cinemaUrl: "./media/p5_cinema.mp4",
      depthUrl: "./depth/p5_depth_smooth.png",
      ambienceUrl: "./audio/amb_p5_bamboo_hollow_deck.mp3",
      ambienceLabel: "Bamboo brook & water spout",
      ambienceCats: ["water"],
      twilightUrl: "./assets/pages/p5_twilight.jpg",
      masterUrl: "./assets/pages/p5_master.jpg",
      masksUrl: "./assets/pages/p5_masks.png",
      waterMasksUrl: null,
      thumbUrl: "./assets/thumbs/p5_thumb.jpg",
      coverUrl: "./assets/covers/p5_cover.jpg",
      stages: [
        { id: 1, prompt: "Light the stone path & tea pavilion" },
        { id: 2, prompt: "Illuminate the bamboo bridges" },
        { id: 3, prompt: "Warm the overhanging cabins" },
        { id: 4, prompt: "Awaken the forest stream & spout" },
      ],
      points: [
        // Stage 1: Light the stone path & tea pavilion (4 — y <= 0.760)
        { id: 0,  stage: 1, cat: "lantern",  x: 0.145, y: 0.650, r: 0.250, hit: 0.100 },
        { id: 1,  stage: 1, cat: "lantern",  x: 0.350, y: 0.655, r: 0.240, hit: 0.100 },
        { id: 2,  stage: 1, cat: "pavilion", x: 0.195, y: 0.745, r: 0.275, hit: 0.105 },
        { id: 3,  stage: 1, cat: "lantern",  x: 0.415, y: 0.760, r: 0.275, hit: 0.105 },
        // Stage 2: Illuminate the bamboo bridges (4)
        { id: 4,  stage: 2, cat: "lantern",  x: 0.530, y: 0.540, r: 0.235, hit: 0.100 },
        { id: 5,  stage: 2, cat: "lantern",  x: 0.635, y: 0.550, r: 0.235, hit: 0.100 },
        { id: 6,  stage: 2, cat: "lantern",  x: 0.790, y: 0.535, r: 0.250, hit: 0.100 },
        { id: 7,  stage: 2, cat: "lantern",  x: 0.790, y: 0.640, r: 0.250, hit: 0.100 },
        // Stage 3: Warm the overhanging cabins (4)
        { id: 8,  stage: 3, cat: "pavilion", x: 0.220, y: 0.395, r: 0.285, hit: 0.105 },
        { id: 9,  stage: 3, cat: "pavilion", x: 0.355, y: 0.420, r: 0.280, hit: 0.105 },
        { id: 10, stage: 3, cat: "pavilion", x: 0.585, y: 0.360, r: 0.295, hit: 0.110 },
        { id: 11, stage: 3, cat: "pavilion", x: 0.800, y: 0.360, r: 0.295, hit: 0.110 },
        // Stage 4: Awaken the forest stream & bamboo water spout (4 — y <= 0.770)
        { id: 12, stage: 4, cat: "water",    x: 0.155, y: 0.770, r: 0.330, hit: 0.110 },
        { id: 13, stage: 4, cat: "water",    x: 0.685, y: 0.725, r: 0.295, hit: 0.110 },
        { id: 14, stage: 4, cat: "water",    x: 0.775, y: 0.770, r: 0.330, hit: 0.115 },
        { id: 15, stage: 4, cat: "sky_glow", x: 0.835, y: 0.725, r: 0.350, hit: 0.115 },
      ],
    },

    // =========================================================================
    // PAGE 6: MOONLIGHT SANCTUARY (Stream under red bridge + thick hot-spring steam + 5-tier flicker + 12 sky lanterns)
    // =========================================================================
    {
      page: 6,
      id: "moonlight-sanctuary",
      title: "Moonlight Sanctuary",
      isPage1Cinema: false,
      hasSkyLanterns: true,
      hasDistantSakura: false,
      windAmp: 0.0042,
      bloomDur: 0.74,
      videoId: "cinemaVideo6",
      cinemaUrl: "./media/p6_cinema.mp4",
      depthUrl: "./depth/p6_depth_smooth.png",
      ambienceUrl: "./audio/amb_p6_moonlight_sanctuary_deck.mp3",
      ambienceLabel: "Warm hot-spring stream",
      ambienceCats: ["water"],
      twilightUrl: "./assets/pages/p6_twilight.jpg",
      masterUrl: "./assets/pages/p6_master.jpg",
      masksUrl: "./assets/pages/p6_masks.png",
      waterMasksUrl: null,
      thumbUrl: "./assets/thumbs/p6_thumb.jpg",
      coverUrl: "./assets/covers/p6_cover.jpg",
      stages: [
        { id: 1, prompt: "Light the crimson bridge & lanterns" },
        { id: 2, prompt: "Warm the five-tier sanctuary" },
        { id: 3, prompt: "Awaken the hot-spring terraces" },
        { id: 4, prompt: "Release the sky lanterns" },
      ],
      points: [
        // Stage 1: Light the crimson bridge & lanterns (4 — y <= 0.752)
        { id: 0,  stage: 1, cat: "lantern",     x: 0.250, y: 0.752, r: 0.255, hit: 0.105 },
        { id: 1,  stage: 1, cat: "lantern",     x: 0.455, y: 0.655, r: 0.245, hit: 0.105 },
        { id: 2,  stage: 1, cat: "lantern",     x: 0.620, y: 0.748, r: 0.265, hit: 0.105 },
        { id: 3,  stage: 1, cat: "lantern",     x: 0.855, y: 0.675, r: 0.275, hit: 0.105 },
        // Stage 2: Warm the five-tier sanctuary (4)
        { id: 4,  stage: 2, cat: "pavilion",    x: 0.500, y: 0.560, r: 0.265, hit: 0.105 },
        { id: 5,  stage: 2, cat: "pavilion",    x: 0.490, y: 0.460, r: 0.260, hit: 0.105 },
        { id: 6,  stage: 2, cat: "pavilion",    x: 0.480, y: 0.370, r: 0.260, hit: 0.105 },
        { id: 7,  stage: 2, cat: "pavilion",    x: 0.490, y: 0.270, r: 0.280, hit: 0.105 },
        // Stage 3: Awaken the hot-spring terraces (4 — y <= 0.772)
        { id: 8,  stage: 3, cat: "water",       x: 0.330, y: 0.680, r: 0.260, hit: 0.105 },
        { id: 9,  stage: 3, cat: "water",       x: 0.425, y: 0.705, r: 0.260, hit: 0.105 },
        { id: 10, stage: 3, cat: "water",       x: 0.680, y: 0.655, r: 0.265, hit: 0.105 },
        { id: 11, stage: 3, cat: "water",       x: 0.580, y: 0.772, r: 0.360, hit: 0.120 },
        // Stage 4: Release the sky lanterns (4)
        { id: 12, stage: 4, cat: "sky_lantern", x: 0.190, y: 0.160, r: 0.320, hit: 0.120 },
        { id: 13, stage: 4, cat: "sky_lantern", x: 0.155, y: 0.265, r: 0.320, hit: 0.120 },
        { id: 14, stage: 4, cat: "sky_lantern", x: 0.845, y: 0.265, r: 0.320, hit: 0.120 },
        { id: 15, stage: 4, cat: "sky_lantern", x: 0.795, y: 0.118, r: 0.325, hit: 0.120 },
      ],
    },
  ];

  global.MB10_CHAPTER = CHAPTER;
  global.MB10_WORLDS = WORLDS;
})(window);
