import React from "react";

export function RouteLink({ href, onNavigate, className, children, ...rest }) {
  function handleClick(e) {
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    if (href && href.startsWith("/")) {
      e.preventDefault();
      onNavigate(href);
    }
  }

  return (
    <a href={href} onClick={handleClick} className={className} {...rest}>
      {children}
    </a>
  );
}

export function SiteLayout({ currentPath, onNavigate, children }) {
  const isServicesActive =
    currentPath === "/services" || currentPath.startsWith("/services/");
  const isHome =
    currentPath !== "/about" &&
    currentPath !== "/services" &&
    !currentPath.startsWith("/services/") &&
    currentPath !== "/approach" &&
    currentPath !== "/faq" &&
    currentPath !== "/contact";

  return (
    <>
      <div id="top" aria-hidden="true" />
      <header id="siteHeader" className={isHome ? "on-hero" : undefined}>
        <div className="wrap nav">
          <RouteLink
            className="logo"
            href="/"
            onNavigate={onNavigate}
            aria-label="Nova Advisory Partners — home"
          >
            <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <path
                d="M33.5 6.5C20 7 9.5 13 7 26.5c-.7 3.8.2 6.5.2 6.5s2.7.9 6.5.2C27 30.7 33 20.2 33.5 6.5Z"
                fill="#7FB93E"
              />
              <path
                d="M8.5 31.5C13 22 20.5 14.5 30 9.5"
                stroke="#164D39"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
            <span>
              <span className="word">nova</span>
              <span className="sub">advisory partners</span>
            </span>
          </RouteLink>

          <nav className="nav-links" aria-label="Main navigation">
            <RouteLink
              href="/"
              onNavigate={onNavigate}
              className={currentPath === "/" ? "active" : undefined}
            >
              Home
            </RouteLink>
            <RouteLink
              href="/about"
              onNavigate={onNavigate}
              className={currentPath === "/about" ? "active" : undefined}
            >
              About
            </RouteLink>

            <div className="dropdown" id="servicesDrop">
              <RouteLink
                href="/services"
                onNavigate={onNavigate}
                className={`drop-btn${isServicesActive ? " active" : ""}`}
                id="dropBtn"
                aria-haspopup="true"
                aria-expanded="false"
              >
                {"Services "}
                <svg
                  className="chev"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </RouteLink>
              <div className="drop-menu" role="menu">
                <RouteLink
                  href="/services"
                  onNavigate={onNavigate}
                  role="menuitem"
                >
                  All Practice Areas
                  <small>Overview of our advisory & training work</small>
                </RouteLink>
                <RouteLink
                  href="/services/business-consultancy"
                  onNavigate={onNavigate}
                  role="menuitem"
                >
                  Business Consultancy
                  <small>Insight-driven strategies for growth</small>
                </RouteLink>
                <RouteLink
                  href="/services/training-development"
                  onNavigate={onNavigate}
                  role="menuitem"
                >
                  Training & Development
                  <small>Build skills. Lead with confidence.</small>
                </RouteLink>
                <RouteLink
                  href="/services/sustainability-esg"
                  onNavigate={onNavigate}
                  role="menuitem"
                >
                  Sustainability & ESG
                  <small>Long-term value for people and planet</small>
                </RouteLink>
              </div>
            </div>

            <RouteLink
              href="/approach"
              onNavigate={onNavigate}
              className={currentPath === "/approach" ? "active" : undefined}
            >
              Approach
            </RouteLink>
            <RouteLink
              href="/faq"
              onNavigate={onNavigate}
              className={currentPath === "/faq" ? "active" : undefined}
            >
              FAQ
            </RouteLink>
            <RouteLink
              href="/contact"
              onNavigate={onNavigate}
              className={currentPath === "/contact" ? "active" : undefined}
            >
              Contact
            </RouteLink>
            <RouteLink
              className="btn nav-cta"
              href="/contact"
              onNavigate={onNavigate}
            >
              Let’s Talk
            </RouteLink>
          </nav>

          <button
            className="menu-btn"
            id="menuBtn"
            aria-label="Open navigation menu"
            aria-expanded="false"
            aria-controls="mobileMenu"
          >
            <svg
              id="menuIconOpen"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path d="M4 7h16M4 12h16M4 17h10" />
            </svg>
            <svg
              id="menuIconClose"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              style={{ display: "none" }}
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <nav
          className="mobile-menu"
          id="mobileMenu"
          aria-label="Mobile navigation"
        >
          <RouteLink href="/" onNavigate={onNavigate}>
            {"Home "}
            <span aria-hidden="true">→</span>
          </RouteLink>
          <RouteLink href="/about" onNavigate={onNavigate}>
            {"About "}
            <span aria-hidden="true">→</span>
          </RouteLink>
          <RouteLink href="/services" onNavigate={onNavigate}>
            {"Services "}
            <span aria-hidden="true">→</span>
          </RouteLink>
          <RouteLink
            className="sub-link"
            href="/services/business-consultancy"
            onNavigate={onNavigate}
          >
            Business Consultancy
          </RouteLink>
          <RouteLink
            className="sub-link"
            href="/services/training-development"
            onNavigate={onNavigate}
          >
            Training & Development
          </RouteLink>
          <RouteLink
            className="sub-link"
            href="/services/sustainability-esg"
            onNavigate={onNavigate}
          >
            Sustainability & ESG
          </RouteLink>
          <RouteLink href="/approach" onNavigate={onNavigate}>
            {"Approach "}
            <span aria-hidden="true">→</span>
          </RouteLink>
          <RouteLink href="/faq" onNavigate={onNavigate}>
            {"FAQ "}
            <span aria-hidden="true">→</span>
          </RouteLink>
          <RouteLink href="/contact" onNavigate={onNavigate}>
            {"Contact "}
            <span aria-hidden="true">→</span>
          </RouteLink>
          <RouteLink className="btn" href="/contact" onNavigate={onNavigate}>
            {"Let’s Talk "}
            <span className="arr" aria-hidden="true">
              →
            </span>
          </RouteLink>
        </nav>
      </header>

      <main>{children}</main>

      <footer>
        <div className="wrap">
          <div className="footer-grid">
            <div>
              <RouteLink
                className="logo on-dark"
                href="/"
                onNavigate={onNavigate}
                aria-label="Nova Advisory Partners — home"
              >
                <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
                  <path
                    d="M33.5 6.5C20 7 9.5 13 7 26.5c-.7 3.8.2 6.5.2 6.5s2.7.9 6.5.2C27 30.7 33 20.2 33.5 6.5Z"
                    fill="#A9D94F"
                  />
                  <path
                    d="M8.5 31.5C13 22 20.5 14.5 30 9.5"
                    stroke="#0B3326"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
                <span>
                  <span className="word">nova</span>
                  <span className="sub">advisory partners</span>
                </span>
              </RouteLink>
              <p>
                Thoughtful advice. Meaningful progress. Business consultancy,
                people development and Sustainability & ESG advisory for a more
                capable, sustainable and future-ready Sri Lanka.
              </p>
            </div>

            <nav aria-label="Footer navigation">
              <h3>Explore</h3>
              <div className="footer-links">
                <RouteLink href="/" onNavigate={onNavigate}>
                  Home
                </RouteLink>
                <RouteLink href="/about" onNavigate={onNavigate}>
                  About
                </RouteLink>
                <RouteLink href="/services" onNavigate={onNavigate}>
                  Services
                </RouteLink>
                <RouteLink href="/approach" onNavigate={onNavigate}>
                  Approach
                </RouteLink>
                <RouteLink href="/faq" onNavigate={onNavigate}>
                  FAQ
                </RouteLink>
                <RouteLink href="/contact" onNavigate={onNavigate}>
                  Contact
                </RouteLink>
                <RouteLink href="/admin" onNavigate={onNavigate}>
                  Admin Panel
                </RouteLink>
              </div>
            </nav>

            <div>
              <h3>Get in touch</h3>
              <p className="footer-contact" style={{ marginTop: "0" }}>
                <a href="mailto:hello@novaadvisory.lk">hello@novaadvisory.lk</a>
                <br />
                71/1 Isipathanarama Road
                <br />
                Wattegedara, Maharagama
                <br />
                Sri Lanka
              </p>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 Nova Advisory Partners. All rights reserved.</span>
            <a className="to-top" href="#top">
              {"Back to top "}
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
