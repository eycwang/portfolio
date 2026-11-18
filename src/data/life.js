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
  name: 'Ethan Wang',
  initials: 'EW',
  eyebrow: 'Senior Software Engineer · AI Governance at TikTok',
  headline: 'I build the pipelines that keep AI systems trustworthy at scale.',
  summary:
    'Seven years of data, backend and evaluation systems at TikTok and Amazon. I care about systems that stay correct when traffic spikes, records arrive late and the model is unsure. That means idempotent, observable and boring in the best way.',
  summaryShort: 'Seven years of data, backend and evaluation systems at TikTok and Amazon, built to stay correct under real-world load.',
  stats: [
    { value: '7+', label: 'years shipping production systems' },
    { value: 'TikTok · Amazon', label: 'AI governance, health & music analytics' },
    { value: 'ICSE ’19', label: 'co-author, BugSwarm' },
  ],
  linkedin: 'https://www.linkedin.com/in/eycwang',
  resume: '', // e.g. 'Ethan_Wang_Resume.pdf' placed in /public. Hidden while empty.
  timeZone: 'America/Los_Angeles',
};

// The career, upstream → downstream. `flow` is the one-phrase label on the stream.
export const STAGES = [
  {
    id: 'davis',
    type: 'source',
    when: '2013 – 2019',
    org: 'UC Davis',
    flow: 'B.S. · M.S. Computer Science',
    role: 'B.S. 2017 · M.S. 2019, Computer Science',
    summary: 'Where the stream starts: data structures, databases, operating systems, networks and distributed systems.',
    points: [
      'B.S. in Computer Science (2017), then an M.S. in Computer Science (2019).',
      'From here the work splits into two branches, research and industry internships, which merge again at Amazon.',
    ],
    stack: ['Systems', 'Databases', 'Distributed systems'],
  },
  {
    id: 'research',
    type: 'research',
    when: '2015 – 2019',
    org: 'BugSwarm',
    flow: 'ICSE 2019 · reproducible builds',
    role: 'Research co-author · UC Davis',
    summary: 'Software-engineering research on reproducing real-world build failures at scale.',
    points: [
      'Co-authored BugSwarm (ICSE 2019): a large dataset of reproducible failing and passing builds mined from continuous integration and packaged in containers.',
      'Learned early that a bug you can’t reproduce is a bug you can’t fix, and built a habit of making systems replayable.',
    ],
    stack: ['CI', 'Docker', 'Python', 'Research'],
  },
  {
    id: 'intern',
    type: 'batch',
    when: 'Summers 2017 · 2018',
    org: 'Amazon',
    flow: 'Internal tools & reporting',
    role: 'Software Engineer Intern · Seattle, New York',
    summary: 'Two internships building internal web applications, backend APIs and reporting tools.',
    points: [
      'Shipped reusable components, data validation and automated tests.',
      'Improved database queries behind internal reporting.',
    ],
    stack: ['Java', 'Python', 'JavaScript', 'SQL'],
  },
  {
    id: 'music',
    type: 'stream',
    when: 'Jul 2019 – Dec 2020',
    org: 'Amazon Music for Artists',
    flow: 'Streaming analytics',
    role: 'Software Development Engineer',
    summary: 'Helped launch the app that shows artists how their music streams and who is listening.',
    points: [
      'Built React/TypeScript dashboards for streaming trends, audience demographics, geography and near-real-time reporting.',
      'Built Java/Spring Boot services and REST/GraphQL APIs for artist analytics, with SQL tuning and Redis caching.',
      'Integrated Lambda, S3 and DynamoDB for frequently refreshed listener metrics and fan segmentation.',
      'Around 20% faster dashboard rendering (est.) through component optimization, testing and CI/CD.',
    ],
    stack: ['React', 'TypeScript', 'Spring Boot', 'GraphQL', 'DynamoDB', 'Redis'],
  },
  {
    id: 'care',
    type: 'etl',
    when: 'Dec 2020 – Oct 2022',
    org: 'Amazon Care',
    flow: 'Analytics ETL & warehouse',
    role: 'Software Development Engineer II',
    summary: 'Analytics data pipelines and warehouse models for Amazon’s healthcare service.',
    points: [
      'Built Python/PySpark pipelines on Glue, S3 and Redshift with incremental ETL, partitioned transforms and schema validation. Around 30% shorter runtime (est.).',
      'Designed Redshift fact and dimension models with pre-aggregations and partitioning for operational reporting.',
      'Automated recovery with Lambda, CloudWatch and data-quality checks for late-arriving records and failed transforms.',
      'Built Spring Boot services and REST APIs that gave downstream teams simple data access.',
    ],
    stack: ['PySpark', 'AWS Glue', 'Redshift', 'S3', 'Lambda', 'Spring Boot'],
  },
  {
    id: 'tiktok',
    type: 'eval',
    when: 'Oct 2022 – Now',
    org: 'TikTok',
    flow: 'AI evaluation & governance',
    role: 'Senior Software Engineer · AI Governance',
    summary: 'Copyright, IP and likeness detection, AI fairness, and the infrastructure that evaluates and governs models.',
    current: true,
    points: [
      'Built AI-powered content review tools (React, Next.js, FastAPI) that combine copyright, likeness and risk scores in one workflow. Around 25% less manual review time (est.).',
      'Engineered Python and Java microservices on Kafka, gRPC and PostgreSQL for high-volume evaluation jobs, with idempotent consumers and fault-tolerant retries. Around 20% better p95 latency (est.).',
      'Developed multimodal evaluation pipelines for text-to-image alignment and demographic fairness, with dataset versioning and regression tests.',
      'Prototyped LLM-assisted investigation (RAG, vector search, tool calling) so reviewers can pull policy context on hard cases.',
      'Ran it on Docker, Kubernetes and Terraform with OpenTelemetry, Prometheus and Grafana. Mentors engineers and leads incident response.',
    ],
    stack: ['Python', 'Java', 'Kafka', 'gRPC', 'Kubernetes', 'RAG'],
  },
];

export const NEXT = {
  id: 'next',
  type: 'next',
  label: 'Next',
  org: 'Staff-level tech lead',
  text: 'Staff-level technical lead for AI reliability & evaluation',
  flow: 'AI reliability & evaluation',
};

// How the career stages connect: it splits after UC Davis and merges at Amazon.
export const FLOW_EDGES = [
  ['davis', 'research'],
  ['davis', 'intern'],
  ['research', 'music'],
  ['intern', 'music'],
  ['music', 'care'],
  ['care', 'tiktok'],
  ['tiktok', 'next'],
];

export const EXPERTISE = [
  {
    id: 'data',
    title: 'Data pipelines',
    text: 'Batch and streaming ETL, warehouse modeling, backfills and data quality.',
    stack: ['Spark', 'Kafka', 'Glue', 'Redshift'],
    all: ['Apache Kafka', 'Spark / PySpark', 'AWS Glue', 'ETL / ELT', 'Event-driven architecture', 'Data warehousing', 'Dimensional modeling', 'Redshift', 'DynamoDB', 'SQL optimization'],
  },
  {
    id: 'backend',
    title: 'Distributed services',
    text: 'Async, idempotent services that degrade gracefully.',
    stack: ['Java', 'FastAPI', 'gRPC', 'PostgreSQL'],
    all: ['Java / Spring Boot', 'Python / FastAPI', 'Node.js', 'REST', 'GraphQL', 'gRPC / Protobuf', 'Microservices', 'Async processing', 'PostgreSQL', 'MySQL', 'Redis'],
  },
  {
    id: 'ai',
    title: 'AI evaluation',
    text: 'Fairness and alignment scoring, multimodal evals, LLM tooling.',
    stack: ['RAG', 'LangChain', 'Vector search', 'MCP'],
    all: ['LLM APIs', 'RAG', 'LangChain / LangGraph', 'MCP', 'AI agents', 'Tool calling', 'Vector search', 'Multimodal AI', 'Model evaluation', 'Fairness metrics'],
  },
  {
    id: 'platform',
    title: 'Platform & product',
    text: 'Reviewer-facing UIs on infrastructure that is easy to observe.',
    stack: ['React', 'Kubernetes', 'Terraform', 'OTel'],
    all: ['React / Next.js', 'TypeScript', 'Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'AWS (EKS, Lambda, S3, CloudWatch)', 'OpenTelemetry', 'Prometheus / Grafana', 'PyTest · JUnit · Playwright'],
  },
];

export const PRINCIPLES = [
  'Idempotent by default',
  'Retries over heroics',
  'Observable end to end',
  'Humans review the hard calls',
];

export const BEYOND = {
  line: 'Off the clock: street photography, sci-fi, long walks',
  intro:
    'Patient, concise, and happiest when a tricky bug finally makes sense. Away from the keyboard I slow down: a camera, a long walk, a good book.',
  photography:
    'Street photography: people, shadows, and light hitting the side of a building at the right moment.',
  walks: [
    ['Lands End', 'San Francisco'],
    ['Discovery Park', 'Seattle'],
    ['UC Davis Arboretum', 'Davis'],
    ['American River Parkway', 'Sacramento'],
  ],
  reading: [
    ['Designing Data-Intensive Applications', 'Martin Kleppmann'],
    ['Project Hail Mary', 'Andy Weir'],
  ],
  also: 'Favorite film: Interstellar. Favorite game: Civilization VI.',
};
