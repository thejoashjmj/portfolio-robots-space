(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const intro = document.getElementById("intro");
  const body = document.body;
  let introTimer;
  let lockTimer;
  let introHideTimer;
  let toastTimer;

  const dismissIntro = () => {
    if (!intro || intro.classList.contains("is-dismissed")) return;
    window.clearTimeout(introTimer);
    window.clearTimeout(lockTimer);
    intro.classList.add("is-dismissed");
    body.classList.remove("intro-active");
    window.clearTimeout(introHideTimer);
    introHideTimer = window.setTimeout(() => intro.setAttribute("aria-hidden", "true"), 700);
  };

  const playIntro = () => {
    if (!intro) return;
    window.clearTimeout(introTimer);
    window.clearTimeout(lockTimer);
    window.clearTimeout(introHideTimer);
    intro.classList.remove("is-locked");
    const animatedElements = intro.querySelectorAll(".arm-swing, .arm-link, .arm-wrist, .intro-payload, .intro-impact, .intro-name-reveal, .intro-reticle i, .intro-reticle b");
    animatedElements.forEach((element) => { element.style.animation = "none"; });
    void intro.offsetWidth;
    animatedElements.forEach((element) => { element.style.animation = ""; });
    intro.classList.remove("is-dismissed");
    intro.removeAttribute("aria-hidden");
    body.classList.add("intro-active");
    lockTimer = window.setTimeout(() => intro.classList.add("is-locked"), 2050);
    introTimer = window.setTimeout(dismissIntro, 3500);
  };

  if (reducedMotion) {
    intro?.classList.add("is-dismissed");
    intro?.setAttribute("aria-hidden", "true");
  } else {
    body.classList.add("intro-active");
    lockTimer = window.setTimeout(() => intro?.classList.add("is-locked"), 2050);
    introTimer = window.setTimeout(dismissIntro, 3500);
  }
  document.getElementById("skip-intro")?.addEventListener("click", dismissIntro);
  document.getElementById("replay-intro")?.addEventListener("click", () => {
    if (reducedMotion) {
      showToast("Intro disabled by reduced-motion preference.");
      return;
    }
    playIntro();
  });

  const canvas = document.getElementById("space-canvas");
  let renderer;
  let starMaterial;
  let animationFrame;
  let fpsFrames = 0;
  let lastFpsTime = performance.now();

  if (canvas && window.THREE) {
    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 1200);
      camera.position.z = 105;
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));

      const starCount = 1150;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      const sizes = new Float32Array(starCount);
      const colorA = new THREE.Color("#b69ad4");
      const colorB = new THREE.Color("#ffffff");
      const baseColors = new Float32Array(starCount * 3);
      const twinklePhases = new Float32Array(starCount);
      for (let i = 0; i < starCount; i += 1) {
        const index = i * 3;
        positions[index] = (Math.random() - 0.5) * 260;
        positions[index + 1] = (Math.random() - 0.5) * 165;
        positions[index + 2] = (Math.random() - 0.5) * 170;
        const color = Math.random() > 0.82 ? colorB : colorA;
        colors[index] = color.r;
        colors[index + 1] = color.g;
        colors[index + 2] = color.b;
        baseColors[index] = color.r;
        baseColors[index + 1] = color.g;
        baseColors[index + 2] = color.b;
        twinklePhases[i] = Math.random() * Math.PI * 2;
        sizes[i] = Math.random() * 1.35 + 0.35;
      }

      const starGeometry = new THREE.BufferGeometry();
      starGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      starGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      starGeometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
      starMaterial = new THREE.PointsMaterial({
        size: 0.7,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        sizeAttenuation: true,
        depthWrite: false,
      });
      const stars = new THREE.Points(starGeometry, starMaterial);
      scene.add(stars);

      const orbitGroup = new THREE.Group();
      const orbitMaterial = new THREE.LineBasicMaterial({ color: 0x8055a8, transparent: true, opacity: 0.22 });
      [18, 30, 43].forEach((radius, index) => {
        const points = [];
        for (let step = 0; step <= 128; step += 1) {
          const angle = (step / 128) * Math.PI * 2;
          points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.53, 0));
        }
        const orbitGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const orbit = new THREE.Line(orbitGeometry, orbitMaterial);
        orbit.rotation.z = index * 0.32;
        orbitGroup.add(orbit);
      });
      orbitGroup.position.set(33, -3, -13);
      scene.add(orbitGroup);

      const constellationGroup = new THREE.Group();
      const constellationNodes = [
        new THREE.Vector3(-43, 15, -22),
        new THREE.Vector3(-30, 23, -22),
        new THREE.Vector3(-19, 9, -22),
        new THREE.Vector3(-4, 17, -22),
        new THREE.Vector3(8, 4, -22),
        new THREE.Vector3(19, 15, -22),
        new THREE.Vector3(35, 7, -22),
      ];
      const constellationPairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [1, 3], [3, 5]];
      const constellationVertices = [];
      constellationPairs.forEach(([from, to]) => {
        constellationVertices.push(...constellationNodes[from].toArray(), ...constellationNodes[to].toArray());
      });
      const constellationGeometry = new THREE.BufferGeometry();
      constellationGeometry.setAttribute("position", new THREE.Float32BufferAttribute(constellationVertices, 3));
      const constellationMaterial = new THREE.LineBasicMaterial({ color: 0xb18bda, transparent: true, opacity: 0.28 });
      constellationGroup.add(new THREE.LineSegments(constellationGeometry, constellationMaterial));
      const constellationNodeGeometry = new THREE.BufferGeometry().setFromPoints(constellationNodes);
      const constellationNodeMaterial = new THREE.PointsMaterial({ color: 0xe7d6fa, size: 1.4, transparent: true, opacity: 0.8, sizeAttenuation: true });
      constellationGroup.add(new THREE.Points(constellationNodeGeometry, constellationNodeMaterial));
      constellationGroup.position.z = -4;
      scene.add(constellationGroup);

      const debrisCount = 96;
      const debrisPositions = new Float32Array(debrisCount * 3);
      for (let i = 0; i < debrisCount; i += 1) {
        const index = i * 3;
        debrisPositions[index] = (Math.random() - 0.5) * 230;
        debrisPositions[index + 1] = (Math.random() - 0.5) * 150;
        debrisPositions[index + 2] = (Math.random() - 0.5) * 100;
      }
      const debrisGeometry = new THREE.BufferGeometry();
      debrisGeometry.setAttribute("position", new THREE.BufferAttribute(debrisPositions, 3));
      const debrisMaterial = new THREE.PointsMaterial({
        color: 0xc9b3e4,
        size: 0.95,
        transparent: true,
        opacity: 0.28,
        sizeAttenuation: true,
        depthWrite: false,
      });
      const debrisGroup = new THREE.Group();
      debrisGroup.add(new THREE.Points(debrisGeometry, debrisMaterial));
      scene.add(debrisGroup);

      const meteors = Array.from({ length: 4 }, () => {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(6), 3));
        const material = new THREE.LineBasicMaterial({
          color: 0xdcc8f4,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const line = new THREE.Line(geometry, material);
        line.visible = false;
        scene.add(line);
        return { line, material, active: false, nextSpawn: performance.now() + 1800 + Math.random() * 7200, x: 0, y: 0, z: -5, speed: 0, life: 0 };
      });

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(1, rect.width);
        const height = Math.max(1, rect.height);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener("resize", resize, { passive: true });

      const onPointerMove = (event) => {
        const x = (event.clientX / window.innerWidth - 0.5) * 2;
        const y = (event.clientY / window.innerHeight - 0.5) * 2;
        scene.userData.pointerX = x;
        scene.userData.pointerY = y;
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });

      let previousFrame = performance.now();
      let lastTwinkle = 0;
      const render = (time) => {
        animationFrame = window.requestAnimationFrame(render);
        const delta = Math.min((time - previousFrame) / 1000, 0.05);
        previousFrame = time;
        const cinematic = body.classList.contains("cinematic-mode");
        const speed = reducedMotion ? 0 : cinematic ? 0.055 : 0.018;
        stars.rotation.y += delta * speed;
        stars.rotation.x += delta * speed * 0.27;
        orbitGroup.rotation.z += delta * speed * 0.42;
        constellationGroup.rotation.z += delta * speed * 0.13;
        const pointerX = scene.userData.pointerX || 0;
        const pointerY = scene.userData.pointerY || 0;
        const parallax = reducedMotion ? 0 : 1;
        debrisGroup.position.x += (-pointerX * 5 * parallax - debrisGroup.position.x) * 0.018;
        debrisGroup.position.y += (pointerY * 3 * parallax - debrisGroup.position.y) * 0.018;
        debrisGroup.rotation.y += delta * speed * 0.4;
        scene.rotation.y += ((scene.userData.pointerX || 0) * 0.035 * parallax - scene.rotation.y) * 0.015;
        scene.rotation.x += ((scene.userData.pointerY || 0) * 0.02 * parallax - scene.rotation.x) * 0.015;

        if (!reducedMotion && time - lastTwinkle > 90) {
          for (let i = 0; i < starCount; i += 1) {
            const index = i * 3;
            const brightness = 0.62 + (Math.sin(time * 0.0016 + twinklePhases[i]) + 1) * 0.19;
            colors[index] = baseColors[index] * brightness;
            colors[index + 1] = baseColors[index + 1] * brightness;
            colors[index + 2] = baseColors[index + 2] * brightness;
          }
          starGeometry.attributes.color.needsUpdate = true;
          lastTwinkle = time;
        }

        if (!reducedMotion) {
          meteors.forEach((meteor) => {
            if (!meteor.active && time >= meteor.nextSpawn) {
              meteor.active = true;
              meteor.line.visible = true;
              meteor.x = (Math.random() - 0.25) * 130;
              meteor.y = (Math.random() - 0.5) * 62;
              meteor.z = -5 - Math.random() * 25;
              meteor.speed = 42 + Math.random() * 32;
              meteor.life = 0;
            }
            if (!meteor.active) return;
            meteor.life += delta;
            meteor.x -= delta * meteor.speed;
            meteor.y -= delta * meteor.speed * 0.42;
            const linePositions = meteor.line.geometry.attributes.position;
            linePositions.setXYZ(0, meteor.x, meteor.y, meteor.z);
            linePositions.setXYZ(1, meteor.x + 11, meteor.y + 4.6, meteor.z);
            linePositions.needsUpdate = true;
            meteor.material.opacity = Math.max(0, Math.min(1, meteor.life * 8, (1.2 - meteor.life) * 1.4)) * 0.62;
            if (meteor.life > 1.2 || meteor.x < -90 || meteor.y < -55) {
              meteor.active = false;
              meteor.line.visible = false;
              meteor.material.opacity = 0;
              meteor.nextSpawn = time + 2300 + Math.random() * 6500;
            }
          });
        }
        renderer.render(scene, camera);

        fpsFrames += 1;
        if (time - lastFpsTime >= 1000) {
          const fps = Math.round((fpsFrames * 1000) / (time - lastFpsTime));
          const fpsElement = document.getElementById("fps-value");
          if (fpsElement) fpsElement.textContent = String(Math.min(fps, 99)).padStart(2, "0");
          fpsFrames = 0;
          lastFpsTime = time;
        }
      };
      animationFrame = window.requestAnimationFrame(render);
      window.addEventListener("pagehide", () => {
        window.cancelAnimationFrame(animationFrame);
        starGeometry.dispose();
        starMaterial.dispose();
        orbitMaterial.dispose();
        orbitGroup.children.forEach((orbit) => orbit.geometry.dispose());
        constellationGeometry.dispose();
        constellationNodeGeometry.dispose();
        constellationMaterial.dispose();
        constellationNodeMaterial.dispose();
        debrisGeometry.dispose();
        debrisMaterial.dispose();
        meteors.forEach(({ line, material }) => {
          line.geometry.dispose();
          material.dispose();
        });
        renderer.dispose();
      }, { once: true });
    } catch (error) {
      console.error("Unable to initialize the space canvas.", error);
    }
  }

  const scrollY = document.getElementById("scroll-y");
  const progress = document.getElementById("scroll-progress");
  const backToTop = document.getElementById("back-to-top");
  const sections = [...document.querySelectorAll("[data-section]")];
  const sectionCount = document.getElementById("section-count");
  const navLinks = [...document.querySelectorAll(".main-nav a[href^='#']")];
  let scrollQueued = false;

  const updateScrollUI = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const currentScroll = Math.max(0, window.scrollY);
    if (scrollY) scrollY.textContent = String(Math.round(currentScroll)).padStart(4, "0");
    if (progress) progress.style.width = `${scrollable > 0 ? (currentScroll / scrollable) * 100 : 0}%`;
    backToTop?.classList.toggle("is-visible", currentScroll > 500);

    let activeSection = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= window.innerHeight * 0.42) activeSection = section;
    }
    if (activeSection && sectionCount) sectionCount.textContent = `${activeSection.dataset.section} / 06`;
    navLinks.forEach((link) => {
      const isActive = activeSection && link.getAttribute("href") === `#${activeSection.id}`;
      if (isActive) link.classList.add("active");
      else link.classList.remove("active");
    });
    scrollQueued = false;
  };

  window.addEventListener("scroll", () => {
    if (!scrollQueued) {
      scrollQueued = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  window.addEventListener("resize", updateScrollUI, { passive: true });
  updateScrollUI();
  backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" }));

  document.getElementById("mode-toggle")?.addEventListener("click", (event) => {
    const button = event.currentTarget;
    const isCinematic = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(isCinematic));
    body.classList.toggle("cinematic-mode", isCinematic);
    const label = document.getElementById("mode-label");
    if (label) label.textContent = isCinematic ? "CINEMATIC" : "AMBIENT";
    if (starMaterial) starMaterial.opacity = isCinematic ? 1 : 0.78;
  });

  const accordion = document.getElementById("skills-accordion");
  accordion?.querySelectorAll("details").forEach((details) => {
    details.addEventListener("toggle", () => {
      if (!details.open) return;
      accordion.querySelectorAll("details[open]").forEach((item) => {
        if (item !== details) item.open = false;
      });
    });
  });

  const ledger = document.getElementById("ledger-book");
  const folios = [...document.querySelectorAll(".ledger-page")];
  const bookmarks = [...document.querySelectorAll(".ledger-bookmark")];
  const ledgerFilters = [...document.querySelectorAll("[data-ledger-filter]")];
  const previousPage = document.getElementById("previous-page");
  const nextPage = document.getElementById("next-page");
  const currentPageLabel = document.getElementById("ledger-current");
  const systemLabel = document.getElementById("ledger-system");
  const workSection = document.getElementById("work");
  let currentFolio = 0;
  let activeLedgerFilter = "all";
  let pageChanging = false;
  let touchStart = null;
  const flipDuration = reducedMotion ? 0 : 650;

  const visibleFolioIndices = () => folios
    .map((folio, index) => ({ folio, index }))
    .filter(({ folio }) => activeLedgerFilter === "all" || folio.dataset.projectCategory.split(" ").includes(activeLedgerFilter))
    .map(({ index }) => index);

  const syncLedgerControls = () => {
    const visibleIndices = visibleFolioIndices();
    const position = visibleIndices.indexOf(currentFolio);
    bookmarks.forEach((bookmark, index) => {
      const active = index === currentFolio;
      const visible = visibleIndices.includes(index);
      bookmark.classList.toggle("is-active", active);
      bookmark.classList.toggle("is-filter-hidden", !visible);
      bookmark.setAttribute("aria-selected", String(active));
      bookmark.setAttribute("tabindex", active ? "0" : "-1");
      bookmark.disabled = pageChanging;
    });
    ledgerFilters.forEach((button) => { button.disabled = pageChanging; });
    if (currentPageLabel) currentPageLabel.textContent = `PAGE ${String(currentFolio + 1).padStart(2, "0")} OF ${String(folios.length).padStart(2, "0")}`;
    if (systemLabel) systemLabel.textContent = bookmarks[currentFolio]?.querySelector("i")?.textContent || "";
    if (ledger) ledger.style.setProperty("--ledger-progress", `${Math.max(1, ((position + 1) / visibleIndices.length) * 100)}%`);
    if (previousPage) previousPage.disabled = pageChanging || position <= 0;
    if (nextPage) nextPage.disabled = pageChanging || position < 0 || position >= visibleIndices.length - 1;
  };

  const showFolio = (requestedIndex, direction) => {
    const visibleIndices = visibleFolioIndices();
    if (!ledger || pageChanging || !visibleIndices.includes(requestedIndex) || requestedIndex === currentFolio) return;
    const current = folios[currentFolio];
    const next = folios[requestedIndex];
    const travelDirection = direction || (requestedIndex > currentFolio ? 1 : -1);
    if (reducedMotion) {
      current.hidden = true;
      current.classList.remove("is-current");
      next.hidden = false;
      next.classList.add("is-current");
      currentFolio = requestedIndex;
      syncLedgerControls();
      return;
    }

    pageChanging = true;
    current.classList.add(travelDirection > 0 ? "is-leaving-next" : "is-leaving-prev");
    syncLedgerControls();
    window.setTimeout(() => {
      current.hidden = true;
      current.classList.remove("is-current", "is-leaving-next", "is-leaving-prev");
      next.hidden = false;
      next.classList.remove("is-current");
      next.classList.add(travelDirection > 0 ? "is-coming-next" : "is-coming-prev");
      currentFolio = requestedIndex;
      syncLedgerControls();
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
        next.classList.remove("is-coming-next", "is-coming-prev");
        next.classList.add("is-current");
        window.setTimeout(() => {
          pageChanging = false;
          syncLedgerControls();
        }, flipDuration);
      }));
    }, Math.round(flipDuration * 0.48));
  };

  const stepFolio = (direction) => {
    const visibleIndices = visibleFolioIndices();
    const position = visibleIndices.indexOf(currentFolio);
    const nextIndex = visibleIndices[position + direction];
    if (nextIndex !== undefined) showFolio(nextIndex, direction);
  };

  bookmarks.forEach((bookmark) => {
    bookmark.addEventListener("click", () => showFolio(Number(bookmark.dataset.pageIndex)));
  });
  ledgerFilters.forEach((button) => {
    button.addEventListener("click", () => {
      activeLedgerFilter = button.dataset.ledgerFilter || "all";
      ledgerFilters.forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      const visibleIndices = visibleFolioIndices();
      if (!visibleIndices.includes(currentFolio)) showFolio(visibleIndices[0], visibleIndices[0] > currentFolio ? 1 : -1);
      syncLedgerControls();
    });
  });
  previousPage?.addEventListener("click", () => stepFolio(-1));
  nextPage?.addEventListener("click", () => stepFolio(1));
  syncLedgerControls();

  const workIsVisible = () => {
    if (!workSection) return false;
    const bounds = workSection.getBoundingClientRect();
    return bounds.top < window.innerHeight && bounds.bottom > 0;
  };
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (body.classList.contains("intro-active")) dismissIntro();
      closeMenu();
      return;
    }
    if (!workIsVisible() || body.classList.contains("intro-active")) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stepFolio(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepFolio(-1);
    }
  });

  ledger?.addEventListener("pointerdown", (event) => {
    touchStart = { x: event.clientX, y: event.clientY };
  }, { passive: true });
  ledger?.addEventListener("pointerup", (event) => {
    if (!touchStart) return;
    const deltaX = event.clientX - touchStart.x;
    const deltaY = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) stepFolio(deltaX < 0 ? 1 : -1);
  }, { passive: true });
  ledger?.addEventListener("pointercancel", () => { touchStart = null; }, { passive: true });

  const menuToggle = document.getElementById("menu-toggle");
  const mainNav = document.querySelector(".main-nav");
  const closeMenu = () => {
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation");
    mainNav?.classList.remove("is-open");
  };
  menuToggle?.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    mainNav?.classList.toggle("is-open", isOpen);
  });
  mainNav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  async function copyEmail() {
    const email = document.getElementById("copy-email")?.dataset.email;
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      showToast("Email address copied.");
    } catch (error) {
      const temporaryInput = document.createElement("textarea");
      temporaryInput.value = email;
      temporaryInput.setAttribute("readonly", "");
      temporaryInput.style.position = "fixed";
      temporaryInput.style.opacity = "0";
      document.body.appendChild(temporaryInput);
      temporaryInput.select();
      const copied = document.execCommand("copy");
      temporaryInput.remove();
      if (copied) showToast("Email address copied.");
      else {
        console.error("Unable to copy the email address.", error);
        showToast("Copy unavailable. Email: " + email);
      }
    }
  }
  document.getElementById("copy-email")?.addEventListener("click", copyEmail);

  document.getElementById("message-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement) || !form.reportValidity()) return;
    const formData = new FormData(form);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const message = String(formData.get("message") || "").trim();
    const subject = encodeURIComponent(`Portfolio inquiry from ${name}`);
    const bodyText = encodeURIComponent(`${message}\n\n— ${name}\n${email}`);
    showToast("Opening your email app to send the message.");
    window.location.href = `mailto:thejoashjmj@gmail.com?subject=${subject}&body=${bodyText}`;
  });

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
  }

  window.addEventListener("pagehide", () => {
    window.clearTimeout(introTimer);
    window.clearTimeout(lockTimer);
    window.clearTimeout(introHideTimer);
  }, { once: true });
})();
