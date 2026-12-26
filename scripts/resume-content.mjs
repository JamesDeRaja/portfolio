/** The words in the resume PDF. Figures match src/data/hiring.ts and src/data/portfolio.ts. */
export const resume = {
  documentTitle: "James De Raja — Senior Unity, XR and Performance Engineer",
  blockName: "JAMES DE RAJA",
  name: "James De Raja Devaraju",
  role: "Senior Unity, XR and Performance Engineer",
  email: { label: "jamesderaja@gmail.com", href: "mailto:jamesderaja@gmail.com" },
  location: "Chennai, India",
  open: "Open to remote roles and relocation",
  links: [
    { label: "jamesderaja.com", href: "https://jamesderaja.com" },
    { label: "linkedin.com/in/james-de-raja", href: "https://www.linkedin.com/in/james-de-raja/" },
    { label: "github.com/JamesDeRaja", href: "https://github.com/JamesDeRaja" },
  ],
  numbers: [
    { value: "100+", label: "mobile titles released" },
    { value: "500K+", label: "game downloads" },
    { value: "40 → 9.4 ms", label: "frame time, 10K entities" },
    { value: "5M+ a day", label: "workflow runs at Zoho" },
  ],
  summary:
    "I have built and shipped Unity mobile games since 2013, and I find out where frame time goes. My work covers CPU and GPU bottlenecks, XR frame timing at 72 and 90 Hz, and tile-based mobile GPUs, always measured before and after. Alongside it, I build integration platforms at Zoho that run millions of times a day.",
  jobs: [
    {
      title: "Independent Unity Development & R&D",
      organization: "AlphaDen, Chennai",
      period: "2013 – Present",
      points: [
        "Released **100+ mobile titles** with **500K+ downloads**, with live operations and updates for about ten.",
        "Ranked **#1 in Round 1 of Supersonic’s Global Hypercasual Competition** by lowest CPI across the full global cohort. Worked with the Voodoo, Lion Studios and Supersonic publisher pipelines.",
        "Stabilized frame pacing from an unstable 10–12 FPS to a sustained **55–60 FPS** by profiling the bottleneck and restructuring the render pipeline.",
        "Optimized 200+ gameplay systems and features to a 16.6 ms budget on tile-based mobile GPUs, using batching, GPU instancing and pooling to cut SetPass calls and remove GC spikes.",
        "Built a deterministic XR benchmark in Unity 6, URP and OpenXR that isolates fragment cost, MSAA bandwidth, submission overhead and frame pacing.",
      ],
    },
    {
      title: "Member Leadership Staff",
      organization: "Zoho, Chennai",
      period: "2017 – Present",
      points: [
        "Built Zoho CRM workflows that handle **5M+ executions a day** across 8,000+ organizations.",
        "Built **five of the ten most-used integrations** on Zoho Flow and shipped 100+ overall, including Microsoft, Google, Salesforce, QuickBooks, HubSpot and PayPal.",
        "Diagnosed a production crash in a Zoho Creator subsystem running 3M+ times a day for 2,500+ organizations, and cut its load by **70–85%** without changing the customer-facing API.",
        "Designed, built and released an environment-variable system that runs 1M+ times a day for 1,500+ organizations, with zero downtime at launch.",
        "Brought my own support load from 13+ important tickets a day down to 1–2 with an AI documentation pipeline.",
        "Mentor 6+ engineers today, including two direct reports, and 20+ in total.",
      ],
    },
  ],
  titles: [
    {
      label: "Sneaky Warrior 3D",
      href: "https://apps.apple.com/us/app/sneaky-warriour-3d/id1626719884",
      kind: "3D action, iOS and Android",
      points: [
        "Spawned skinned-mesh enemies in groups of 5, 10, 25 and 50 to match scene density, with simpler models at a distance.",
        "Raised the frame rate from below 60 to a steady **60+ FPS** on target phones.",
      ],
    },
    {
      label: "Snake Hole Puzzle",
      href: "https://play.google.com/store/apps/details?id=com.AlphaDen.SnakeHolePuzzleWormBlockBlast",
      kind: "Puzzle, Android",
      points: [
        "Wrote A* pathfinding for moving grids that stays **under 1 ms a frame**, and pooled 100+ live projectiles with zero runtime allocations.",
      ],
    },
    {
      label: "Bolt Pop 3D",
      href: "https://play.google.com/store/apps/details?id=com.AlphaDen.BoltPop3D",
      kind: "3D puzzle, Android",
      points: [
        "Turned any 3D model into a screw puzzle with runtime voxelization and automatic checks for unsolvable levels: **45+ valid levels in one weekend**.",
      ],
    },
  ],
  frame: {
    caption: "Same workload, 10,000 entities, two architectures. A 60 fps frame has 16.7 ms.",
    rows: [
      { label: "Slowest variant", ms: 40 },
      { label: "ECS/DOTS", ms: 9.4 },
    ],
  },
  studies: [
    {
      label: "Update strategies at scale",
      href: "https://jamesderaja.com/case-studies/update-strategies-scale",
      text: "Compared per-object updates, a central manager, lifecycle control and ECS/DOTS on identical behaviour.",
    },
    {
      label: "XR Performance Stress Lab",
      href: "https://jamesderaja.com/case-studies/xr-stress-lab",
      text: "Measured **+7.27 ms** of GPU time from layered transparency in stereo, confirmed in the Unity Profiler and Frame Debugger.",
    },
    {
      label: "SoftMaskPro performance study",
      href: "https://jamesderaja.com/case-studies/softmaskpro",
      text: "Traced UI masking that multiplied draw calls, with repeatable captures before and after each change.",
    },
  ],
  skills: [
    { label: "Engine and code", items: "Unity 6, C#, URP and Built-in pipelines, ECS/DOTS, Git" },
    { label: "Rendering", items: "Overdraw, MSAA, draw calls and SetPass, batching, GPU instancing, tile-based mobile GPUs" },
    { label: "XR", items: "OpenXR, stereo rendering, frame pacing and frame timing at 72 and 90 Hz" },
    { label: "Profiling", items: "Unity Profiler, Frame Debugger, RenderDoc, Xcode Instruments, Android, memory and GC" },
    { label: "Systems", items: "Java, distributed systems, REST APIs, webhooks, integration platforms, production reliability" },
  ],
  education: {
    degree: "B.E., Electrical & Electronics",
    school: "SSN College of Engineering, Chennai",
    more: "Robotics competition winner. Selected for the TATA Android Development Internship.",
  },
  closing: "This resume also comes as 10,000 blocks you can smash:",
  site: { label: "jamesderaja.com", href: "https://jamesderaja.com" },
};
