import { useEffect, useState } from "react";
import "./styles.css";
import { initializeSite } from "./siteInteractions.js";
import { DEFAULT_SLOTS, PAGE_META } from "./siteData.js";
import { SiteLayout } from "./components/SiteLayout.jsx";
import {
  AboutPage,
  ApproachPage,
  ContactPage,
  FaqPage,
  HomePage,
  ServiceDetailPage,
  ServicesOverviewPage,
} from "./components/Pages.jsx";
import AdminPanel from "./components/AdminPanel.tsx";

function normalizePathname(rawPathname) {
  if (!rawPathname || rawPathname === "/") return "/";
  const trimmed = rawPathname.replace(/\/+$/, "");
  return trimmed || "/";
}

function readLocationState() {
  if (window.location.hash === "#/admin") {
    return { pathname: "/admin", search: "" };
  }
  return {
    pathname: normalizePathname(window.location.pathname),
    search: window.location.search || "",
  };
}

export default function App() {
  const [route, setRoute] = useState(readLocationState);
  const [siteSlots, setSiteSlots] = useState(DEFAULT_SLOTS);

  const isAdmin =
    route.pathname === "/admin" || route.pathname.startsWith("/admin/");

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
    const syncRoute = () => {
      setRoute(readLocationState());
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);

  useEffect(() => {
    const meta = PAGE_META[route.pathname] || PAGE_META["/"];
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) {
      descEl.setAttribute("content", meta.description);
    }
  }, [route.pathname]);

  useEffect(() => {
    if (isAdmin) return undefined;
    return initializeSite();
  }, [isAdmin, route.pathname]);

  function navigateTo(targetUrl) {
    const parsed = new URL(targetUrl, window.location.origin);
    const nextPath = normalizePathname(parsed.pathname);
    const nextSearch = parsed.search || "";
    const fullTarget = `${nextPath}${nextSearch}`;

    if (
      nextPath === route.pathname &&
      nextSearch === route.search
    ) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    window.history.pushState(null, "", fullTarget);
    setRoute({ pathname: nextPath, search: nextSearch });
    window.scrollTo(0, 0);
  }

  function exitAdminPanel() {
    navigateTo("/");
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

  const searchParams = new URLSearchParams(route.search);
  const initialInterest = searchParams.get("interest") || "";

  let pageView;
  if (route.pathname === "/about") {
    pageView = <AboutPage siteSlots={siteSlots} onNavigate={navigateTo} />;
  } else if (route.pathname === "/services") {
    pageView = (
      <ServicesOverviewPage siteSlots={siteSlots} onNavigate={navigateTo} />
    );
  } else if (route.pathname.startsWith("/services/")) {
    const slug = route.pathname.slice("/services/".length);
    pageView = (
      <ServiceDetailPage
        slug={slug}
        siteSlots={siteSlots}
        onNavigate={navigateTo}
      />
    );
  } else if (route.pathname === "/approach") {
    pageView = <ApproachPage siteSlots={siteSlots} onNavigate={navigateTo} />;
  } else if (route.pathname === "/faq") {
    pageView = <FaqPage onNavigate={navigateTo} />;
  } else if (route.pathname === "/contact") {
    pageView = (
      <ContactPage
        initialInterest={initialInterest}
        onNavigate={navigateTo}
      />
    );
  } else {
    pageView = <HomePage siteSlots={siteSlots} onNavigate={navigateTo} />;
  }

  return (
    <SiteLayout currentPath={route.pathname} onNavigate={navigateTo}>
      {pageView}
    </SiteLayout>
  );
}
