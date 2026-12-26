/* =========================================================
   Blue Lagoon Beach Resort — behaviour
   - Single-page section layout and anchor navigation
   - Mobile menu (Escape closes it)
   - Hero "Resort Video" pause toggle
   - Gentle scroll reveal (skipped for reduced-motion users)
   - Enquiry forms (no backend: submit is intercepted)
   ========================================================= */

(function () {
  "use strict";

  var main = document.querySelector("main");
  var homePage = document.getElementById("home");
  var facilitiesPage = document.getElementById("facilities");
  var contactPage = document.getElementById("contact");

  function moveHomeSection(name) {
    var section = homePage.querySelector('[data-home-section="' + name + '"]');
    if (!section) throw new Error("Missing home section: " + name);
    section.removeAttribute("data-home-section");
    return section;
  }

  var aboutPage = document.createElement("section");
  aboutPage.className = "page";
  aboutPage.id = "about";
  main.insertBefore(aboutPage, homePage.nextSibling);
  aboutPage.appendChild(moveHomeSection("about-experiences"));

  var facilityPreview = moveHomeSection("facility-preview");
  facilitiesPage.insertBefore(facilityPreview, facilitiesPage.children[1] || null);

  contactPage.appendChild(moveHomeSection("contact-cta"));

  ["home", "about", "weddings", "garden", "team-outings", "ac-rooms", "facilities", "contact"]
    .forEach(function (id) {
      var page = document.getElementById(id);
      if (!page) throw new Error("Missing page section: " + id);
      main.appendChild(page);
    });

  var pages = Array.prototype.slice.call(document.querySelectorAll("main > section.page"));
  var navLinks = Array.prototype.slice.call(document.querySelectorAll("[data-nav]"));
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function updateActiveNav(id) {
    navLinks.forEach(function (link) {
      var key = link.getAttribute("data-nav");
      var isActive = key === id;
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  function activeSectionFromHash() {
    var id = window.location.hash.slice(1) || "home";
    if (document.getElementById(id)) updateActiveNav(id);
  }

  window.addEventListener("hashchange", activeSectionFromHash);

  /* ---------- Mobile menu ---------- */
  var menuToggle = document.getElementById("menu-toggle");
  var mainNav = document.getElementById("main-nav");

  function closeMobileMenu() {
    if (!mainNav || !menuToggle) return;
    mainNav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
  }

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", function () {
      var open = !mainNav.classList.contains("is-open");
      mainNav.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
    });
  }

  if (mainNav) {
    mainNav.addEventListener("click", function (event) {
      if (event.target.closest("a[href^='#']")) closeMobileMenu();
    });
  }

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    closeMobileMenu();
  });

  /* ---------- Hero "Resort Video" pause toggle ---------- */
  var heroPause = document.getElementById("hero-pause");
  var heroPauseIcon = document.getElementById("hero-pause-icon");

  if (heroPause && heroPauseIcon) {
    heroPause.addEventListener("click", function () {
      var paused = heroPause.getAttribute("aria-pressed") === "true";
      heroPause.setAttribute("aria-pressed", String(!paused));
      heroPauseIcon.textContent = paused ? "pause_circle" : "play_circle";
    });
  }

  /* ---------- Scroll reveal ---------- */
  var REVEAL_SELECTOR = [
    ".section .container > *:not(.experience-stack):not([data-occasion-story])",
    ".hero-copy",
    ".card:not(.experience-stack-card)",
    ".feature-card",
    ".room-card",
    ".package-card",
    ".info-card",
    ".gp-tile",
    ".carousel-track > .image-frame"
  ].join(",");

  var revealObserver = null;

  if (!reduceMotion && "IntersectionObserver" in window) {
    document.documentElement.classList.add("js-reveal");
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  }

  function observeReveals() {
    if (!revealObserver) return;
    Array.prototype.slice.call(document.querySelectorAll(REVEAL_SELECTOR)).forEach(function (el) {
      if (el.classList.contains("reveal-target") || el.classList.contains("is-visible")) return;
      el.classList.add("reveal-target");
      revealObserver.observe(el);
    });
  }

  function setupOccasionStory() {
    var runway = document.querySelector("[data-occasion-story]");
    if (!runway) return;
    var stage = runway.querySelector("[data-occasion-stage]");
    var slides = Array.prototype.slice.call(runway.querySelectorAll(".occasion-entry"));
    var rail = stage && stage.querySelector("[data-occasion-rail]");
    var heading = stage && stage.querySelector(".occasion-heading");
    var intro = heading && heading.firstElementChild;
    var count = document.querySelector("[data-occasion-count]");
    var progress = document.querySelector("[data-occasion-progress]");
    var progressFill = document.querySelector("[data-occasion-progress-fill]");
    if (!stage || !rail || slides.length < 2 || !count || !progress || !progressFill) return;

    var storyMedia = window.matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)");
    var frame = null;
    var active = false;
    var connected = false;
    var staticObserver = null;
    var thumbnails = [];
    var holdLength = 0.48;
    var transitionLength = 0.28;

    function clamp(value, min, max) {
      return Math.max(min, Math.min(value, max));
    }

    function openingLength(stageHeight) {
      return stageHeight * 0.45;
    }

    function timelineLength(stageHeight) {
      return stageHeight * (holdLength * slides.length + transitionLength * (slides.length - 1));
    }

    function createRail() {
      if (thumbnails.length) return;
      slides.forEach(function (slide, index) {
        var image = slide.querySelector(".occasion-visual img");
        var title = slide.querySelector(".occasion-caption .h3");
        if (!title) throw new Error("Occasion slide is missing its title.");

        var button = document.createElement("button");
        button.type = "button";
        var occasionClass = slide.className.split(" ").filter(function (name) {
          return name.indexOf("occasion-") === 0 && name !== "occasion-entry";
        })[0];
        button.className = "occasion-thumb " + occasionClass.replace(/^occasion-/, "occasion-thumb-");
        button.setAttribute("aria-label", "Show " + title.textContent.trim());
        button.setAttribute("aria-pressed", "false");

        if (image) {
          var thumbImage = image.cloneNode(false);
          thumbImage.alt = "";
          thumbImage.setAttribute("aria-hidden", "true");
          thumbImage.draggable = false;
          button.appendChild(thumbImage);
        } else {
          button.classList.add("occasion-thumb-empty");
        }

        var label = document.createElement("span");
        label.className = "occasion-thumb-label";
        label.textContent = title.textContent.trim();
        button.appendChild(label);
        button.addEventListener("click", function () { goToSlide(index); });
        rail.appendChild(button);
        thumbnails.push(button);
      });
    }

    function setProgress(index, journeyProgress) {
      var label = String(index + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
      if (count.textContent !== label) count.textContent = label;
      progress.setAttribute("aria-valuenow", String(index + 1));
      progressFill.style.setProperty("--occasion-progress", clamp(journeyProgress, 0, 1).toFixed(3));
      thumbnails.forEach(function (thumbnail, thumbnailIndex) {
        var selected = thumbnailIndex === index;
        thumbnail.classList.toggle("is-current", selected);
        thumbnail.setAttribute("aria-pressed", String(selected));
      });
    }

    function setSlideInteractive(slide, interactive) {
      slide.style.pointerEvents = interactive ? "auto" : "none";
      if (interactive) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
      if ("inert" in slide) slide.inert = !interactive;
      else if (!interactive) slide.setAttribute("tabindex", "-1");
      else slide.removeAttribute("tabindex");
    }

    function resetSlides() {
      slides.forEach(function (slide) {
        slide.style.removeProperty("transform");
        slide.style.removeProperty("opacity");
        slide.style.removeProperty("z-index");
        slide.style.removeProperty("clip-path");
        slide.style.removeProperty("pointer-events");
        slide.removeAttribute("aria-hidden");
        if ("inert" in slide) slide.inert = false;
        else slide.removeAttribute("tabindex");
        var caption = slide.querySelector(".occasion-caption");
        if (caption) {
          caption.style.removeProperty("opacity");
          caption.style.removeProperty("transform");
        }
      });
      if (heading) {
        heading.style.removeProperty("opacity");
        heading.style.removeProperty("transform");
      }
      if (intro) {
        intro.style.removeProperty("opacity");
        intro.style.removeProperty("transform");
      }
      rail.style.removeProperty("transform");
      thumbnails.forEach(function (thumbnail) {
        thumbnail.style.removeProperty("transform");
        thumbnail.style.removeProperty("opacity");
        thumbnail.style.removeProperty("z-index");
        thumbnail.style.removeProperty("clip-path");
      });
    }

    function ease(value) {
      return value * value * (3 - 2 * value);
    }

    function interpolate(from, to, amount) {
      var state = {};
      ["x", "y", "scale", "opacity", "clip"].forEach(function (key) {
        state[key] = from[key] + (to[key] - from[key]) * amount;
      });
      return state;
    }

    function activeState() {
      return { x: 0, y: 0, scale: 1, opacity: 1, clip: 0 };
    }

    function previousState(width) {
      return { x: -width * 0.025, y: 0, scale: 1.035, opacity: 0.55, clip: 0 };
    }

    function incomingState(width) {
      return { x: width * 0.025, y: 0, scale: 1.12, opacity: 1, clip: 100 };
    }

    function timelineState(time, stageHeight) {
      var holdDistance = stageHeight * holdLength;
      var transitionDistance = stageHeight * transitionLength;
      var remaining = clamp(time, 0, timelineLength(stageHeight));

      for (var index = 0; index < slides.length; index += 1) {
        if (remaining < holdDistance || index === slides.length - 1) return { activeIndex: index };
        remaining -= holdDistance;
        if (remaining < transitionDistance) {
          return { fromIndex: index, toIndex: index + 1, progress: remaining / transitionDistance };
        }
        remaining -= transitionDistance;
      }

      return { activeIndex: slides.length - 1 };
    }

    function getRailTravel(stageWidth) {
      var lastThumbnail = thumbnails[thumbnails.length - 1];
      if (!lastThumbnail) return 0;
      return Math.max(0, rail.offsetLeft + lastThumbnail.offsetLeft + lastThumbnail.offsetWidth / 2 - stageWidth * 0.7);
    }

    function updateRail(stageWidth, railTravel, journeyPosition, openingProgress, opening) {
      var normalizedPosition = journeyPosition / (slides.length - 1);
      var offset = railTravel * clamp(normalizedPosition, 0, 1);
      var focusX = stageWidth * 0.7;
      var proximity = [];
      var scales = [];
      var expansions = [];
      var totalExpansion = 0;
      var accumulatedExpansion = 0;

      rail.style.transform = "translate3d(" + (-offset).toFixed(1) + "px, 0, 0)";
      thumbnails.forEach(function (thumbnail, index) {
        var revealDelay = opening * 0.12 * index / Math.max(1, thumbnails.length - 1);
        var reveal = ease(clamp((openingProgress * opening - revealDelay) / (opening * 0.78), 0, 1));
        var center = rail.offsetLeft + thumbnail.offsetLeft + thumbnail.offsetWidth / 2 - offset;
        var distance = Math.abs(center - focusX) / (stageWidth * 0.5);
        var focus = clamp(1 - distance, 0, 1);
        var easedFocus = focus * focus * (3 - 2 * focus);
        var scale = 0.78 + (1.3 - 0.78) * easedFocus;
        var expansion = (scale - 1) * thumbnail.offsetWidth;

        proximity[index] = easedFocus;
        scales[index] = scale;
        expansions[index] = expansion;
        totalExpansion += expansion;
        thumbnail.style.clipPath = "inset(0 " + ((1 - reveal) * 100).toFixed(2) + "% 0 0)";
        thumbnail.style.opacity = reveal.toFixed(3);
      });

      thumbnails.forEach(function (thumbnail, index) {
        var centerCorrection = (2 * accumulatedExpansion + expansions[index] - totalExpansion) / 2;
        var zIndex = 1 + Math.round(20 * proximity[index]);
        thumbnail.style.transform = "translate3d(" + centerCorrection.toFixed(1) + "px, 0, 0) scale(" +
          scales[index].toFixed(3) + ")";
        thumbnail.style.zIndex = String(zIndex);
        accumulatedExpansion += expansions[index];
      });
    }

    function goToSlide(index) {
      if (!active || index < 0 || index >= slides.length) return;
      var stageHeight = stage.getBoundingClientRect().height;
      var stickyTop = parseFloat(window.getComputedStyle(stage).top) || 0;
      var currentTime = openingLength(stageHeight) +
        stageHeight * (index * (holdLength + transitionLength) + holdLength * 0.5);
      var runwayTop = window.scrollY + runway.getBoundingClientRect().top;
      window.scrollTo({
        top: runwayTop - stickyTop + currentTime,
        behavior: reduceMotion ? "auto" : "smooth"
      });
    }

    function updateStory() {
      frame = null;
      if (!active) return;

      var stageRect = stage.getBoundingClientRect();
      if (!stageRect.height) return;
      var stickyTop = parseFloat(window.getComputedStyle(stage).top) || 0;
      var opening = openingLength(stageRect.height);
      var timeline = timelineLength(stageRect.height);
      var elapsed = clamp(stickyTop - runway.getBoundingClientRect().top, 0, opening + timeline);
      var openingProgress = clamp(elapsed / opening, 0, 1);
      var headingProgress = ease(clamp(openingProgress / 0.45, 0, 1));
      var introExitProgress = elapsed < opening
        ? ease(clamp((openingProgress - 0.5) / 0.32, 0, 1))
        : 1;
      var journeyTime = clamp(elapsed - opening, 0, timeline);
      var state = timelineState(journeyTime, stageRect.height);
      var transitionProgress = state.progress || 0;
      var eased = ease(transitionProgress);
      var journeyPosition = state.toIndex === undefined
        ? state.activeIndex
        : state.fromIndex + eased;
      var visibleIndex = state.toIndex === undefined
        ? state.activeIndex
        : state.fromIndex + (transitionProgress >= 0.5 ? 1 : 0);
      var railTravel = getRailTravel(stageRect.width);

      if (heading) {
        heading.style.opacity = headingProgress.toFixed(3);
        heading.style.transform = "translate3d(0, " + ((1 - headingProgress) * 18).toFixed(1) + "px, 0)";
      }
      if (intro) {
        intro.style.opacity = (1 - introExitProgress).toFixed(3);
        intro.style.transform = "translate3d(0, " + (-16 * introExitProgress).toFixed(1) + "px, 0)";
      }

      slides.forEach(function (slide, index) {
        var slideState;
        var captionOpacity = 0;
        var captionOffset = 22;
        var zIndex;
        var interactive = false;

        if (elapsed < opening) {
          if (index === 0) {
            slideState = {
              x: -stageRect.width * 0.045 * (1 - ease(openingProgress)),
              y: 0,
              scale: 1.4 - 0.4 * ease(openingProgress),
              opacity: ease(openingProgress),
              clip: 100 * (1 - ease(openingProgress))
            };
            captionOpacity = clamp((openingProgress - 0.82) / 0.18, 0, 1);
            captionOffset = 22 * (1 - captionOpacity);
            interactive = openingProgress >= 0.84;
            zIndex = 50;
          } else {
            slideState = incomingState(stageRect.width);
            slideState.opacity = 0;
            zIndex = 3 + index;
          }
        } else if (state.toIndex !== undefined) {
          if (index === state.fromIndex) {
            slideState = interpolate(activeState(), previousState(stageRect.width), eased);
            captionOpacity = 1 - clamp(eased / 0.42, 0, 1);
            captionOffset = -18 * eased;
            zIndex = 50 - Math.round(eased * 36);
            interactive = transitionProgress < 0.84;
          } else if (index === state.toIndex) {
            slideState = interpolate(incomingState(stageRect.width), activeState(), eased);
            captionOpacity = clamp((eased - 0.28) / 0.62, 0, 1);
            captionOffset = 18 * (1 - captionOpacity);
            zIndex = 14 + Math.round(eased * 36);
            interactive = transitionProgress >= 0.84;
          } else if (index < state.fromIndex) {
            slideState = previousState(stageRect.width);
            slideState.opacity = 0;
            zIndex = 5 + index;
          } else {
            slideState = incomingState(stageRect.width);
            slideState.opacity = 0;
            zIndex = 3 + index;
          }
        } else if (index === state.activeIndex) {
          slideState = activeState();
          captionOpacity = 1;
          captionOffset = 0;
          zIndex = 50;
          interactive = true;
        } else if (index < state.activeIndex) {
          slideState = previousState(stageRect.width);
          slideState.opacity = 0;
          zIndex = 5 + index;
        } else {
          slideState = incomingState(stageRect.width);
          slideState.opacity = 0;
          zIndex = 10 + index;
        }

        slide.style.transform = "translate3d(" + slideState.x.toFixed(1) + "px, " +
          slideState.y.toFixed(1) + "px, 0) scale(" + slideState.scale.toFixed(3) + ")";
        slide.style.opacity = slideState.opacity.toFixed(3);
        slide.style.zIndex = String(zIndex);
        slide.style.clipPath = "inset(0 " + slideState.clip.toFixed(2) + "% 0 0)";
        var caption = slide.querySelector(".occasion-caption");
        if (caption) {
          caption.style.opacity = captionOpacity.toFixed(3);
          caption.style.transform = "translate3d(0, " + captionOffset.toFixed(1) + "px, 0)";
        }
        setSlideInteractive(slide, interactive);
      });

      updateRail(stageRect.width, railTravel, journeyPosition, openingProgress, opening);
      var journeyProgress = journeyPosition / (slides.length - 1);
      setProgress(visibleIndex, journeyProgress);
    }

    function requestStoryUpdate() {
      if (!active || frame !== null) return;
      frame = window.requestAnimationFrame(updateStory);
    }

    function observeStaticSlides() {
      if (!("IntersectionObserver" in window)) return;
      staticObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle("is-visible", entry.isIntersecting);
          if (!entry.isIntersecting) return;
          var index = slides.indexOf(entry.target);
          if (index >= 0) setProgress(index, (index + 1) / slides.length);
        });
      }, { threshold: 0.55 });
      slides.forEach(function (slide) { staticObserver.observe(slide); });
    }

    function updateLayout() {
      if (!storyMedia.matches) {
        if (active) window.removeEventListener("scroll", requestStoryUpdate);
        active = false;
        if (frame !== null) window.cancelAnimationFrame(frame);
        frame = null;
        if (staticObserver) staticObserver.disconnect();
        staticObserver = null;
        runway.classList.remove("is-pinned");
        runway.style.removeProperty("height");
        rail.setAttribute("aria-hidden", "true");
        if ("inert" in rail) rail.inert = true;
        resetSlides();
        observeStaticSlides();
        return;
      }

      createRail();
      if (staticObserver) staticObserver.disconnect();
      staticObserver = null;
      if (!active) {
        active = true;
        window.addEventListener("scroll", requestStoryUpdate, { passive: true });
      }
      runway.classList.add("is-pinned");
      rail.removeAttribute("aria-hidden");
      if ("inert" in rail) rail.inert = false;
      var stageHeight = stage.getBoundingClientRect().height;
      runway.style.height = (stageHeight + openingLength(stageHeight) + timelineLength(stageHeight)) + "px";
      requestStoryUpdate();
    }

    function connect() {
      if (connected) return;
      connected = true;
      window.addEventListener("resize", updateLayout);
      if (storyMedia.addEventListener) storyMedia.addEventListener("change", updateLayout);
      else storyMedia.addListener(updateLayout);
      updateLayout();
    }

    function disconnect() {
      if (!connected) return;
      connected = false;
      window.removeEventListener("resize", updateLayout);
      if (storyMedia.removeEventListener) storyMedia.removeEventListener("change", updateLayout);
      else storyMedia.removeListener(updateLayout);
      if (active) window.removeEventListener("scroll", requestStoryUpdate);
      active = false;
      if (staticObserver) staticObserver.disconnect();
      staticObserver = null;
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      runway.classList.remove("is-pinned");
      runway.style.removeProperty("height");
      rail.setAttribute("aria-hidden", "true");
      if ("inert" in rail) rail.inert = true;
      resetSlides();
    }

    window.addEventListener("pageshow", connect);
    window.addEventListener("pagehide", disconnect);
    connect();
  }

  function setupCarousels() {
    Array.prototype.slice.call(document.querySelectorAll("[data-carousel]")).forEach(function (track, index) {
      var items = Array.prototype.slice.call(track.children);
      if (!items.length) return;
      if (!track.id) track.id = "story-track-" + (index + 1);

      var controls = document.createElement("div");
      controls.className = "carousel-controls";

      var status = document.createElement("span");
      status.className = "carousel-status";
      status.setAttribute("aria-live", "polite");
      status.setAttribute("aria-atomic", "true");

      var buttonGroup = document.createElement("div");
      buttonGroup.className = "carousel-control-buttons";

      function createButton(direction, iconName) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "carousel-arrow";
        button.setAttribute("aria-controls", track.id);
        button.setAttribute(
          "aria-label",
          (direction < 0 ? "Previous " : "Next ") + track.getAttribute("data-carousel-label")
        );
        var icon = document.createElement("span");
        icon.className = "material-symbols-outlined";
        icon.textContent = iconName;
        button.appendChild(icon);
        return button;
      }

      var previous = createButton(-1, "arrow_back");
      var next = createButton(1, "arrow_forward");
      buttonGroup.appendChild(previous);
      buttonGroup.appendChild(next);
      controls.appendChild(status);
      controls.appendChild(buttonGroup);
      track.parentNode.insertBefore(controls, track.nextSibling);

      function getActiveIndex() {
        var maxScroll = track.scrollWidth - track.clientWidth;
        if (maxScroll > 0 && track.scrollLeft >= maxScroll - 2) return items.length - 1;
        var trackLeft = track.getBoundingClientRect().left;
        var closestIndex = 0;
        var closestDistance = Infinity;
        items.forEach(function (item, itemIndex) {
          var distance = Math.abs(item.getBoundingClientRect().left - trackLeft);
          if (distance < closestDistance) {
            closestDistance = distance;
            closestIndex = itemIndex;
          }
        });
        return closestIndex;
      }

      function updateControls() {
        var maxScroll = track.scrollWidth - track.clientWidth;
        previous.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft >= maxScroll - 2;
        status.textContent = (getActiveIndex() + 1) + " of " + items.length;
        var trackCenter = track.getBoundingClientRect().left + track.clientWidth / 2;
        items.forEach(function (item) {
          var itemRect = item.getBoundingClientRect();
          var offset = reduceMotion ? 0 : (trackCenter - (itemRect.left + itemRect.width / 2)) / track.clientWidth * 12;
          Array.prototype.slice.call(item.querySelectorAll(".card-media img, .image-frame img")).forEach(function (image) {
            image.style.setProperty("--carousel-parallax-x", offset.toFixed(1) + "px");
          });
        });
      }

      function goToItem(direction) {
        var targetIndex = getActiveIndex() + direction;
        if (targetIndex < 0 || targetIndex >= items.length) return;
        var maxScroll = track.scrollWidth - track.clientWidth;
        var trackLeft = track.getBoundingClientRect().left;
        var left = track.scrollLeft + items[targetIndex].getBoundingClientRect().left - trackLeft;

        while (targetIndex >= 0 && targetIndex < items.length) {
          left = Math.max(0, Math.min(left, maxScroll));
          if (Math.abs(left - track.scrollLeft) > 2) break;
          targetIndex += direction;
          if (targetIndex >= 0 && targetIndex < items.length) {
            left = track.scrollLeft + items[targetIndex].getBoundingClientRect().left - trackLeft;
          }
        }
        if (targetIndex < 0 || targetIndex >= items.length) return;
        track.scrollTo({ left: left, behavior: reduceMotion ? "auto" : "smooth" });
      }

      var updatePending = false;
      track.addEventListener("scroll", function () {
        if (updatePending) return;
        updatePending = true;
        window.requestAnimationFrame(function () {
          updatePending = false;
          updateControls();
        });
      }, { passive: true });
      previous.addEventListener("click", function () { goToItem(-1); });
      next.addEventListener("click", function () { goToItem(1); });
      window.addEventListener("resize", updateControls);
      updateControls();
    });
  }

  function setupExperienceStack() {
    var stack = document.querySelector("[data-experience-stack]");
    if (!stack) return;
    var stage = stack.querySelector(".experience-stack-stage");
    var cards = Array.prototype.slice.call(stack.querySelectorAll(".experience-stack-card"));
    if (!stage || cards.length < 2) return;
    var copyElements = cards.map(function (card) {
      return [
        card.querySelector(".card-body .h3"),
        card.querySelector(".card-body .body-sm"),
        card.querySelector(".card-body .text-link")
      ];
    });
    var cardBodies = cards.map(function (card) {
      return card.querySelector(".card-body");
    });

    var stackMedia = window.matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)");
    var frame = null;
    var active = false;
    var connected = false;
    var activeHold = 0.36;
    var transitionLength = 0.56;

    function clamp(value, min, max) {
      return Math.max(min, Math.min(value, max));
    }

    function timelineLength(stageHeight) {
      return stageHeight * (activeHold * cards.length + transitionLength * (cards.length - 1));
    }

    function clearCardStyles() {
      cards.forEach(function (card, index) {
        card.style.removeProperty("transform");
        card.style.removeProperty("opacity");
        card.style.removeProperty("z-index");
        card.style.removeProperty("pointer-events");
        if (cardBodies[index]) cardBodies[index].style.removeProperty("opacity");
        card.removeAttribute("aria-hidden");
        card.removeAttribute("data-stack-interactive");
        if ("inert" in card) card.inert = false;
        else card.removeAttribute("tabindex");
        copyElements[index].forEach(function (element) {
          if (!element) return;
          element.style.removeProperty("opacity");
          element.style.removeProperty("transform");
        });
      });
    }

    function ease(progress) {
      return progress * progress * (3 - 2 * progress);
    }

    function interpolate(from, to, progress) {
      var result = {};
      ["x", "y", "z", "scale", "opacity", "rotation"].forEach(function (key) {
        result[key] = from[key] + (to[key] - from[key]) * progress;
      });
      return result;
    }

    function activeState() {
      return { x: 0, y: 0, z: 0, scale: 1, opacity: 1, rotation: 0 };
    }

    function previousState(depth, stageWidth) {
      var offset = Math.max(0, depth - 1);
      return {
        x: -stageWidth * (0.075 + Math.min(offset * 0.02, 0.035)),
        y: 10 + offset * 5,
        z: -120 - offset * 24,
        scale: Math.max(0.74, 0.82 - offset * 0.025),
        opacity: Math.max(0.52, 0.74 - offset * 0.08),
        rotation: -3 - offset * 0.6
      };
    }

    function incomingState(depth, stageWidth) {
      var offset = Math.max(0, depth - 1);
      return {
        x: stageWidth * (0.035 + Math.min(offset * 0.018, 0.04)),
        y: 5 + offset * 4,
        z: -155 - offset * 22,
        scale: Math.max(0.72, 0.82 - offset * 0.025),
        opacity: Math.max(0.34, 0.56 - offset * 0.07),
        rotation: 2.5 + offset * 0.5
      };
    }

    function setCardInteractive(card, interactive) {
      var value = String(interactive);
      if (card.dataset.stackInteractive === value) return;
      card.dataset.stackInteractive = value;
      card.style.pointerEvents = interactive ? "auto" : "none";
      card.setAttribute("aria-hidden", interactive ? "false" : "true");
      if ("inert" in card) card.inert = !interactive;
      else if (interactive) card.removeAttribute("tabindex");
      else card.setAttribute("tabindex", "-1");
    }

    function updateCopy(index, progress, bodyOpacity) {
      var delays = [0, 0.08, 0.55];
      var revealSpans = [0.55, 0.55, 0.45];
      if (cardBodies[index]) {
        cardBodies[index].style.opacity = bodyOpacity.toFixed(3);
      }
      copyElements[index].forEach(function (element, elementIndex) {
        if (!element) return;
        var reveal = clamp((progress - delays[elementIndex]) / revealSpans[elementIndex], 0, 1);
        element.style.opacity = reveal.toFixed(3);
        element.style.transform = "translate3d(0, " + ((1 - reveal) * 14).toFixed(1) + "px, 0)";
      });
    }

    function getTimelineState(time, stageHeight) {
      var holdDistance = stageHeight * activeHold;
      var transitionDistance = stageHeight * transitionLength;
      var remaining = clamp(time, 0, timelineLength(stageHeight));

      for (var index = 0; index < cards.length; index += 1) {
        if (remaining < holdDistance || index === cards.length - 1) {
          return { activeIndex: index };
        }
        remaining -= holdDistance;
        if (remaining < transitionDistance) {
          return {
            fromIndex: index,
            toIndex: index + 1,
            progress: remaining / transitionDistance
          };
        }
        remaining -= transitionDistance;
      }

      return { activeIndex: cards.length - 1 };
    }

    function updateStack() {
      frame = null;
      if (!active) return;

      var stageHeight = stage.getBoundingClientRect().height;
      if (!stageHeight) return;
      var stageWidth = stage.getBoundingClientRect().width;
      var stickyTop = parseFloat(window.getComputedStyle(stage).top) || 0;
      var offset = stickyTop - stack.getBoundingClientRect().top;
      var timelineState = getTimelineState(offset, stageHeight);
      var transitionProgress = timelineState.progress || 0;
      var easedProgress = ease(transitionProgress);

      cards.forEach(function (card, index) {
        var cardState;
        var copyProgress = 0;
        var bodyOpacity = 0.44;
        var zIndex;
        var interactive = false;

        if (timelineState.toIndex !== undefined) {
          if (index === timelineState.fromIndex) {
            cardState = interpolate(activeState(), previousState(1, stageWidth), easedProgress);
            copyProgress = 1 - clamp(easedProgress / 0.5, 0, 1);
            bodyOpacity = 1 - easedProgress * 0.8;
            zIndex = 30;
            interactive = transitionProgress < 0.82;
          } else if (index === timelineState.toIndex) {
            cardState = interpolate(incomingState(1, stageWidth), activeState(), easedProgress);
            copyProgress = clamp((easedProgress - 0.2) / 0.8, 0, 1);
            bodyOpacity = 0.8 + easedProgress * 0.2;
            zIndex = 40;
            interactive = transitionProgress >= 0.82;
          } else if (index < timelineState.fromIndex) {
            cardState = previousState(timelineState.fromIndex - index, stageWidth);
            zIndex = 10 + index;
          } else {
            cardState = incomingState(index - timelineState.toIndex + 1, stageWidth);
            zIndex = 5 + index;
          }
        } else {
          var activeIndex = timelineState.activeIndex;
          if (index === activeIndex) {
            cardState = activeState();
            copyProgress = 1;
            bodyOpacity = 1;
            zIndex = 50;
            interactive = true;
          } else if (index < activeIndex) {
            cardState = previousState(activeIndex - index, stageWidth);
            zIndex = 10 + index;
          } else {
            cardState = incomingState(index - activeIndex, stageWidth);
            zIndex = 5 + index;
          }
        }

        card.style.transform = "translate3d(" + cardState.x.toFixed(1) + "px, " +
          cardState.y.toFixed(1) + "px, " + cardState.z.toFixed(1) + "px) rotateY(" +
          cardState.rotation.toFixed(2) + "deg) scale(" + cardState.scale.toFixed(3) + ")";
        card.style.opacity = cardState.opacity.toFixed(3);
        card.style.zIndex = String(zIndex);
        setCardInteractive(card, interactive);
        updateCopy(index, copyProgress, bodyOpacity);
      });
    }

    function requestStackUpdate() {
      if (!active || frame !== null) return;
      frame = window.requestAnimationFrame(updateStack);
    }

    function updateLayout() {
      if (!stackMedia.matches) {
        if (active) window.removeEventListener("scroll", requestStackUpdate);
        active = false;
        if (frame !== null) window.cancelAnimationFrame(frame);
        frame = null;
        stack.classList.remove("is-stacked");
        stack.style.removeProperty("height");
        clearCardStyles();
        return;
      }

      if (!active) {
        active = true;
        window.addEventListener("scroll", requestStackUpdate, { passive: true });
      }
      stack.classList.add("is-stacked");
      var stageHeight = stage.getBoundingClientRect().height;
      stack.style.height = (stageHeight + timelineLength(stageHeight)) + "px";
      requestStackUpdate();
    }

    function connect() {
      if (connected) return;
      connected = true;
      window.addEventListener("resize", updateLayout);
      if (stackMedia.addEventListener) stackMedia.addEventListener("change", updateLayout);
      else stackMedia.addListener(updateLayout);
      updateLayout();
    }

    function disconnect() {
      if (!connected) return;
      connected = false;
      window.removeEventListener("resize", updateLayout);
      if (stackMedia.removeEventListener) stackMedia.removeEventListener("change", updateLayout);
      else stackMedia.removeListener(updateLayout);
      if (active) window.removeEventListener("scroll", requestStackUpdate);
      active = false;
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      stack.classList.remove("is-stacked");
      stack.style.removeProperty("height");
      clearCardStyles();
    }

    window.addEventListener("pageshow", connect);
    window.addEventListener("pagehide", disconnect);
    connect();
  }

  function setupWeddingStory() {
    var runway = document.querySelector("[data-wedding-story]");
    if (!runway) return;
    var stage = runway.querySelector("[data-wedding-stage]");
    var slides = Array.prototype.slice.call(runway.querySelectorAll(".wedding-venue-slide"));
    var count = document.querySelector("[data-wedding-count]");
    var progress = document.querySelector("[data-wedding-progress]");
    var progressFill = document.querySelector("[data-wedding-progress-fill]");
    if (!stage || slides.length < 2 || !count || !progress || !progressFill) return;

    var storyMedia = window.matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)");
    var frame = null;
    var active = false;
    var connected = false;
    var staticObserver = null;
    var holdLength = 0.4;
    var transitionLength = 0.48;

    function clamp(value, min, max) {
      return Math.max(min, Math.min(value, max));
    }

    function timelineLength(stageHeight) {
      return stageHeight * (holdLength * slides.length + transitionLength * (slides.length - 1));
    }

    function setProgress(index, journeyProgress) {
      var label = String(index + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
      if (count.textContent !== label) count.textContent = label;
      progress.setAttribute("aria-valuenow", String(index + 1));
      progressFill.style.setProperty("--wedding-progress", clamp(journeyProgress, 0, 1).toFixed(3));
    }

    function setSlideInteractive(slide, interactive) {
      slide.style.pointerEvents = interactive ? "auto" : "none";
      if (interactive) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
      if ("inert" in slide) slide.inert = !interactive;
      else if (!interactive) slide.setAttribute("tabindex", "-1");
      else slide.removeAttribute("tabindex");
    }

    function resetSlides() {
      slides.forEach(function (slide) {
        slide.style.removeProperty("transform");
        slide.style.removeProperty("opacity");
        slide.style.removeProperty("z-index");
        slide.style.removeProperty("clip-path");
        slide.style.removeProperty("pointer-events");
        slide.removeAttribute("aria-hidden");
        if ("inert" in slide) slide.inert = false;
        else slide.removeAttribute("tabindex");
      });
    }

    function ease(value) {
      return value * value * (3 - 2 * value);
    }

    function interpolate(from, to, amount) {
      var state = {};
      ["x", "y", "z", "scale", "opacity", "rotation", "inset"].forEach(function (key) {
        state[key] = from[key] + (to[key] - from[key]) * amount;
      });
      return state;
    }

    function activeState() {
      return { x: 0, y: 0, z: 0, scale: 1, opacity: 1, rotation: 0, inset: 0 };
    }

    function previousState(depth, width) {
      var distance = Math.max(0, depth - 1);
      return {
        x: -width * (0.045 + Math.min(distance * 0.018, 0.035)),
        y: 8 + distance * 5,
        z: -110 - distance * 24,
        scale: Math.max(0.76, 0.93 - distance * 0.035),
        opacity: Math.max(0.46, 0.76 - distance * 0.1),
        rotation: -2.2 - distance * 0.5,
        inset: 0
      };
    }

    function incomingState(depth, width) {
      var distance = Math.max(0, depth - 1);
      return {
        x: width * (0.02 + Math.min(distance * 0.015, 0.03)),
        y: 16 + distance * 5,
        z: -180 - distance * 24,
        scale: Math.max(0.74, 0.84 - distance * 0.035),
        opacity: Math.max(0.34, 0.58 - distance * 0.08),
        rotation: 1.8 + distance * 0.5,
        inset: 7 + distance * 2
      };
    }

    function timelineState(time, stageHeight) {
      var holdDistance = stageHeight * holdLength;
      var transitionDistance = stageHeight * transitionLength;
      var remaining = clamp(time, 0, timelineLength(stageHeight));

      for (var index = 0; index < slides.length; index += 1) {
        if (remaining < holdDistance || index === slides.length - 1) return { activeIndex: index };
        remaining -= holdDistance;
        if (remaining < transitionDistance) {
          return { fromIndex: index, toIndex: index + 1, progress: remaining / transitionDistance };
        }
        remaining -= transitionDistance;
      }

      return { activeIndex: slides.length - 1 };
    }

    function updateStory() {
      frame = null;
      if (!active) return;

      var stageRect = stage.getBoundingClientRect();
      var stageHeight = stageRect.height;
      if (!stageHeight) return;
      var stickyTop = parseFloat(window.getComputedStyle(stage).top) || 0;
      var elapsed = clamp(stickyTop - runway.getBoundingClientRect().top, 0, timelineLength(stageHeight));
      var state = timelineState(elapsed, stageHeight);
      var eased = ease(state.progress || 0);
      var journeyProgress = elapsed / timelineLength(stageHeight);
      var visibleIndex = state.toIndex === undefined
        ? state.activeIndex
        : state.fromIndex + (state.progress >= 0.5 ? 1 : 0);
      var transformWidth = stageRect.width;

      slides.forEach(function (slide, index) {
        var cardState;
        var zIndex;
        var interactive = false;

        if (state.toIndex !== undefined) {
          if (index === state.fromIndex) {
            cardState = interpolate(activeState(), previousState(1, transformWidth), eased);
            zIndex = 50 - Math.round(eased * 36);
          } else if (index === state.toIndex) {
            cardState = interpolate(incomingState(1, transformWidth), activeState(), eased);
            zIndex = 14 + Math.round(eased * 36);
            interactive = state.progress >= 0.84;
          } else if (index < state.fromIndex) {
            cardState = previousState(state.fromIndex - index, transformWidth);
            zIndex = 5 + index;
          } else {
            cardState = incomingState(index - state.toIndex + 1, transformWidth);
            zIndex = 3 + index;
          }
        } else {
          var activeIndex = state.activeIndex;
          if (index === activeIndex) {
            cardState = activeState();
            zIndex = 50;
            interactive = true;
          } else if (index < activeIndex) {
            cardState = previousState(activeIndex - index, transformWidth);
            zIndex = 5 + index;
          } else {
            cardState = incomingState(index - activeIndex, transformWidth);
            zIndex = 10 + index;
          }
        }

        slide.style.transform = "translate3d(" + cardState.x.toFixed(1) + "px, " +
          cardState.y.toFixed(1) + "px, " + cardState.z.toFixed(1) + "px) rotateY(" +
          cardState.rotation.toFixed(2) + "deg) scale(" + cardState.scale.toFixed(3) + ")";
        slide.style.opacity = cardState.opacity.toFixed(3);
        slide.style.zIndex = String(zIndex);
        slide.style.clipPath = "inset(" + cardState.inset.toFixed(2) + "% round 20px)";
        setSlideInteractive(slide, interactive);
      });

      setProgress(visibleIndex, journeyProgress);
    }

    function requestStoryUpdate() {
      if (!active || frame !== null) return;
      frame = window.requestAnimationFrame(updateStory);
    }

    function observeStaticSlides() {
      if (!("IntersectionObserver" in window)) {
        setProgress(0, 0.25);
        return;
      }
      staticObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var index = slides.indexOf(entry.target);
          if (index >= 0) setProgress(index, (index + 1) / slides.length);
        });
      }, { threshold: 0.55 });
      slides.forEach(function (slide) { staticObserver.observe(slide); });
    }

    function updateLayout() {
      if (!storyMedia.matches) {
        if (active) window.removeEventListener("scroll", requestStoryUpdate);
        active = false;
        if (frame !== null) window.cancelAnimationFrame(frame);
        frame = null;
        if (staticObserver) staticObserver.disconnect();
        staticObserver = null;
        runway.classList.remove("is-pinned");
        runway.style.removeProperty("height");
        resetSlides();
        slides.forEach(function (slide) { setSlideInteractive(slide, true); });
        observeStaticSlides();
        return;
      }

      if (staticObserver) staticObserver.disconnect();
      staticObserver = null;
      if (!active) {
        active = true;
        window.addEventListener("scroll", requestStoryUpdate, { passive: true });
      }
      runway.classList.add("is-pinned");
      var stageHeight = stage.getBoundingClientRect().height;
      runway.style.height = (stageHeight + timelineLength(stageHeight)) + "px";
      requestStoryUpdate();
    }

    function connect() {
      if (connected) return;
      connected = true;
      window.addEventListener("resize", updateLayout);
      if (storyMedia.addEventListener) storyMedia.addEventListener("change", updateLayout);
      else storyMedia.addListener(updateLayout);
      updateLayout();
    }

    function disconnect() {
      if (!connected) return;
      connected = false;
      window.removeEventListener("resize", updateLayout);
      if (storyMedia.removeEventListener) storyMedia.removeEventListener("change", updateLayout);
      else storyMedia.removeListener(updateLayout);
      if (active) window.removeEventListener("scroll", requestStoryUpdate);
      active = false;
      if (staticObserver) staticObserver.disconnect();
      staticObserver = null;
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      runway.classList.remove("is-pinned");
      runway.style.removeProperty("height");
      resetSlides();
    }

    window.addEventListener("pageshow", connect);
    window.addEventListener("pagehide", disconnect);
    connect();
  }

  var activeNavFramePending = false;
  function updateActiveNavOnScroll() {
    var headerHeight = document.querySelector(".site-header").offsetHeight;
    var activePage = pages[0];
    pages.forEach(function (page) {
      if (page.getBoundingClientRect().top <= headerHeight + 1) activePage = page;
    });
    updateActiveNav(activePage.id);
  }

  window.addEventListener("scroll", function () {
    if (activeNavFramePending) return;
    activeNavFramePending = true;
    window.requestAnimationFrame(function () {
      activeNavFramePending = false;
      updateActiveNavOnScroll();
    });
  }, { passive: true });

  /* ---------- Enquiry forms (no backend in a static site) ---------- */
  Array.prototype.slice.call(document.querySelectorAll("form[data-form]")).forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
    });
  });

  /* ---------- Init ---------- */
  setupCarousels();
  setupExperienceStack();
  setupWeddingStory();
  observeReveals();
  setupOccasionStory();
  activeSectionFromHash();
  updateActiveNavOnScroll();
  if (window.location.hash) {
    var hashTarget = document.getElementById(window.location.hash.slice(1));
    if (hashTarget) {
      var header = document.querySelector(".site-header");
      window.scrollTo(0, hashTarget.getBoundingClientRect().top + window.pageYOffset - header.offsetHeight);
    }
  }
})();
