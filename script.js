(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const intro = document.getElementById("intro");
  const body = document.body;
  let introTimer;
  let toastTimer;

  const dismissIntro = () => {
    if (!intro || intro.classList.contains("is-dismissed")) return;
    window.clearTimeout(introTimer);
    intro.classList.add("is-dismissed");
    body.classList.remove("intro-active");
    window.setTimeout(() => intro.setAttribute("aria-hidden", "true"), 700);
  };

  const playIntro = () => {
    if (!intro) return;
    const animatedElements = intro.querySelectorAll(".arm-swing, .arm-link, .arm-wrist, .intro-payload, .intro-impact");
    animatedElements.forEach((element) => { element.style.animation = "none"; });
    void intro.offsetWidth;
    animatedElements.forEach((element) => { element.style.animation = ""; });
    intro.classList.remove("is-dismissed");
    intro.removeAttribute("aria-hidden");
    body.classList.add("intro-active");
    introTimer = window.setTimeout(dismissIntro, 3500);
  };

  if (reducedMotion) {
    intro?.classList.add("is-dismissed");
    intro?.setAttribute("aria-hidden", "true");
  } else {
    body.classList.add("intro-active");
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
      for (let i = 0; i < starCount; i += 1) {
        const index = i * 3;
        positions[index] = (Math.random() - 0.5) * 260;
        positions[index + 1] = (Math.random() - 0.5) * 165;
        positions[index + 2] = (Math.random() - 0.5) * 170;
        const color = Math.random() > 0.82 ? colorB : colorA;
        colors[index] = color.r;
        colors[index + 1] = color.g;
        colors[index + 2] = color.b;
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
      const render = (time) => {
        animationFrame = window.requestAnimationFrame(render);
        const delta = Math.min((time - previousFrame) / 1000, 0.05);
        previousFrame = time;
        const cinematic = body.classList.contains("cinematic-mode");
        const speed = reducedMotion ? 0 : cinematic ? 0.055 : 0.018;
        stars.rotation.y += delta * speed;
        stars.rotation.x += delta * speed * 0.27;
        orbitGroup.rotation.z += delta * speed * 0.42;
        scene.rotation.y += ((scene.userData.pointerX || 0) * 0.035 - scene.rotation.y) * 0.015;
        scene.rotation.x += ((scene.userData.pointerY || 0) * 0.02 - scene.rotation.x) * 0.015;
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

  document.querySelectorAll(".filter-button").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      document.querySelectorAll(".filter-button").forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      document.querySelectorAll(".project-card").forEach((card) => {
        const categories = card.dataset.category.split(" ");
        const visible = filter === "all" || categories.includes(filter);
        card.classList.toggle("is-hidden", !visible);
        if (!visible) {
          card.classList.remove("is-open");
          card.querySelector(".project-toggle")?.setAttribute("aria-expanded", "false");
        }
      });
    });
  });

  document.querySelectorAll(".project-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest(".project-card");
      if (!card) return;
      const opening = !card.classList.contains("is-open");
      document.querySelectorAll(".project-card.is-open").forEach((openCard) => {
        openCard.classList.remove("is-open");
        openCard.querySelector(".project-toggle")?.setAttribute("aria-expanded", "false");
      });
      card.classList.toggle("is-open", opening);
      button.setAttribute("aria-expanded", String(opening));
    });
  });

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
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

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

  window.addEventListener("pagehide", () => window.clearTimeout(introTimer), { once: true });
})();
