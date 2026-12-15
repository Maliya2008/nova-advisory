export const DEFAULT_SLOTS = {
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

export function safeImageSrc(url, fallback) {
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

export const PAGE_META = {
  "/": {
    title: "Nova Advisory Partners — Clarity for what’s next",
    description:
      "Business consultancy, training & development and Sustainability & ESG advisory from Nova Advisory Partners, Maharagama, Sri Lanka.",
  },
  "/about": {
    title: "About Us — Nova Advisory Partners",
    description:
      "Expertise with a human perspective. Learn about Nova Advisory Partners in Maharagama, Sri Lanka, our values, and our people-first philosophy.",
  },
  "/services": {
    title: "Services — Nova Advisory Partners",
    description:
      "Explore our three core advisory practices: Business Consultancy, Training & Development, and Sustainability & ESG.",
  },
  "/services/business-consultancy": {
    title: "Business Consultancy — Nova Advisory Partners",
    description:
      "Insight-driven business strategy, operational alignment, and commercial resilience advisory tailored to Sri Lankan organisations.",
  },
  "/services/training-development": {
    title: "Training & Development — Nova Advisory Partners",
    description:
      "Customised leadership, collaboration, and capability-building workshops designed around your people and priorities.",
  },
  "/services/sustainability-esg": {
    title: "Sustainability & ESG — Nova Advisory Partners",
    description:
      "Practical ESG advisory and workforce literacy helping organisations connect environmental, social, and governance priorities to long-term value.",
  },
  "/approach": {
    title: "Our Approach — Nova Advisory Partners",
    description:
      "From insight to impact: discover our four-stage collaborative advisory process across Understand, Design, Implement, and Grow.",
  },
  "/faq": {
    title: "FAQ — Nova Advisory Partners",
    description:
      "Answers to common questions about working with Nova Advisory Partners, customised training programmes, ESG advisory, and getting started.",
  },
  "/contact": {
    title: "Contact — Nova Advisory Partners",
    description:
      "Start a conversation with Nova Advisory Partners in Maharagama, Sri Lanka. Reach out for business consultancy, training, or ESG advisory.",
  },
  "/admin": {
    title: "Admin Media Studio — Nova Advisory Partners",
    description: "Manage site images and Cloudflare R2 media assets for Nova Advisory Partners.",
  },
};

export const SERVICES_DATA = [
  {
    slug: "business-consultancy",
    path: "/services/business-consultancy",
    interestValue: "Business consultancy",
    number: "01",
    title: "Business Consultancy",
    short: "Insight-driven strategies to unlock growth and resilience.",
    detail:
      "Find focus, strengthen your strategy and turn complex business challenges into clear, workable plans.",
    heroLead:
      "We partner closely with founders, boards, and senior leadership teams to clarify strategic priorities, align operations, and build practical roadmaps that hold up under real market pressure.",
    slotId: "hero",
    whoFor: [
      "Growing Sri Lankan enterprises preparing for a new phase of scale or market entry",
      "Leadership teams navigating restructuring, margin pressure, or operational bottlenecks",
      "Organisations seeking sharper alignment between commercial goals and day-to-day execution",
    ],
    focusAreas: [
      {
        title: "Strategic Clarity & Prioritisation",
        summary:
          "Distil competing initiatives into an actionable multi-quarter plan with clear ownership, resource allocation, and measurable milestones.",
      },
      {
        title: "Operating Model & Process Design",
        summary:
          "Streamline cross-functional workflows, clarify decision rights, and remove friction between leadership intent and frontline delivery.",
      },
      {
        title: "Commercial Resilience & Growth",
        summary:
          "Evaluate revenue drivers, customer positioning, and unit economics so teams focus energy where long-term value is created.",
      },
      {
        title: "Change Execution & Governance",
        summary:
          "Support leadership cadence, review rhythms, and team communication so strategy translates into sustained habit rather than a static slide deck.",
      },
    ],
    deliverables: [
      "Diagnostic assessment of current strategic position and operational bottlenecks",
      "Co-authored strategic roadmap with 90-day and 12-month execution horizons",
      "Clear KPI and accountability framework owned by internal leaders",
      "Hands-on leadership working sessions through initial rollout",
    ],
  },
  {
    slug: "training-development",
    path: "/services/training-development",
    interestValue: "Training & development",
    number: "02",
    title: "Training & Development",
    short: "Build skills. Grow capability. Lead with confidence.",
    detail:
      "Equip your people with the skills and confidence to lead, collaborate and perform at their best.",
    heroLead:
      "Every programme is shaped around your industry context, team culture, and live business challenges — ensuring participants leave with practical habits they can apply immediately.",
    slotId: "about",
    whoFor: [
      "Emerging and mid-level managers stepping into broader leadership responsibility",
      "Cross-functional teams needing stronger communication, ownership, and problem-solving",
      "Organisations investing in long-term internal capability rather than off-the-shelf workshops",
    ],
    focusAreas: [
      {
        title: "Leadership & People Management",
        summary:
          "Equip managers to set clear expectations, coach with confidence, give constructive feedback, and lead teams through change.",
      },
      {
        title: "Team Alignment & Collaboration",
        summary:
          "Break down silos between departments with shared communication frameworks, meeting discipline, and mutual accountability.",
      },
      {
        title: "Commercial & Critical Thinking",
        summary:
          "Sharpen structured problem-solving, stakeholder communication, and business acumen across operational and client-facing roles.",
      },
      {
        title: "Custom Learning Journeys",
        summary:
          "Combine pre-session discovery, interactive workshops, real workplace scenarios, and post-workshop reinforcement so learning sticks.",
      },
    ],
    deliverables: [
      "Pre-programme stakeholder discovery to tailor case studies and exercises",
      "Facilitated in-person or hybrid workshops built around active practice",
      "Participant toolkits, conversation guides, and workplace application templates",
      "Post-programme follow-up review with leadership to track capability transfer",
    ],
  },
  {
    slug: "sustainability-esg",
    path: "/services/sustainability-esg",
    interestValue: "Sustainability & ESG",
    number: "03",
    title: "Sustainability & ESG",
    short: "Create long-term value for people and planet.",
    detail:
      "Make sustainability practical with engaging ESG training that helps your organization understand its impact.",
    heroLead:
      "Make ESG more than a compliance checkbox. We help Sri Lankan organisations build a shared understanding of environmental, social, and governance priorities and connect them to everyday business decisions.",
    slotId: "sustainability",
    whoFor: [
      "Export-oriented and domestic businesses responding to evolving partner and regulatory expectations",
      "Leadership and sustainability champions seeking to embed ESG literacy across departments",
      "Organisations looking to turn environmental and social stewardship into resilient operations",
    ],
    focusAreas: [
      {
        title: "Organisation-Wide ESG Literacy",
        summary:
          "Demystify environmental, social, and governance concepts through engaging, Sri Lanka-grounded training for executives and operational teams.",
      },
      {
        title: "Materiality & Practical Priorities",
        summary:
          "Identify the environmental and social impacts that genuinely matter to your value chain, workforce, and community stakeholders.",
      },
      {
        title: "Responsible Operations & Supply Chain",
        summary:
          "Connect resource efficiency, workforce wellbeing, and ethical governance to cost discipline, brand trust, and partner readiness.",
      },
      {
        title: "Culture & Stakeholder Alignment",
        summary:
          "Build internal ownership so sustainability initiatives are understood, championed, and sustained by people at every level.",
      },
    ],
    deliverables: [
      "Tailored ESG awareness workshops for leadership and operational teams",
      "Structured mapping of key environmental, social, and governance focus areas",
      "Practical action plans integrated into existing operational workflows",
      "Internal communication and employee engagement guidance",
    ],
  },
];

export const APPROACH_STAGES = [
  {
    step: "1",
    title: "Understand",
    summary: "We listen, explore and analyse your needs.",
    description:
      "Every engagement begins with structured listening. We speak with decision-makers and frontline voices, review operational context, and pinpoint the root opportunities or barriers before proposing any solution.",
    activities: [
      "Leadership alignment and objective scoping",
      "Stakeholder conversations and context discovery",
      "Clear diagnosis of capability gaps and operational priorities",
    ],
  },
  {
    step: "2",
    title: "Design",
    summary: "We craft tailored solutions for your goals.",
    description:
      "Rather than forcing generic templates onto your organisation, we co-design strategies, governance rhythms, or learning curricula shaped around your culture, team maturity, and commercial realities.",
    activities: [
      "Tailored strategy or curriculum blueprint",
      "Practical tools and Sri Lanka-grounded scenarios",
      "Agreed milestones, ownership, and success indicators",
    ],
  },
  {
    step: "3",
    title: "Implement",
    summary: "We bring plans to life with care.",
    description:
      "Plans only create value when teams adopt them confidently. We facilitate workshops, coach leaders, and support execution in the flow of real work so momentum never stalls after kickoff.",
    activities: [
      "Facilitated workshops and working sessions",
      "Hands-on leadership coaching and roll-out support",
      "Clear internal communication and change guidance",
    ],
  },
  {
    step: "4",
    title: "Grow",
    summary: "We measure impact and support your journey.",
    description:
      "We stay engaged through reflection and follow-through — reviewing outcomes, refining practices as conditions evolve, and leaving your organisation more capable and self-reliant than before.",
    activities: [
      "Progress reviews against agreed business outcomes",
      "Refinement of team habits and leadership routines",
      "Sustained capability handover to internal champions",
    ],
  },
];

export const FAQ_ITEMS = [
  {
    category: "Working Together",
    question: "Who can benefit from Nova Advisory Partners?",
    answer:
      "We partner with organizations and teams looking to strengthen their business, develop their people or build a more thoughtful approach to sustainability. We tailor the engagement to your goals and context.",
  },
  {
    category: "Working Together",
    question: "What makes your approach different?",
    answer:
      "We are practical by design, built around you, people-powered and future-minded. That means useful ideas that work in the real world, support shaped to your goals and context, and growth with responsibility at its heart — because lasting change starts with your people.",
  },
  {
    category: "Services & Training",
    question: "Do you offer customised training programmes?",
    answer:
      "Yes. We shape learning around your people, priorities and practical needs, so the content feels relevant and can be put to use straight away.",
  },
  {
    category: "Services & Training",
    question: "Can advisory and training be combined in one engagement?",
    answer:
      "Frequently, yes. Many clients pair strategic business consultancy with targeted leadership or team development so the people tasked with delivering a new plan also have the skills and confidence to execute it.",
  },
  {
    category: "Sustainability & ESG",
    question: "How do you make ESG practical for teams just getting started?",
    answer:
      "We focus on clarity before jargon. Through interactive ESG literacy sessions and focused priority mapping, we help your leadership and staff see how environmental, social, and governance practices connect directly to daily operations and long-term resilience.",
  },
  {
    category: "Working Together",
    question: "Where do you work and do you deliver in person or remotely?",
    answer:
      "Based in Maharagama, Sri Lanka, we work closely with organisations across the island — delivering in-person workshops and advisory sessions alongside flexible hybrid or virtual collaboration when helpful.",
  },
  {
    category: "Getting Started",
    question: "How long does a typical engagement last?",
    answer:
      "Duration depends on scope. Focused training interventions may run over several weeks including discovery and follow-up, while strategic consultancy or ESG capability programmes typically span one to several quarters.",
  },
  {
    category: "Getting Started",
    question: "How can we get started?",
    answer:
      "Reach out with a little about what you are working toward. We will arrange a conversation to understand your needs and explore the right next step together.",
  },
];
