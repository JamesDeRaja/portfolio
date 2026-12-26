export const hiringProfile = {
  name: "James De Raja",
  title: "Software Engineer | Distributed Systems & Integration Platforms",
  currentRole: "Member Leadership Staff at Zoho",
  location: "Chennai, India",
  email: "jamesderaja@gmail.com",
  contactHref:
    "mailto:jamesderaja@gmail.com?subject=Engineering%20opportunity%20%E2%80%94%20James%20De%20Raja",
  contactOptions: [
    {
      label: "Open my mail app",
      href: "mailto:jamesderaja@gmail.com?subject=Engineering%20opportunity%20%E2%80%94%20James%20De%20Raja",
    },
    {
      label: "Write in Gmail",
      href: "https://mail.google.com/mail/?view=cm&fs=1&to=jamesderaja@gmail.com&su=Engineering%20opportunity%20%E2%80%94%20James%20De%20Raja",
    },
    { label: "Message on LinkedIn", href: "https://www.linkedin.com/in/james-de-raja/" },
  ],
  summary:
    "Software engineer at Zoho since 2017, building Java-based integration platforms and distributed systems under production reliability constraints. Experience spans workflows handling millions of daily executions, widely used integrations, fault isolation, and engineering mentorship.",
  focusRoles: [
    {
      title: "Senior Unity Engineer",
      description: "Mobile game development, C# architecture, publisher iteration, and post-launch improvements.",
      href: "/games",
    },
    {
      title: "Unity Performance Engineer",
      description: "CPU/GPU bottleneck isolation, ECS/DOTS comparisons, and profiler-backed optimization.",
      href: "/case-studies/update-strategies-scale",
    },
    {
      title: "XR Performance Engineer",
      description: "Unity 6, URP, and OpenXR research into overdraw, MSAA cost, and frame pacing.",
      href: "/case-studies/xr-stress-lab",
    },
  ],
  // Publisher pipelines and enterprise experience are distinct relationships.
  proofPoints: ["Publisher pipelines: Voodoo · Lion Studios · Supersonic", "Production systems: Zoho"],
  skills: ["Unity / C#", "URP / OpenXR", "CPU / GPU profiling", "Frame pacing", "ECS / DOTS", "Mobile game development"],
  impact: [
    { value: "100+", label: "released mobile titles", context: "Independent Unity development", href: "/games" },
    { value: "500K+", label: "total game downloads", context: "Across published mobile games", href: "/games" },
    { value: "40 → 9.4 ms", label: "best reported frame time", context: "Matched 10K-entity architecture study", href: "/case-studies/update-strategies-scale" },
    { value: "5M+", label: "daily workflow executions", context: "Supporting systems experience · Zoho CRM", href: "/zoho" },
  ],
  experience: [
    {
      period: "2017–Present",
      title: "Member Leadership Staff",
      organization: "Zoho",
      href: "/zoho",
      body: "Distributed systems, integration platforms, and production reliability.",
      bullets: [
        "Own and maintain integrations across all Microsoft apps, all Google apps, Zoho Projects, Zoho CRM, Zoho Creator, Salesforce, QuickBooks, HubSpot, PayPal, amoCRM, and many other applications.",
        "Built and maintained Zoho CRM module workflows handling 5M+ daily executions across 8,000+ organizations.",
        "Built five of the ten most-used integrations on Zoho Flow and shipped 100+ integrations overall.",
        "Diagnosed production crash impact in a Zoho Creator subsystem handling 3M+ executions/day across 2,500+ organizations.",
        "Built an environment-variable system handling 1M+ executions/day across 1,500+ organizations.",
        "Mentors 6+ active mentees, including two direct reports; total mentorship footprint of 20+ engineers across Zoho product teams.",
      ],
    },
    {
      period: "2013–Present",
      title: "Independent Unity Development & R&D",
      organization: "AlphaDen",
      href: "/games",
      body: "Independent work alongside enterprise engineering; published mobile titles and performance research.",
      bullets: [
        "Released 100+ mobile titles with 500K+ total downloads; supported approximately ten titles with live operations and post-launch improvements.",
        "Worked with publisher pipelines including Voodoo, Lion Studios, and Supersonic. Ranked #1 in Round 1 of Supersonic’s Global Hypercasual Competition by lowest CPI across the full global cohort.",
      ],
    },
  ],
  selectedWork: [
    {
      title: "Integration platform engineering",
      description:
        "Java, REST APIs, webhooks, and high-scale production systems at Zoho.",
      href: "/zoho",
    },
    {
      title: "Performance research",
      description:
        "Four architecture variants at 10K entities; best reported frame time 40 ms to 9.4 ms. Setup and evidence accompany the study.",
      href: "/case-studies/update-strategies-scale",
    },
    {
      title: "FormTime Machine",
      description:
        "A TypeScript Chrome extension for local form snapshots, search, restore, and backup.",
      href: "/projects/form-time-machine",
    },
  ],
  education:
    "B.E., Electrical & Electronics — SSN College of Engineering, Chennai",
  collegeSummary:
    "Robotics competition winner; selected for the TATA Android Development Internship; medical-device internship involving BLE-to-Android communication and cloud synchronization.",
};
