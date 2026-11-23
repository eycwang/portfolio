// ---------------------------------------------------------------------------
// All content for the site lives here.
//
// Sources:
//  - Roles, dates, projects, stack and the "est." figures come from Ethan's
//    résumé (the résumé itself labels those figures as estimates).
//  - "Beyond work" (photography, walks, books) comes from the persona notes'
//    scenario section. Have Ethan confirm it before the site goes public.
// ---------------------------------------------------------------------------

export const PROFILE = {
  name: "Ethan Wang",
  initials: "EW",
  role: "Senior Software Engineer",
  eyebrow: "Senior Software Engineer · AI Governance at TikTok",
  headline: "I build the pipelines that keep AI systems trustworthy at scale.",
  summary:
    "Seven years of data, backend and evaluation systems at TikTok and Amazon. I care about systems that stay correct when traffic spikes, records arrive late and the model is unsure. That means idempotent, observable and boring in the best way.",
  stats: [
    { value: "7+", label: "years shipping production systems" },
    { value: "TikTok · Amazon", label: "AI governance, health & music analytics" },
    { value: "ICSE ’19", label: "co-author, BugSwarm" },
  ],
  email: "ethan.w9611@outlook.com", // the way to get in touch
  github: "https://github.com/eycwang",
  linkedin: "https://www.linkedin.com/in/eycwang",
  resume: "", // e.g. "Ethan_Wang_Resume.pdf" placed in /public. Hidden while empty.
};

// The career, upstream → downstream.
export const STAGES = [
  {
    id: "davis",
    type: "source",
    group: "UC Davis",
    when: "2013 – 2019",
    org: "UC Davis",
    flow: "B.S. · M.S. Computer Science",
    role: "B.S. 2017 · M.S. 2019, Computer Science",
    summary: "Where the stream starts: data structures, databases, operating systems, networks and distributed systems.",
    points: [
      "B.S. in Computer Science (2017), then an M.S. in Computer Science (2019).",
      "From here the work splits into two branches, research and industry internships, which merge again at Amazon.",
    ],
    stack: ["Systems", "Databases", "Distributed systems"],
  },
  {
    id: "research",
    type: "research",
    group: "UC Davis",
    when: "2015 – 2019",
    org: "BugSwarm",
    flow: "ICSE 2019 · reproducible builds",
    role: "Research co-author · UC Davis",
    summary: "Software-engineering research on reproducing real-world build failures at scale.",
    points: [
      "Co-authored BugSwarm (ICSE 2019): a large dataset of reproducible failing and passing builds mined from continuous integration and packaged in containers.",
      "Learned early that a bug you can’t reproduce is a bug you can’t fix, and built a habit of making systems replayable.",
    ],
    stack: ["CI", "Docker", "Python", "Research"],
  },
  {
    id: "intern",
    type: "batch",
    group: "Amazon",
    when: "Summers 2017 · 2018",
    org: "Amazon",
    flow: "Internal tools & reporting",
    role: "Software Engineer Intern · Seattle, New York",
    summary: "Two internships building internal web applications, backend APIs and reporting tools.",
    points: [
      "Shipped reusable components, data validation and automated tests.",
      "Improved database queries behind internal reporting.",
    ],
    stack: ["Java", "Python", "JavaScript", "SQL"],
  },
  {
    id: "music",
    type: "stream",
    group: "Amazon",
    when: "Jul 2019 – Dec 2020",
    org: "Amazon Music for Artists",
    flow: "Streaming analytics",
    role: "Software Development Engineer",
    summary: "Helped launch the app that shows artists how their music streams and who is listening.",
    points: [
      "Built React/TypeScript dashboards for streaming trends, audience demographics, geography and near-real-time reporting.",
      "Built Java/Spring Boot services and REST/GraphQL APIs for artist analytics, with SQL tuning and Redis caching.",
      "Integrated Lambda, S3 and DynamoDB for frequently refreshed listener metrics and fan segmentation.",
      "Around 20% faster dashboard rendering (est.) through component optimization, testing and CI/CD.",
    ],
    stack: ["React", "TypeScript", "Spring Boot", "GraphQL", "DynamoDB", "Redis"],
  },
  {
    id: "care",
    type: "etl",
    group: "Amazon",
    when: "Dec 2020 – Oct 2022",
    org: "Amazon Care",
    flow: "Analytics ETL & warehouse",
    role: "Software Development Engineer II",
    summary: "Analytics data pipelines and warehouse models for Amazon’s healthcare service.",
    points: [
      "Built Python/PySpark pipelines on Glue, S3 and Redshift with incremental ETL, partitioned transforms and schema validation. Around 30% shorter runtime (est.).",
      "Designed Redshift fact and dimension models with pre-aggregations and partitioning for operational reporting.",
      "Automated recovery with Lambda, CloudWatch and data-quality checks for late-arriving records and failed transforms.",
      "Built Spring Boot services and REST APIs that gave downstream teams simple data access.",
    ],
    stack: ["PySpark", "AWS Glue", "Redshift", "S3", "Lambda", "Spring Boot"],
  },
  {
    id: "tiktok",
    type: "eval",
    group: "TikTok",
    when: "Oct 2022 – Now",
    org: "TikTok",
    flow: "AI evaluation & governance",
    role: "Senior Software Engineer · AI Governance",
    summary: "Copyright, IP and likeness detection, AI fairness, and the infrastructure that evaluates and governs models.",
    current: true,
    points: [
      "Built AI-powered content review tools (React, Next.js, FastAPI) that combine copyright, likeness and risk scores in one workflow. Around 25% less manual review time (est.).",
      "Engineered Python and Java microservices on Kafka, gRPC and PostgreSQL for high-volume evaluation jobs, with idempotent consumers and fault-tolerant retries. Around 20% better p95 latency (est.).",
      "Developed multimodal evaluation pipelines for text-to-image alignment and demographic fairness, with dataset versioning and regression tests.",
      "Prototyped LLM-assisted investigation (RAG, vector search, tool calling) so reviewers can pull policy context on hard cases.",
      "Ran it on Docker, Kubernetes and Terraform with OpenTelemetry, Prometheus and Grafana. Mentors engineers and leads incident response.",
    ],
    stack: ["Python", "Java", "Kafka", "gRPC", "Kubernetes", "RAG"],
  },
];

// Real screenshots of each stage's official page (in public/work/), shown on the stage cards
// and stage pages. UC Davis and Amazon Care come from the Internet Archive (June 2017, 2021).
export const STAGE_SHOTS = {
  davis: { src: "work/davis.webp", alt: "The UC Davis homepage in June 2017, congratulating the graduating class", position: "50% 62%" },
  research: { src: "work/research.webp", alt: "The BugSwarm website: a dataset of thousands of real software bugs and their fixes", position: "50% 55%" },
  intern: { src: "work/intern.webp", alt: "Amazon's Internships for Students page on amazon.jobs", position: "50% 45%" },
  music: { src: "work/music.webp", alt: "The Amazon Music for Artists website: tools and insights for artists and their teams", position: "50% 50%" },
  care: { src: "work/care.webp", alt: "The Amazon Care homepage in 2021: virtual primary and urgent care from home", position: "50% 52%" },
  tiktok: { src: "work/tiktok.webp", alt: "TikTok's Transparency Center: Our commitments in action", position: "50% 42%" },
};

// Real screenshots of public pages about each pipeline step, and of a tool from each expertise
// area's stack (in public/reference/), shown on the pipeline and expertise cards.
export const REFERENCE_SHOTS = {
  intake: { src: "reference/intake.webp", alt: "The C2PA website: an open standard, called Content Credentials, for showing where digital content came from" },
  detect: { src: "reference/detect.webp", alt: "The U.S. Copyright Office's page on copyright and artificial intelligence" },
  score: { src: "reference/score.webp", alt: "NIST's AI Risk Management Framework page" },
  route: { src: "reference/route.webp", alt: "The Oversight Board website, where people can appeal content decisions for independent review" },
  decide: { src: "reference/decide.webp", alt: "The EU DSA Transparency Database of platforms' moderation decisions" },
  data: { src: "reference/data.webp", alt: "The Apache Kafka website" },
  backend: { src: "reference/backend.webp", alt: "The gRPC website" },
  ai: { src: "reference/ai.webp", alt: "The LangChain website" },
  platform: { src: "reference/platform.webp", alt: "The Kubernetes website" },
};

export const NEXT = {
  label: "Next",
  org: "Staff-level tech lead",
  text: "Staff-level technical lead for AI reliability & evaluation",
};

export const EXPERTISE = [
  {
    id: "data",
    title: "Data pipelines",
    text: "Batch and streaming ETL, warehouse modeling, backfills and data quality.",
    stack: ["Spark", "Kafka", "Glue", "Redshift"],
    all: ["Apache Kafka", "Spark / PySpark", "AWS Glue", "ETL / ELT", "Event-driven architecture", "Data warehousing", "Dimensional modeling", "Redshift", "DynamoDB", "SQL optimization"],
  },
  {
    id: "backend",
    title: "Distributed services",
    text: "Async, idempotent services that degrade gracefully.",
    stack: ["Java", "FastAPI", "gRPC", "PostgreSQL"],
    all: ["Java / Spring Boot", "Python / FastAPI", "Node.js", "REST", "GraphQL", "gRPC / Protobuf", "Microservices", "Async processing", "PostgreSQL", "MySQL", "Redis"],
  },
  {
    id: "ai",
    title: "AI evaluation",
    text: "Fairness and alignment scoring, multimodal evals, LLM tooling.",
    stack: ["RAG", "LangChain", "Vector search", "MCP"],
    all: ["LLM APIs", "RAG", "LangChain / LangGraph", "MCP", "AI agents", "Tool calling", "Vector search", "Multimodal AI", "Model evaluation", "Fairness metrics"],
  },
  {
    id: "platform",
    title: "Platform & product",
    text: "Reviewer-facing UIs on infrastructure that is easy to observe.",
    stack: ["React", "Kubernetes", "Terraform", "OTel"],
    all: ["React / Next.js", "TypeScript", "Docker", "Kubernetes", "Terraform", "GitHub Actions", "AWS (EKS, Lambda, S3, CloudWatch)", "OpenTelemetry", "Prometheus / Grafana", "PyTest · JUnit · Playwright"],
  },
];

export const PRINCIPLES = [
  "Idempotent by default",
  "Retries over heroics",
  "Observable end to end",
  "Humans review the hard calls",
];

// The AI governance pipeline (illustrative view of the domain).
export const PIPELINE = {
  title: "AI governance pipeline",
  caption: "Illustrative view of the domain I work in: content flows through detection, risk scoring, review and audit.",
  steps: [
    { id: "intake", title: "Intake", description: "AI-generated content pours in at the top.", items: ["AI-generated content"] },
    { id: "detect", title: "Detection", description: "It splits into four detector streams.", items: ["copyright detection", "IP infringement", "likeness analysis", "fairness eval · text-to-image · demographic"] },
    { id: "score", title: "Risk scoring", description: "The streams merge into one unified score.", items: ["unified score"] },
    { id: "route", title: "Routing", description: "Confidence decides where each case flows next.", items: ["auto-clear · low risk", "human review · uncertain cases", "policy context · RAG", "enforce · high risk"] },
    { id: "decide", title: "Decision & audit", description: "Everything merges into a governance decision and flows out to the audit log.", items: ["governance decision", "audit log · governance evidence"] },
  ],
};

export const BEYOND = {
  line: "Off the clock: street photography, sci-fi, long walks",
  intro:
    "Patient, concise, and happiest when a tricky bug finally makes sense. Away from the keyboard I slow down: a camera, a long walk, a good book.",
  photography:
    "Street photography: people, shadows, and light hitting the side of a building at the right moment.",
  walks: [
    ["Lands End", "San Francisco"],
    ["Discovery Park", "Seattle"],
    ["UC Davis Arboretum", "Davis"],
    ["American River Parkway", "Sacramento"],
  ],
  reading: [
    ["Designing Data-Intensive Applications", "Martin Kleppmann"],
    ["Project Hail Mary", "Andy Weir"],
  ],
  also: "Favorite film: Interstellar. Games: Civilization VI and Dota 2.",
  // Photos from Wikimedia Commons (in public/beyond/). Their sources and licenses are kept
  // here for reference and are not shown on the site. Swap in Ethan's own shots by
  // replacing the files.
  photos: {
    skyline: {
      dusk: "beyond/seattle-dusk.webp",
      alt: "The Seattle skyline and the Space Needle from Kerry Park",
      credits: [
        { what: "Seattle at dusk", by: "Ganapathy Kumar", license: "CC0", href: "https://commons.wikimedia.org/wiki/File:Seattle_skyline_at_night_(Unsplash).jpg" },
      ],
    },
    photography: [{
      src: "beyond/street.webp", alt: "A woman walks past an ornate brick building through bands of late sun and shadow, Amsterdam", position: "50% 60%",
      credit: { what: "Street, Amsterdam", by: "Fons Heijnsbroek", license: "CC0", href: "https://commons.wikimedia.org/wiki/File:Amsterdam_photo,_Amsterdam_School_architecture_in_free_download;_people_are_walking_over_the_sidewalk_along_the_Amrath_hotel_building_with_ornaments._Fons_Heijnsbroek,_street_photography,_The_Netherlands_in_high_resolution;_free_image.tif" },
    }],
    walks: [{
      src: "beyond/discovery-park.webp", alt: "West Point Lighthouse on the beach at Discovery Park, Seattle", position: "50% 62%",
      credit: { what: "West Point Lighthouse, Discovery Park", by: "Cody Logan", license: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:West_Point_Light,_May_2011.jpg" },
    }],
    reading: [{
      src: "beyond/dev-books.webp", alt: "Shelves full of programming books", position: "50% 30%",
      credit: { what: "Programming bookshelf", by: "Klapi", license: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:FOSDEM_2015_Perl_bookshelf.jpg" },
    }],
    games: [
      {
        src: "beyond/dota-ti7.webp", alt: "A Dota 2 match on the giant screen above the stage at The International 2017, KeyArena, Seattle", position: "50% 22%",
        credit: { what: "Dota 2 at TI7, KeyArena", by: "Kevin Tao", license: "CC BY 2.0", href: "https://commons.wikimedia.org/wiki/File:OG_vs_TNC_at_TI7,_in_Key_Arena.jpg" },
      },
      {
        src: "beyond/dota-keyarena.webp", alt: "A packed KeyArena watching a Dota 2 match at The International", position: "40% 40%",
        credit: { what: "The International at KeyArena", by: "Dota 2 The International (Valve)", license: "CC BY 2.0", href: "https://commons.wikimedia.org/wiki/File:The_International_at_KeyArena.jpg" },
      },
    ],
  },
};


// Waypoints on the chart. The career runs in order, then the rest of the site.
//  x / y   position on the chart (% of width / height)
//  title / sub   the chart label and its sub-label
//  icon    map symbol drawn at the waypoint
//  area    optional chart decoration around the waypoint
//  shape / noun  what the swarm forms when it holds over the waypoint
const stage = (id) => STAGES.find((s) => s.id === id);
export const stops = [
  { id: "home", label: "Overview", title: "OVERVIEW", sub: "YOU ARE HERE", icon: "field", shape: "compass", noun: "a compass rose",
    text: "The route from UC Davis research to AI governance at TikTok.", x: 5, y: 41 },
  { id: "davis", label: "UC Davis", nav: "UC Davis", title: "UC DAVIS", sub: "WHERE IT STARTS", icon: "beacon", area: "range", shape: "book", noun: "an open book",
    text: stage("davis").summary, x: 15, y: 20 },
  { id: "research", label: "BugSwarm", nav: "BugSwarm", title: "BUGSWARM", sub: "ICSE 2019", icon: "doc", shape: "bug", noun: "a bug",
    text: stage("research").summary, x: 25, y: 37 },
  { id: "intern", label: "Internships", nav: "Internships", title: "INTERNSHIPS", sub: "SEATTLE · NEW YORK", icon: "dotring", shape: "skyline", noun: "a skyline",
    text: stage("intern").summary, x: 35, y: 18 },
  { id: "music", label: "Music for Artists", nav: "Music", title: "MUSIC FOR ARTISTS", sub: "STREAMING ANALYTICS", icon: "dotcircle", shape: "equalizer", noun: "an equalizer",
    text: stage("music").summary, x: 46, y: 35 },
  { id: "care", label: "Amazon Care", nav: "Amazon Care", title: "AMAZON CARE", sub: "ANALYTICS ETL", icon: "cross", shape: "cross", noun: "a medical cross",
    text: stage("care").summary, x: 56, y: 17 },
  { id: "tiktok", label: "TikTok", nav: "TikTok", title: "TIKTOK", sub: "AI GOVERNANCE", icon: "hex", area: "compass", shape: "shield", noun: "a shield",
    text: stage("tiktok").summary, x: 65, y: 34 },
  { id: "pipeline", label: "Governance pipeline", nav: "Pipeline", title: "PIPELINE", sub: "CONTROLLED AREA", icon: "target", area: "controlled", shape: "waves", noun: "a wave",
    text: PIPELINE.caption, x: 76, y: 22 },
  { id: "expertise", label: "Expertise", nav: "Expertise", title: "EXPERTISE", sub: "FULL TOOLKIT", icon: "letter", shape: "layers", noun: "a stack of layers",
    text: "Data pipelines, distributed services, AI evaluation, platform & product.", x: 89, y: 13 },
  { id: "beyond", label: "Beyond work", nav: "Beyond", title: "BEYOND WORK", sub: "PROTECTED AREA", icon: "star", area: "protected", shape: "mountain", noun: "a mountain ridge",
    text: BEYOND.line + ".", x: 89, y: 52 },
  { id: "contact", label: "Contact", nav: "Contact", title: "CONTACT", sub: "GO AHEAD", icon: "tower", shape: "envelope", noun: "an envelope",
    text: "Email is the quickest way to reach me.", x: 78, y: 82 },
];

// Short phrases the hero headline cycles through (taken from Ethan's own lines).
export const HERO_PHRASES = [
  "Trustworthy AI at scale",
  "Observable end to end",
  "Humans review the hard calls",
];

// Decorative chart coordinates (Puget Sound area) for the grid labels and pointer readout.
export const CHART_GEO = { west: -122.75, east: -121.85, north: 47.85, south: 47.3 };
