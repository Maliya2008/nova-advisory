import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function initializeSite() {
  "use strict";
  var lenis = null;
  var gsapCtx = null;

  /* Momentum scrolling (Lenis) */
  lenis = new Lenis({
    lerp: 0.065,
    smoothWheel: true,
    syncTouch: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.4,
    autoRaf: true,
    respectReducedMotion: false,
  });
  lenis.on("scroll", ScrollTrigger.update);

  /* Header state */
  var header = document.getElementById("siteHeader");
  function syncHeader(scrollPos) {
    if (!header) return;
    header.classList.toggle("scrolled", scrollPos > 24);
  }
  function onScroll() {
    syncHeader(window.scrollY);
  }
  lenis.on("scroll", function (e) {
    syncHeader(e.scroll);
  });
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu & Services dropdown */
  var menuBtn = document.getElementById("menuBtn"),
    mobileMenu = document.getElementById("mobileMenu"),
    iconOpen = document.getElementById("menuIconOpen"),
    iconClose = document.getElementById("menuIconClose"),
    drop = document.getElementById("servicesDrop"),
    dropBtn = document.getElementById("dropBtn");

  function setMenu(open) {
    if (!mobileMenu || !menuBtn) return;
    mobileMenu.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute(
      "aria-label",
      open ? "Close navigation menu" : "Open navigation menu"
    );
    if (iconOpen) iconOpen.style.display = open ? "none" : "";
    if (iconClose) iconClose.style.display = open ? "" : "none";
    if (header) header.classList.toggle("scrolled", open || window.scrollY > 24);
  }

  function closeDrop() {
    if (!drop || !dropBtn) return;
    drop.classList.remove("open");
    dropBtn.setAttribute("aria-expanded", "false");
  }

  function onMenuBtnClick() {
    if (!mobileMenu) return;
    setMenu(!mobileMenu.classList.contains("open"));
  }
  function onMobileLinkClick() {
    setMenu(false);
  }
  function onKeyDown(e) {
    if (e.key === "Escape") {
      setMenu(false);
      closeDrop();
    }
  }
  function onDropBtnClick(e) {
    if (!drop || !dropBtn) return;
    if (e.target.closest("a")) return;
    var open = drop.classList.toggle("open");
    dropBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  function onDocClick(e) {
    if (drop && !drop.contains(e.target)) closeDrop();
  }

  if (menuBtn) menuBtn.addEventListener("click", onMenuBtnClick);
  var mobileLinks = mobileMenu ? mobileMenu.querySelectorAll("a") : [];
  mobileLinks.forEach(function (a) {
    a.addEventListener("click", onMobileLinkClick);
  });
  var dropLinks = drop ? drop.querySelectorAll(".drop-menu a") : [];
  dropLinks.forEach(function (a) {
    a.addEventListener("click", closeDrop);
  });
  document.addEventListener("keydown", onKeyDown);
  if (dropBtn) dropBtn.addEventListener("click", onDropBtnClick);
  document.addEventListener("click", onDocClick);

  /* Smooth momentum anchor navigation within current page */
  function onAnchorClick(e) {
    if (!lenis) return;
    var anchor = e.currentTarget;
    var href = anchor.getAttribute("href");
    if (!href || href === "#") return;
    if (href === "#top" || href === "#home") {
      var homeEl = document.querySelector(href);
      if (href === "#top" || homeEl) {
        e.preventDefault();
        lenis.scrollTo(0, { duration: 1.25 });
        return;
      }
    }
    var target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { duration: 1.25 });
  }
  var anchorLinks = document.querySelectorAll('a[href^="#"]');
  anchorLinks.forEach(function (link) {
    link.addEventListener("click", onAnchorClick);
  });

  /* GSAP animation system */
  function onLoadRefresh() {
    if (lenis) lenis.resize();
    ScrollTrigger.refresh();
  }

  gsapCtx = gsap.context(function () {
    if (document.querySelector("[data-hero]")) {
      gsap.from("[data-hero]", {
        y: 34,
        opacity: 0,
        duration: 0.95,
        stagger: 0.11,
        ease: "power3.out",
        delay: 0.08,
        clearProps: "transform,opacity",
      });
    }

    if (document.querySelector("#heroMedia img")) {
      gsap.from("#heroMedia img", {
        scale: 1.08,
        duration: 1.5,
        ease: "power2.out",
        clearProps: "transform",
      });
    }

    if (document.querySelector("#heroPanel")) {
      gsap.from("#heroPanel", {
        y: 26,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        delay: 0.65,
        onComplete: function () {
          gsap.to("#heroPanel", {
            y: -8,
            duration: 2.6,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
        },
      });
    }

    gsap.utils.toArray("[data-reveal]").forEach(function (el) {
      gsap.from(el, {
        y: 32,
        opacity: 0,
        duration: 0.85,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 92%",
          once: true,
        },
      });
    });

    if (
      document.querySelector("#timeline") &&
      document.querySelector("#timelineProgress")
    ) {
      gsap.to("#timelineProgress", {
        width: "96%",
        duration: 1.5,
        ease: "power2.inOut",
        scrollTrigger: {
          trigger: "#timeline",
          start: "top 82%",
          once: true,
        },
      });
    }
  });

  window.addEventListener("load", onLoadRefresh);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(onLoadRefresh);
  }
  ScrollTrigger.refresh();

  return function cleanup() {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("load", onLoadRefresh);
    if (menuBtn) menuBtn.removeEventListener("click", onMenuBtnClick);
    mobileLinks.forEach(function (a) {
      a.removeEventListener("click", onMobileLinkClick);
    });
    dropLinks.forEach(function (a) {
      a.removeEventListener("click", closeDrop);
    });
    document.removeEventListener("keydown", onKeyDown);
    if (dropBtn) dropBtn.removeEventListener("click", onDropBtnClick);
    document.removeEventListener("click", onDocClick);
    anchorLinks.forEach(function (link) {
      link.removeEventListener("click", onAnchorClick);
    });
    if (gsapCtx) gsapCtx.revert();
    if (lenis) lenis.destroy();
  };
}
