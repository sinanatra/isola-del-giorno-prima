<script>
  import { onMount, tick } from "svelte";
  import Machine from "$lib/macchina/Machine.svelte";
  import PhysicsCanvas from "$lib/macchina/PhysicsCanvas.svelte";
  import RevealPanel from "$lib/macchina/RevealPanel.svelte";
  import ArchiveIntro from "$lib/macchina/ArchiveIntro.svelte";
  import CordHint from "$lib/macchina/CordHint.svelte";
  import { i18n, toggleLang, t } from "$lib/macchina/i18n.svelte.js";
  import { LETTERS, FALLBACK, N_LET } from "$lib/macchina/constants.js";
  import { config } from "$lib/config.js";
  import { onActivity, idleFor } from "$lib/activity.js";
  import { debugStats } from "$lib/debugStats.js";

  let { data } = $props();
  // Data is loaded once; the page never re-runs load()
  // svelte-ignore state_referenced_locally
  const phrases = data.phrases?.length ? data.phrases : FALLBACK;

  const usedOggetti = new Set();

  // Label in the current language (oggetto_en comes from Weaver's translation)
  const oggettoFor = (p) =>
    (i18n.lang === "en" && p?.oggetto_en) || p?.oggetto || "";

  let machineRef;
  let physicsRef;

  // On language change: relabel falling words and redraw open drawers
  $effect(() => {
    physicsRef?.setLang(i18n.lang);
    if (machineState === "open") {
      drawerAnim = false;
      drawerGen += 1;
    }
    invalidateLayout();
  });

  // Designed for the 50x70" exhibition screen, scaled to fit elsewhere
  const DESIGN_WIDTH = 1512;
  const MIN_PAGE_SCALE = 0.55;
  // Portrait layout: distance (px) of the machine from the bottom edge
  const MACHINE_LIFT = 360;

  const MOBILE_MAX_SIDE = 640;

  let pageScale = $state(1);
  let headerH = $state(0);
  let archiveEl;
  let machineBoxH = $state(0);
  let viewW = $state(window.innerWidth);
  let viewH = $state(window.innerHeight);

  let isMobile = $derived(Math.min(viewW, viewH) < MOBILE_MAX_SIDE);

  function updatePageScale() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    pageScale = isMobile
      ? 1
      : Math.max(window.innerWidth / DESIGN_WIDTH, MIN_PAGE_SCALE);
  }

  let isVertical = $derived(!isMobile && viewH > viewW);

  $effect(() => {
    document.documentElement.style.overflow = isVertical ? "hidden" : "";
  });

  let quotes = $state(null);
  let showHint = $state(true);

  let machineElevated = $state(false);
  let panelHidden = $state(false);
  let revealReady = $state(false);
  let revealTimer = 0;

  const REVEAL_DELAY_MS = 1400;

  // Mobile: the cards are a section after the machine rather than an overlay
  let revealEl;
  $effect(() => {
    if (!(revealReady && isMobile && quotes)) return;
    tick().then(() =>
      revealEl?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  });

  $effect(() => {
    quotes;
    panelHidden = false;
  });

  let machineState = "idle";
  let omega = 0;
  let knobAng = 0;
  let wheelAng = [0, 0, 0];
  let scrollOff = 0;
  let activeSnap = [-1, -1, -1];
  let drawerGen = 0;
  let prevDrawerGen = -1;
  let drawerPairs = [];
  let drawerAnim = false;

  let lastTs = 0;
  let spawnCd = 0;
  let isDrag = false;
  let holdPull = 0;
  let hintTimer = 0;

  const HINT_IDLE_MS = 3500;

  function clearHintTimer() {
    if (hintTimer) {
      clearTimeout(hintTimer);
      hintTimer = 0;
    }
  }

  function scheduleHintReappear() {
    clearHintTimer();
    hintTimer = setTimeout(() => {
      if (!isDrag) showHint = true;
      hintTimer = 0;
    }, HINT_IDLE_MS);
  }

  let snapTargets = null;
  let snapStartAngles = null;
  let snapStartTs = 0;
  const SNAP_DUR = 0.32;

  const WHEEL_RATIOS = [1.0, 0.7, 0.4];
  const SCROLL_RATE = 22;

  function advanceWheels(delta) {
    wheelAng[0] += delta * WHEEL_RATIOS[0];
    wheelAng[1] += delta * WHEEL_RATIOS[1];
    wheelAng[2] += delta * WHEEL_RATIOS[2];
    scrollOff += delta * SCROLL_RATE;
    knobAng += delta;
  }

  // Letter of wheel `wi` currently facing the reader
  const snapLetter = (wi) =>
    ((Math.round(N_LET / 4 - (wheelAng[wi] * N_LET) / (2 * Math.PI)) % N_LET) +
      N_LET) %
    N_LET;

  const snapPairs = (s) => [
    [s[0], s[1]],
    [s[1], s[2]],
    [s[2], s[0]],
  ];

  function pickPhrase() {
    let pool = phrases.filter((p) => !usedOggetti.has(p.oggetto));
    if (!pool.length) {
      usedOggetti.clear();
      pool = [...phrases];
    }
    const pick = pool[Math.floor(Math.random() * Math.min(20, pool.length))];
    if (pick?.oggetto) usedOggetti.add(pick.oggetto);
    return pick;
  }

  // Wheels settled: open three drawers and pick their quotes.
  function finalize() {
    if (machineState === "open") return;
    machineState = "open";
    let chosen = [...activeSnap];
    if (chosen.some((c) => c < 0)) {
      const pool = Array.from({ length: N_LET }, (_, i) => i);
      chosen = [];
      for (let i = 0; i < 3; i++)
        chosen.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
    }
    chosen.sort((a, b) => a - b);
    activeSnap = chosen;
    drawerPairs = snapPairs(chosen);
    drawerAnim = true;
    drawerGen += 1;
    machineElevated = true;

    quotes = snapPairs(chosen).map(([row, col]) => {
      const pick = pickPhrase();
      return {
        label: LETTERS[row] + "·" + LETTERS[col],
        phrase: pick,
        oggetto: pick?.oggetto,
      };
    });

    clearTimeout(revealTimer);
    revealReady = false;
    revealTimer = setTimeout(() => {
      revealReady = true;
    }, REVEAL_DELAY_MS);
  }

  function clearOpen() {
    drawerPairs = [];
    drawerAnim = false;
    drawerGen += 1;
    activeSnap = [-1, -1, -1];
    quotes = null;
    machineElevated = false;
    clearTimeout(revealTimer);
    revealReady = false;
  }

  const CORD_RAD_PER_SVG = 0.1;
  const HOLD_RATE = 0.005;

  function onCordPull({ deltaSvg, velocity, pullOff = 0 }) {
    wake();
    clearHintTimer();
    if (!isDrag) {
      isDrag = true;
      omega = 0;
      machineState = "spinning";
      showHint = false;
      clearOpen();
    }
    holdPull = pullOff;
    if (deltaSvg > 0) {
      advanceWheels(deltaSvg * CORD_RAD_PER_SVG);
    }
    omega = velocity * 0.01;
  }

  function startSnapAnimation() {
    const snapped = [0, 1, 2].map(snapLetter);
    snapStartAngles = [...wheelAng];
    snapTargets = snapped.map((li, wi) => {
      const target = Math.PI / 2 - li * ((2 * Math.PI) / N_LET);
      const k = Math.round((wheelAng[wi] - target) / (2 * Math.PI));
      return target + k * 2 * Math.PI;
    });
    snapStartTs = 0;
    machineState = "snapping";
  }

  function onCordRelease() {
    if (!isDrag) return;
    isDrag = false;
    holdPull = 0;
    omega = 0;
    scheduleHintReappear();
    startSnapAnimation();
  }

  function stepHoldPull(dt) {
    if (!(isDrag && holdPull > 0)) return;
    const spinRate = holdPull * HOLD_RATE;
    advanceWheels(spinRate * dt);
    omega = Math.max(omega, holdPull * 0.003);
  }

  function stepDeceleration(dt) {
    if (machineState !== "decelerating" || isDrag) return;
    omega *= Math.exp(-3.5 * dt);
    if (Math.abs(omega) < 0.025) {
      omega = 0;
      startSnapAnimation();
    } else {
      advanceWheels(omega * dt);
    }
  }

  function stepSnapping(ts) {
    if (machineState !== "snapping" || !snapTargets) return;
    if (!snapStartTs) snapStartTs = ts;
    const t = Math.min((ts - snapStartTs) / (SNAP_DUR * 1000), 1);
    const e = 1 - Math.pow(1 - t, 3);
    for (let wi = 0; wi < 3; wi++)
      wheelAng[wi] =
        snapStartAngles[wi] + (snapTargets[wi] - snapStartAngles[wi]) * e;
    if (t >= 1) {
      snapTargets = null;
      finalize();
    }
  }

  function stepSpin(dt) {
    const spinning =
      machineState === "spinning" ||
      machineState === "decelerating" ||
      machineState === "snapping";
    if (!spinning) return;

    if (Math.abs(omega) > 0.25 && phrases.length) {
      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnCd = 0.2 + Math.random() * 0.35;
        const p = phrases[Math.floor(Math.random() * phrases.length)];
        physicsRef?.spawn(p);
      }
    }
    const snap = [0, 1, 2].map(snapLetter);
    if (snap.join() !== activeSnap.join()) {
      activeSnap = [...snap];
      drawerPairs = snapPairs(snap);
      drawerAnim = false;
      drawerGen += 1;
    }
  }

  function syncDrawers() {
    if (drawerGen === prevDrawerGen) return;
    prevDrawerGen = drawerGen;
    const texts = quotes
      ? drawerPairs.map(([row, col]) => {
          const q = quotes.find(
            (q) => q.label === LETTERS[row] + "·" + LETTERS[col],
          );
          return oggettoFor(q?.phrase);
        })
      : [];
    machineRef?.setDrawers(
      drawerGen,
      drawerPairs,
      drawerAnim,
      texts,
      machineState === "open",
    );
  }

  // Main loop: stops when nothing moves; only the cord sway keeps running.
  const {
    rainIdleAfterMs: RAIN_IDLE_MS,
    activeFps: ACTIVE_FPS,
    swayFps: SWAY_FPS,
    layoutRecheckMs: RECHECK_MS,
  } =
    config.loop;

  let rafId = 0;
  let idleRaf = 0;
  let idleTimer = 0;
  let activeTimer = 0;
  let mounted = false;
  let layoutDirty = true;
  let lastMeasure = 0;

  const machineBusy = () =>
    isDrag ||
    machineState === "spinning" ||
    machineState === "decelerating" ||
    machineState === "snapping";

  const rainOn = () =>
    RAIN_IDLE_MS <= 0 || machineBusy() || idleFor() < RAIN_IDLE_MS;

  function measureLayout(ts) {
    layoutDirty = false;
    lastMeasure = ts;
    return !!physicsRef?.setFrame(
      machineRef?.measure(),
      archiveEl?.getBoundingClientRect().top,
    );
  }

  function invalidateLayout() {
    layoutDirty = true;
    wake();
  }

  function wake() {
    if (!mounted || rafId || activeTimer) return;
    cancelAnimationFrame(idleRaf);
    clearTimeout(idleTimer);
    idleRaf = idleTimer = 0;
    lastTs = 0;
    rafId = requestAnimationFrame(loop);
  }

  function loop(ts) {
    rafId = 0;
    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.1) : 0;
    lastTs = ts;

    stepHoldPull(dt);
    stepDeceleration(dt);
    stepSnapping(ts);
    stepSpin(dt);

    if (layoutDirty || scrolling() || ts - lastMeasure > RECHECK_MS)
      measureLayout(ts);

    machineRef?.update({
      knobAng,
      wheelAng,
      scrollOff,
      machineState,
      activeSnap,
    });
    physicsRef?.setRain(rainOn());
    const physicsBusy = physicsRef ? physicsRef.tick(dt, omega) : true;

    syncDrawers();

    debugStats.frames++;
    debugStats.machine = machineState;

    if (physicsBusy || machineBusy() || layoutDirty) {
      debugStats.state = "active";
      scheduleActive();
    } else {
      debugStats.state = "idle";
      scheduleIdle();
    }
  }

  let lastScrollTs = 0;
  const scrolling = () => performance.now() - lastScrollTs < 250;

  function scheduleActive() {
    if (machineBusy() || scrolling() || ACTIVE_FPS >= 60) {
      rafId = requestAnimationFrame(loop);
      return;
    }
    activeTimer = setTimeout(() => {
      activeTimer = 0;
      rafId = requestAnimationFrame(loop);
    }, 1000 / ACTIVE_FPS - 8);
  }

  function scheduleIdle() {
    if (SWAY_FPS <= 0) return;
    if (SWAY_FPS >= 60) idleRaf = requestAnimationFrame(idleFrame);
    else
      idleTimer = setTimeout(() => {
        idleTimer = 0;
        idleRaf = requestAnimationFrame(idleFrame);
      }, 1000 / SWAY_FPS - 8);
  }

  function idleFrame(ts) {
    idleRaf = 0;
    if (rafId) return;
    if (ts - lastMeasure > RECHECK_MS && measureLayout(ts)) return wake();
    machineRef?.sway();
    debugStats.idleFrames++;
    scheduleIdle();
  }

  onMount(() => {
    updatePageScale();
    const onResize = () => {
      updatePageScale();
      invalidateLayout();
    };
    window.addEventListener("resize", onResize);

    requestAnimationFrame(() => {
      physicsRef?.setSvg(machineRef?.getSvg());
      physicsRef?.setLang(i18n.lang);
      physicsRef?.prepopulate(phrases);
      const svg = machineRef?.getSvg();
      if (svg) layoutObserver.observe(svg);
      invalidateLayout();
    });

    const layoutObserver = new ResizeObserver(invalidateLayout);
    if (archiveEl) layoutObserver.observe(archiveEl);
    layoutObserver.observe(document.body);
    document.fonts?.ready.then(invalidateLayout);

    mounted = true;
    wake();

    const stopActivity = onActivity(wake);
    const onVisible = () => !document.hidden && invalidateLayout();
    document.addEventListener("visibilitychange", onVisible);

    function onScroll() {
      panelHidden = true;
      lastScrollTs = performance.now();
      if (activeTimer) {
        clearTimeout(activeTimer);
        activeTimer = 0;
        if (!rafId) rafId = requestAnimationFrame(loop);
      }
      invalidateLayout();
    }
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      mounted = false;
      clearHintTimer();
      clearTimeout(revealTimer);
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(idleRaf);
      clearTimeout(idleTimer);
      clearTimeout(activeTimer);
      layoutObserver.disconnect();
      stopActivity();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  });

  console.log("Thanks to Max Bittker for the inspiration :) ");
</script>

<header
  class="bg-[gainsboro] shadow {isVertical || isMobile ? '' : 'sticky top-0'}"
  style={isVertical
    ? "position: fixed; top: 0; left: 0; right: 0; z-index: 20"
    : ""}
  bind:clientHeight={headerH}
>
  <div
    class="max-w-350 gap-10 leading-tight text-[#282828] {isMobile
      ? 'columns-1 px-3 py-2 text-sm'
      : 'columns-2 px-4 py-3 text-xl'}"
  >
    {#each t().introLead.flatMap((p) => p.split("\n")) as line, i}
      <p class="m-0 {i > 0 ? 'indent-6' : ''}">{@html line}</p>
    {/each}
  </div>
</header>

<div
  class="shadow"
  bind:this={archiveEl}
  style={isVertical
    ? `position: fixed; top: ${headerH}px; left: 0; right: 0; bottom: 0; z-index: 10; height: calc(100vh - ${headerH}px); overflow: hidden`
    : "position: sticky; top: 0; height: 100dvh"}
>
  <ArchiveIntro />
  <button
    class="absolute z-100 cursor-pointer border border-black bg-white text-black hover:bg-black hover:text-white transition-colors {isMobile
      ? 'top-2 right-2 text-sm px-2 py-1'
      : 'top-4 right-4 text-xl px-3 py-1.5'}"
    style="zoom: {pageScale}"
    onclick={toggleLang}
  >
    {t().langButton}
  </button>
</div>

<div style="zoom: {pageScale}">
  <div
    class={isMobile ? "px-3 py-3" : "px-8 py-8"}
    style={isVertical
      ? `position: fixed; bottom: calc(0.75rem + ${(machineBoxH + MACHINE_LIFT) / pageScale}px + .2rem); left: 0; right: 0; z-index: 25`
      : `position: sticky; top: ${isMobile ? "0.5rem" : "1.75rem"}; margin-top: -18vh${isMobile ? "; z-index: 25" : ""}`}
  >
    <p
      class="text-center leading-tight text-black max-w-[850px] mx-auto m-0 bg-white shadow {isMobile
        ? 'text-base px-3 py-2'
        : 'text-2xl px-4 py-4'}"
    >
      {@html t().introSticky}
    </p>
  </div>
</div>

<div
  class="z-24"
  style={isVertical
    ? `position: fixed; bottom: ${MACHINE_LIFT}px; left: 0; right: 0; z-index: 15`
    : isMobile
      ? "position: relative"
      : "position: sticky; top: 1.75rem"}
>
  <div
    class="mx-auto"
    style="max-width: {1060 * pageScale}px"
    bind:clientHeight={machineBoxH}
  >
    <div
      class="relative aspect-[1220/900] mx-auto shrink-0 overflow-visible {isMobile
        ? 'w-[min(100%,calc((100dvh-40px)*1220/900))]'
        : 'w-[min(100%,calc((100dvh-120px)*1220/900))]'}"
    >
      <!-- On mobile the hint runs flat above the cord, not beside it -->
      <CordHint
        show={showHint}
        text={t().hint}
        {...isMobile
          ? {
              textPath: "M 700 156 L 1212 156",
              textAnchor: "end",
              startOffset: "100%",
            }
          : {}}
      />
      <PhysicsCanvas bind:this={physicsRef} />
      <Machine
        svgContent={data.svgContent ?? ""}
        {onCordPull}
        {onCordRelease}
        elevated={machineElevated}
        handleZ={isMobile ? 26 : 50}
        bind:this={machineRef}
      />
    </div>
  </div>
</div>

<div style="zoom: {pageScale}">
  <div
    bind:this={revealEl}
    class={isMobile
      ? "relative z-30"
      : "fixed inset-x-0 bottom-0 z-30 pointer-events-none"}
  >
    <div class="pointer-events-auto max-w-360 mx-auto">
      <RevealPanel
        quotes={revealReady ? quotes : null}
        hidden={!isMobile && panelHidden}
        lang={i18n.lang}
        compact={isMobile}
      />
    </div>
  </div>
</div>
