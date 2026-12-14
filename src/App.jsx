import { useEffect, useState } from "react";
import "./styles.css";
import { initializeSite } from "./siteInteractions.js";
import AdminPanel from "./components/AdminPanel.tsx";

const DEFAULT_SLOTS = {
  hero: {
    id: "hero",
    label: "Hero Section Photo",
    section: "Hero",
    description: "Primary right-column visual displayed above the fold.",
    recommendedAspect: "4:3 or 16:10 landscape",
    url: "/assets/hero-meeting.jpg",
    alt: "Professionals meeting in a contemporary glass-walled office in warm natural light",
    objectPosition: "center",
    mediaId: null,
    isCustom: false,
    defaultUrl: "/assets/hero-meeting.jpg",
    defaultAlt: "Professionals meeting in a contemporary glass-walled office in warm natural light",
    defaultObjectPosition: "center",
    updatedAt: null,
  },
  sustainability: {
    id: "sustainability",
    label: "Sustainability & ESG Banner",
    section: "Our Commitment",
    description: "Full-width banner background behind the ESG commitment message.",
    recommendedAspect: "16:6 wide landscape",
    url: "/assets/sustainability-tea-estate.jpg",
    alt: "Mist rolling over green tea plantations in the Sri Lankan highlands",
    objectPosition: "center 62%",
    mediaId: null,
    isCustom: false,
    defaultUrl: "/assets/sustainability-tea-estate.jpg",
    defaultAlt: "Mist rolling over green tea plantations in the Sri Lankan highlands",
    defaultObjectPosition: "center 62%",
    updatedAt: null,
  },
  about: {
    id: "about",
    label: "About Nova Team Photo",
    section: "About Nova",
    description: "Left-column photography alongside the About Nova narrative.",
    recommendedAspect: "4:3 landscape",
    url: "/assets/about-team.jpg",
    alt: "A diverse team collaborating around a laptop in a bright office",
    objectPosition: "center",
    mediaId: null,
    isCustom: false,
    defaultUrl: "/assets/about-team.jpg",
    defaultAlt: "A diverse team collaborating around a laptop in a bright office",
    defaultObjectPosition: "center",
    updatedAt: null,
  },
  philosophy: {
    id: "philosophy",
    label: "Philosophy Leaf Detail",
    section: "Our Philosophy",
    description: "Left panel botanical image in the Philosophy banner.",
    recommendedAspect: "3:4 or 1:1",
    url: "/assets/leaf-detail.jpg",
    alt: "Morning dew glistening on a vibrant green leaf",
    objectPosition: "center",
    mediaId: null,
    isCustom: false,
    defaultUrl: "/assets/leaf-detail.jpg",
    defaultAlt: "Morning dew glistening on a vibrant green leaf",
    defaultObjectPosition: "center",
    updatedAt: null,
  },
};

function isAdminLocation() {
  return (
    window.location.pathname === "/admin" ||
    window.location.pathname.startsWith("/admin/") ||
    window.location.hash === "#/admin"
  );
}

function safeImageSrc(url, fallback) {
  if (!url) return fallback;
  if (url.startsWith("/assets/") || url.startsWith("/api/media/")) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Ignore malformed URLs
  }
  return fallback;
}

export default function App() {
  const [isAdmin, setIsAdmin] = useState(isAdminLocation);
  const [siteSlots, setSiteSlots] = useState(DEFAULT_SLOTS);

  useEffect(() => {
    let active = true;
    fetch("/api/site-images")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.slots) {
          setSiteSlots((prev) => ({ ...prev, ...data.slots }));
        }
      })
      .catch(() => {
        // Keep default bundled assets if offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const syncRoute = () => setIsAdmin(isAdminLocation());
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);

  useEffect(() => {
    if (isAdmin) return undefined;
    return initializeSite();
  }, [isAdmin]);

  function openAdminPanel() {
    window.history.pushState(null, "", "/admin");
    setIsAdmin(true);
    window.scrollTo(0, 0);
  }

  function exitAdminPanel() {
    window.history.pushState(null, "", "/");
    setIsAdmin(false);
    window.scrollTo(0, 0);
  }

  if (isAdmin) {
    return (
      <AdminPanel
        initialSlots={siteSlots}
        onSlotsUpdated={(nextSlots) => setSiteSlots(nextSlots)}
        onExitAdmin={exitAdminPanel}
      />
    );
  }

  return (
    <>
    <header id={"siteHeader"}>
      {"\n"}
      <div className={"wrap nav"}>
        {"\n"}
        <a className={"logo"} href={"#home"} aria-label={"Nova Advisory Partners — home"}>
          {"\n"}
          <svg viewBox={"0 0 40 40"} fill={"none"} aria-hidden={"true"}>
            <path d={"M33.5 6.5C20 7 9.5 13 7 26.5c-.7 3.8.2 6.5.2 6.5s2.7.9 6.5.2C27 30.7 33 20.2 33.5 6.5Z"} fill={"#7FB93E"}></path>
            <path d={"M8.5 31.5C13 22 20.5 14.5 30 9.5"} stroke={"#164D39"} strokeWidth={"2.2"} strokeLinecap={"round"}></path>
          </svg>
          {"\n"}
          <span>
            <span className={"word"}>
              {"nova"}
            </span>
            <span className={"sub"}>
              {"advisory partners"}
            </span>
          </span>
          {"\n"}
        </a>
        {"\n"}
        <nav className={"nav-links"} aria-label={"Main navigation"}>
          {"\n"}
          <a href={"#home"} data-spy={"home"} className={"active"}>
            {"Home"}
          </a>
          {"\n"}
          <a href={"#about"} data-spy={"about"}>
            {"About"}
          </a>
          {"\n"}
          <div className={"dropdown"} id={"servicesDrop"}>
            {"\n"}
            <button className={"drop-btn"} aria-haspopup={"true"} aria-expanded={"false"} id={"dropBtn"}>
              {"Services\n          "}
              <svg className={"chev"} width={"14"} height={"14"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.4"} strokeLinecap={"round"}>
                <path d={"m6 9 6 6 6-6"}></path>
              </svg>
              {"\n"}
            </button>
            {"\n"}
            <div className={"drop-menu"} role={"menu"}>
              {"\n"}
              <a href={"#contact"} data-interest={"Business consultancy"} role={"menuitem"}>
                {"Business Consultancy"}
                <small>
                  {"Insight-driven strategies for growth"}
                </small>
              </a>
              {"\n"}
              <a href={"#contact"} data-interest={"Training & development"} role={"menuitem"}>
                {"Training & Development"}
                <small>
                  {"Build skills. Lead with confidence."}
                </small>
              </a>
              {"\n"}
              <a href={"#contact"} data-interest={"Sustainability & ESG"} role={"menuitem"}>
                {"Sustainability & ESG"}
                <small>
                  {"Long-term value for people and planet"}
                </small>
              </a>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
          <a href={"#approach"} data-spy={"approach"}>
            {"Approach"}
          </a>
          {"\n"}
          <a href={"#faq"} data-spy={"faq"}>
            {"FAQ"}
          </a>
          {"\n"}
          <a href={"#contact"} data-spy={"contact"}>
            {"Contact"}
          </a>
          {"\n"}
          <a className={"btn nav-cta"} href={"#contact"}>
            {"Let’s Talk"}
          </a>
          {"\n"}
        </nav>
        {"\n"}
        <button className={"menu-btn"} id={"menuBtn"} aria-label={"Open navigation menu"} aria-expanded={"false"} aria-controls={"mobileMenu"}>
          {"\n"}
          <svg id={"menuIconOpen"} width={"22"} height={"22"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.2"} strokeLinecap={"round"}>
            <path d={"M4 7h16M4 12h16M4 17h10"}></path>
          </svg>
          {"\n"}
          <svg id={"menuIconClose"} width={"22"} height={"22"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.2"} strokeLinecap={"round"} style={{display: "none"}}>
            <path d={"M6 6l12 12M18 6L6 18"}></path>
          </svg>
          {"\n"}
        </button>
        {"\n"}
      </div>
      {"\n"}
      <nav className={"mobile-menu"} id={"mobileMenu"} aria-label={"Mobile navigation"}>
        {"\n"}
        <a href={"#home"}>
          {"Home "}
          <span aria-hidden={"true"}>
            {"→"}
          </span>
        </a>
        {"\n"}
        <a href={"#about"}>
          {"About "}
          <span aria-hidden={"true"}>
            {"→"}
          </span>
        </a>
        {"\n"}
        <a href={"#services"}>
          {"Services "}
          <span aria-hidden={"true"}>
            {"→"}
          </span>
        </a>
        {"\n"}
        <a className={"sub-link"} href={"#contact"} data-interest={"Business consultancy"}>
          {"Business Consultancy"}
        </a>
        {"\n"}
        <a className={"sub-link"} href={"#contact"} data-interest={"Training & development"}>
          {"Training & Development"}
        </a>
        {"\n"}
        <a className={"sub-link"} href={"#contact"} data-interest={"Sustainability & ESG"}>
          {"Sustainability & ESG"}
        </a>
        {"\n"}
        <a href={"#approach"}>
          {"Approach "}
          <span aria-hidden={"true"}>
            {"→"}
          </span>
        </a>
        {"\n"}
        <a href={"#faq"}>
          {"FAQ "}
          <span aria-hidden={"true"}>
            {"→"}
          </span>
        </a>
        {"\n"}
        <a href={"#contact"}>
          {"Contact "}
          <span aria-hidden={"true"}>
            {"→"}
          </span>
        </a>
        {"\n"}
        <a className={"btn"} href={"#contact"}>
          {"Let’s Talk "}
          <span className={"arr"} aria-hidden={"true"}>
            {"→"}
          </span>
        </a>
        {"\n"}
      </nav>
      {"\n"}
    </header>
    {"\n"}
    <main>
      {"\n"}
      {"\n"}
      <section className={"hero"} id={"home"}>
        {"\n"}
        <div className={"hero-grid"}>
          {"\n"}
          <div className={"hero-copy"}>
            {"\n"}
            <p className={"eyebrow"} data-hero={""}>
              {"A better way forward"}
            </p>
            {"\n"}
            <h1 data-hero={""}>
              {"Clarity for"}
              <br />
              {"what’s "}
              <span className={"hl"}>
                {"next."}
              </span>
            </h1>
            {"\n"}
            <p className={"lede"} data-hero={""}>
              {"We help ambitious organizations build the capability, confidence and sustainable thinking to make meaningful progress."}
            </p>
            {"\n"}
            <div className={"hero-actions"} data-hero={""}>
              {"\n"}
              <a className={"btn"} href={"#services"}>
                {"Explore Our Services "}
                <span className={"arr"} aria-hidden={"true"}>
                  {"→"}
                </span>
              </a>
              {"\n"}
              <a className={"approach-link"} href={"#approach"}>
                <span className={"play"}>
                  <svg width={"13"} height={"13"} viewBox={"0 0 24 24"} fill={"currentColor"} aria-hidden={"true"}>
                    <path d={"M7 4.5v15l13-7.5-13-7.5Z"}></path>
                  </svg>
                </span>
                {"Our Approach"}
              </a>
              {"\n"}
            </div>
            {"\n"}
            <p className={"hero-tags"} data-hero={""}>
              <b>
                {"Advise"}
              </b>
              {"  ·  "}
              <b>
                {"Develop"}
              </b>
              {"  ·  "}
              <b>
                {"Empower"}
              </b>
            </p>
            {"\n"}
          </div>
          {"\n"}
          <div className={"hero-media"} id={"heroMedia"}>
            {"\n"}
            <img
              src={safeImageSrc(siteSlots.hero.url, DEFAULT_SLOTS.hero.url)}
              alt={siteSlots.hero.alt || DEFAULT_SLOTS.hero.alt}
              style={{ objectPosition: siteSlots.hero.objectPosition || "center" }}
              fetchpriority={"high"}
            />
            {"\n"}
            <div className={"hero-panel"} id={"heroPanel"}>
              {"\n"}
              <strong>
                {"People first."}
              </strong>
              {"\n"}
              <span>
                {"Practical expertise. Progress that lasts."}
              </span>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <div className={"trust"}>
        {"\n"}
        <div className={"wrap trust-grid"}>
          {"\n"}
          <div className={"trust-item"} data-reveal={""}>
            {"\n"}
            <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
              <path d={"m11 17 2 2a1 1 0 1 0 3-3"}></path>
              <path d={"m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a3 3 0 0 1 4.24 0L20 8"}></path>
              <path d={"m21 3 1 11h-2"}></path>
              <path d={"M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"}></path>
              <path d={"M3 4h8"}></path>
            </svg>
            {"\n"}
            <p>
              {"Trusted by"}
              <br />
              {"leading organisations"}
            </p>
            {"\n"}
          </div>
          {"\n"}
          <div className={"trust-item"} data-reveal={""}>
            {"\n"}
            <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
              <path d={"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}></path>
              <circle cx={"9"} cy={"7"} r={"4"}></circle>
              <path d={"M22 21v-2a4 4 0 0 0-3-3.87"}></path>
              <path d={"M16 3.13a4 4 0 0 1 0 7.75"}></path>
            </svg>
            {"\n"}
            <p>
              {"Empowering people"}
              <br />
              {"across industries"}
            </p>
            {"\n"}
          </div>
          {"\n"}
          <div className={"trust-item"} data-reveal={""}>
            {"\n"}
            <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
              <path d={"M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"}></path>
              <path d={"M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"}></path>
            </svg>
            {"\n"}
            <p>
              {"Committed to a"}
              <br />
              {"sustainable future"}
            </p>
            {"\n"}
          </div>
          {"\n"}
          <div className={"trust-item"} data-reveal={""}>
            {"\n"}
            <span className={"big"}>
              {"20+"}
            </span>
            {"\n"}
            <p>
              {"Years of collective"}
              <br />
              {"expertise"}
            </p>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </div>
      {"\n"}
      {"\n"}
      <section className={"section"} id={"services"}>
        {"\n"}
        <div className={"wrap services-grid"}>
          {"\n"}
          <div className={"services-intro sec-head"} data-reveal={""}>
            {"\n"}
            <p className={"eyebrow"}>
              {"Our Services"}
            </p>
            {"\n"}
            <h2>
              {"Solutions for a stronger "}
              <span className={"hl"}>
                {"tomorrow."}
              </span>
            </h2>
            {"\n"}
            <p className={"intro"}>
              {"Strategic advisory and development programmes to help your business and people thrive."}
            </p>
            {"\n"}
            <a className={"btn ghost"} href={"#contact"}>
              {"Discover More "}
              <span className={"arr"} aria-hidden={"true"}>
                {"→"}
              </span>
            </a>
            {"\n"}
          </div>
          {"\n"}
          <article className={"service"} data-reveal={""}>
            {"\n"}
            <span className={"num"}>
              {"01"}
            </span>
            {"\n"}
            <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
              <path d={"M3 3v16a2 2 0 0 0 2 2h16"}></path>
              <path d={"M7 14v3M12 10v7M17 6v11"}></path>
              <path d={"m7 9 5-4 5 3 4-5"}></path>
            </svg>
            {"\n"}
            <h3>
              {"Business Consultancy"}
            </h3>
            {"\n"}
            <p className={"short"}>
              {"Insight-driven strategies to unlock growth and resilience."}
            </p>
            {"\n"}
            <p className={"detail"}>
              {"Find focus, strengthen your strategy and turn complex business challenges into clear, workable plans."}
            </p>
            {"\n"}
            <a className={"learn"} href={"#contact"} data-interest={"Business consultancy"}>
              {"Learn more "}
              <span className={"arr"} aria-hidden={"true"}>
                {"→"}
              </span>
            </a>
            {"\n"}
          </article>
          {"\n"}
          <article className={"service"} data-reveal={""}>
            {"\n"}
            <span className={"num"}>
              {"02"}
            </span>
            {"\n"}
            <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
              <path d={"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}></path>
              <circle cx={"9"} cy={"7"} r={"4"}></circle>
              <path d={"M22 21v-2a4 4 0 0 0-3-3.87"}></path>
              <path d={"M16 3.13a4 4 0 0 1 0 7.75"}></path>
            </svg>
            {"\n"}
            <h3>
              {"Training & Development"}
            </h3>
            {"\n"}
            <p className={"short"}>
              {"Build skills. Grow capability. Lead with confidence."}
            </p>
            {"\n"}
            <p className={"detail"}>
              {"Equip your people with the skills and confidence to lead, collaborate and perform at their best."}
            </p>
            {"\n"}
            <a className={"learn"} href={"#contact"} data-interest={"Training & development"}>
              {"Learn more "}
              <span className={"arr"} aria-hidden={"true"}>
                {"→"}
              </span>
            </a>
            {"\n"}
          </article>
          {"\n"}
          <article className={"service"} data-reveal={""}>
            {"\n"}
            <span className={"num"}>
              {"03"}
            </span>
            {"\n"}
            <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
              <path d={"M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"}></path>
              <path d={"M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"}></path>
            </svg>
            {"\n"}
            <h3>
              {"Sustainability & ESG"}
            </h3>
            {"\n"}
            <p className={"short"}>
              {"Create long-term value for people and planet."}
            </p>
            {"\n"}
            <p className={"detail"}>
              {"Make sustainability practical with engaging ESG training that helps your organization understand its impact."}
            </p>
            {"\n"}
            <a className={"learn"} href={"#contact"} data-interest={"Sustainability & ESG"}>
              {"Learn more "}
              <span className={"arr"} aria-hidden={"true"}>
                {"→"}
              </span>
            </a>
            {"\n"}
          </article>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className={"sustain"}>
        {"\n"}
        <div className={"wrap"}>
          {"\n"}
          <div className={"sustain-banner"} data-reveal={""}>
            {"\n"}
            <img
              src={safeImageSrc(siteSlots.sustainability.url, DEFAULT_SLOTS.sustainability.url)}
              alt={siteSlots.sustainability.alt || DEFAULT_SLOTS.sustainability.alt}
              style={{ objectPosition: siteSlots.sustainability.objectPosition || "center 62%" }}
              loading={"lazy"}
            />
            {"\n"}
            <div className={"sustain-copy"}>
              {"\n"}
              <p className={"eyebrow light"}>
                {"Our Commitment"}
              </p>
              {"\n"}
              <h2>
                {"Building a sustainable and inclusive future."}
              </h2>
              {"\n"}
              <p>
                {"We help organisations embrace responsible growth — for people, communities and our island."}
              </p>
              {"\n"}
              <p>
                {"Make ESG more than a checkbox. Build a shared understanding of environmental, social and governance priorities, and connect sustainability principles to everyday decisions and long-term business value."}
              </p>
              {"\n"}
              <a className={"btn"} href={"#contact"} data-interest={"Sustainability & ESG"}>
                {"Our ESG Focus "}
                <span className={"arr"} aria-hidden={"true"}>
                  {"→"}
                </span>
              </a>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className={"section"} id={"about"} style={{paddingTop: "0"}}>
        {"\n"}
        <div className={"wrap about-grid"}>
          {"\n"}
          <div className={"about-media"} data-reveal={""}>
            {"\n"}
            <img
              src={safeImageSrc(siteSlots.about.url, DEFAULT_SLOTS.about.url)}
              alt={siteSlots.about.alt || DEFAULT_SLOTS.about.alt}
              style={{ objectPosition: siteSlots.about.objectPosition || "center" }}
              loading={"lazy"}
            />
            {"\n"}
            <p className={"about-quote"}>
              {"“Progress happens when people have the right support.”"}
            </p>
            {"\n"}
          </div>
          {"\n"}
          <div className={"about-copy"} data-reveal={""}>
            {"\n"}
            <p className={"eyebrow"}>
              {"About Nova"}
            </p>
            {"\n"}
            <h2>
              {"Expertise with a "}
              <span className={"hl"}>
                {"human"}
              </span>
              {" perspective."}
            </h2>
            {"\n"}
            <p>
              {"We combine deep industry knowledge with a people-first approach, helping leaders and teams thrive in a changing world."}
            </p>
            {"\n"}
            <p>
              {"Nova Advisory Partners is a people-centered consultancy helping organizations navigate change and grow with purpose. We bring fresh thinking, practical tools and a genuine commitment to your success. Based in Maharagama, Sri Lanka, we partner with teams to build stronger businesses and a more sustainable future."}
            </p>
            {"\n"}
            <div className={"values"}>
              {"\n"}
              <div className={"value"}>
                <span className={"check"}>
                  <svg width={"12"} height={"12"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"3"} strokeLinecap={"round"} strokeLinejoin={"round"}>
                    <path d={"M20 6 9 17l-5-5"}></path>
                  </svg>
                </span>
                <div>
                  <b>
                    {"Practical by design"}
                  </b>
                  <span>
                    {"Useful ideas that work in the real world."}
                  </span>
                </div>
              </div>
              {"\n"}
              <div className={"value"}>
                <span className={"check"}>
                  <svg width={"12"} height={"12"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"3"} strokeLinecap={"round"} strokeLinejoin={"round"}>
                    <path d={"M20 6 9 17l-5-5"}></path>
                  </svg>
                </span>
                <div>
                  <b>
                    {"Built around you"}
                  </b>
                  <span>
                    {"Support shaped to your goals and context."}
                  </span>
                </div>
              </div>
              {"\n"}
              <div className={"value"}>
                <span className={"check"}>
                  <svg width={"12"} height={"12"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"3"} strokeLinecap={"round"} strokeLinejoin={"round"}>
                    <path d={"M20 6 9 17l-5-5"}></path>
                  </svg>
                </span>
                <div>
                  <b>
                    {"People-powered"}
                  </b>
                  <span>
                    {"Lasting change starts with your people."}
                  </span>
                </div>
              </div>
              {"\n"}
              <div className={"value"}>
                <span className={"check"}>
                  <svg width={"12"} height={"12"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"3"} strokeLinecap={"round"} strokeLinejoin={"round"}>
                    <path d={"M20 6 9 17l-5-5"}></path>
                  </svg>
                </span>
                <div>
                  <b>
                    {"Future-minded"}
                  </b>
                  <span>
                    {"Growth with responsibility at its heart."}
                  </span>
                </div>
              </div>
              {"\n"}
            </div>
            {"\n"}
            <a className={"btn"} href={"#approach"}>
              {"Our Story "}
              <span className={"arr"} aria-hidden={"true"}>
                {"→"}
              </span>
            </a>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className={"section process"} id={"approach"}>
        {"\n"}
        <div className={"wrap"}>
          {"\n"}
          <div className={"process-head sec-head"} data-reveal={""}>
            {"\n"}
            <div>
              {"\n"}
              <p className={"eyebrow"}>
                {"Our Process"}
              </p>
              {"\n"}
              <h2>
                {"From insight"}
                <br />
                {"to "}
                <span className={"hl"}>
                  {"impact."}
                </span>
              </h2>
              {"\n"}
            </div>
            {"\n"}
            <p className={"intro"}>
              {"A thoughtful, collaborative process makes the work clearer — and the results more meaningful."}
            </p>
            {"\n"}
          </div>
          {"\n"}
          <div className={"timeline"} id={"timeline"}>
            {"\n"}
            <span className={"progress"} id={"timelineProgress"} aria-hidden={"true"}></span>
            {"\n"}
            <div className={"step"} data-reveal={""}>
              {"\n"}
              <span className={"marker"}>
                {"1"}
              </span>
              {"\n"}
              <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} aria-hidden={"true"}>
                <circle cx={"11"} cy={"11"} r={"7"}></circle>
                <path d={"m21 21-4.3-4.3"}></path>
              </svg>
              {"\n"}
              <h3>
                {"Understand"}
              </h3>
              {"\n"}
              <p>
                {"We listen, explore and analyse your needs."}
              </p>
              {"\n"}
            </div>
            {"\n"}
            <div className={"step"} data-reveal={""}>
              {"\n"}
              <span className={"marker"}>
                {"2"}
              </span>
              {"\n"}
              <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
                <path d={"M15 14c.2-1 .7-1.7 1.5-2.5A5.5 5.5 0 1 0 7.5 11.5c.8.8 1.3 1.5 1.5 2.5"}></path>
                <path d={"M9 18h6M10 22h4"}></path>
              </svg>
              {"\n"}
              <h3>
                {"Design"}
              </h3>
              {"\n"}
              <p>
                {"We craft tailored solutions for your goals."}
              </p>
              {"\n"}
            </div>
            {"\n"}
            <div className={"step"} data-reveal={""}>
              {"\n"}
              <span className={"marker"}>
                {"3"}
              </span>
              {"\n"}
              <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
                <circle cx={"12"} cy={"12"} r={"3"}></circle>
                <path d={"M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2"}></path>
              </svg>
              {"\n"}
              <h3>
                {"Implement"}
              </h3>
              {"\n"}
              <p>
                {"We bring plans to life with care."}
              </p>
              {"\n"}
            </div>
            {"\n"}
            <div className={"step"} data-reveal={""}>
              {"\n"}
              <span className={"marker"}>
                {"4"}
              </span>
              {"\n"}
              <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.6"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
                <path d={"M3 3v16a2 2 0 0 0 2 2h16"}></path>
                <path d={"m7 14 4-4 4 3 5-6"}></path>
                <path d={"M16 7h4v4"}></path>
              </svg>
              {"\n"}
              <h3>
                {"Grow"}
              </h3>
              {"\n"}
              <p>
                {"We measure impact and support your journey."}
              </p>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className={"section"}>
        {"\n"}
        <div className={"wrap"}>
          {"\n"}
          <div className={"philosophy-banner"} data-reveal={""}>
            {"\n"}
            <div className={"leaf"}>
              <img
                src={safeImageSrc(siteSlots.philosophy.url, DEFAULT_SLOTS.philosophy.url)}
                alt={siteSlots.philosophy.alt || DEFAULT_SLOTS.philosophy.alt}
                style={{ objectPosition: siteSlots.philosophy.objectPosition || "center" }}
                loading={"lazy"}
              />
            </div>
            {"\n"}
            <div className={"philosophy-copy"}>
              {"\n"}
              <p className={"eyebrow"}>
                {"Our Philosophy"}
              </p>
              {"\n"}
              <h2>
                {"People. Progress. A Better Sri Lanka."}
              </h2>
              {"\n"}
              <p>
                {"We believe in the power of people and purpose to build a more prosperous, inclusive and sustainable Sri Lanka."}
              </p>
              {"\n"}
              <blockquote>
                {"“The best strategy is one your people can believe in, own and bring to life.”\n            "}
                <cite>
                  {"A people-first philosophy — at Nova Advisory Partners"}
                </cite>
                {"\n"}
              </blockquote>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className={"section"} id={"faq"} style={{paddingTop: "0"}}>
        {"\n"}
        <div className={"wrap faq-grid"}>
          {"\n"}
          <div className={"faq-left sec-head"} data-reveal={""}>
            {"\n"}
            <p className={"eyebrow"}>
              {"FAQ"}
            </p>
            {"\n"}
            <h2>
              {"Find answers to common "}
              <span className={"hl"}>
                {"questions."}
              </span>
            </h2>
            {"\n"}
            <p className={"intro"}>
              {"Get quick answers about our services, process and more."}
            </p>
            {"\n"}
            <a className={"btn ghost"} href={"#contact"}>
              {"Contact Us "}
              <span className={"arr"} aria-hidden={"true"}>
                {"→"}
              </span>
            </a>
            {"\n"}
          </div>
          {"\n"}
          <div data-reveal={""}>
            {"\n"}
            <div className={"faq-item"}>
              {"\n"}
              <button className={"faq-q"} aria-expanded={"false"}>
                {"Who can benefit from Nova Advisory Partners?\n            "}
                <span className={"icon"}>
                  <svg width={"15"} height={"15"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.4"} strokeLinecap={"round"}>
                    <path d={"M12 5v14M5 12h14"}></path>
                  </svg>
                </span>
              </button>
              {"\n"}
              <div className={"faq-a"}>
                <p>
                  {"We partner with organizations and teams looking to strengthen their business, develop their people or build a more thoughtful approach to sustainability. We tailor the engagement to your goals and context."}
                </p>
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div className={"faq-item"}>
              {"\n"}
              <button className={"faq-q"} aria-expanded={"false"}>
                {"What makes your approach different?\n            "}
                <span className={"icon"}>
                  <svg width={"15"} height={"15"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.4"} strokeLinecap={"round"}>
                    <path d={"M12 5v14M5 12h14"}></path>
                  </svg>
                </span>
              </button>
              {"\n"}
              <div className={"faq-a"}>
                <p>
                  {"We are practical by design, built around you, people-powered and future-minded. That means useful ideas that work in the real world, support shaped to your goals and context, and growth with responsibility at its heart — because lasting change starts with your people."}
                </p>
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div className={"faq-item"}>
              {"\n"}
              <button className={"faq-q"} aria-expanded={"false"}>
                {"Do you offer customised training programmes?\n            "}
                <span className={"icon"}>
                  <svg width={"15"} height={"15"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.4"} strokeLinecap={"round"}>
                    <path d={"M12 5v14M5 12h14"}></path>
                  </svg>
                </span>
              </button>
              {"\n"}
              <div className={"faq-a"}>
                <p>
                  {"Yes. We shape learning around your people, priorities and practical needs, so the content feels relevant and can be put to use straight away."}
                </p>
              </div>
              {"\n"}
            </div>
            {"\n"}
            <div className={"faq-item"}>
              {"\n"}
              <button className={"faq-q"} aria-expanded={"false"}>
                {"How can we get started?\n            "}
                <span className={"icon"}>
                  <svg width={"15"} height={"15"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.4"} strokeLinecap={"round"}>
                    <path d={"M12 5v14M5 12h14"}></path>
                  </svg>
                </span>
              </button>
              {"\n"}
              <div className={"faq-a"}>
                <p>
                  {"Reach out with a little about what you are working toward. We will arrange a conversation to understand your needs and explore the right next step together."}
                </p>
              </div>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
      {"\n"}
      <section className={"section contact"} id={"contact"}>
        {"\n"}
        <div className={"wrap contact-grid"}>
          {"\n"}
          <div data-reveal={""}>
            {"\n"}
            <p className={"eyebrow light"}>
              {"Let’s Work Together"}
            </p>
            {"\n"}
            <h2>
              {"Ready to take the "}
              <span className={"hl-lime"}>
                {"next step?"}
              </span>
            </h2>
            {"\n"}
            <p className={"sub"}>
              {"Get in touch with our team for a consultation. Tell us what you’re working toward — we’d love to hear from you."}
            </p>
            {"\n"}
            <div className={"contact-meta"}>
              {"\n"}
              <div>
                {"\n"}
                <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
                  <rect x={"2"} y={"4"} width={"20"} height={"16"} rx={"2"}></rect>
                  <path d={"m22 7-10 6L2 7"}></path>
                </svg>
                {"\n"}
                <span>
                  {"Email us at "}
                  <a href={"mailto:hello@novaadvisory.lk"}>
                    {"hello@novaadvisory.lk"}
                  </a>
                </span>
                {"\n"}
              </div>
              {"\n"}
              <div>
                {"\n"}
                <svg viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"1.8"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
                  <path d={"M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"}></path>
                  <circle cx={"12"} cy={"10"} r={"3"}></circle>
                </svg>
                {"\n"}
                <span>
                  {"71/1 Isipathanarama Road,"}
                  <br />
                  {"Wattegedara, Maharagama, Sri Lanka"}
                </span>
                {"\n"}
              </div>
              {"\n"}
            </div>
            {"\n"}
          </div>
          {"\n"}
          <div className={"form-card"} data-reveal={""}>
            {"\n"}
            <form id={"contactForm"} action={"mailto:hello@novaadvisory.lk"} method={"get"} noValidate={true}>
              {"\n"}
              <div className={"form-row"}>
                {"\n"}
                <div className={"field"} id={"field-name"}>
                  {"\n"}
                  <label htmlFor={"fName"}>
                    {"Your Name"}
                  </label>
                  {"\n"}
                  <input id={"fName"} name={"name"} type={"text"} placeholder={"Your name"} autoComplete={"name"} required={true} />
                  {"\n"}
                  <span className={"error"} role={"alert"}>
                    {"Please enter your name."}
                  </span>
                  {"\n"}
                </div>
                {"\n"}
                <div className={"field"} id={"field-email"}>
                  {"\n"}
                  <label htmlFor={"fEmail"}>
                    {"Your Email"}
                  </label>
                  {"\n"}
                  <input id={"fEmail"} name={"email"} type={"email"} placeholder={"Email address"} autoComplete={"email"} required={true} />
                  {"\n"}
                  <span className={"error"} role={"alert"}>
                    {"Please enter a valid email address."}
                  </span>
                  {"\n"}
                </div>
                {"\n"}
              </div>
              {"\n"}
              <div className={"field"}>
                {"\n"}
                <label htmlFor={"fInterest"}>
                  {"I’m interested in"}
                </label>
                {"\n"}
                <select id={"fInterest"} name={"interest"} aria-label={"What can we help with?"}>
                  {"\n"}
                  <option value={""}>
                    {"I’m interested in…"}
                  </option>
                  {"\n"}
                  <option>
                    {"Business consultancy"}
                  </option>
                  {"\n"}
                  <option>
                    {"Training & development"}
                  </option>
                  {"\n"}
                  <option>
                    {"Sustainability & ESG"}
                  </option>
                  {"\n"}
                </select>
                {"\n"}
              </div>
              {"\n"}
              <div className={"field"} id={"field-message"}>
                {"\n"}
                <label htmlFor={"fMessage"}>
                  {"Your Message"}
                </label>
                {"\n"}
                <textarea id={"fMessage"} name={"message"} placeholder={"Tell us what you're working toward…"} required={true}></textarea>
                {"\n"}
                <span className={"error"} role={"alert"}>
                  {"Please add a short message so we know how to help."}
                </span>
                {"\n"}
              </div>
              {"\n"}
              <button className={"btn lime submit"} type={"submit"} id={"submitBtn"}>
                {"Send Message "}
                <span className={"arr"} aria-hidden={"true"}>
                  {"→"}
                </span>
              </button>
              {"\n"}
              <p className={"form-feedback"} id={"formFeedback"} aria-live={"polite"}></p>
              {"\n"}
              <p className={"form-note"}>
                {"Or email us directly at "}
                <a href={"mailto:hello@novaadvisory.lk"}>
                  {"hello@novaadvisory.lk"}
                </a>
              </p>
              {"\n"}
            </form>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
      </section>
      {"\n"}
    </main>
    {"\n"}
    <footer>
      {"\n"}
      <div className={"wrap"}>
        {"\n"}
        <div className={"footer-grid"}>
          {"\n"}
          <div>
            {"\n"}
            <a className={"logo on-dark"} href={"#home"} aria-label={"Nova Advisory Partners — back to top"}>
              {"\n"}
              <svg viewBox={"0 0 40 40"} fill={"none"} aria-hidden={"true"}>
                <path d={"M33.5 6.5C20 7 9.5 13 7 26.5c-.7 3.8.2 6.5.2 6.5s2.7.9 6.5.2C27 30.7 33 20.2 33.5 6.5Z"} fill={"#A9D94F"}></path>
                <path d={"M8.5 31.5C13 22 20.5 14.5 30 9.5"} stroke={"#0B3326"} strokeWidth={"2.2"} strokeLinecap={"round"}></path>
              </svg>
              {"\n"}
              <span>
                <span className={"word"}>
                  {"nova"}
                </span>
                <span className={"sub"}>
                  {"advisory partners"}
                </span>
              </span>
              {"\n"}
            </a>
            {"\n"}
            <p>
              {"Thoughtful advice. Meaningful progress. Business consultancy, people development and Sustainability & ESG advisory for a more capable, sustainable and future-ready Sri Lanka."}
            </p>
            {"\n"}
          </div>
          {"\n"}
          <nav aria-label={"Footer navigation"}>
            {"\n"}
            <h3>
              {"Explore"}
            </h3>
            {"\n"}
            <div className={"footer-links"}>
              {"\n"}
              <a href={"#home"}>
                {"Home"}
              </a>
              {"\n"}
              <a href={"#about"}>
                {"About"}
              </a>
              {"\n"}
              <a href={"#services"}>
                {"Services"}
              </a>
              {"\n"}
              <a href={"#approach"}>
                {"Approach"}
              </a>
              {"\n"}
              <a href={"#faq"}>
                {"FAQ"}
              </a>
              {"\n"}
              <a href={"#contact"}>
                {"Contact"}
              </a>
              {"\n"}
              <a
                href={"/admin"}
                onClick={(e) => {
                  e.preventDefault();
                  openAdminPanel();
                }}
              >
                {"Admin Panel"}
              </a>
              {"\n"}
            </div>
            {"\n"}
          </nav>
          {"\n"}
          <div>
            {"\n"}
            <h3>
              {"Get in touch"}
            </h3>
            {"\n"}
            <p className={"footer-contact"} style={{marginTop: "0"}}>
              {"\n"}
              <a href={"mailto:hello@novaadvisory.lk"}>
                {"hello@novaadvisory.lk"}
              </a>
              <br />
              {"\n          71/1 Isipathanarama Road"}
              <br />
              {"\n          Wattegedara, Maharagama"}
              <br />
              {"\n          Sri Lanka\n        "}
            </p>
            {"\n"}
          </div>
          {"\n"}
        </div>
        {"\n"}
        <div className={"footer-bottom"}>
          {"\n"}
          <span>
            {"© 2026 Nova Advisory Partners. All rights reserved."}
          </span>
          {"\n"}
          <a className={"to-top"} href={"#home"}>
            {"Back to top\n        "}
            <svg width={"15"} height={"15"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2.4"} strokeLinecap={"round"} strokeLinejoin={"round"} aria-hidden={"true"}>
              <path d={"M12 19V5M5 12l7-7 7 7"}></path>
            </svg>
            {"\n"}
          </a>
          {"\n"}
        </div>
        {"\n"}
      </div>
      {"\n"}
    </footer>
    {"\n"}
    </>
  );
}
