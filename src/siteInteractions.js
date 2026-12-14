// Interactions adapted from the supplied HTML website.
export function initializeSite(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header state */
  var header = document.getElementById("siteHeader");
  function onScroll(){ header.classList.toggle("scrolled", window.scrollY > 24); }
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
  menuBtn.addEventListener("click", function(){ setMenu(!mobileMenu.classList.contains("open")); });
  mobileMenu.querySelectorAll("a").forEach(function(a){ a.addEventListener("click", function(){ setMenu(false); }); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape"){ setMenu(false); closeDrop(); } });

  /* Services dropdown (touch / click support; hover handled in CSS) */
  var drop = document.getElementById("servicesDrop"), dropBtn = document.getElementById("dropBtn");
  function closeDrop(){ drop.classList.remove("open"); dropBtn.setAttribute("aria-expanded","false"); }
  dropBtn.addEventListener("click", function(){
    var open = drop.classList.toggle("open");
    dropBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("click", function(e){ if(!drop.contains(e.target)) closeDrop(); });

  /* Interest preselection from service links */
  var interest = document.getElementById("fInterest");
  document.querySelectorAll("[data-interest]").forEach(function(link){
    link.addEventListener("click", function(){
      var wanted = link.getAttribute("data-interest");
      for(var i=0;i<interest.options.length;i++){
        if(interest.options[i].text === wanted || interest.options[i].value === wanted){
          interest.selectedIndex = i; break;
        }
      }
      closeDrop();
    });
  });

  /* Scrollspy */
  var spyLinks = document.querySelectorAll("[data-spy]");
  var spyMap = {};
  spyLinks.forEach(function(l){ spyMap[l.getAttribute("data-spy")] = l; });
  if("IntersectionObserver" in window){
    var spy = new IntersectionObserver(function(entries){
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
  document.querySelectorAll(".faq-item").forEach(function(item){
    var btn = item.querySelector(".faq-q"), panel = item.querySelector(".faq-a");
    btn.addEventListener("click", function(){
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
    });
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
  [nameEl, emailEl, msgEl].forEach(function(el){
    el.addEventListener("input", function(){ el.closest(".field").classList.remove("invalid"); });
  });
  form.addEventListener("submit", function(e){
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
  });

  /* GSAP animation system (progressive enhancement — content is visible without it) */
  if(window.gsap && !reduced){
    if(window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    gsap.from("[data-hero]", {y:34, opacity:0, duration:.95, stagger:.12, ease:"power3.out", delay:.1});
    gsap.from("#heroMedia img", {scale:1.08, duration:1.6, ease:"power2.out"});
    gsap.from("#heroPanel", {y:26, opacity:0, duration:.9, ease:"power3.out", delay:.75});
    gsap.to("#heroPanel", {y:-8, duration:2.6, ease:"sine.inOut", yoyo:true, repeat:-1, delay:1.8});
    if(window.ScrollTrigger){
      gsap.utils.toArray("[data-reveal]").forEach(function(el){
        gsap.from(el, {y:36, opacity:0, duration:.9, ease:"power3.out",
          scrollTrigger:{trigger:el, start:"top 88%", once:true}});
      });
      gsap.to("#timelineProgress", {width:"96%", duration:1.6, ease:"power2.inOut",
        scrollTrigger:{trigger:"#timeline", start:"top 78%", once:true}});
    }
  } else {
    var prog = document.getElementById("timelineProgress");
    if(prog) prog.style.width = "96%";
  }
}
