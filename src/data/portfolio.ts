import type { PortfolioCategory, PortfolioProject } from "../types";

/** Integration ownership confirmed by James; usage metrics remain CRM-specific. */
export const integrationOwnership =
  "Own and maintain integrations across all Microsoft apps, all Google apps, Zoho Projects, Zoho CRM, Zoho Creator, Salesforce, QuickBooks, HubSpot, PayPal, amoCRM, and many other applications.";

export const integrationCoverage = [
  "Microsoft & Google — all Microsoft app integrations and all Google app integrations.",
  "Zoho — Projects, CRM, Creator, and other Zoho integrations.",
  "CRM & customer platforms — Salesforce, HubSpot, amoCRM, and more.",
  "Finance & payments — QuickBooks, PayPal, and other integrations.",
];


export const resumeHref =
  "/resume/viewer.html?file=JamesDeRaja_Resume_Unity-Rendering-Performance.pdf";
export const resumeDownloadHref =
  "/resume/JamesDeRaja_Resume_Unity-Rendering-Performance.pdf";
export const siteDescription =
  "James De Raja — Unity, XR, and performance engineering. 100+ released mobile titles, 500K+ downloads, and documented CPU/GPU profiling studies in Unity, URP, OpenXR, and ECS/DOTS. Explore shipped games, experiments, and resume.";

export const categories: PortfolioCategory[] = [
  {
    slug: "zoho",
    title: "Zoho & Systems",
    shortTitle: "Systems",
    icon: "systems",
    accent: "green",
    eyebrow: "01 / Enterprise engineering",
    headline: "The plumbing nobody notices — until it breaks.",
    description:
      "Every day, thousands of businesses trust that when something happens in one app, the right thing happens in another. As Member Leadership Staff at Zoho, I own the Zoho Flow integrations that make that true — across Microsoft and Google apps, Zoho products, Salesforce, QuickBooks, HubSpot, PayPal, amoCRM, and many more.",
    summary:
      "Distributed systems, integration platforms, production reliability, and leadership.",
    metrics: [
      { value: "5M+", label: "daily CRM workflow executions" },
      { value: "8,000+", label: "organizations · CRM workflows" },
      { value: "100+", label: "integrations shipped" },
      { value: "5 of top 10", label: "most-used Zoho Flow integrations built" },
    ],
    sections: [
      {
        title: "One engineer, a whole ecosystem of APIs.",
        body: integrationOwnership,
        points: integrationCoverage,
      },
      {
        title: "Five of the ten integrations people use most.",
        body: "Built five of the ten most-used integrations on Zoho Flow and shipped 100+ integrations overall. Within this broader ownership, the Zoho CRM integration alone handles 5M+ daily executions across 8,000+ organizations.",
      },
      {
        title: "A crash, 2,500+ organizations, and a 70–85% load cut.",
        body: "Diagnosed production crash impact in a Zoho Creator subsystem handling 3M+ executions per day across 2,500+ organizations. Reduced system load by 70–85% while preserving the customer-facing API contract. The work connects fault isolation to a correction that customers could adopt without rewriting their workflows.",
      },
      {
        title: "Shipping a platform feature with zero incidents.",
        body: "Owned design, implementation, testing, and release of an environment-variable system handling 1M+ executions per day across 1,500+ organizations. The published rollout account records zero downtime, no launch incidents, and no customer-reported issues after release.",
      },
      {
        title: "From 13+ support tickets a day to one or two.",
        body: "Built an AI-powered documentation pipeline to generate structured implementation documentation. The published experience reports a reduction in my developer-support workload from 13+ important tickets per day to 1–2, alongside a substantial reduction in the content team’s app-review backlog. The practical result was less repeated explanation between implementation, review, and support.",
      },
      {
        title: "Engineering leadership that compounds.",
        body: "Mentors 6+ active mentees, including two direct reports, with a total mentorship footprint of 20+ engineers across Zoho product teams.",
        points: [
          "Java and high-scale distributed systems",
          "Distributed REST APIs and webhooks",
          "Production reliability and fault isolation",
          "Integration platform design and engineering mentorship",
        ],
      },
    ],
  },
  {
    slug: "games",
    title: "Games",
    shortTitle: "Games",
    icon: "games",
    accent: "orange",
    eyebrow: "02 / Independent game development",
    headline: "100+ games shipped. Each one had to earn its install.",
    description:
      "Since 2013, through AlphaDen, I’ve built, shipped, measured, and improved mobile games — often in publisher pipelines where a game’s future is decided in days, by how real players respond to it.",
    summary:
      "Published titles, publisher collaborations, and the craft of making games.",
    metrics: [
      { value: "Since 2013", label: "Unity & game development" },
      { value: "500K+", label: "total game downloads" },
      { value: "100+", label: "released mobile titles" },
      { value: "~10", label: "titles supported in live ops" },
    ],
    sections: [
      {
        title: "Built to be played.",
        body: "Released 100+ mobile titles through publisher-style production and testing pipelines, with post-launch improvement work across approximately ten titles. Experience includes pipelines with Voodoo, Lion Studios, and Supersonic.",
      },
      {
        title: "#1 in Round 1. Measured by CPI.",
        body: "Ranked #1 in Round 1 of Supersonic’s Global Hypercasual Competition with the lowest CPI across the full global cohort. Built 50+ commissioned prototypes for hypercasual publishers including Voodoo, Lion Studios, and Supersonic. These are publisher testing and production pipelines, where an understandable first interaction and a measurable player response matter together.",
        points: ["CPI measures the cost of acquiring a player in the publisher’s test.", "D1 retention asks whether a player returns the next day.", "First-time user experience and playtime help explain what happens after the install."],
      },
      {
        title: "When a 2 GB phone is the target, every frame is a negotiation.",
        body: "The published AlphaDen experience includes a static-geometry mesh-combining pipeline with approximately 80% fewer draw calls, while keeping interactable objects separate. Object pooling and allocation-free update loops addressed frame-time spikes on devices with 2 GB RAM. These results belong to those implementations; the controlled Game Labs studies document separate workloads.",
      },
      {
        title: "Production informs the next experiment.",
        body: "Mobile performance, frame pacing, UI rendering cost, and ECS/DOTS scaling shape the work. Published games belong here; controlled experiments and profiler-backed findings live in Game Labs.",
      },
    ],
  },
  {
    slug: "game-labs",
    title: "Game Labs",
    shortTitle: "Game Labs",
    icon: "labs",
    accent: "blue",
    eyebrow: "03 / Performance research",
    headline: "Every millisecond has a story. These experiments find it.",
    description:
      "Controlled experiments that take a frame apart: XR rendering, ECS/DOTS scaling, frame pacing, and GPU cost. Every result comes with its workload, its comparison, and the profiler capture behind it.",
    summary:
      "Rendering experiments, architecture comparisons, and profiler-backed evidence.",
    metrics: [
      { value: "10K", label: "entities · four architecture variants" },
      { value: "40 → 9.4 ms", label: "reported frame-time comparison" },
      { value: "+7.27 ms", label: "GPU cost · stereo overdraw + MSAA 4×" },
      { value: "66 → 136 FPS", label: "10K identical meshes · instancing" },
    ],
    sections: [
      {
        title: "Same 10,000 entities. Four very different bills.",
        points: ["Lifecycle control establishes a rendering and scene-management floor with passive enemies.", "Per-object updates expose the cost of thousands of MonoBehaviour dispatches.", "A central manager changes update ownership; ECS/DOTS changes data organization and execution."],
        body: "Four architecture variants were compared under the same 10K-entity workload. The best reported frame-time result was 40 ms → 9.4 ms; reported throughput was 24 FPS → 106 FPS. These are recorded measurements, not exact reciprocal conversions.",
      },
      {
        title: "The cost you can’t see in the scene.",
        body: "Transparent overdraw under MSAA 4× produced a +7.27 ms GPU cost increase in stereo rendering. Moving 10K identical meshes to GPU instancing improved throughput from 66 FPS to 136 FPS in the recorded test.",
      },
      {
        title: "A good average can still feel terrible.",
        body: "An XR compositor expects a frame at a deadline: approximately 13.89 ms at 72 Hz or 11.11 ms at 90 Hz. Averages can conceal intermittent misses, so the timing studies inspect cadence, variance, and spikes. Unity Profiler establishes the CPU/GPU behavior; Frame Debugger checks the actual passes and draw state behind a rendering hypothesis.",
      },
      {
        title: "Read the experiment, not just the number.",
        body: "Each finding links to its original study or lab page for workload, setup, profiler captures, and limitations. Results describe those test conditions; they are not universal performance guarantees. Hardware details are included where recorded in the original evidence.",
      },
    ],
  },
  {
    slug: "projects",
    title: "Projects",
    shortTitle: "Projects",
    icon: "projects",
    accent: "purple",
    eyebrow: "04 / Independent explorations",
    headline: "Browser tools, apps, and experiments.",
    description:
      "Turn a file into printable data, personalize a meme, or explore how a layout adapts to the space it has.",
    summary:
      "Browser utilities, AI applications, and interactive experiments.",
    metrics: [],
    sections: [
      {
        title: "Preserve work where it happens.",
        body: "FormTime Machine explores a deliberately browser-local utility: capture supported form state, organize versions, and restore a draft with a report of skipped fields. JSON backup provides an explicit export path. Its project page explains the storage boundary and the limits of restoring changing web pages.",
      },
      {
        title: "Turn a file into something you can print.",
        body: "PaperDrive encodes a file as a printable black-and-white image and decodes it back into the original file in your browser.",
      },
      {
        title: "Use AI where an explanation helps.",
        body: "MatchAI explores onboarding and generated compatibility explanations. Its public repository is the artifact to inspect. The project is an exploration of product behavior, not a claim of validated matching accuracy.",
      },
    ],
  },
  {
    slug: "college",
    title: "College",
    shortTitle: "College",
    icon: "college",
    accent: "rose",
    eyebrow: "05 / Where it started",
    headline: "Before the scale, there was a line-following robot.",
    description:
      "B.E., Electrical & Electronics — SSN College of Engineering, Chennai. Where the habits started: a robot that had to stay on its line, a medical device that had to talk to a phone, and two small games that found 75K+ players.",
    summary: "Robotics, internships, early games, and engineering foundations.",
    metrics: [
      { value: "Winner", label: "Line Follower Robotics Competition" },
      { value: "8 players", label: "multiplayer Android game" },
      { value: "25K+", label: "multiplayer game downloads" },
      { value: "<2 MB", label: "Java game · 50K+ downloads" },
    ],
    sections: [
      {
        title: "Control loops before game loops.",
        body: "Won the Line Follower Robotics Competition, working with real-time embedded control and sensor feedback systems.",
      },
      {
        title: "Selected for TATA Android Development Internship.",
        body: "Selected for the TATA Android Development Internship, an early milestone in Android development.",
      },
      {
        title: "Connecting a medical device to Android and the cloud.",
        body: "Interned at an IIT-affiliated medical device company. Implemented BLE-to-Android communication and cloud synchronization, and optimized performance-critical code paths.",
      },
      {
        title: "Small footprint. Real players.",
        body: "Built an Android multiplayer game supporting up to eight players and reaching 25K+ downloads. Also developed a lightweight Java mobile game under 2 MB that reached 50K+ downloads.",
      },
    ],
  },
];

export const portfolioProjects: PortfolioProject[] = [
  {
    slug: "castlewar",
    title: "CastleWar",
    summary: "Build your own toy-brick castle, command tiny defenders, and blast through enemy forts in a free 3D castle-building and siege browser game.",
    categories: ["games"],
    tags: ["Browser game", "Castle building", "Siege"],
    status: "Released",
    featured: true,
    media: {
      src: "/images/projects/castlewar-banner.jpg",
      alt: "CastleWar: blue toy soldiers launch a rocket at a pink brick castle beneath the words Build. Aim. Boom!",
      caption: "Build. Aim. Boom!",
    },
    links: [{ label: "Play CastleWar", href: "https://castlewar.jamesderaja.com/" }],
    sections: [{
      title: "Build. Aim. Boom!",
      body: "Build a toy-brick castle, command your defenders, and take aim at enemy forts. Play CastleWar for free in your browser, then explore more games and experiments in the project collection.",
    }],
  },
  {
    slug: "zoho-creator-reliability",
    media: { src: "/images/projects/zoho-creator-reliability.svg", alt: "Production fault isolation and reported 70–85% system load reduction", caption: "Reported result · illustrative load profile" },
    title: "Production fault isolation",
    summary:
      "Diagnosed crash impact in a Zoho Creator subsystem serving 2,500+ organizations at 3M+ executions per day.",
    categories: ["zoho"],
    tags: ["Zoho Creator", "Reliability", "Fault isolation"],
    sections: [
      {
        title: "Understand the failure under production load.",
        body: "Diagnosed production crash impact in a Zoho Creator subsystem handling 3M+ executions per day across 2,500+ organizations. This work sits within high-scale distributed systems and production reliability constraints.",
      },
    ],
  },
  {
    slug: "zoho-environment-variables",
    media: { src: "/images/projects/zoho-environment-variables.svg", alt: "Configuration, execution, and operation of the environment-variable system", caption: "Conceptual platform workflow" },
    title: "Environment variables at scale",
    summary:
      "An environment-variable system handling 1M+ daily executions across 1,500+ organizations.",
    categories: ["zoho"],
    tags: ["Java", "Platform engineering", "High-scale systems"],
    sections: [
      {
        title: "A shared capability under real traffic.",
        body: "Built an environment-variable system handling 1M+ executions per day across 1,500+ organizations.",
      },
    ],
  },
  {
    slug: "college-multiplayer-android",
    media: { src: "/images/projects/college-multiplayer-android.svg", alt: "Eight player nodes around a shared Android multiplayer game", caption: "Project concept · not gameplay" },
    title: "Eight-player Android game",
    summary:
      "An early multiplayer Android game supporting up to eight players and reaching 25K+ downloads.",
    categories: ["college"],
    tags: ["Android", "Multiplayer"],
    sections: [
      {
        title: "Multiplayer, built during college.",
        body: "Built a multiplayer Android game supporting up to eight players. The game reached 25K+ downloads.",
      },
    ],
  },
  {
    slug: "college-java-game",
    media: { src: "/images/projects/college-java-game.svg", alt: "Java mobile game footprint below 2 MB with 50K+ downloads", caption: "Project concept · not gameplay" },
    title: "A mobile game under 2 MB",
    summary:
      "A lightweight Java mobile game that reached 50K+ downloads with a footprint below 2 MB.",
    categories: ["college"],
    tags: ["Java", "Mobile", "Small footprint"],
    sections: [
      {
        title: "Building within a small footprint.",
        body: "Developed a lightweight Java mobile game under 2 MB during college. It reached 50K+ downloads.",
      },
    ],
  },
  {
    slug: "zoho-integration-platforms",
    media: { src: "/images/projects/zoho-integration-platforms.svg", alt: "Across the integration boundary: trigger, workflow, and action", caption: "Conceptual integration workflow" },
    title: "Integration platforms at Zoho",
    summary:
      "Integration ownership across Microsoft, Google, Zoho, Salesforce, finance, and payment applications. Zoho CRM alone serves 8,000+ organizations at 5M+ daily executions.",
    categories: ["zoho"],
    tags: ["Java", "Distributed systems", "REST APIs"],
    featured: true,
    sections: [
      {
        title: "Ownership across the integration ecosystem.",
        body: integrationOwnership,
        points: integrationCoverage,
      },
      {
        title: "Engineering for production.",
        body: "As Member Leadership Staff, built and maintained Zoho CRM module workflows handling 5M+ daily executions across 8,000+ organizations.",
      },
      {
        title: "Integrations people use.",
        body: "Built five of the ten most-used integrations on Zoho Flow and shipped 100+ integrations overall. Focus areas include REST APIs, webhooks, production reliability, and fault isolation.",
      },
    ],
  },
  {
    slug: "chess",
    preview: {
      label: "Play Pocket Shuffle Chess",
      url: "https://pocketshuffle.com/",
      localSrc: "http://127.0.0.1:5173/bot",
    },
    title: "Pocket Shuffle Chess",
    summary:
      "A live browser chess game on a compact 5×6 board, with shuffled starting positions, daily setups, AI practice, and online play.",
    categories: ["games"],
    tags: ["Browser game", "5×6 chess", "Multiplayer"],
    status: "Released",
    current: true,
    media: {
      src: "/images/games/pocket-shuffle.png",
      alt: "Pocket Shuffle Chess official artwork showing its compact board and chess pieces",
      caption: "Playable browser game",
    },
    gallery: [
      {
        src: "/images/games/pocket-shuffle-gameplay.png",
        alt: "Pocket Shuffle Chess active match on a 5×6 board",
        caption: "Gameplay screenshot from the published itch.io project",
      },
    ],
    links: [
      {
        label: "Play Pocket Shuffle Chess",
        href: "https://pocketshuffle.com/",
      },
      {
        label: "itch.io project",
        href: "https://jamesderaja.itch.io/pocket-shuffle-chess",
      },
    ],
    sections: [
      {
        title: "Compact chess with replayable setups.",
        body: "Pocket Shuffle Chess uses a five-file, six-rank board with seeded, mirrored starting positions. Daily setups and custom seeds make positions reproducible and shareable.",
      },
      {
        title: "Multiple ways to play.",
        body: "Play against the computer, find an online opponent, challenge a friend, or play together on one device. The public game also includes puzzles, a board editor, and game review.",
      },
    ],
  },
  {
    slug: "chess-mosaic",
    title: "Chess Mosaic",
    summary:
      "A chess painting puzzle: place every piece, paint every tile, and keep rival colours from capturing each other.",
    categories: ["games"],
    tags: ["Browser game", "Chess", "Logic puzzles"],
    status: "Released",
    media: {
      src: "/images/projects/chess-mosaic-gameplay-banner-v3.webp",
      alt: "Chess Mosaic banner with bold forest-green lettering beside colorful rounded puzzle tiles and sticker-style knight and king pieces",
      caption: "Gameplay illustration · paint the board",
    },
    links: [
      { label: "Play Chess Mosaic", href: "https://mosaic.jamesderaja.com/" },
    ],
    sections: [
      {
        title: "Chess movement becomes a painting puzzle.",
        body: "Place chess pieces on a shaped board to paint its tiles. Each piece follows its movement pattern: rooks paint straight lines until a piece or gap stops them. Complete the mosaic by placing every piece and painting every tile, while keeping rival colours from capturing each other.",
      },
      {
        title: "A quiet space to work out the next move.",
        body: "A soft paper-garden presentation keeps the focus on the board. Undo, redo, restart, and hints help you explore placements and revise your solution in the browser.",
      },
    ],
  },
  {
    slug: "wrecksite",
    title: "Wrecksite 3D",
    summary:
      "Turn any website into a destructible 3D voxel tower. Blast through pages, evolve your weapons, collect coins, and find hidden treasure.",
    categories: ["games"],
    tags: ["Browser game", "3D voxels", "Destruction"],
    status: "Released",
    media: {
      src: "/images/projects/wrecksite.png",
      alt: "Wrecksite 3D artwork showing a colorful voxel webpage exploding into flying tiles",
      caption: "Destroy any website in your browser",
    },
    links: [
      {
        label: "Play Wrecksite 3D",
        href: "https://wrecksite.jamesderaja.com/",
      },
    ],
    sections: [
      {
        title: "A website becomes the playground.",
        body: "Wrecksite 3D turns websites into destructible voxel towers. Blast through the pages, evolve your weapons, collect coins, and hunt for hidden treasure in a free browser game.",
      },
    ],
  },
  {
    slug: "sneaky-warrior-3d",
    gallery: [
      {
            "src": "/images/games/sneaky-warrior-iphone-1.jpg",
            "alt": "Sneaky Warrior 3D published iPhone gameplay — App Store screenshot 1 of 7",
            "caption": "01 / Published iPhone gameplay"
      },
      {
            "src": "/images/games/sneaky-warrior-iphone-2.jpg",
            "alt": "Sneaky Warrior 3D published iPhone gameplay — App Store screenshot 2 of 7",
            "caption": "02 / Published iPhone gameplay"
      },
      {
            "src": "/images/games/sneaky-warrior-iphone-3.jpg",
            "alt": "Sneaky Warrior 3D published iPhone gameplay — App Store screenshot 3 of 7",
            "caption": "03 / Published iPhone gameplay"
      },
      {
            "src": "/images/games/sneaky-warrior-iphone-4.jpg",
            "alt": "Sneaky Warrior 3D published iPhone gameplay — App Store screenshot 4 of 7",
            "caption": "04 / Published iPhone gameplay"
      },
      {
            "src": "/images/games/sneaky-warrior-iphone-5.jpg",
            "alt": "Sneaky Warrior 3D published iPhone gameplay — App Store screenshot 5 of 7",
            "caption": "05 / Published iPhone gameplay"
      },
      {
            "src": "/images/games/sneaky-warrior-iphone-6.jpg",
            "alt": "Sneaky Warrior 3D published iPhone gameplay — App Store screenshot 6 of 7",
            "caption": "06 / Published iPhone gameplay"
      },
      {
            "src": "/images/games/sneaky-warrior-iphone-7.jpg",
            "alt": "Sneaky Warrior 3D published iPhone gameplay — App Store screenshot 7 of 7",
            "caption": "07 / Published iPhone gameplay"
      }
],
    media: {
      src: "/images/games/sneaky-warrior.jpg",
      alt: "Sneaky Warrior 3D official App Store artwork",
      fit: "contain",
      caption: "App Store artwork",
    },
    title: "Sneaky Warrior 3D",
    summary:
      "Published mobile stealth action on iOS. The shipped game informs a separate, performance-focused next iteration.",
    categories: ["games"],
    tags: ["Unity", "iOS", "Stealth action"],
    status: "Released",
    detailPath: "/case-studies/sneaky-warrior-3d",
    legacyPaths: ["/case-studies/published-mobile-projects"],
    links: [
      {
        label: "App Store",
        href: "https://apps.apple.com/us/app/sneaky-warriour-3d/id1626719884",
      },
    ],
  },
  {
    slug: "sneaky-warrior-next",
    media: {
      src: "/case-studies/update-strategies/D/D_ECSUpdate_10000_HighFire_HUD.png",
      alt: "Performance R&D benchmark capture showing the 10,000-entity ECS workload",
      caption: "R&D benchmark capture",
    },
    title: "Sneaky Warrior · next iteration",
    summary:
      "A performance-focused stealth action R&D project exploring mobile performance, XR rendering, and ECS-scale simulation.",
    categories: ["games", "game-labs"],
    tags: ["Unity", "R&D", "Performance"],
    status: "In development",
    current: true,
    sections: [
      {
        title: "A new iteration, grounded in shipped work.",
        body: "Building the next iteration of Sneaky Warrior as a performance-focused stealth action R&D project. Sneaky Warrior 3D is already live on iOS; the next iteration is distinct from the released title.",
      },
    ],
  },
  {
    slug: "ecs-update-strategies",
    measurement: {
      workload: "10K entities",
      conditions: "Four architecture variants under the same workload",
    },
    title: "10,000 entities. Four architectures.",
    summary:
      "A matched-workload comparison of update strategies. Best reported frame time: 40 ms → 9.4 ms.",
    categories: ["game-labs"],
    tags: ["ECS / DOTS", "Burst", "CPU profiling"],
    featured: true,
    detailPath: "/case-studies/update-strategies-scale",
    media: {
      src: "/case-studies/update-strategies/D/D_ECSUpdate_10000_HighFire_HUD.png",
      alt: "ECS variant capture showing the 10,000-entity workload and runtime metrics",
    },
  },
  {
    slug: "xr-stress-lab",
    measurement: {
      workload: "Transparent overdraw in stereo rendering",
      conditions: "MSAA 4×; compare baseline and stress captures",
    },
    title: "XR Performance Stress Lab",
    summary:
      "Stereo rendering, transparent overdraw, MSAA, and submission cost examined through controlled Unity experiments.",
    categories: ["game-labs"],
    tags: ["Unity 6", "URP", "OpenXR"],
    detailPath: "/case-studies/xr-stress-lab",
    media: {
      src: "/case-studies/xr-stress-lab/overdraw-heatmap.png",
      alt: "Unity overdraw visualization from the XR Performance Stress Lab",
    },
    links: [
      {
        label: "Source",
        href: "https://github.com/JamesDeRaja/XRPerformanceLab",
      },
    ],
  },
  {
    slug: "softmaskpro",
    media: { src: "/lab/SoftMaskPro_ScenarioC_Profiler.png", alt: "Unity Profiler capture for the SoftMaskPro UI masking study, scenario C", caption: "Unity Profiler · SoftMaskPro scenario C" },
    title: "SoftMaskPro rendering study",
    summary:
      "Profiler-backed investigation of Unity UI masking, overdraw amplification, and CPU/GPU bottlenecks.",
    categories: ["game-labs"],
    tags: ["Unity UI", "Rendering", "Profiling"],
    detailPath: "/case-studies/softmaskpro",
    links: [
      {
        label: "Source",
        href: "https://github.com/JamesDeRaja/SoftMaskPro-Performance-Study",
      },
    ],
  },
  {
    slug: "profiling-toolkit",
    media: { src: "/images/projects/profiling-toolkit.svg", alt: "Instrumentation workflow: capture, classify, and compare frame behavior", caption: "Instrumentation workflow diagram" },
    title: "Performance & profiling toolkit",
    summary:
      "Runtime overlay and helper utilities for frame timing, memory, draw-call snapshots, and bottleneck triage.",
    categories: ["game-labs"],
    tags: ["Unity", "Instrumentation"],
    detailPath: "/case-studies/profiling-toolkit",
  },
  {
    slug: "gpu-instancing",
    media: { src: "/images/projects/gpu-instancing.svg", alt: "Recorded CPU frame times: 15.03 ms without instancing and 7.33 ms with instancing", caption: "Recorded CPU frame-time comparison" },
    measurement: {
      workload: "10K identical meshes",
      conditions: "Instanced vs non-instanced rendering",
    },
    title: "Instancing at 10K meshes",
    summary:
      "Recorded throughput improved from 66 FPS to 136 FPS when moving 10K identical meshes to GPU instancing.",
    categories: ["game-labs"],
    tags: ["GPU instancing", "Submission cost"],
    detailPath: "/lab/instancing",
  },
  {
    slug: "bolt-pop-3d",
    title: "Bolt Pop 3D",
    summary:
      "A published Android puzzle game with a voxel-based content pipeline.",
    categories: ["games"],
    tags: ["Android", "Puzzle", "Unity"],
    status: "Released",
    media: { src: "/images/Bolt.png", alt: "Bolt Pop 3D game artwork" },
    links: [
      {
        label: "Google Play",
        href: "https://play.google.com/store/apps/details?id=com.AlphaDen.BoltPop3D",
      },
    ],
    sections: [
      {
        title: "From geometry to puzzles.",
        body: "A runtime voxelisation system decomposes 3D objects into puzzle levels, paired with constraint validation for unsolvable regions. Published as Bolt Pop 3D on Android.",
      },
    ],
  },
  {
    slug: "snake-hole-puzzle",
    media: {
      src: "/images/games/snake-hole.png",
      alt: "Snake Hole Puzzle official game artwork from its AlphaDen listing",
      fit: "contain",
      caption: "Published game artwork",
    },
    title: "Snake Hole Puzzle",
    summary:
      "Worm Block Blast — published puzzle and casual game work on Android.",
    categories: ["games"],
    tags: ["Android", "Puzzle", "Unity"],
    status: "Released",
    links: [
      {
        label: "Google Play",
        href: "https://play.google.com/store/apps/details?id=com.AlphaDen.SnakeHolePuzzleWormBlockBlast",
      },
    ],
    sections: [
      {
        title: "Published mobile work.",
        body: "Snake Hole Puzzle — Worm Block Blast is part of the published AlphaDen mobile game portfolio. Work includes mobile runtime performance and allocation-conscious gameplay systems.",
      },
    ],
  },
  {
    slug: "my-bookshelf",
    title: "My Bookshelf",
    summary:
      "A personal library and reading journal for arranging books on virtual shelves, tracking your progress, and saving notes by page.",
    categories: ["projects"],
    tags: ["Web app", "Reading journal", "Offline-first"],
    status: "Released",
    media: {
      src: "/images/projects/my-bookshelf-banner.webp",
      alt: "A glowing brass lamp lights a walnut shelf with leather-bound books and a trailing plant.",
      caption: "My Bookshelf cover art",
    },
    links: [{ label: "Open My Bookshelf", href: "https://bookshelf.jamesderaja.com/" }],
    sections: [
      {
        title: "Keep the shelf and the journal together.",
        body: "Arrange your books on virtual wooden shelves, track how far you’ve read, and save favourite quotes, photos, and notes alongside their page references.",
      },
      {
        title: "Read and write offline.",
        body: "Your library is stored on your device and works offline without an account. Export it as a backup and import it when you need to restore or move your collection.",
      },
    ],
  },
  {
    slug: "shophop",
    title: "ShopHop",
    media: {
      src: "/images/projects/shophop-gameplay-banner.webp",
      alt: "ShopHop gameplay illustration showing The Biryani House storefront, food cards, and the player's red shopping basket",
      caption: "Gameplay illustration · explore the food city",
    },
    summary:
      "Explore food discovery through a walkable 3D marketplace in the browser.",
    categories: ["projects"],
    tags: ["Web", "3D", "Food discovery"],
    links: [
      { label: "Explore ShopHop", href: "https://shophop.jamesderaja.com/" },
    ],
    sections: [
      {
        title: "Take a stroll. Find your next craving.",
        body: "ShopHop turns food discovery into a walkable 3D marketplace. Explore the live experience in your browser.",
      },
    ],
  },
  {
    slug: "adaptive-layout-lab",
    title: "Adaptive Layout Lab",
    media: {
      src: "/images/projects/adaptive-layout-lab-banner.webp",
      alt: "Sculptural component tiles rearranging inside wide, square, and narrow layout frames",
      caption: "Illustrated concept · space sets the rules",
    },
    summary:
      "An interactive playground for a deterministic, framework-independent layout solver driven by available space and declared geometry.",
    categories: ["projects"],
    tags: ["Web", "Responsive layouts", "Layout solver"],
    links: [
      {
        label: "Explore Adaptive Layout Lab",
        href: "https://floorplan.jamesderaja.com/",
      },
    ],
    sections: [
      {
        title: "Let available space choose the layout.",
        body: "Adjust dimensions and layout rules to explore how the solver selects the richest enabled version that fits. The playground makes width, height, and declared geometry explicit rather than relying on device names.",
      },
    ],
  },
  {
    slug: "break-the-news",
    title: "Break the News",
    summary:
      "Hide a message, pick an occasion, and share a surprise someone can smash, burn, or blast open.",
    categories: ["projects"],
    tags: ["Web", "Interactive surprises", "Shareable links"],
    status: "Released",
    media: {
      src: "/images/projects/break-the-news.png",
      alt: "Break the News published surprise-sharing artwork",
      caption: "Create and share an interactive surprise",
    },
    links: [
      {
        label: "Try Break the News",
        href: "https://breakthenews.jamesderaja.com/",
      },
    ],
    sections: [
      {
        title: "Make the reveal part of the message.",
        body: "Write a message, optionally add names, and choose an occasion such as big news, a birthday, love, or a mystery. Preview the surprise, then share a link so the recipient can break it open. No sign-up is required.",
      },
    ],
  },
  {
    slug: "switch-gremlin",
    title: "Switch Gremlin",
    summary:
      "A browser game with one deceptively simple goal: turn every switch on while the gremlin inside has other plans.",
    categories: ["games"],
    tags: ["Browser game", "Switches", "Mischief"],
    status: "Released",
    media: {
      src: "/images/projects/switch-gremlin-banner.webp",
      alt: "A mischievous gremlin peeking from a three-switch box in a sunny yellow clay world",
      caption: "Illustrated game concept · outwit the gremlin",
    },
    links: [
      {
        label: "Play Switch Gremlin",
        href: "https://switchgremlin.jamesderaja.com/",
      },
    ],
    sections: [
      {
        title: "One box. Every switch on.",
        body: "Switch Gremlin turns a box of switches into a playful challenge. The objective is to turn them all on, but the gremlin inside interferes with your progress. Open the live game to try it in your browser.",
      },
    ],
  },
  {
    slug: "memedna",
    media: {
      src: "/images/projects/memedna-banner.webp",
      alt: "A fan of illustrated meme cards with cartoon reaction faces and swipe arrows",
      caption: "Illustration of the swipeable meme deck",
    },
    title: "MemeDNA",
    summary:
      "Put a friend's name in a meme, swipe through the deck, and share your favorites.",
    categories: ["projects"],
    tags: ["Browser tool", "Personalized memes", "Social sharing"],
    links: [
      { label: "Open MemeDNA", href: "https://memedna.jamesderaja.com" },
    ],
    sections: [
      {
        title: "Put anyone in a meme.",
        body: "Type a name to personalize the memes and add friends if you want to include more people. Swipe left for the next meme or right to share. The deck supports English, Hinglish, Hindi, and Tamil.",
      },
    ],
  },
  {
    slug: "paperdrive",
    media: {
      src: "/images/projects/paperdrive-banner.webp",
      alt: "Blue arrows connect a digital file icon and a sheet of paper printed with a black-and-white pixel grid",
      caption: "Illustration of the file-to-paper round trip",
    },
    title: "PaperDrive",
    summary:
      "Turn a file into a printable black-and-white image and recover the exact original file in your browser.",
    categories: ["projects"],
    tags: ["Browser tool", "File encoding", "Local processing"],
    links: [
      { label: "Open PaperDrive", href: "https://paperdrive.jamesderaja.com" },
    ],
    sections: [
      {
        title: "Store a file on paper.",
        body: "Convert a file into a black-and-white image you can save or print. PaperDrive can decode the image back into the original file, with both steps running entirely in your browser.",
      },
    ],
  },
  {
    slug: "form-time-machine",
    media: { src: "/images/projects/form-time-machine-banner.webp", alt: "Saved browser form versions along a rewind path with a restore control", caption: "Illustrated concept · recover your draft" },
    title: "FormTime Machine",
    summary:
      "A local-first Chrome extension for saving, finding, and restoring versions of web forms.",
    categories: ["projects"],
    tags: ["TypeScript", "Chrome extension", "Local-first"],
    featured: true,
    links: [
      {
        label: "Source & installation",
        href: "https://github.com/JamesDeRaja/FormTimeMachine",
      },
    ],
    sections: [
      {
        title: "Keep the draft you already wrote.",
        body: "Captures text fields, selects, checkbox/radio states, and contenteditable blocks. Snapshots support titles, tags, search, and JSON backup import/export. Storage stays local in the browser.",
      },
      {
        title: "A practical boundary.",
        body: "This is a form snapshot tool. It cannot restore passwords, file inputs, or server-side state. Changes to page structure can reduce restore accuracy; restore reports show missing or skipped fields.",
      },
    ],
  },
  {
    slug: "match-ai",
    media: { src: "/images/projects/match-ai-banner.webp", alt: "Two sculpted profiles connected by shared interests and a compatibility explanation", caption: "Illustrated concept · find common ground" },
    title: "MatchAI",
    summary:
      "An AI-assisted connection application exploring onboarding, profiles, and compatibility explanations.",
    categories: ["projects"],
    tags: ["AI", "React", "TypeScript"],
    links: [
      { label: "Source", href: "https://github.com/JamesDeRaja/MatchAI" },
    ],
    sections: [
      {
        title: "Exploring AI-assisted connections.",
        body: "The public project describes AI-driven onboarding to build a profile and suggest compatible connections with generated explanations. The repository includes chat, exploration, and AI service integrations.",
      },
    ],
  },
  {
    slug: "kanji-calculator",
    media: { src: "/images/projects/kanji-calculator.svg", alt: "Pink and blue Kanji Calculator artwork with customizable keys and color palettes", caption: "Illustrated preview · customize the calculator in the live demo" },
    title: "Kanji Calculator",
    summary:
      "An interactive browser calculator and calculator construction kit.",
    preview: {
      label: "Try Kanji Calculator",
      url: "/demos/kanji-calculator/index.html",
      src: "/demos/kanji-calculator/index.html",
      isolated: true,
    },
    categories: ["projects"],
    tags: ["Web"],
    links: [
      {
        label: "Source",
        href: "https://github.com/JamesDeRaja/KanjiCalaculator",
      },
    ],
    sections: [
      {
        title: "An interactive calculator.",
        body: "Use the calculator in the preview above, or open it in a separate tab for a larger workspace. The public source is available on GitHub.",
      },
    ],
  },
  {
    slug: "bunk",
    preview: {
      label: "Play Bonkadoodle",
      url: "https://bonkadoodle.jamesderaja.chatgpt.site",
      src: "https://bonkadoodle.jamesderaja.chatgpt.site",
      localSrc: "http://127.0.0.1:5191/",
    },
    media: {
      src: "/images/games/bonkadoodle-cover.png",
      alt: "Bonkadoodle — Tiny Army. Big Bonk. Artwork featuring four cartoon fighters on a yellow background",
      caption: "Browser army auto-battler",
    },
    title: "Bonkadoodle",
    summary:
      "A browser army auto-battler built with TypeScript, React, and Canvas 2D. Recruit, merge, and send a squad into battle.",
    categories: ["games"],
    tags: ["TypeScript", "React", "Canvas 2D"],
    current: true,
    links: [
      {
        label: "Play Bonkadoodle",
        href: "https://bonkadoodle.jamesderaja.chatgpt.site",
      },
    ],
    sections: [
      {
        title: "Build an army. Watch it battle.",
        body: "Bonkadoodle combines recruit selection and three-of-a-kind merges with Canvas 2D battles. Its simulation uses seeded randomness and a fixed update step, with pooled projectiles and cached visual assets.",
      },
    ],
  },
];

export const labLinks = [
  { title: "Overdraw", href: "/lab/overdraw" },
  { title: "MSAA", href: "/lab/msaa" },
  { title: "MSAA × overdraw", href: "/lab/msaa-overdraw" },
  { title: "GPU instancing", href: "/lab/instancing" },
  { title: "Frame pacing", href: "/lab/frame-pacing" },
  { title: "Frame pacing vs FPS", href: "/lab/frame-pacing-vs-fps" },
  { title: "XR frame timing", href: "/lab/xr-frame-timing" },
  { title: "Stereo overdraw", href: "/lab/overdraw-stereo" },
];
export const career = [
  {
    period: "College",
    title: "Engineering foundations",
    body: "Electrical & Electronics at SSN, robotics, Android, and early published games.",
    href: "/college",
  },
  {
    period: "Since 2013",
    title: "Independent game development",
    body: "AlphaDen · Unity, published mobile games, and performance research.",
    href: "/games",
  },
  {
    period: "Since 2017",
    title: "Enterprise systems at Zoho",
    body: "Integration platforms, distributed systems, production reliability, and mentorship.",
    href: "/zoho",
  },
];
export function projectHref(project: PortfolioProject) {
  return project.detailPath ?? `/projects/${project.slug}`;
}
