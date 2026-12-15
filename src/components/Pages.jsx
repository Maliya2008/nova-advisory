import React, { useEffect, useRef, useState } from "react";
import {
  APPROACH_STAGES,
  DEFAULT_SLOTS,
  FAQ_ITEMS,
  SERVICES_DATA,
  safeImageSrc,
} from "../siteData.js";
import { RouteLink } from "./SiteLayout.jsx";

function ServiceIcon({ slug }) {
  if (slug === "business-consultancy") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 3v16a2 2 0 0 0 2 2h16" />
        <path d="M7 14v3M12 10v7M17 6v11" />
        <path d="m7 9 5-4 5 3 4-5" />
      </svg>
    );
  }
  if (slug === "training-development") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  );
}

function StageIcon({ step }) {
  if (step === "1") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3" />
      </svg>
    );
  }
  if (step === "2") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M15 14c.2-1 .7-1.7 1.5-2.5A5.5 5.5 0 1 0 7.5 11.5c.8.8 1.3 1.5 1.5 2.5" />
        <path d="M9 18h6M10 22h4" />
      </svg>
    );
  }
  if (step === "3") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 3v16a2 2 0 0 0 2 2h16" />
      <path d="m7 14 4-4 4 3 5-6" />
      <path d="M16 7h4v4" />
    </svg>
  );
}

function FaqRow({ item, isOpen, onToggle }) {
  const panelRef = useRef(null);
  return (
    <div className={`faq-item${isOpen ? " open" : ""}`}>
      <button
        type="button"
        className="faq-q"
        aria-expanded={isOpen ? "true" : "false"}
        onClick={onToggle}
      >
        <span>{item.question}</span>
        <span className="icon" aria-hidden="true">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </span>
      </button>
      <div
        className="faq-a"
        ref={panelRef}
        style={{
          maxHeight: isOpen && panelRef.current ? `${panelRef.current.scrollHeight}px` : "0px",
        }}
      >
        <p>{item.answer}</p>
      </div>
    </div>
  );
}

function FaqAccordionList({ items }) {
  const [openIndex, setOpenIndex] = useState(0);

  useEffect(() => {
    setOpenIndex(-1);
  }, [items.length]);

  return (
    <div>
      {items.map((item, idx) => (
        <FaqRow
          key={item.question}
          item={item}
          isOpen={openIndex === idx}
          onToggle={() => setOpenIndex((prev) => (prev === idx ? -1 : idx))}
        />
      ))}
    </div>
  );
}

function ContactSection({ initialInterest = "" }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [interest, setInterest] = useState(initialInterest);
  const [message, setMessage] = useState("");
  const [invalidFields, setInvalidFields] = useState({
    name: false,
    email: false,
    message: false,
  });
  const [feedback, setFeedback] = useState("");
  const [feedbackKind, setFeedbackKind] = useState("ok");
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const msgRef = useRef(null);

  useEffect(() => {
    if (initialInterest) {
      setInterest(initialInterest);
    }
  }, [initialInterest]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();
    const okName = trimmedName.length > 0 && trimmedName.length <= 120;
    const okEmail =
      trimmedEmail.length > 0 &&
      trimmedEmail.length <= 180 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    const okMsg = trimmedMessage.length > 0 && trimmedMessage.length <= 4000;

    setInvalidFields({
      name: !okName,
      email: !okEmail,
      message: !okMsg,
    });

    if (!okName || !okEmail || !okMsg) {
      setFeedbackKind("err");
      setFeedback("Please complete the highlighted fields, then send again.");
      if (!okName) nameRef.current?.focus();
      else if (!okEmail) emailRef.current?.focus();
      else msgRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setFeedback("");
    setFeedbackKind("ok");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          interest,
          message: trimmedMessage,
          sourcePage: window.location.pathname || "/",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedbackKind("err");
        setFeedback(
          data.error ||
            "Unable to send your enquiry right now. Please try again."
        );
        return;
      }

      setName("");
      setEmail("");
      setInterest(initialInterest || "");
      setMessage("");
      setFeedbackKind("ok");
      setFeedback(
        "Thank you — your enquiry has been delivered to our team. We’ll be in touch shortly."
      );
    } catch {
      setFeedbackKind("err");
      setFeedback(
        "Network error while sending your enquiry. Please try again or email hello@novaadvisory.lk."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="section contact" id="contact">
      <div className="wrap contact-grid">
        <div data-reveal="">
          <p className="eyebrow light">Let’s Work Together</p>
          <h2>
            Ready to take the <span className="hl-lime">next step?</span>
          </h2>
          <p className="sub">
            Get in touch with our team for a consultation. Tell us what you’re
            working toward — we’d love to hear from you.
          </p>
          <div className="contact-meta">
            <div>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-10 6L2 7" />
              </svg>
              <span>
                {"Email us at "}
                <a href="mailto:hello@novaadvisory.lk">hello@novaadvisory.lk</a>
              </span>
            </div>
            <div>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>
                71/1 Isipathanarama Road,
                <br />
                Wattegedara, Maharagama, Sri Lanka
              </span>
            </div>
          </div>
        </div>

        <div className="form-card" data-reveal="">
          <form
            id="contactForm"
            noValidate={true}
            onSubmit={handleSubmit}
          >
            <div className="form-row">
              <div
                className={`field${invalidFields.name ? " invalid" : ""}`}
                id="field-name"
              >
                <label htmlFor="fName">Your Name</label>
                <input
                  ref={nameRef}
                  id="fName"
                  name="name"
                  type="text"
                  placeholder="Your name"
                  autoComplete="name"
                  maxLength={120}
                  required={true}
                  aria-invalid={invalidFields.name ? "true" : "false"}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setInvalidFields((prev) => ({ ...prev, name: false }));
                  }}
                />
                <span className="error" role="alert">
                  Please enter your name.
                </span>
              </div>

              <div
                className={`field${invalidFields.email ? " invalid" : ""}`}
                id="field-email"
              >
                <label htmlFor="fEmail">Your Email</label>
                <input
                  ref={emailRef}
                  id="fEmail"
                  name="email"
                  type="email"
                  placeholder="Email address"
                  autoComplete="email"
                  maxLength={180}
                  required={true}
                  aria-invalid={invalidFields.email ? "true" : "false"}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setInvalidFields((prev) => ({ ...prev, email: false }));
                  }}
                />
                <span className="error" role="alert">
                  Please enter a valid email address.
                </span>
              </div>
            </div>

            <div className="field">
              <label htmlFor="fInterest">I’m interested in</label>
              <select
                id="fInterest"
                name="interest"
                aria-label="What can we help with?"
                value={interest}
                onChange={(e) => setInterest(e.target.value)}
              >
                <option value="">I’m interested in…</option>
                <option value="Business consultancy">Business consultancy</option>
                <option value="Training & development">
                  Training & development
                </option>
                <option value="Sustainability & ESG">Sustainability & ESG</option>
              </select>
            </div>

            <div
              className={`field${invalidFields.message ? " invalid" : ""}`}
              id="field-message"
            >
              <label htmlFor="fMessage">Your Message</label>
              <textarea
                ref={msgRef}
                id="fMessage"
                name="message"
                placeholder="Tell us what you're working toward…"
                maxLength={4000}
                required={true}
                aria-invalid={invalidFields.message ? "true" : "false"}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setInvalidFields((prev) => ({ ...prev, message: false }));
                }}
              />
              <span className="error" role="alert">
                Please add a short message so we know how to help.
              </span>
            </div>

            <button
              className="btn lime submit"
              type="submit"
              id="submitBtn"
              disabled={submitting}
            >
              {submitting ? (
                "Sending enquiry…"
              ) : (
                <>
                  {"Send Message "}
                  <span className="arr" aria-hidden="true">
                    →
                  </span>
                </>
              )}
            </button>

            <p
              className={`form-feedback${feedback ? " show" : ""}${feedbackKind === "err" ? " err" : ""}`}
              id="formFeedback"
              aria-live="polite"
            >
              {feedback}
            </p>

            <p className="form-note">
              {"Or email us directly at "}
              <a href="mailto:hello@novaadvisory.lk">hello@novaadvisory.lk</a>
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}

function PhilosophyBanner({ siteSlots }) {
  return (
    <section className="section">
      <div className="wrap">
        <div className="philosophy-banner" data-reveal="">
          <div className="leaf">
            <img
              src={safeImageSrc(
                siteSlots.philosophy.url,
                DEFAULT_SLOTS.philosophy.url
              )}
              alt={siteSlots.philosophy.alt || DEFAULT_SLOTS.philosophy.alt}
              style={{
                objectPosition: siteSlots.philosophy.objectPosition || "center",
              }}
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="philosophy-copy">
            <p className="eyebrow">Our Philosophy</p>
            <h2>People. Progress. A Better Sri Lanka.</h2>
            <p>
              We believe in the power of people and purpose to build a more
              prosperous, inclusive and sustainable Sri Lanka.
            </p>
            <blockquote>
              “The best strategy is one your people can believe in, own and
              bring to life.”
              <cite>
                A people-first philosophy — at Nova Advisory Partners
              </cite>
            </blockquote>
          </div>
        </div>
      </div>
    </section>
  );
}

function SustainabilityBanner({ siteSlots, onNavigate }) {
  return (
    <section className="sustain">
      <div className="wrap">
        <div className="sustain-banner" data-reveal="">
          <img
            src={safeImageSrc(
              siteSlots.sustainability.url,
              DEFAULT_SLOTS.sustainability.url
            )}
            alt={
              siteSlots.sustainability.alt ||
              DEFAULT_SLOTS.sustainability.alt
            }
            style={{
              objectPosition:
                siteSlots.sustainability.objectPosition || "center 62%",
            }}
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          <div className="sustain-copy">
            <p className="eyebrow light">Our Commitment</p>
            <h2>Building a sustainable and inclusive future.</h2>
            <p>
              We help organisations embrace responsible growth — for people,
              communities and our island.
            </p>
            <p>
              Make ESG more than a checkbox. Build a shared understanding of
              environmental, social and governance priorities, and connect
              sustainability principles to everyday decisions and long-term
              business value.
            </p>
            <RouteLink
              className="btn"
              href="/services/sustainability-esg"
              onNavigate={onNavigate}
            >
              {"Our ESG Focus "}
              <span className="arr" aria-hidden="true">
                →
              </span>
            </RouteLink>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomePage({ siteSlots, onNavigate }) {
  return (
    <>
      <section className="hero" id="home">
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="eyebrow" data-hero="">
              A better way forward
            </p>
            <h1 data-hero="">
              Clarity for
              <br />
              {"what’s "}
              <span className="hl">next.</span>
            </h1>
            <p className="lede" data-hero="">
              We help ambitious organizations build the capability, confidence
              and sustainable thinking to make meaningful progress.
            </p>
            <div className="hero-actions" data-hero="">
              <RouteLink
                className="btn"
                href="/services"
                onNavigate={onNavigate}
              >
                {"Explore Our Services "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
              <RouteLink
                className="approach-link"
                href="/approach"
                onNavigate={onNavigate}
              >
                <span className="play">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M7 4.5v15l13-7.5-13-7.5Z" />
                  </svg>
                </span>
                Our Approach
              </RouteLink>
            </div>
            <p className="hero-tags" data-hero="">
              <b>Advise</b>
              {" · "}
              <b>Develop</b>
              {" · "}
              <b>Empower</b>
            </p>
          </div>

          <div className="hero-media" id="heroMedia">
            <img
              src={safeImageSrc(siteSlots.hero.url, DEFAULT_SLOTS.hero.url)}
              alt={siteSlots.hero.alt || DEFAULT_SLOTS.hero.alt}
              style={{
                objectPosition: siteSlots.hero.objectPosition || "center",
              }}
              fetchpriority="high"
              referrerPolicy="no-referrer"
            />
            <div className="hero-panel" id="heroPanel">
              <strong>People first.</strong>
              <span>Practical expertise. Progress that lasts.</span>
            </div>
          </div>
        </div>
      </section>

      <div className="trust">
        <div className="wrap trust-grid">
          <div className="trust-item" data-reveal="">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m11 17 2 2a1 1 0 1 0 3-3" />
              <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a3 3 0 0 1 4.24 0L20 8" />
              <path d="m21 3 1 11h-2" />
              <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
              <path d="M3 4h8" />
            </svg>
            <p>
              Trusted by
              <br />
              leading organisations
            </p>
          </div>
          <div className="trust-item" data-reveal="">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <p>
              Empowering people
              <br />
              across industries
            </p>
          </div>
          <div className="trust-item" data-reveal="">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
            </svg>
            <p>
              Committed to a
              <br />
              sustainable future
            </p>
          </div>
          <div className="trust-item" data-reveal="">
            <span className="big">20+</span>
            <p>
              Years of collective
              <br />
              expertise
            </p>
          </div>
        </div>
      </div>

      <section className="section" id="services">
        <div className="wrap services-grid">
          <div className="services-intro sec-head" data-reveal="">
            <p className="eyebrow">Our Services</p>
            <h2>
              Solutions for a stronger <span className="hl">tomorrow.</span>
            </h2>
            <p className="intro">
              Strategic advisory and development programmes to help your
              business and people thrive.
            </p>
            <RouteLink
              className="btn ghost"
              href="/services"
              onNavigate={onNavigate}
            >
              {"Discover More "}
              <span className="arr" aria-hidden="true">
                →
              </span>
            </RouteLink>
          </div>

          {SERVICES_DATA.map((service) => (
            <article className="service" key={service.slug} data-reveal="">
              <span className="num">{service.number}</span>
              <ServiceIcon slug={service.slug} />
              <h3>{service.title}</h3>
              <p className="short">{service.short}</p>
              <p className="detail">{service.detail}</p>
              <RouteLink
                className="learn"
                href={service.path}
                onNavigate={onNavigate}
              >
                {"Learn more "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
            </article>
          ))}
        </div>
      </section>

      <SustainabilityBanner siteSlots={siteSlots} onNavigate={onNavigate} />

      <section className="section" id="about" style={{ paddingTop: "0" }}>
        <div className="wrap about-grid">
          <div className="about-media" data-reveal="">
            <img
              src={safeImageSrc(siteSlots.about.url, DEFAULT_SLOTS.about.url)}
              alt={siteSlots.about.alt || DEFAULT_SLOTS.about.alt}
              style={{
                objectPosition: siteSlots.about.objectPosition || "center",
              }}
              loading="lazy"
              referrerPolicy="no-referrer"
            />
            <p className="about-quote">
              “Progress happens when people have the right support.”
            </p>
          </div>
          <div className="about-copy" data-reveal="">
            <p className="eyebrow">About Nova</p>
            <h2>
              Expertise with a <span className="hl">human</span> perspective.
            </h2>
            <p>
              We combine deep industry knowledge with a people-first approach,
              helping leaders and teams thrive in a changing world.
            </p>
            <p>
              Nova Advisory Partners is a people-centered consultancy helping
              organizations navigate change and grow with purpose. Based in
              Maharagama, Sri Lanka, we partner with teams to build stronger
              businesses and a more sustainable future.
            </p>
            <div className="values">
              <div className="value">
                <span className="check">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <div>
                  <b>Practical by design</b>
                  <span>Useful ideas that work in the real world.</span>
                </div>
              </div>
              <div className="value">
                <span className="check">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <div>
                  <b>Built around you</b>
                  <span>Support shaped to your goals and context.</span>
                </div>
              </div>
              <div className="value">
                <span className="check">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <div>
                  <b>People-powered</b>
                  <span>Lasting change starts with your people.</span>
                </div>
              </div>
              <div className="value">
                <span className="check">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
                <div>
                  <b>Future-minded</b>
                  <span>Growth with responsibility at its heart.</span>
                </div>
              </div>
            </div>
            <RouteLink className="btn" href="/about" onNavigate={onNavigate}>
              {"Our Story "}
              <span className="arr" aria-hidden="true">
                →
              </span>
            </RouteLink>
          </div>
        </div>
      </section>

      <section className="section process" id="approach">
        <div className="wrap">
          <div className="process-head sec-head" data-reveal="">
            <div>
              <p className="eyebrow">Our Process</p>
              <h2>
                From insight
                <br />
                {"to "}
                <span className="hl">impact.</span>
              </h2>
            </div>
            <p className="intro">
              A thoughtful, collaborative process makes the work clearer — and
              the results more meaningful.
            </p>
          </div>
          <div className="timeline" id="timeline">
            <span
              className="progress"
              id="timelineProgress"
              aria-hidden="true"
            />
            {APPROACH_STAGES.map((stage) => (
              <div className="step" key={stage.step} data-reveal="">
                <span className="marker">{stage.step}</span>
                <StageIcon step={stage.step} />
                <h3>{stage.title}</h3>
                <p>{stage.summary}</p>
              </div>
            ))}
          </div>
          <div style={{ marginTop: "42px" }} data-reveal="">
            <RouteLink
              className="learn"
              href="/approach"
              onNavigate={onNavigate}
            >
              {"Explore our full methodology "}
              <span className="arr" aria-hidden="true">
                →
              </span>
            </RouteLink>
          </div>
        </div>
      </section>

      <PhilosophyBanner siteSlots={siteSlots} />

      <section className="section" id="faq" style={{ paddingTop: "0" }}>
        <div className="wrap faq-grid">
          <div className="faq-left sec-head" data-reveal="">
            <p className="eyebrow">FAQ</p>
            <h2>
              Find answers to common <span className="hl">questions.</span>
            </h2>
            <p className="intro">
              Get quick answers about our services, process and more.
            </p>
            <div className="page-cta-row">
              <RouteLink
                className="btn ghost"
                href="/faq"
                onNavigate={onNavigate}
              >
                {"View All FAQs "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
              <RouteLink
                className="learn"
                href="/contact"
                onNavigate={onNavigate}
              >
                {"Contact Us "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
            </div>
          </div>

          <div data-reveal="">
            <FaqAccordionList items={FAQ_ITEMS.slice(0, 4)} />
          </div>
        </div>
      </section>

      <ContactSection />
    </>
  );
}

export function AboutPage({ siteSlots, onNavigate }) {
  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-grid">
          <div className="page-hero-copy">
            <p className="eyebrow" data-hero="">
              About Nova
            </p>
            <h1 data-hero="">
              Expertise with a <span className="hl">human</span> perspective.
            </h1>
            <p className="lede" data-hero="">
              Nova Advisory Partners is a people-centered consultancy based in
              Maharagama, Sri Lanka — combining deep industry experience with
              practical tools that help teams navigate change and grow with
              purpose.
            </p>
            <div className="hero-actions" data-hero="">
              <RouteLink
                className="btn"
                href="/contact"
                onNavigate={onNavigate}
              >
                {"Start a Conversation "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
              <RouteLink
                className="learn"
                href="/services"
                onNavigate={onNavigate}
              >
                {"Explore Services "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
            </div>
          </div>
          <div className="page-hero-media" data-hero="">
            <img
              src={safeImageSrc(siteSlots.about.url, DEFAULT_SLOTS.about.url)}
              alt={siteSlots.about.alt || DEFAULT_SLOTS.about.alt}
              style={{
                objectPosition: siteSlots.about.objectPosition || "center",
              }}
              fetchpriority="high"
              referrerPolicy="no-referrer"
            />
            <p className="about-quote">
              “Progress happens when people have the right support.”
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap story-grid">
          <div className="sec-head" data-reveal="">
            <p className="eyebrow">Who We Are</p>
            <h2>
              Built for Sri Lankan organisations ready for{" "}
              <span className="hl">clarity.</span>
            </h2>
          </div>
          <div className="story-copy" data-reveal="">
            <p>
              Too many advisory engagements end with lengthy slide decks that
              sit on a shelf once the consultants leave. We founded Nova
              Advisory Partners to work differently: alongside your leaders and
              teams, translating complex business and sustainability challenges
              into clear plans your people can genuinely own.
            </p>
            <p>
              With over 20 years of collective expertise across strategy,
              organisational development, and ESG literacy, we bridge boardroom
              direction with day-to-day capability — helping enterprises across
              Sri Lanka build resilient operations and healthier workplace
              cultures.
            </p>
          </div>
        </div>
      </section>

      <section className="section values-band">
        <div className="wrap">
          <div className="sec-head" data-reveal="">
            <p className="eyebrow">What Guides Us</p>
            <h2>
              Four commitments behind every <span className="hl">engagement.</span>
            </h2>
          </div>
          <div className="values-cards-grid">
            <article className="editorial-card" data-reveal="">
              <span className="num">01</span>
              <h3>Practical by design</h3>
              <p>
                Useful ideas that work in the real world — grounded in your
                market realities, operational constraints, and available talent.
              </p>
            </article>
            <article className="editorial-card" data-reveal="">
              <span className="num">02</span>
              <h3>Built around you</h3>
              <p>
                Every strategy roadmap and workshop series is shaped specifically
                around your business goals, pace, and organisational context.
              </p>
            </article>
            <article className="editorial-card" data-reveal="">
              <span className="num">03</span>
              <h3>People-powered</h3>
              <p>
                Lasting change starts with your people. We invest in alignment,
                leadership confidence, and practical habits across teams.
              </p>
            </article>
            <article className="editorial-card" data-reveal="">
              <span className="num">04</span>
              <h3>Future-minded</h3>
              <p>
                Growth with responsibility at its heart — connecting commercial
                performance to long-term environmental and social stewardship.
              </p>
            </article>
          </div>
        </div>
      </section>

      <PhilosophyBanner siteSlots={siteSlots} />

      <section className="section" style={{ paddingTop: "0" }}>
        <div className="wrap next-band" data-reveal="">
          <div>
            <p className="eyebrow">Next Step</p>
            <h2>See how we turn insight into lasting impact.</h2>
          </div>
          <div className="page-cta-row">
            <RouteLink
              className="btn"
              href="/approach"
              onNavigate={onNavigate}
            >
              {"Our Approach "}
              <span className="arr" aria-hidden="true">
                →
              </span>
            </RouteLink>
            <RouteLink
              className="btn ghost"
              href="/contact"
              onNavigate={onNavigate}
            >
              {"Let’s Talk "}
              <span className="arr" aria-hidden="true">
                →
              </span>
            </RouteLink>
          </div>
        </div>
      </section>
    </>
  );
}

export function ServicesOverviewPage({ siteSlots, onNavigate }) {
  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-single">
          <p className="eyebrow" data-hero="">
            Our Services
          </p>
          <h1 data-hero="">
            Solutions for a stronger <span className="hl">tomorrow.</span>
          </h1>
          <p className="lede" data-hero="">
            Three interconnected advisory and capability-building practices
            designed to align your strategy, equip your leaders, and embed
            responsible, future-ready operations.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: "0" }}>
        <div className="wrap practice-stack">
          {SERVICES_DATA.map((service) => (
            <article
              className="practice-row"
              key={service.slug}
              data-reveal=""
            >
              <div className="practice-row-main">
                <div className="practice-kicker">
                  <span className="num">{service.number}</span>
                  <span aria-hidden="true">·</span>
                  <span>Practice Area</span>
                </div>
                <div className="practice-title-row">
                  <ServiceIcon slug={service.slug} />
                  <h2>{service.title}</h2>
                </div>
                <p className="practice-short">{service.short}</p>
                <p className="practice-lead">{service.heroLead}</p>
                <div className="page-cta-row" style={{ marginTop: "28px" }}>
                  <RouteLink
                    className="btn"
                    href={service.path}
                    onNavigate={onNavigate}
                  >
                    {"Explore Practice "}
                    <span className="arr" aria-hidden="true">
                      →
                    </span>
                  </RouteLink>
                  <RouteLink
                    className="learn"
                    href={`/contact?interest=${encodeURIComponent(
                      service.interestValue
                    )}`}
                    onNavigate={onNavigate}
                    style={{ paddingTop: "0" }}
                  >
                    {"Request Consultation "}
                    <span className="arr" aria-hidden="true">
                      →
                    </span>
                  </RouteLink>
                </div>
              </div>

              <div className="practice-row-side">
                <h3>Key Deliverables</h3>
                <ul>
                  {service.deliverables.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <SustainabilityBanner siteSlots={siteSlots} onNavigate={onNavigate} />

      <ContactSection />
    </>
  );
}

export function ServiceDetailPage({ slug, siteSlots, onNavigate }) {
  const service =
    SERVICES_DATA.find((item) => item.slug === slug) || SERVICES_DATA[0];
  const slot = siteSlots[service.slotId] || DEFAULT_SLOTS[service.slotId];
  const siblings = SERVICES_DATA.filter((item) => item.slug !== service.slug);

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-grid">
          <div className="page-hero-copy">
            <nav className="breadcrumb" aria-label="Breadcrumb" data-hero="">
              <RouteLink href="/services" onNavigate={onNavigate}>
                Services
              </RouteLink>
              <span aria-hidden="true">/</span>
              <span>{service.title}</span>
            </nav>
            <p className="eyebrow" data-hero="">
              {`${service.number}. Practice Area`}
            </p>
            <h1 data-hero="">{service.title}</h1>
            <p className="lede" data-hero="">
              {service.heroLead}
            </p>
            <div className="hero-actions" data-hero="">
              <RouteLink
                className="btn"
                href={`/contact?interest=${encodeURIComponent(
                  service.interestValue
                )}`}
                onNavigate={onNavigate}
              >
                {`Enquire About ${service.title} `}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
              <RouteLink
                className="learn"
                href="/approach"
                onNavigate={onNavigate}
                style={{ paddingTop: "0" }}
              >
                {"See Our Approach "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
            </div>
          </div>

          <div className="page-hero-media" data-hero="">
            <img
              src={safeImageSrc(slot.url, DEFAULT_SLOTS[service.slotId].url)}
              alt={slot.alt || DEFAULT_SLOTS[service.slotId].alt}
              style={{
                objectPosition:
                  slot.objectPosition ||
                  DEFAULT_SLOTS[service.slotId].objectPosition ||
                  "center",
              }}
              fetchpriority="high"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head" data-reveal="">
            <p className="eyebrow">How We Help</p>
            <h2>
              Focused capabilities built for{" "}
              <span className="hl">measurable progress.</span>
            </h2>
          </div>

          <div className="values-cards-grid">
            {service.focusAreas.map((area, index) => (
              <article className="editorial-card" key={area.title} data-reveal="">
                <span className="num">{`0${index + 1}`}</span>
                <h3>{area.title}</h3>
                <p>{area.summary}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section values-band">
        <div className="wrap practice-detail-split">
          <div className="detail-panel" data-reveal="">
            <p className="eyebrow">Who It’s Built For</p>
            <h2>Ideal Fit & Organisational Context</h2>
            <ul className="detail-list">
              {service.whoFor.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>

          <div className="detail-panel" data-reveal="">
            <p className="eyebrow">Deliverables</p>
            <h2>What You Walk Away With</h2>
            <ul className="detail-list">
              {service.deliverables.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-head" data-reveal="">
            <p className="eyebrow">Continue Exploring</p>
            <h2>Other Practice Areas</h2>
          </div>
          <div className="sibling-grid">
            {siblings.map((item) => (
              <article className="editorial-card" key={item.slug} data-reveal="">
                <span className="num">{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
                <div style={{ marginTop: "20px" }}>
                  <RouteLink
                    className="learn"
                    href={item.path}
                    onNavigate={onNavigate}
                    style={{ paddingTop: "0" }}
                  >
                    {"View Practice "}
                    <span className="arr" aria-hidden="true">
                      →
                    </span>
                  </RouteLink>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <ContactSection initialInterest={service.interestValue} />
    </>
  );
}

export function ApproachPage({ siteSlots, onNavigate }) {
  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-single">
          <p className="eyebrow" data-hero="">
            Our Process
          </p>
          <h1 data-hero="">
            From insight to <span className="hl">impact.</span>
          </h1>
          <p className="lede" data-hero="">
            A thoughtful, collaborative process makes the work clearer — and the
            results more meaningful. Here is how we move from listening to
            lasting capability inside your organisation.
          </p>
        </div>
      </section>

      <section className="section process" id="approach">
        <div className="wrap">
          <div className="timeline" id="timeline" style={{ marginTop: "0" }}>
            <span
              className="progress"
              id="timelineProgress"
              aria-hidden="true"
            />
            {APPROACH_STAGES.map((stage) => (
              <div className="step" key={stage.step} data-reveal="">
                <span className="marker">{stage.step}</span>
                <StageIcon step={stage.step} />
                <h3>{stage.title}</h3>
                <p>{stage.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap stage-stack">
          {APPROACH_STAGES.map((stage) => (
            <article className="practice-row" key={stage.step} data-reveal="">
              <div className="practice-row-main">
                <div className="practice-kicker">
                  <span className="num">{`0${stage.step}`}</span>
                  <span aria-hidden="true">·</span>
                  <span>Stage</span>
                </div>
                <h2>{stage.title}</h2>
                <p className="practice-short">{stage.summary}</p>
                <p className="practice-lead">{stage.description}</p>
              </div>
              <div className="practice-row-side">
                <h3>What Happens Here</h3>
                <ul>
                  {stage.activities.map((act) => (
                    <li key={act}>{act}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <PhilosophyBanner siteSlots={siteSlots} />

      <section className="section" style={{ paddingTop: "0" }}>
        <div className="wrap next-band" data-reveal="">
          <div>
            <p className="eyebrow">Ready When You Are</p>
            <h2>Have questions about timelines, scope, or team workshops?</h2>
          </div>
          <div className="page-cta-row">
            <RouteLink
              className="btn"
              href="/contact"
              onNavigate={onNavigate}
            >
              {"Book a Discovery Call "}
              <span className="arr" aria-hidden="true">
                →
              </span>
            </RouteLink>
            <RouteLink
              className="btn ghost"
              href="/faq"
              onNavigate={onNavigate}
            >
              {"Read FAQ "}
              <span className="arr" aria-hidden="true">
                →
              </span>
            </RouteLink>
          </div>
        </div>
      </section>
    </>
  );
}

export function FaqPage({ onNavigate }) {
  const categories = [
    "All",
    "Working Together",
    "Services & Training",
    "Sustainability & ESG",
    "Getting Started",
  ];
  const [selectedCategory, setSelectedCategory] = useState("All");

  const visibleItems =
    selectedCategory === "All"
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((item) => item.category === selectedCategory);

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-single">
          <p className="eyebrow" data-hero="">
            FAQ
          </p>
          <h1 data-hero="">
            Find answers to common <span className="hl">questions.</span>
          </h1>
          <p className="lede" data-hero="">
            Clear answers on how we structure advisory engagements, tailor
            workshops to your team, and approach ESG literacy.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: "0" }}>
        <div className="wrap faq-page-wrap">
          <div
            className="faq-filters"
            role="tablist"
            aria-label="Filter questions by topic"
            data-reveal=""
          >
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat ? "true" : "false"}
                className={`faq-filter-btn${
                  selectedCategory === cat ? " active" : ""
                }`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div data-reveal="">
            <FaqAccordionList items={visibleItems} />
          </div>

          <div className="next-band" style={{ marginTop: "64px" }} data-reveal="">
            <div>
              <p className="eyebrow">Still Have a Question?</p>
              <h2>Tell us what you are working toward.</h2>
            </div>
            <div className="page-cta-row">
              <RouteLink
                className="btn"
                href="/contact"
                onNavigate={onNavigate}
              >
                {"Contact Us "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
              <RouteLink
                className="btn ghost"
                href="/services"
                onNavigate={onNavigate}
              >
                {"Explore Services "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </RouteLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function ContactPage({ initialInterest = "", onNavigate }) {
  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-single">
          <p className="eyebrow" data-hero="">
            Contact Us
          </p>
          <h1 data-hero="">
            Start a <span className="hl">meaningful</span> conversation.
          </h1>
          <p className="lede" data-hero="">
            Whether you are planning strategic priorities, building leadership
            capability, or starting your ESG journey, share a brief note below
            and we will arrange an introductory discussion.
          </p>
        </div>
      </section>

      <ContactSection initialInterest={initialInterest} />

      <section className="section">
        <div className="wrap">
          <div className="sec-head" data-reveal="">
            <p className="eyebrow">What To Expect</p>
            <h2>
              What happens after you{" "}
              <span className="hl">reach out.</span>
            </h2>
          </div>

          <div className="values-cards-grid values-cards-3">
            <article className="editorial-card" data-reveal="">
              <span className="num">01</span>
              <h3>Thoughtful Review</h3>
              <p>
                Our advisory team reviews your note personally to understand
                your sector, priorities, and timeline before responding.
              </p>
            </article>
            <article className="editorial-card" data-reveal="">
              <span className="num">02</span>
              <h3>Discovery Conversation</h3>
              <p>
                We schedule a focused conversation — in Maharagama, at your
                office, or online — to explore challenges and goals openly.
              </p>
            </article>
            <article className="editorial-card" data-reveal="">
              <span className="num">03</span>
              <h3>Tailored Next Steps</h3>
              <p>
                You receive a clear, practical outline of scope, approach, and
                recommended ways to work together with zero pressure.
              </p>
            </article>
          </div>

          <div style={{ marginTop: "32px" }} data-reveal="">
            <RouteLink className="learn" href="/faq" onNavigate={onNavigate}>
              {"Have questions first? Read our FAQ "}
              <span className="arr" aria-hidden="true">
                →
              </span>
            </RouteLink>
          </div>
        </div>
      </section>
    </>
  );
}
