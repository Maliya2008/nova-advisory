import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Interactions adapted from the supplied HTML website.
export function initializeSite(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var lenis = null;
  var tickerCallback = null;
  var gsapCtx = null;

  /* Momentum scrolling (Lenis) */
  if(!reduced){
    lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5
    });
  }

  /* Header state */
  var header = document.getElementById("siteHeader");
  function onScroll(){ header.classList.toggle("scrolled", window.scrollY > 24); }
  if(lenis){
    lenis.on("scroll", function(e){
      header.classList.toggle("scrolled", e.scroll > 24);
    });
  }
  window.addEventListener("scroll", onScroll, {passive:true}); onScroll();

  /* Mobile menu */
  var menuBtn = document.getElementById("menuBtn"),
      mobileMenu = document.getElementById("mobileMenu"),
      iconOpen = document.getElementById("menuIconOpen"),
      iconClose = document.getElementById("menuIconClose");
  function setMenu(open){
    mobileMenu.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    iconOpen.style.display = open ? "none" : "";
    iconClose.style.display = open ? "" : "none";
    if(open) header.classList.add("scrolled");
  }
  function onMenuBtnClick(){ setMenu(!mobileMenu.classList.contains("open")); }
  function onMobileLinkClick(){ setMenu(false); }
  menuBtn.addEventListener("click", onMenuBtnClick);
  var mobileLinks = mobileMenu.querySelectorAll("a");
  mobileLinks.forEach(function(a){ a.addEventListener("click", onMobileLinkClick); });
  function onKeyDown(e){ if(e.key === "Escape"){ setMenu(false); closeDrop(); } }
  document.addEventListener("keydown", onKeyDown);

  /* Services dropdown (touch / click support; hover handled in CSS) */
  var drop = document.getElementById("servicesDrop"), dropBtn = document.getElementById("dropBtn");
  function closeDrop(){ drop.classList.remove("open"); dropBtn.setAttribute("aria-expanded","false"); }
  function onDropBtnClick(){
    var open = drop.classList.toggle("open");
    dropBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  function onDocClick(e){ if(!drop.contains(e.target)) closeDrop(); }
  dropBtn.addEventListener("click", onDropBtnClick);
  document.addEventListener("click", onDocClick);

  /* Interest preselection from service links */
  var interest = document.getElementById("fInterest");
  var interestLinks = document.querySelectorAll("[data-interest]");
  var interestHandlers = [];
  interestLinks.forEach(function(link){
    var handler = function(){
      var wanted = link.getAttribute("data-interest");
      for(var i=0;i<interest.options.length;i++){
        if(interest.options[i].text === wanted || interest.options[i].value === wanted){
          interest.selectedIndex = i; break;
        }
      }
      closeDrop();
    };
    interestHandlers.push({link: link, handler: handler});
    link.addEventListener("click", handler);
  });

  /* Scrollspy */
  var spyLinks = document.querySelectorAll("[data-spy]");
  var spyMap = {};
  spyLinks.forEach(function(l){ spyMap[l.getAttribute("data-spy")] = l; });
  var spy = null;
  if("IntersectionObserver" in window){
    spy = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting && spyMap[en.target.id]){
          spyLinks.forEach(function(l){ l.classList.remove("active"); });
          spyMap[en.target.id].classList.add("active");
        }
      });
    }, {rootMargin:"-38% 0px -55% 0px"});
    ["home","about","approach","faq","contact"].forEach(function(id){
      var el = document.getElementById(id); if(el) spy.observe(el);
    });
  }

  /* FAQ accordion */
  var faqHandlers = [];
  var faqTimer = null;
  document.querySelectorAll(".faq-item").forEach(function(item){
    var btn = item.querySelector(".faq-q"), panel = item.querySelector(".faq-a");
    var handler = function(){
      var isOpen = item.classList.contains("open");
      document.querySelectorAll(".faq-item.open").forEach(function(other){
        other.classList.remove("open");
        other.querySelector(".faq-q").setAttribute("aria-expanded","false");
        other.querySelector(".faq-a").style.maxHeight = "0px";
      });
      if(!isOpen){
        item.classList.add("open");
        btn.setAttribute("aria-expanded","true");
        panel.style.maxHeight = panel.scrollHeight + "px";
      }
      if(faqTimer) window.clearTimeout(faqTimer);
      faqTimer = window.setTimeout(function(){
        if(lenis) lenis.resize();
        ScrollTrigger.refresh();
      }, 460);
    };
    faqHandlers.push({btn: btn, handler: handler});
    btn.addEventListener("click", handler);
  });

  /* Contact form — preserved mailto submission path */
  var form = document.getElementById("contactForm"),
      nameEl = document.getElementById("fName"),
      emailEl = document.getElementById("fEmail"),
      msgEl = document.getElementById("fMessage"),
      submitBtn = document.getElementById("submitBtn"),
      feedback = document.getElementById("formFeedback"),
      submitHTML = submitBtn.innerHTML;
  function validate(el, fieldId, ok){
    document.getElementById(fieldId).classList.toggle("invalid", !ok);
    el.setAttribute("aria-invalid", ok ? "false" : "true");
    return ok;
  }
  function onFieldInput(){ this.closest(".field").classList.remove("invalid"); }
  [nameEl, emailEl, msgEl].forEach(function(el){
    el.addEventListener("input", onFieldInput);
  });
  function onFormSubmit(e){
    e.preventDefault();
    var name = nameEl.value.trim(), email = emailEl.value.trim(),
        message = msgEl.value.trim(), topic = interest.value;
    var okName = validate(nameEl, "field-name", name.length > 0);
    var okEmail = validate(emailEl, "field-email", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    var okMsg = validate(msgEl, "field-message", message.length > 0);
    if(!okName || !okEmail || !okMsg){
      feedback.className = "form-feedback show";
      feedback.textContent = "Please complete the highlighted fields, then send again.";
      (!okName ? nameEl : !okEmail ? emailEl : msgEl).focus();
      return;
    }
    submitBtn.disabled = true;
    submitBtn.textContent = "Opening your email app…";
    var subject = "Enquiry" + (topic ? " — " + topic : "") + " — " + name;
    var body = "Name: " + name + "\nEmail: " + email +
               (topic ? "\nInterested in: " + topic : "") +
               "\n\n" + message;
    var href = "mailto:hello@novaadvisory.lk?subject=" + encodeURIComponent(subject) +
               "&body=" + encodeURIComponent(body);
    feedback.className = "form-feedback show";
    feedback.textContent = "Your email app is opening with your message addressed to hello@novaadvisory.lk — just press send there to complete your enquiry. If nothing opens, email us directly at hello@novaadvisory.lk.";
    window.setTimeout(function(){ window.location.href = href; }, reduced ? 0 : 450);
    window.setTimeout(function(){
      submitBtn.disabled = false;
      submitBtn.innerHTML = submitHTML;
    }, 1800);
  }
  form.addEventListener("submit", onFormSubmit);

  /* Smooth momentum anchor navigation */
  function onAnchorClick(e){
    if(!lenis) return;
    var anchor = e.currentTarget;
    var href = anchor.getAttribute("href");
    if(!href || href === "#") return;
    var target = document.querySelector(href);
    if(!target) return;
    e.preventDefault();
    lenis.scrollTo(target, {
      offset: href === "#home" ? 0 : -104,
      duration: 1.25
    });
  }
  var anchorLinks = document.querySelectorAll('a[href^="#"]');
  anchorLinks.forEach(function(link){ link.addEventListener("click", onAnchorClick); });

  /* GSAP animation system */
  function onLoadRefresh(){
    if(lenis) lenis.resize();
    ScrollTrigger.refresh();
  }

  if(!reduced){
    if(lenis){
      lenis.on("scroll", ScrollTrigger.update);
      tickerCallback = function(time){ lenis.raf(time * 1000); };
      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);
    }

    gsapCtx = gsap.context(function(){
      gsap.from("[data-hero]", {y:34, opacity:0, duration:.95, stagger:.12, ease:"power3.out", delay:.1, clearProps:"transform,opacity"});
      gsap.from("#heroMedia img", {scale:1.08, duration:1.6, ease:"power2.out", clearProps:"transform"});
      gsap.from("#heroPanel", {y:26, opacity:0, duration:.9, ease:"power3.out", delay:.75});
      gsap.to("#heroPanel", {y:-8, duration:2.6, ease:"sine.inOut", yoyo:true, repeat:-1, delay:1.8});

      gsap.utils.toArray("[data-reveal]").forEach(function(el){
        gsap.from(el, {
          y:36,
          opacity:0,
          duration:.9,
          ease:"power3.out",
          clearProps:"transform,opacity",
          scrollTrigger:{
            trigger:el,
            start:"top 88%",
            once:true
          }
        });
      });

      gsap.to("#timelineProgress", {
        width:"96%",
        duration:1.6,
        ease:"power2.inOut",
        scrollTrigger:{
          trigger:"#timeline",
          start:"top 78%",
          once:true
        }
      });
    });

    window.addEventListener("load", onLoadRefresh);
    if(document.fonts && document.fonts.ready){
      document.fonts.ready.then(onLoadRefresh);
    }
    ScrollTrigger.refresh();
  } else {
    var prog = document.getElementById("timelineProgress");
    if(prog) prog.style.width = "96%";
  }

  return function cleanup(){
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("load", onLoadRefresh);
    menuBtn.removeEventListener("click", onMenuBtnClick);
    mobileLinks.forEach(function(a){ a.removeEventListener("click", onMobileLinkClick); });
    document.removeEventListener("keydown", onKeyDown);
    dropBtn.removeEventListener("click", onDropBtnClick);
    document.removeEventListener("click", onDocClick);
    interestHandlers.forEach(function(entry){ entry.link.removeEventListener("click", entry.handler); });
    if(spy) spy.disconnect();
    faqHandlers.forEach(function(entry){ entry.btn.removeEventListener("click", entry.handler); });
    if(faqTimer) window.clearTimeout(faqTimer);
    [nameEl, emailEl, msgEl].forEach(function(el){ el.removeEventListener("input", onFieldInput); });
    form.removeEventListener("submit", onFormSubmit);
    anchorLinks.forEach(function(link){ link.removeEventListener("click", onAnchorClick); });
    if(tickerCallback) gsap.ticker.remove(tickerCallback);
    if(gsapCtx) gsapCtx.revert();
    if(lenis) lenis.destroy();
  };
}
