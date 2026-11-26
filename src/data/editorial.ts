import { integrationOwnership, integrationCoverage } from "./portfolio";
import type { PortfolioSection } from '../types';

// These narratives expand the published portfolio and existing project notes.
// Engineering context explains constraints; it does not imply unreported results.
export const projectStories: Record<string, PortfolioSection[]> = {
  'zoho-integration-platforms': [
    { title: 'Ownership across the integration ecosystem.', body: integrationOwnership, points: integrationCoverage },
    { title: 'One workflow connects several failure domains.', body: 'An integration platform sits between products with different APIs, authentication models, data structures, and release schedules. The engineering problem is making those boundaries useful to customers while keeping existing workflows dependable under real traffic.', points: ['Zoho CRM workflows handle 5M+ daily executions across 8,000+ organizations.', '100+ integrations shipped across the platform; five of the ten most-used integrations were designed and built by me.', 'This ownership spans Microsoft and Google apps, Zoho Projects, CRM, Creator, Salesforce, QuickBooks, HubSpot, PayPal, amoCRM, and many other integrations.'] },
    { title: 'Ownership extends beyond the API request.', body: 'My work covers triggers and actions: the event that starts an automation and the operation it performs in another product. The important surface is the whole contract a customer builds against, from the shape of an incoming event to the behavior of an action when a dependency changes.', points: ['REST API and webhook integration design.', 'Production debugging and fault isolation across connected products.', 'API evolution and migration planning for workflows already in use.'] },
    { title: 'Every change lands on someone’s live workflow.', body: 'At this scale, a backwards-incompatible API change is also a customer migration problem. The published work includes leading a deprecation with a migration path designed to require no customer action. That makes compatibility and rollout behavior part of the design from the beginning, rather than a task left until release.' },
    { title: 'What 5M+ a day does — and doesn’t — mean.', body: 'The 5M+ daily execution and 8,000+ organization figures describe the Zoho CRM integration specifically; my integration ownership spans a much broader set of applications. They are not synthetic throughput tests or a claim that one service processes the entire platform’s traffic. The work demonstrates sustained ownership of widely used integration contracts under production reliability constraints.' },
  ],
  'zoho-creator-reliability': [
    { title: 'A production failure with a large blast radius.', body: 'The affected Zoho Creator subsystem handled 3M+ executions per day across 2,500+ organizations. Diagnosing crash impact in that environment meant understanding the cost of the failure while respecting the behavior customers already depended on.' },
    { title: 'Fault isolation before intervention.', body: 'The core engineering task was tracing the failure to the affected subsystem and understanding its contribution to production load. A useful diagnosis has to distinguish a symptom from the work causing it; otherwise a change can move the problem without removing it.', points: ['Scope the affected execution path and customer impact.', 'Separate the production load problem from the external API contract.', 'Evaluate a correction against both system behavior and compatibility.'] },
    { title: 'Reduce load while preserving the contract.', body: 'The published account reports a 70–85% reduction in system load without changing the customer-facing API contract. That outcome matters because improving internal behavior should not require every customer to rewrite a working integration.' },
    { title: 'What this proves, and what it doesn’t.', body: 'This is a production reliability account, rather than a publicly reproducible benchmark. The reported reduction describes the affected subsystem. Internal traces, implementation details, and a public measurement dataset are not included in this portfolio.' },
  ],
  'zoho-environment-variables': [
    { title: 'A platform primitive with real dependencies.', body: 'Environment variables let configuration vary without embedding every value in application logic. Once workflows depend on that capability, a configuration feature becomes part of the execution platform’s reliability surface. This system handles 1M+ executions per day across 1,500+ organizations.' },
    { title: 'Design through release.', body: 'I owned the design, implementation, testing, and release of the environment-variable system in Zoho Creator. That end-to-end scope matters: correctness includes how a feature behaves when introduced into an existing production environment, as well as how it works in isolation.' },
    { title: 'The rollout is part of the result.', body: 'The published experience records a zero-downtime release, with no incidents during launch and no customer-reported issues after release. Those observations describe this rollout; the daily execution count describes subsequent usage rather than an isolated capacity test.' },
  ],
  'college-multiplayer-android': [
    { title: 'Learning with a shared game state.', body: 'Built during college, this Android multiplayer game supported up to eight players and reached 25K+ downloads. Unlike a single-player exercise, a multiplayer game has to make the same session understandable to several people at once.' },
    { title: 'A small game exposes systems problems.', body: 'Player input, shared state, and the visible response form a feedback loop. Multiplayer makes delay and disagreement visible, which is a practical way to learn why timing and state ownership matter. The recorded scope here is eight-player support; a specific network protocol or server architecture is not documented.' },
    { title: 'From coursework to something people used.', body: 'The downloads are evidence of distribution beyond a classroom demo. This early project belongs to the foundation of my later work in Android, real-time systems, and published games. Its 25K+ downloads are reported separately from the AlphaDen published-game total.' },
  ],
  'college-java-game': [
    { title: 'A hard constraint gives design a direction.', body: 'This Java mobile game shipped with a footprint below 2 MB and reached 50K+ downloads. Keeping an entire game inside that budget makes size a product constraint: code, assets, and the experience all have to justify their cost.' },
    { title: 'Small enough to distribute. Complete enough to play.', body: 'The useful result is the combination of a small package and real adoption. Size alone says little about a game; reaching players makes the constraint meaningful. The recorded figure is the game’s footprint, not its runtime memory usage.' },
    { title: 'An early lesson in working within budgets.', body: 'This project predates the later Unity performance studies, but the engineering question carries through: what does the experience need, what does it cost, and where does the budget go? The 50K+ downloads remain separate from the later published-mobile total.' },
  ],
  'chess': [
    { title: 'A smaller board changes the opening question.', body: 'Pocket Shuffle Chess uses a 5×6 board with seeded, mirrored starting positions. Instead of relying on one familiar opening arrangement, players read the position in front of them. A seed makes the starting position reproducible, so a particular setup can be shared or revisited.' },
    { title: 'One ruleset, several ways to play.', body: 'The public game offers computer practice, online opponents, friend challenges, and play on one device. Daily setups give players a common starting point; custom seeds make exploration more deliberate. Puzzles, a board editor, and game review extend the experience beyond starting another match.', points: ['Practice against the computer to explore unfamiliar positions.', 'Use a daily setup or custom seed to return to a specific arrangement.', 'Challenge another player or share one device for local play.'] },
    { title: 'Try the position before reading the implementation.', body: 'The live game and the gameplay capture make the compact board concrete. Open the published game to explore the current rules and modes. The artwork and screenshot on this page come from the published project; they are not mockups of planned functionality.' },
  ],
  'sneaky-warrior-next': [
    { title: 'A new iteration starts with a different question.', body: 'Sneaky Warrior 3D is already published on iOS. This separate R&D project explores a performance-focused next iteration: how should stealth action scale when simulation, mobile rendering, and potentially XR place different demands on the frame?' },
    { title: 'Use experiments to inform the architecture.', body: 'The associated research includes a matched 10K-entity comparison of update strategies and controlled XR rendering experiments. Those studies isolate specific costs, giving architectural decisions a stronger basis than average FPS alone.', points: ['Compare per-object updates, a central manager, lifecycle control, and ECS/DOTS.', 'Inspect transparent overdraw and MSAA as separate rendering costs.', 'Treat frame pacing as a timing problem as well as a throughput problem.'] },
    { title: 'Honest about what’s finished.', body: 'The image on this page is a benchmark capture, not a screenshot of a finished next-generation game. Results belong to the documented experimental workloads. The next iteration remains in development; the released iOS title has its own case study.' },
  ],
  'bolt-pop-3d': [
    { title: 'Turn geometry into playable content.', body: 'Bolt Pop 3D is a published Android puzzle game built around a voxel-based content pipeline. A runtime voxelisation system decomposes 3D objects into puzzle levels, connecting the visual form of an object to the structure a player solves.' },
    { title: 'Generation is only half the pipeline.', body: 'A generated level also needs to be playable. The project pairs voxelisation with constraint validation for unsolvable regions. This makes validation part of content production, rather than leaving every invalid arrangement to be found through manual playtesting.' },
    { title: 'The published game is the artifact.', body: 'The Google Play link leads to the released title. This project illustrates procedural content work inside a shipped game; no separate generation-speed benchmark or project-specific download total is claimed here.' },
  ],
  'snake-hole-puzzle': [
    { title: 'Puzzle design meets mobile constraints.', body: 'Snake Hole Puzzle — Worm Block Blast is part of the published AlphaDen mobile portfolio. Its production context includes mobile runtime performance and allocation-conscious gameplay systems: the interaction has to remain responsive while the puzzle state changes.' },
    { title: 'A shipped title creates a feedback loop.', body: 'The broader AlphaDen work spans publisher testing and post-launch improvement. For a puzzle game, the experience a player understands, the way a level progresses, and how consistently it responds all contribute to the product. The published listing is the direct place to inspect this title.' },
    { title: 'Keep the evidence attached to its scope.', body: 'The portfolio’s 500K+ downloads and 100+ released titles describe the broader published-mobile work, not this game individually. A title-specific performance breakdown is not included in the current public notes.' },
  ],
  'form-time-machine': [
    { title: 'The draft is work worth keeping.', body: 'Long forms are fragile workspaces. An application, a profile update, or a detailed message can contain significant work before it is submitted. FormTime Machine provides explicit browser-local snapshots so a draft can be found and restored later.' },
    { title: 'Capture more than a text box.', body: 'Snapshots include text inputs, selects, checkbox and radio states, and contenteditable blocks. Titles, tags, and search turn a collection of snapshots into something navigable. JSON import and export provide a backup path without requiring a hosted account.', points: ['Capture a version of the form before leaving or changing it.', 'Find a snapshot by its title, tags, or searchable content.', 'Restore supported fields and inspect the missing or skipped field report.'] },
    { title: 'Local storage is a deliberate boundary.', body: 'Snapshot storage remains in the browser. That makes the browser profile the persistence boundary and backup export an explicit user action. It also means the extension is not a cross-device synchronization service.' },
    { title: 'Restore has limits that should be visible.', body: 'Passwords, file inputs, and server-side state cannot be restored. A changed page structure can reduce field matching accuracy, so the restore report is part of the experience. The source and installation instructions are available in the public repository.' },
  ],
  'match-ai': [
    { title: 'Make a suggested connection understandable.', body: 'MatchAI explores AI-assisted onboarding, profile creation, and compatibility explanations. The central product question is whether an application can explain a suggested connection in language that helps someone decide what to do next.' },
    { title: 'An explanation needs context.', body: 'The public repository includes chat, exploration, and AI service integrations. Onboarding provides profile context; exploration presents possible connections; generated explanations are the layer that relates a suggestion back to that context.' },
    { title: 'An exploratory application.', body: 'This is presented as an independent AI application, with its public source available for inspection. A generated explanation is a model output, not evidence that a relationship will succeed. This portfolio does not claim validated matching accuracy or production adoption.' },
  ],
  'kanji-calculator': [
    { title: 'A calculator you can explore in the browser.', body: 'Kanji Calculator combines an interactive calculator with a calculator construction kit. It is a small, directly usable browser project: visitors can try the embedded version instead of inferring the experience from a repository description.' },
    { title: 'Make the interaction the documentation.', body: 'The local preview below is an interactive copy, while the public repository provides the source. Open the preview in a separate tab for more workspace. This presentation keeps the tool close to its explanation so its behavior is easy to inspect.' },
  ],
  'bunk': [
    { title: 'Plan the squad. Then let the simulation run.', body: 'Bonkadoodle is a browser army auto-battler using TypeScript, React, and Canvas 2D. Players recruit units, make three-of-a-kind merges, and send their squad into battle. Preparation and battle form two distinct parts of the game loop.' },
    { title: 'Keep simulation time explicit.', body: 'The simulation uses seeded randomness and a fixed update step. A fixed step gives gameplay a consistent unit of time instead of tying the simulation directly to how often the browser paints. A seed makes random choices reproducible when the rest of the initial conditions are held constant.' },
    { title: 'Spend less work on repeated effects.', body: 'Pooled projectiles and cached visual assets reduce repeated creation work during battle. React handles the application interface while Canvas 2D renders the battlefield. These are implementation choices documented for the project, not a claim of a measured frame-rate improvement.' },
    { title: 'Play the current build.', body: 'The embedded preview and external game link expose the current browser build. Recruit, merge, and start a battle to inspect the loop directly; the project is also listed under side projects because the simulation is a useful engineering artifact in its own right.' },
  ],
};

export const disciplineGuides: Record<string, { title: string; body: string; steps: string[]; takeaway: string }> = {
  zoho: { title: 'The API is only the beginning.', body: 'A workflow can cross several products, organizations, and API versions. I own integrations across all Microsoft and Google apps, Zoho Projects, CRM, Creator, Salesforce, QuickBooks, HubSpot, PayPal, amoCRM, and many other applications. That ownership combines implementation with keeping those boundaries dependable after release.', steps: ['Design the trigger and action contract', 'Ship into existing customer workflows', 'Diagnose behavior under production load'], takeaway: 'Read the integration overview for scope, the reliability account for fault isolation, and the environment-variable project for ownership through release.' },
  games: { title: 'Shipping is an engineering discipline.', body: 'A playable prototype answers whether an idea works. A published mobile game also has to survive device constraints, publisher evaluation, and the work that follows release. AlphaDen connects those stages across more than a decade of independent development.', steps: ['Prototype an understandable core loop', 'Evaluate CPI, retention, and first-time play', 'Ship, measure, and improve the experience'], takeaway: 'Start with a published title, try the browser games, then follow Game Labs for the architecture and rendering investigations behind the work.' },
  'game-labs': { title: 'An interesting number needs an explanation.', body: 'A faster frame can come from less script work, fewer draw submissions, reduced fragment pressure, or simply a different workload. These studies make the comparison explicit and attach the result to the conditions that produced it.', steps: ['Lock the workload and establish a baseline', 'Change one variable and capture the cost', 'Classify the bottleneck before choosing a fix'], takeaway: 'The architecture study compares four update approaches. XR experiments separate overdraw, MSAA, submission, and timing. Open a study for captures and limitations.' },
  projects: { title: 'Small products, specific questions.', body: 'These projects explore different kinds of interaction: preserving work in the browser, making a game simulation reproducible, and helping people understand AI suggestions. Each entry explains its behavior and gives you a way to inspect it.', steps: ['Start with a concrete interaction problem', 'Choose a deliberate technical boundary', 'Put a usable artifact next to the explanation'], takeaway: 'Try the playable and interactive builds, or inspect public source. Development status and the limits of each artifact are described on its project page.' },
  college: { title: 'The foundations were hands-on.', body: 'Electrical and electronics at SSN led into robotics, embedded feedback, Android communication, and games distributed to real users. These early projects connect physical systems and software through the same questions of timing, constraints, and reliability.', steps: ['Read sensors and close a control loop', 'Connect a device, Android, and the cloud', 'Build small games that reach real players'], takeaway: 'The robotics competition, TATA internship selection, and medical-device work give context. The game pages document the recorded player counts and footprint constraints.' },
};

export const engineeringMethod = [
  { title: 'Find what is actually expensive.', body: 'The slow part is rarely where it first appears. In production it might be one integration path quietly multiplying load; in Unity it might be script dispatch, draw submission, or the same pixel shaded again and again. Measure first, then form an opinion.' },
  { title: 'Make the comparison honest.', body: 'A number means nothing without its workload and baseline. Every result here is tied to the conditions that produced it, and production usage is never dressed up as a benchmark. If a claim matters, the capture behind it is one click away.' },
  { title: 'Fix it without breaking anything.', body: 'Faster is worthless if a customer’s workflow stops working or a game stops feeling right. API contracts, gameplay feel, and smooth frame delivery stay non-negotiable while the implementation underneath changes.' },
];

export const projectEvidence: Record<string, { label: string; value: string }[]> = {
  'zoho-integration-platforms': [{ value: '5M+', label: 'CRM workflow executions / day' }, { value: '8,000+', label: 'organizations · CRM workflows' }, { value: '100+', label: 'integrations shipped overall' }],
  'zoho-creator-reliability': [{ value: '3M+', label: 'daily executions · affected subsystem' }, { value: '2,500+', label: 'organizations · affected subsystem' }, { value: '70–85%', label: 'reported system load reduction' }],
  'zoho-environment-variables': [{ value: '1M+', label: 'daily executions' }, { value: '1,500+', label: 'organizations' }, { value: 'Zero', label: 'incidents during release' }],
  'college-multiplayer-android': [{ value: '8', label: 'players supported' }, { value: '25K+', label: 'downloads · this early game' }],
  'college-java-game': [{ value: '<2 MB', label: 'game footprint' }, { value: '50K+', label: 'downloads · this early game' }],
  chess: [{ value: '5 × 6', label: 'compact chess board' }, { value: 'Seeded', label: 'reproducible starting positions' }],
};

export const projectFlows: Record<string, { title: string; caption: string; steps: { title: string; body: string }[] }> = {
  'zoho-integration-platforms': { title: 'Across the integration boundary.', caption: 'Conceptual workflow · describes the integration contract, not internal deployment architecture.', steps: [{ title: 'Trigger', body: 'An event begins a customer automation.' }, { title: 'Workflow', body: 'Zoho Flow connects the configured steps.' }, { title: 'Action', body: 'An operation runs against a connected product’s API.' }] },
  'form-time-machine': { title: 'From an unfinished form to a recoverable version.', caption: 'Snapshot lifecycle · supported data stays in the browser unless explicitly exported.', steps: [{ title: 'Capture', body: 'Save supported fields and their current state.' }, { title: 'Find', body: 'Use titles, tags, and search to select a version.' }, { title: 'Restore', body: 'Apply supported values and review skipped fields.' }] },
  bunk: { title: 'The loop, from preparation to battle.', caption: 'Gameplay sequence · the battlefield runs with seeded randomness and a fixed simulation step.', steps: [{ title: 'Recruit', body: 'Choose units to shape your squad.' }, { title: 'Merge', body: 'Combine three matching recruits.' }, { title: 'Battle', body: 'Watch the Canvas 2D simulation play out.' }] },
};

// One question per project, shown on cards to give readers a reason to open it.
export const projectHooks: Record<string, string> = {
  'zoho-integration-platforms': 'What does it take to change an API that 8,000+ organizations already run their business on?',
  'zoho-creator-reliability': 'How do you cut 70–85% of a system’s load without asking a single customer to change their code?',
  'zoho-environment-variables': 'Can a new platform primitive reach 1,500+ organizations with zero incidents?',
  'ecs-update-strategies': 'Identical workload, identical behaviour. So why does one approach finish the frame four times faster?',
  'xr-stress-lab': 'Why can a scene that looks simple still blow the frame budget in a headset?',
  'form-time-machine': 'Ever lost twenty minutes of typing to an accidental refresh?',
  chess: 'What happens to chess when nobody can memorise the opening?',
  bunk: 'Why does a fixed time step make a browser battle replayable?',
  'bolt-pop-3d': 'How do you turn any 3D object into a puzzle that can actually be solved?',
  'college-java-game': 'How much game can you fit in under 2 MB?',
  'college-multiplayer-android': 'Eight players, one shared game state. What could go wrong?',
  'sneaky-warrior-next': 'What should a stealth game’s architecture look like when every millisecond is contested?',
  'match-ai': 'Can an AI explain why two people might get along — in words that actually help?',
  'sneaky-warrior-3d': 'What does it take to get a stealth game from prototype to the App Store?',
  softmaskpro: 'How can a soft UI mask quietly double the work the GPU does?',
  'profiling-toolkit': 'When a frame spikes on a real device, how do you catch it in the act?',
  'gpu-instancing': 'Ten thousand identical meshes. What changes when the GPU draws them as one?',
  'snake-hole-puzzle': 'What keeps a puzzle feeling instant while its state keeps changing?',
  'kanji-calculator': 'What if a calculator came with the kit to build your own?',
};
