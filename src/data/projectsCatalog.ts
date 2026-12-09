export type ProjectDomainFilter =
  | 'all'
  | 'commerce-service'
  | 'aviation-logistics'
  | 'enterprise-voip';

export interface PortfolioProjectItem {
  id: string;
  indexNumber: string;
  name: string;
  tag: string;
  domain: Exclude<ProjectDomainFilter, 'all'>;
  description: string;
  image: string;
  url: string;
  hasPublicUrl: boolean;
  visibilityNote: string;
  role: string;
  highlights: string[];
  stack: string[];
  boltColumnIndex: 0 | 1 | 2 | 3 | 4 | 5;
  accentHex: string;
}

/**
 * Complete project portfolio imported from https://kundefine.github.io/portfolio/#projects
 * with verified local screenshots stored in /public/assets/projects/.
 */
export const PORTFOLIO_PROJECTS: PortfolioProjectItem[] = [
  {
    id: 'cartup',
    indexNumber: '01',
    name: 'CartUp',
    tag: 'E-Commerce',
    domain: 'commerce-service',
    description:
      'Multi-vendor e-commerce platform with complex vendor management, storefront workflows, and scalable order orchestration.',
    image: '/assets/projects/project__cartup.png',
    url: 'https://cartup.com/',
    hasPublicUrl: true,
    visibilityNote: 'Live Production',
    role: 'Full-Stack & Backend Architecture',
    highlights: [
      'Multi-vendor catalog, commission rules, and settlement workflows',
      'High-throughput checkout and inventory state synchronization',
      'Vendor portal dashboards with real-time order pipeline tracking',
    ],
    stack: ['Laravel', 'PHP', 'React.js', 'MySQL', 'REST API'],
    boltColumnIndex: 1,
    accentHex: '#38bdf8',
  },
  {
    id: 'foodi',
    indexNumber: '02',
    name: 'Foodi',
    tag: 'Service',
    domain: 'commerce-service',
    description:
      'Comprehensive food delivery service management system coordinating merchants, dispatch operations, and live customer orders.',
    image: '/assets/projects/project_foodi.png',
    url: 'https://foodibd.com/',
    hasPublicUrl: true,
    visibilityNote: 'Live Production',
    role: 'Senior Software Engineer',
    highlights: [
      'End-to-end restaurant onboarding, menu pricing, and zone routing',
      'Real-time order lifecycle updates via event-driven APIs',
      'Operational reporting and rider fulfillment coordination',
    ],
    stack: ['Node.js', 'React.js', 'MySQL', 'WebSockets', 'AWS'],
    boltColumnIndex: 4,
    accentHex: '#7dd3fc',
  },
  {
    id: 'support-ticket-system',
    indexNumber: '03',
    name: 'Support Ticket System',
    tag: 'Utility',
    domain: 'enterprise-voip',
    description:
      'Cross-application ticketing system with secure user access, SLA escalation rules, and unified agent resolution workflows.',
    image: '/assets/projects/project_support_ticketing_system.png',
    url: 'https://support.firsttrip.com/admin/login',
    hasPublicUrl: true,
    visibilityNote: 'Production Portal',
    role: 'Lead Backend & Security Design',
    highlights: [
      'Cross-application SSO and role-based agent permission matrix',
      'Automated ticket routing, priority queues, and audit trails',
      'Centralized admin console for FirstTrip service operations',
    ],
    stack: ['Laravel', 'PHP', 'JWT Auth', 'MySQL', 'Vue.js'],
    boltColumnIndex: 2,
    accentHex: '#38bdf8',
  },
  {
    id: 'flightops',
    indexNumber: '04',
    name: 'FlightOps',
    tag: 'Logistics',
    domain: 'aviation-logistics',
    description:
      'Flight schedule and roostering system engineered for aviation operations, crew pairing, and live fleet readiness.',
    image: '/assets/projects/project__flightops.png',
    url: 'https://dev-flightops.usbair.com/',
    hasPublicUrl: true,
    visibilityNote: 'Aviation Portal',
    role: 'Systems & Scheduling Engineer',
    highlights: [
      'Automated crew rostering, duty-time compliance, and leg assignment',
      'Real-time flight schedule adjustments and dispatch notifications',
      'High-reliability backend tailored for US-Bangla aviation ops',
    ],
    stack: ['Node.js', 'NestJS', 'PostgreSQL', 'React.js', 'Docker'],
    boltColumnIndex: 4,
    accentHex: '#60a5fa',
  },
  {
    id: 'usb-exam',
    indexNumber: '05',
    name: 'USB Exam',
    tag: 'Education',
    domain: 'enterprise-voip',
    description:
      'Secure online examination platform for educational institutions with timed assessments, integrity controls, and instant grading.',
    image: '/assets/projects/usb_exam.png',
    url: 'http://192.168.145.156:3000/',
    hasPublicUrl: false,
    visibilityNote: 'Internal Network Deployment',
    role: 'Full-Stack Developer',
    highlights: [
      'Controlled intranet exam delivery with synchronized countdown timers',
      'Randomized question banks and automated evaluation pipelines',
      'Role-segregated proctor, instructor, and candidate portals',
    ],
    stack: ['React.js', 'Node.js', 'Express', 'MySQL', 'JWT Auth'],
    boltColumnIndex: 1,
    accentHex: '#38bdf8',
  },
  {
    id: 'ets-employee-tracking',
    indexNumber: '06',
    name: 'ETS - Employee Tracking System',
    tag: 'ETS',
    domain: 'enterprise-voip',
    description:
      'Track employee activity in real-time across distributed teams with structured timesheets, telemetry insights, and attendance logs.',
    image: '/assets/projects/project_ets.png',
    url: 'https://ett.technonext.com/',
    hasPublicUrl: true,
    visibilityNote: 'Enterprise Production',
    role: 'Full-Stack Engineer',
    highlights: [
      'Live activity timelines, shift adherence, and productivity summaries',
      'WebSocket-powered presence streams and manager analytics views',
      'Deployed at Technonext for daily workforce coordination',
    ],
    stack: ['Next.js', 'Node.js', 'PostgreSQL', 'WebSockets', 'Prisma'],
    boltColumnIndex: 3,
    accentHex: '#7dd3fc',
  },
  {
    id: 'usb-express',
    indexNumber: '07',
    name: 'USB Express',
    tag: 'Courier',
    domain: 'aviation-logistics',
    description:
      'Courier service management system with real-time parcel tracking, hub manifesting, and automated delivery confirmation.',
    image: '/assets/projects/usb_express.png',
    url: '#',
    hasPublicUrl: false,
    visibilityNote: 'Private Enterprise System',
    role: 'Backend & Tracking Architecture',
    highlights: [
      'Waybill generation, hub-to-hub scan checkpoints, and route manifests',
      'Live parcel status telemetry for dispatchers and recipients',
      'COD reconciliation and courier settlement reporting',
    ],
    stack: ['Laravel', 'PHP', 'MySQL', 'Vue.js', 'REST API'],
    boltColumnIndex: 5,
    accentHex: '#60a5fa',
  },
  {
    id: 'meditrip',
    indexNumber: '08',
    name: 'Meditrip',
    tag: 'Healthcare',
    domain: 'commerce-service',
    description:
      'Health travel & visa service platform for medical tourism connecting patients with international hospitals and concierge care.',
    image: '/assets/projects/project__meditrip.png',
    url: '#',
    hasPublicUrl: false,
    visibilityNote: 'Private Platform',
    role: 'Full-Stack Engineer',
    highlights: [
      'Medical visa assistance, treatment quotes, and hospital matching',
      'Multi-step patient intake and travel itinerary coordination',
      'Secure document handling for cross-border healthcare bookings',
    ],
    stack: ['React.js', 'Node.js', 'PostgreSQL', 'Tailwind CSS', 'AWS'],
    boltColumnIndex: 0,
    accentHex: '#38bdf8',
  },
  {
    id: 'ippbx-call-center',
    indexNumber: '09',
    name: 'IPPBX - Call Center',
    tag: 'VoIP',
    domain: 'enterprise-voip',
    description:
      'Robust call center management system built with Asterisk and Issabel IPPBX featuring queue monitoring, CDR logs, and SIP routing.',
    image: '/assets/projects/project_ippbx.png',
    url: '#',
    hasPublicUrl: false,
    visibilityNote: 'On-Premises Telecom Infrastructure',
    role: 'VoIP & Systems Engineer',
    highlights: [
      'Asterisk & Issabel SIP trunk orchestration and IVR flow design',
      'Live agent extension status, call recordings, and CDR analytics',
      'Integrated WebRTC / softphone bridge for high-volume support desks',
    ],
    stack: ['Asterisk', 'Issabel IPPBX', 'SIP / VoIP', 'PHP', 'Node.js'],
    boltColumnIndex: 4,
    accentHex: '#fb923c',
  },
];

export const PROJECT_DOMAIN_FILTERS: Array<{
  id: ProjectDomainFilter;
  label: string;
}> = [
  { id: 'all', label: 'All Works' },
  { id: 'commerce-service', label: 'Commerce & Service' },
  { id: 'aviation-logistics', label: 'Aviation & Courier' },
  { id: 'enterprise-voip', label: 'Enterprise & VoIP' },
];
