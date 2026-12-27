// ─────────────────────────────────────────────────────────────
// Training plan: "Winter plan toward a 1:35 spring half" (Dec 11, 2026)
// This is the only file that holds the plan. Dates are worked out from
// `start` (Monday of week 1). Edit the WEEKS table to change the plan.
// ─────────────────────────────────────────────────────────────
(() => {
  // Training paces from the plan's pace table, by phase
  const easyPace = w => w <= 6 ? "5:35–6:05/km" : "5:30–6:00/km";
  const longPace = w => w <= 4 ? "5:35–6:05/km" : w <= 6 ? "5:25–5:50/km" : w <= 15 ? "5:20–5:45/km" : "5:15–5:40/km";
  const phase = w => w <= 4 ? "Easy return" : w <= 9 ? "Build" : w <= 11 ? "Checkpoint" : w <= 17 ? "Race specific" : "Taper";

  // Week-by-week table from the plan. km, or [km, workout]. 0 = off.
  //  wk  Tue tempo                              Thu AM intervals                              PM  Sat  Sun long                                  Total
  const WEEKS = [
    [1,  5,                                      5,                                            0,  5,   9,                                          24],
    [2,  6,                                      5,                                            0,  5,   10,                                         26],
    [3,  6,                                      6,                                            0,  5,   11,                                         28],
    [4,  7,                                      6,                                            0,  6,   11,                                         30],
    [5,  [8, "easy with 6×20 sec strides"],      [7, "easy with 6×20 sec strides"],            3,  6,   12,                                         36],
    [6,  [8, "3K at 4:50/km"],                   [7, "6×20 sec hill strides"],                 4,  7,   13,                                         39],
    [7,  [9, "4K at 4:45/km"],                   [8, "6×400 m at 4:15/km, 200 m jog"],          4,  7,   14,                                         42],
    [8,  [8, "3×1.5K at 4:40/km, 2 min jog"],    [7, "8×1 min hard, 1 min easy"],              4,  6,   12,                                         37],
    [9,  [10, "5K at 4:40/km"],                  [8, "5×800 m at 4:10/km, 400 m jog"],          5,  7,   15,                                         45],
    [10, [8, "3K at 4:40/km"],                   [6, "easy with 6 strides"],                   0,  4,   "checkpoint",                               41],
    [11, [8, "easy with 6 strides"],             [7, "6×400 m relaxed at 4:10/km"],             4,  5,   14,                                         38],
    [12, [11, "6K at 4:35/km"],                  [10, "6×1K at 4:05/km"],                       5,  8,   17,                                         51],
    [13, [11, "3×2K at 4:32/km, 2 min jog"],     [10, "5×1.6K at 4:10/km"],                     6,  9,   [19, "last 5K at 4:35/km"],                 55],
    [14, [12, "7K at 4:32/km"],                  [10, "8×800 m at 4:00/km"],                    6,  9,   [20, "2×4K at 4:30/km in the middle"],      57],
    [15, [10, "5K at 4:30/km"],                  [8, "6×600 m at 3:58/km"],                     5,  7,   15,                                         45],
    [16, [12, "2×4K at 4:30/km, 3 min jog"],     [10, "5×1K at 4:00/km"],                       6,  9,   [21, "last 8K at 4:30/km"],                 58],
    [17, [12, "8K at 4:30/km"],                  [10, "6×1K at 4:00/km"],                       6,  9,   [19, "10K at 4:30/km"],                     56],
    [18, [10, "5K at 4:28/km"],                  [8, "5×800 m at 4:00/km"],                     5,  8,   [14, "4K at 4:30/km"],                      45],
    [19, [8, "3×1K at 4:30/km"],                 [5, "easy with 4 strides"],                   0,  3,   "race",                                     38],
  ];

  const WU = "Includes warm-up and cool-down";
  const isEasy = v => typeof v === "number" || /^easy/.test(v[1]);
  const km = v => typeof v === "number" ? v : v[0];

  function quality(v, type, w) {
    if (isEasy(v)) return { type: typeof v === "number" ? "Easy run" : "Easy run + strides", km: km(v),
      pace: typeof v === "number" ? easyPace(w) : `${v[1].replace(/^easy /, "")} · ${easyPace(w)}` };
    return { type, km: v[0], pace: v[1], sub: WU };
  }
  function long(v, w) {
    if (v === "checkpoint") return { type: "Checkpoint run: solo half", km: 21.1,
      pace: "First 15K at 4:45/km, then race the last 6K", sub: "Run on your own. Your time sets your May goal." };
    if (v === "race") return { type: "Race day: Toronto half", km: 21.1, race: true,
      pace: "4:32/km to 5K, goal pace 4:30/km to 18K, then whatever is left" };
    if (typeof v === "number") return { type: "Long run", km: v, pace: longPace(w) };
    return { type: "Long run", km: v[0], pace: `${v[1]}, the rest ${longPace(w)}` };
  }
  // ── Strength: Apple Fitness+ (from the revised plan) ──
  // Strength for Runners order: which series week (1–4) each plan week uses.
  const SFR = { 3: 1, 4: 2, 5: 3, 6: 4, 7: 1, 8: 2, 9: 3, 11: 1, 12: 2, 13: 3, 14: 4, 15: 4, 16: 4, 17: 4 };
  const pass = w => w <= 6 ? "1st time through" : w <= 9 ? "2nd time through" : w <= 14 ? "3rd time through" : "repeating its week 4";
  const taper = w => w >= 18;
  function sfr(w, k, when) {
    if (!SFR[w]) return null;
    return { key: "sfr", when, detail: `Series week ${SFR[w]}, workout ${k} of 2 · ${pass(w)}`,
      ...(w <= 4 && { note: "Weeks 3 and 4: do its leg work with bodyweight or light dumbbells unless your physio is happy with more." }) };
  }
  function monday(w) {
    if (w === 10) return { key: "upper", note: "Checkpoint week: Upper Body only." };
    if (taper(w)) return { key: "upperCore", length: "20 min", note: "Taper: keep it to 20 minutes." };
    return { key: "total", ...(w >= 11 && { note: "Make it a little harder every week or two, as long as your Thursday intervals still feel good." }) };
  }
  const wednesday = w => taper(w) ? { key: "upperCore", length: "20 min", note: "Taper: keep it to 20 minutes." } : "upper";
  const friday = w => (w === 10 || taper(w)) ? null : "upperCore";
  // The original plan's sessions A, B and C, done as well as the Fitness+ workouts
  function sessionA(w) {
    if (w === 10 || w >= 18) return null; // skipped in checkpoint week and the last two weeks
    if (w <= 4) return { key: "A", when: "After the run", note: "Weeks 1 to 4: do your physio exercises in place of session A, or session A with bodyweight only if your physio is happy with it." };
    return { key: "A", note: "Make it a little harder every week or two, as long as your Thursday intervals still feel good: add reps, slow the lowering, then move to split squats with the dumbbells and single leg deadlifts with the 25 lb kettlebell." };
  }
  const sessionB = (w, when) => ({ key: "B", when, ...((w === 10 || w >= 18) && { note: "Keep it light this week." }) });

  const FLEX_PICK = "Any day that suits you. It stays off your legs, alongside your physio exercises.";
  const weeks = WEEKS.map(([w, tue, thu, pm, sat, sun, total]) => {
    const base = { week: w, phase: phase(w), totalKm: total };
    if (w <= 2) {
      const runs = [quality(tue, "", w), quality(thu, "", w), quality(sat, "", w), long(sun, w)];
      return { ...base, flexible: true,
        note: (w === 1 ? "Christmas week" : "New Year's week") + ": run on any four days that suit you, with a rest day between the longer ones. Keep up your physio exercises, plus Upper Body or Core workouts on two or three days",
        runs, strength: [...[1, 2, 3].map(k => ({ key: "upperCore", pick: FLEX_PICK,
          ...(k === 3 && { optional: true, detail: "Third workout, if it suits you" }) })),
          sessionA(w), sessionB(w, "After a run"), "C"] };
    }
    const thuRuns = [{ ...quality(thu, "Intervals", w), ...(pm && { when: "AM" }) }];
    if (pm) thuRuns.push({ type: "Easy run", km: pm, pace: easyPace(w), when: "PM", sub: "Four to five hours after the morning run" });
    return { ...base, days: {
      mon: { strength: monday(w) },
      tue: { runs: [{ ...quality(tue, "Tempo", w), when: "AM" }], strength: [sfr(w, 1, "Right after the run"), sessionA(w)] },
      wed: { strength: wednesday(w) },
      thu: { runs: thuRuns, strength: [sfr(w, 2, pm ? "Between the two runs" : "After the run"), sessionB(w, pm ? "Between the two runs" : "After the run")] },
      fri: { strength: friday(w) },
      sat: { runs: [{ type: w === 19 ? "Shakeout" : "Easy run", km: sat, pace: easyPace(w) }], strength: "C" },
      sun: { runs: [long(sun, w)] },
    } };
  });

  window.PLAN = {
    title: "Winter plan toward a 1:35 spring half",
    start: "2026-12-21",      // Monday, week 1
    raceDate: "2027-05-02",   // Sunday: Toronto Marathon half
    totalWeeks: 19,
    // Plain-language explanations, shown under runs in the day view.
    glossary: {
      easy: { q: "What's an easy run?", a: [
        "A relaxed, conversational pace: you could talk in full sentences the whole way. It should feel almost too slow.",
        "Easy running builds your aerobic base with very little strain, and it is most of your weekly km. If in doubt, go slower: running easy days too fast is the most common mistake.",
      ] },
      strides: { q: "What are strides?", a: [
        "Short, smooth speed-ups of about 20 seconds near the end of an easy run, on flat ground. Build up to fast but relaxed, about 90% effort, not a sprint, then ease off.",
        "Walk or jog for about a minute between each one, so you start the next fully recovered. Strides sharpen your form and leg speed without tiring you.",
      ] },
      hills: { q: "What are hill strides?", a: [
        "Strides run up a moderate hill: about 20 seconds of quick, strong, relaxed running uphill, then walk or jog back down to recover before the next one.",
        "The hill builds strength and is gentler on the legs than fast running on the flat.",
      ] },
      tempo: { q: "What's a tempo run?", a: [
        "A steady \"comfortably hard\" effort held for the distance shown, for example 3K at 4:50/km. You could say a few words, but not hold a conversation.",
        "Start with easy running to warm up, run the tempo part at the pace shown, then finish with easy running to cool down. In snow or strong wind, run it by feel: your plan says it should feel like the middle miles of your Oakville half.",
      ] },
      intervals: { q: "What are intervals?", a: [
        "Repeated fast efforts with easy recovery in between. \"6×400 m at 4:15/km, 200 m jog\" means: run 400 m at 4:15/km, jog 200 m slowly, and do that 6 times.",
        "They are faster than tempo pace, hard but controlled: your last rep should be as fast as your first. Warm up and cool down with easy running. On icy days, your plan says to do them on a treadmill at 1% incline.",
      ] },
      long: { q: "What's a long run?", a: [
        "Your longest run of the week, run mostly at an easy, steady pace. It builds the endurance to hold your pace for the full 21.1 km.",
        "When part of it has a faster pace, run only that part at that pace and the rest easy. Your plan suggests a loop past home or the truck so you can change a wet layer or grab a drink.",
      ] },
      warmup: { q: "What do warm-up and cool-down mean?", a: [
        "Easy running before and after the hard part of a session. The warm-up gets your legs and breathing ready; the cool-down helps you recover.",
        "The distance shown includes them. For example, an 8 km tempo with 3K at 4:50/km is about 5 km of easy running around the 3 km tempo.",
      ] },
      shakeout: { q: "What's a shakeout run?", a: [
        "A short, very easy run the day before a race, just to loosen your legs. Keep it gentle: nothing you do now will add fitness, so the aim is to feel fresh.",
      ] },
      checkpoint: { q: "What's the checkpoint run for?", a: [
        "A check on your fitness, run on your own. Run the first 15K at 4:45/km, then race the last 6K as hard as you can hold.",
        "Your finish time tells you which goal to race for in May: 1:35, 1:38 or 1:40.",
      ] },
    },

    // All strength work is Apple Fitness+, at home with your dumbbells, kettlebells and a mat.
    strengthRule: "Stop each set with 2 or 3 good reps left. Where a workout calls for heavier dumbbells than yours, slow each rep down or use a kettlebell.",
    strengthNote: "Your physiotherapist's exercises come first: run this week of strength work past them. If your legs feel heavy on a Tuesday or Thursday, drop Monday's leg work first.",
    strength: {
      total: { fitness: true, name: "Fitness+ Strength · Total Body", length: "20–30 min",
        pick: "Monday is the only one of these with leg work, so keep it moderate: the tempo is tomorrow morning." },
      upper: { fitness: true, name: "Fitness+ Strength · Upper Body", length: "20–30 min",
        pick: "Stays off your legs, with Thursday's intervals coming next." },
      upperCore: { fitness: true, name: "Fitness+ Strength · Upper Body or Core", length: "20–30 min",
        pick: "Stays off your legs. Never do heavy legs on Friday or Saturday, before your long run." },
      sfr: { fitness: true, name: "Strength for Runners", length: "21 min",
        pick: "Fitness+ series with Kim and Kyle, using a mat and dumbbells: eight workouts over 4 weeks, two a week. Do them in order, so the leg work lands on your hard days and the next day stays easy." },
      // Original plan sessions (the first version of the plan)
      A: { name: "Session A · Lower body", when: "Right after the tempo", detail: "From the original plan",
        pick: "Uses your dumbbells, the 25 and 35 lb kettlebells and bodyweight. With 15 lb dumbbells, do the top of the rep range or lower each rep over 3 seconds. Stop each set with 2 or 3 good reps left.",
        exercises: [
          "Goblet squat, 35 lb kettlebell: 3×10",
          "Romanian deadlift, 35 lb kettlebell: 3×10",
          "Reverse lunges holding both dumbbells: 3×8 each leg",
          "Single leg calf raises holding one dumbbell, straight and bent knee: 3×12 each",
          "Side plank: 2×30 sec each side",
        ] },
      B: { name: "Session B · Upper body & core", detail: "From the original plan",
        pick: "Stop each set with 2 or 3 good reps left.",
        exercises: [
          "Push-ups: 3×10 (feet up on a step when easy)",
          "One arm row, 35 lb kettlebell: 3×10 each side",
          "Dumbbell overhead press: 3×8 to 12",
          "Suitcase carry, 35 lb kettlebell: 3×30 m each side",
          "Dead bugs: 3×10",
          "Plank: 3×40 sec",
        ] },
      C: { name: "Session C · Hips & core", when: "After the easy run", length: "About 15 min", detail: "From the original plan",
        pick: "This also covers the new plan's optional Saturday core. Never do heavy legs on Saturday, the day before your long run.",
        exercises: [
          "Single leg glute bridge: 2×12 each",
          "Side lying leg raises: 2×15 each",
          "Bird dogs: 2×10 each side",
          "Hip mobility: 5 min",
        ] },
    },
    weeks,

    // Optional morning walk, every day from the start to race day.
    // Shown above the day's run; never counted in progress.
    walks: {
      from: "2026-12-21",
      to: "2027-05-02",
      label: "Morning walk (optional)",
      pace: "easy pace",
      minutes: d => {
        const dow = d.getDay();                      // 0 = Sunday, 2 = Tuesday
        if (dow === 0 || dow === 2) return "20–30 min";
        return d <= new Date(2027, 0, 3) ? "30–40 min" : "40–50 min";
      },
    },
  };
})();
