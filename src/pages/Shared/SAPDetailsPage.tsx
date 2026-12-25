import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpenCheck,
  Briefcase,
  CheckCircle2,
  Cpu,
  FileCheck2,
  FileText,
  HeartHandshake,
  HelpCircle,
  Info,
  Layers,
  Lightbulb,
  Presentation,
  Search,
  Sparkles,
  Table2,
  Trophy,
  X,
} from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import { useAppContext } from '../../context/AppContext';
import { sapService } from '../../services/sapService';

type ViewMode = 'guide' | 'matrix';
type GroupFilter = 'all' | 'research' | 'career' | 'events' | 'community';

interface PointItem {
  label: string;
  points: string;
  note?: string;
}

interface PointSection {
  heading: string;
  badge?: string;
  items: PointItem[];
}

interface GuideCategory {
  id: string;
  slNo: number;
  group: Exclude<GroupFilter, 'all'>;
  title: string;
  officialName: string;
  maxPoints: number;
  summary: string;
  icon: React.FC<{ className?: string }>;
  sections: PointSection[];
  proofNeeded: string;
  exampleOrRule: string;
  searchKeywords: string;
}

const GUIDE_CATEGORIES: GuideCategory[] = [
  {
    id: 'cat-1',
    slNo: 1,
    group: 'research',
    title: 'Paper, Poster & Project Presentations',
    officialName: 'Paper / Poster / Project Presentation',
    maxPoints: 150,
    summary:
      'Present your paper, poster, or project at KEC, other colleges, or Premier Institutions (IITs, NITs, Government Colleges, PSG, etc.).',
    icon: Presentation,
    sections: [
      {
        heading: 'Just Presented (No Prize)',
        items: [
          { label: 'Inside College (KEC)', points: '5 pts' },
          { label: 'Outside College (Non-Premier)', points: '10 pts' },
          { label: 'Premier Institution (IITs, NITs, Govt Colleges, PSG, etc.)', points: '20 pts' },
        ],
      },
      {
        heading: 'Won a Prize',
        badge: 'Replaces presentation pts',
        items: [
          { label: 'Inside College (KEC)', points: '20 pts' },
          { label: 'Outside College (Non-Premier)', points: '30 pts' },
          { label: 'Premier Institution (IITs, NITs, Govt Colleges, PSG, etc.)', points: '50 pts' },
        ],
      },
    ],
    proofNeeded: 'Form 1 Certificate Upload (PDF only, max 1 file, max 1 MB).',
    exampleOrRule:
      'Example: Winning a prize at an outside non-premier college gives 30 pts total (not 10 + 30).',
    searchKeywords:
      '1 paper poster project presentation inside outside premier iit nit iiit prize 150',
  },
  {
    id: 'cat-2',
    slNo: 2,
    group: 'research',
    title: 'Research Papers, Patents & Copyrights',
    officialName: 'Project to Paper / Patent / Product / Copyright',
    maxPoints: 100,
    summary:
      'Publish project work in indexed journals/conferences, file or obtain patents, or register copyrights.',
    icon: FileCheck2,
    sections: [
      {
        heading: 'Journals & Conferences',
        badge: 'Incremental upgrade',
        items: [
          { label: 'SCI Indexed Journal', points: '10 → 50 pts', note: 'Submitted 10 · Published 50' },
          { label: 'WOS / Scopus Journal or Conf.', points: '10 → 30 pts', note: 'Submitted 10 · Published 30' },
          { label: 'Other Peer-Reviewed Journal / Conf.', points: '5 pts', note: 'Flat per paper' },
        ],
      },
      {
        heading: 'Patents & Copyrights',
        badge: 'Incremental upgrade',
        items: [
          { label: 'Patent Progression', points: '10 → 20 → 100 pts', note: 'Applied 10 · Published 20 · Obtained 100' },
          { label: 'Copyright Progression', points: '5 → 10 pts', note: 'Applied 5 · Obtained / Published 10' },
        ],
      },
    ],
    proofNeeded:
      'Form 5 Research/Patent/Copyright: Submission acknowledgement, publication PDF/link, patent filing/grant receipt, or copyright certificate (PDF only, max 1 MB).',
    exampleOrRule:
      'Example: Patent Applied gives 10 pts. When later Published, you earn +10 pts (20 total). Note: Released Product (100 pts) is under Sl. 4.',
    searchKeywords:
      '2 project paper patent product copyright sci wos scopus journal conference applied published obtained 100',
  },
  {
    id: 'cat-3',
    slNo: 3,
    group: 'career',
    title: 'Value-Added Courses & In-Plant Training (IPT)',
    officialName: 'Non-Credit VAC (Non-Formal Courses) / IPT',
    maxPoints: 50,
    summary:
      'Complete physical non-credit value-added/certification courses or industry In-Plant Training (IPT) / Internships.',
    icon: BookOpenCheck,
    sections: [
      {
        heading: 'Physical Attendance Tiers',
        items: [
          {
            label: 'Non-Credit VAC / Non-Formal Course / IPT (≥ 10 days physical)',
            points: '25 pts each',
          },
          {
            label: 'In-Plant Training / IPT (5–9 days physical)',
            points: '10 pts each',
          },
          {
            label: 'Below 5 physical days or purely online courses',
            points: '0 pts',
            note: 'Does not qualify under Sl. 3',
          },
        ],
      },
    ],
    proofNeeded:
      'Form 2 Courses: PDF certificates (up to 5, max 1 MB each). Form 3 IPT: 2–5 geotagged photos (max 1 MB each, EXIF preserved) + Certificate PDF (max 1 MB) + Signed Report PDF (max 10 MB).',
    exampleOrRule:
      'Two 10-day physical IPTs or VAC courses (25 + 25) reach the full 50-point category cap.',
    searchKeywords:
      '3 non-credit value added courses vac non formal certification ipt internship physical 5 days 10 days 25 50',
  },
  {
    id: 'cat-4',
    slNo: 4,
    group: 'career',
    title: 'Exams, Placements, Internships & Startups',
    officialName: 'GATE / CAT / Govt Exams / Placement / Internship / Entrepreneurship',
    maxPoints: 150,
    summary:
      'Appear for or qualify national exams, secure job placements or 1-month+ internships, or build a startup/product.',
    icon: Briefcase,
    sections: [
      {
        heading: 'Competitive & Govt Exams',
        items: [
          { label: 'GATE / CAT / GRE — Appeared', points: '25 pts' },
          { label: 'GATE / CAT / GRE — Qualified', points: '100 pts', note: 'Upgrades Appeared' },
          { label: 'Cleared Government Exams', points: '100 pts' },
        ],
      },
      {
        heading: 'Placements & Internships',
        items: [
          { label: 'Placed / Placed with Internship', points: '100 pts' },
          { label: 'Internship without Placement (≥ 1 month)', points: '25 pts' },
        ],
      },
      {
        heading: 'Entrepreneurship',
        items: [
          { label: 'Startup / Entrepreneurship Workshop Attended', points: '10 pts' },
          { label: 'Registered for Startup (DPIIT / MSME / MCA)', points: '50 pts' },
          { label: 'Released Commercial / Public Product', points: '100 pts' },
        ],
      },
    ],
    proofNeeded:
      'Form 6 Career/Exams/Placement/Startup (or Form 3 for 1-month+ Internship): Admit card/scorecard, government selection order, placement offer letter, internship certificate, or startup/product proof (PDF/image, max 2 MB).',
    exampleOrRule:
      'Qualifying GATE after appearing upgrades your 25 pts to 100 pts (+75 difference).',
    searchKeywords:
      '4 gate cat gre govt exams placement internship entrepreneurship startup workshop released product 150',
  },
  {
    id: 'cat-5',
    slNo: 5,
    group: 'events',
    title: 'Hackathons, Coding & Techno-Managerial Events',
    officialName: 'Techno-Managerial Events',
    maxPoints: 50,
    summary:
      'Compete physically in hackathons, coding contests, ideathons, technical quizzes, and symposiums.',
    icon: Cpu,
    sections: [
      {
        heading: 'Participated',
        badge: 'Physical only',
        items: [
          { label: 'Inside College (KEC)', points: '2 pts' },
          { label: 'Outside — State / National Level', points: '5 pts' },
          { label: 'Outside — International Level', points: '20 pts' },
        ],
      },
      {
        heading: 'Won a Prize',
        badge: 'Replaces participation pts',
        items: [
          { label: 'Inside College (KEC)', points: '10 pts' },
          { label: 'Outside — State / National Level', points: '20 pts' },
          { label: 'Outside — International Level', points: '50 pts' },
        ],
      },
    ],
    proofNeeded: 'Form 1 Certificate Upload (PDF only, max 1 file, max 1 MB).',
    exampleOrRule:
      'Online-only hackathons receive 0 participation points here. Physical attendance is mandatory.',
    searchKeywords:
      '5 techno managerial events hackathon coding ideathon symposium inside outside state national international physical prizes 50',
  },
  {
    id: 'cat-6',
    slNo: 6,
    group: 'events',
    title: 'Sports & Games',
    officialName: 'Sports & Games',
    maxPoints: 100,
    summary:
      'Represent the college or win medals in intra-college, zonal, state/inter-zone, national, or international tournaments.',
    icon: Trophy,
    sections: [
      {
        heading: 'Participated',
        items: [
          { label: 'Inside College', points: '2 pts' },
          { label: 'Zone / Outside College', points: '10 pts' },
          { label: 'State / Inter-Zone Level', points: '20 pts' },
          {
            label: 'National / International Level',
            points: '50 / 100 pts',
            note: 'Merged matrix column — confirmed by coordinator',
          },
        ],
      },
      {
        heading: 'Won a Prize',
        badge: 'Replaces participation pts',
        items: [
          { label: 'Inside College', points: '5 pts' },
          { label: 'Zone / Outside College', points: '20 pts' },
          { label: 'State / Inter-Zone Level', points: '40 pts' },
          { label: 'National / International Level', points: '100 pts' },
        ],
      },
    ],
    proofNeeded:
      'Form 7 Sports & Games: Countersigned merit/participation certificate PDF (max 1 MB) + optional up to 3 geotagged/event photos or fixtures (max 1 MB each).',
    exampleOrRule:
      'Winning a Zone-level prize earns 20 pts total (replaces the 10 pts for participation).',
    searchKeywords:
      '6 sports games zone state inter zone national international prizes tournament 100',
  },
  {
    id: 'cat-7',
    slNo: 7,
    group: 'community',
    title: 'Club Memberships & Social Service',
    officialName: 'Membership & Social Activities',
    maxPoints: 100,
    summary:
      'Join NCC/NSS, professional bodies (IEEE, CSI, ISTE), or college clubs, and take part in blood donation or outreach camps.',
    icon: HeartHandshake,
    sections: [
      {
        heading: 'Active Memberships',
        items: [
          { label: 'NCC / NSS Membership', points: '20 pts' },
          { label: 'Professional Society (IEEE / CSI / ISTE / ACM)', points: '5 pts' },
          { label: 'College Cells / Clubs', points: '2 pts' },
        ],
      },
      {
        heading: 'Social Activities',
        badge: 'Coordinator confirms tier',
        items: [
          { label: 'Blood Donation & Similar Activities', points: '5 pts' },
          {
            label: '1 to 2 Weeks Camp (NSS / NCC Camp etc.)',
            points: '5 / 20 pts',
            note: 'Configurable alignment — confirmed by coordinator',
          },
          {
            label: 'More than 2 Weeks Outreach Camp',
            points: '20 / 30 pts',
            note: 'Configurable alignment — confirmed by coordinator',
          },
        ],
      },
    ],
    proofNeeded:
      'Form 4 Membership & Social Activities: Membership proof, blood donation certificate, or NSS/NCC camp certificate (PDF only, max 1 file, max 1 MB).',
    exampleOrRule:
      'You can combine multiple memberships and social camps up to 100 points total in this category.',
    searchKeywords:
      '7 membership social activities ncc nss professional society ieee csi iste cells clubs blood donation camp 100',
  },
  {
    id: 'cat-8',
    slNo: 8,
    group: 'community',
    title: 'Leadership & Organizing Events',
    officialName: 'Leadership / Organizing Events',
    maxPoints: 50,
    summary:
      'Hold student leadership posts in clubs/associations or serve as class, placement, cell, IV, or IPT coordinator.',
    icon: Award,
    sections: [
      {
        heading: 'Office Bearers & Coordinators',
        items: [
          { label: 'Chairman / Secretary / Treasurer etc.', points: '20 pts' },
          { label: 'Joint Secretary / Vice Chairman etc.', points: '10 pts' },
          { label: 'Executive Committee (EC) Member', points: '5 pts' },
          {
            label: 'Class Rep / Placement / Cell / IV or IPT Coordinator',
            points: '5 pts',
          },
        ],
      },
    ],
    proofNeeded:
      'Form 4 Leadership / Organizing Events: Official appointment letter or faculty-verified certificate specifying role and tenure (PDF only, max 1 file, max 1 MB).',
    exampleOrRule:
      'Serving as Club Secretary (20 pts) + Class Rep (5 pts) gives 25 pts toward the 50-pt cap.',
    searchKeywords:
      '8 leadership organizing events chairman secretary treasurer joint vice ec member class representative placement cell iv ipt coordinator 50',
  },
];

// Official Matrix styling (for optional Table View)
const cellHeader =
  'border border-[#CFE0DD] bg-[#E6F0EE]/80 px-2.5 py-1.5 text-center text-[11px] font-semibold text-[#132625]';
const subHeader =
  'border border-[#CFE0DD] bg-[#F4F7F6] px-2 py-1 text-center text-[10px] font-semibold text-[#3F5755]';
const cellData =
  'border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-2 text-center font-display tabular-nums text-xs font-semibold text-[#0F766E]';
const cellActivity =
  'border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-2 text-left text-xs font-semibold text-[#132625]';
const cellSl =
  'border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-2 text-center font-mono text-xs font-semibold text-[#5A7270] w-10';
const cellMax =
  'border border-[#CFE0DD] bg-[#E6F5F3]/75 px-3 py-2 text-center font-display tabular-nums text-xs font-bold text-[#0F766E] w-20';

export const SAPDetailsPage: React.FC = () => {
  const { session, submissions } = useAppContext();
  const targetPoints = sapService.getTargetPoints();

  const [viewMode, setViewMode] = useState<ViewMode>('guide');
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [search, setSearch] = useState('');

  const studentSummary = useMemo(() => {
    if (session?.user.role !== 'student') return null;
    const own = submissions.filter(
      (s) =>
        s.studentId === session.user.id ||
        s.email.toLowerCase() === session.user.email.toLowerCase()
    );
    return sapService.calculateStudentSummary(session.user.id, own);
  }, [session, submissions]);

  const progressByCatId = useMemo(() => {
    const map = new Map<string, { cappedPoints: number; maxPoints: number }>();
    if (!studentSummary) return map;
    for (const item of studentSummary.categoryBreakdown) {
      map.set(item.categoryId, {
        cappedPoints: item.cappedPoints,
        maxPoints: item.maxPoints,
      });
    }
    return map;
  }, [studentSummary]);

  const q = search.trim().toLowerCase();

  const filteredGuideCategories = useMemo(() => {
    return GUIDE_CATEGORIES.filter((cat) => {
      if (groupFilter !== 'all' && cat.group !== groupFilter) return false;
      if (!q) return true;
      const haystack = [
        cat.title,
        cat.officialName,
        cat.summary,
        cat.proofNeeded,
        cat.exampleOrRule,
        cat.searchKeywords,
        ...cat.sections.flatMap((s) => [
          s.heading,
          ...s.items.map((i) => `${i.label} ${i.points} ${i.note ?? ''}`),
        ]),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [groupFilter, q]);

  const matchesMatrix = (keywords: string) => !q || keywords.toLowerCase().includes(q);

  return (
    <div className="space-y-5">
      {/* Top Institutional Banner & Controls */}
      <section className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(19,38,37,0.04)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A7270]">
              Kongu Engineering College, Perundurai (Autonomous) · w.e.f. 2025–26
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#132625]">
                Student Activity Points (SAP) Guide
              </h2>
              <Badge tone="forest" className="tabular-nums">
                Target: {targetPoints} Points
              </Badge>
              {studentSummary && (
                <Badge
                  tone={studentSummary.targetAchieved ? 'success' : 'bronze'}
                  className="tabular-nums"
                >
                  Your Approved Score: {studentSummary.earnedPoints} / {targetPoints} pts
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Box */}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#5A7270]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search hackathon, patent, IPT..."
                className="w-full rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] py-1.5 pl-8 pr-7 text-xs text-[#132625] placeholder:text-[#849B99] focus:border-[#0F766E] focus:bg-[#FFFFFF] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-2 rounded p-0.5 text-[#5A7270] hover:text-[#132625]"
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Easy Guide vs Official Matrix Switcher */}
            <div className="inline-flex rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('guide')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  viewMode === 'guide'
                    ? 'bg-[#0F766E] text-[#FFFFFF] shadow-xs'
                    : 'text-[#3F5755] hover:text-[#132625]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Easy Guide
              </button>
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  viewMode === 'matrix'
                    ? 'bg-[#0F766E] text-[#FFFFFF] shadow-xs'
                    : 'text-[#3F5755] hover:text-[#132625]'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Official Table
              </button>
            </div>
          </div>
        </div>

        {/* Category Group Filter Chips (Easy Guide Mode) */}
        {viewMode === 'guide' && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#DFECEA] pt-3.5">
            {(
              [
                { key: 'all', label: 'All 8 Categories' },
                { key: 'research', label: '1–2 · Papers, Patents & Talks' },
                { key: 'career', label: '3–4 · Courses, IPT, Exams & Jobs' },
                { key: 'events', label: '5–6 · Hackathons & Sports' },
                { key: 'community', label: '7–8 · Clubs, NSS & Leadership' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setGroupFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  groupFilter === tab.key
                    ? 'bg-[#E6F5F3] text-[#0F766E] ring-1 ring-[#99DFD6]'
                    : 'bg-[#F4F7F6] text-[#3F5755] hover:bg-[#E6F0EE]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {viewMode === 'guide' ? (
        <>
          {/* 3-Step Plain-English Rules Overview */}
          <section className="rounded-xl border border-[#99DFD6] bg-[#E6F5F3]/55 p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[#0F766E]" />
              <h3 className="font-display text-sm font-bold text-[#132625]">
                How SAP Points Work (3 Simple Rules)
              </h3>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F766E]">
                  <Layers className="h-4 w-4 shrink-0" />
                  1. Coordinator-Approved Cap of 150
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#3F5755]">
                  Every category has a <strong className="text-[#132625]">Max Cap</strong> (50, 100,
                  or 150 pts), and <strong className="text-[#132625]">only coordinator-approved</strong>{' '}
                  points count toward your 150 total.
                </p>
              </div>

              <div className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F766E]">
                  <Trophy className="h-4 w-4 shrink-0" />
                  2. Prizes Replace Participation
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#3F5755]">
                  If you win a prize in an event (Presentations, Hackathons, or Sports), you earn the{' '}
                  <strong className="text-[#132625]">Prize points only</strong> — not participation +
                  prize combined.
                </p>
              </div>

              <div className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F766E]">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  3. Upgrades Pay the Difference
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#3F5755]">
                  For Journals, Patents, Copyrights, and GATE/CAT/GRE, moving up a stage adds the{' '}
                  <strong className="text-[#132625]">difference</strong> (e.g., 10 → 50 adds +40
                  pts).
                </p>
              </div>
            </div>

            {/* Academic Semester Policy Strip */}
            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#99DFD6]/70 pt-3 sm:grid-cols-4">
              <div className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-2 text-xs">
                <p className="font-semibold text-[#5A7270]">Sem I &amp; II · Not Applicable</p>
                <p className="mt-0.5 text-[11px] text-[#5A7270]">
                  No mandatory SAP records required.
                </p>
              </div>
              <div className="rounded-lg border border-[#FCD9A8] bg-[#FEF4E6]/50 px-3 py-2 text-xs">
                <p className="font-semibold text-[#B45309]">Sem III · Optional Historical</p>
                <p className="mt-0.5 text-[11px] text-[#92400E]">
                  Existing details may be added later; not compulsory.
                </p>
              </div>
              <div className="rounded-lg border border-[#99DFD6] bg-[#FFFFFF] px-3 py-2 text-xs">
                <p className="font-semibold text-[#0F766E]">Sem IV · Official Start</p>
                <p className="mt-0.5 text-[11px] text-[#3F5755]">
                  Mandatory 150-point SAP accumulation starts here.
                </p>
              </div>
              <div className="rounded-lg border border-[#A7DFB9] bg-[#EAF7EE]/55 px-3 py-2 text-xs">
                <p className="font-semibold text-[#15803D]">Sem V–VIII · Continuous</p>
                <p className="mt-0.5 text-[11px] text-[#166534]">
                  Points carry forward cumulatively without reset.
                </p>
              </div>
            </div>
          </section>

          {/* Easy-to-Read Category Guide Cards */}
          {filteredGuideCategories.length === 0 ? (
            <div className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-8 text-center">
              <p className="font-display text-sm font-semibold text-[#132625]">
                No SAP categories matched &ldquo;{search}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[#5A7270]">
                Try searching for &ldquo;hackathon&rdquo;, &ldquo;patent&rdquo;, &ldquo;IPT&rdquo;,
                &ldquo;sports&rdquo;, or clear the filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setGroupFilter('all');
                }}
                className="mt-3 rounded-lg bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#115E59]"
              >
                Show All Categories
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredGuideCategories.map((cat) => {
                const Icon = cat.icon;
                const progress = progressByCatId.get(cat.id);
                const capReached =
                  progress !== undefined && progress.cappedPoints >= cat.maxPoints;

                return (
                  <article
                    key={cat.id}
                    className="flex flex-col justify-between rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-5 shadow-[0_1px_3px_rgba(19,38,37,0.04)] transition hover:border-[#99DFD6]"
                  >
                    <div>
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#99DFD6] bg-[#E6F5F3] text-[#0F766E]">
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-[#F4F7F6] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#3F5755]">
                                Sl. {cat.slNo}
                              </span>
                              <h3 className="font-display text-base font-bold text-[#132625]">
                                {cat.title}
                              </h3>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[#5A7270]">
                              {cat.summary}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="rounded-lg border border-[#99DFD6] bg-[#E6F5F3] px-2.5 py-1 font-display tabular-nums text-xs font-bold text-[#0F766E]">
                            Max {cat.maxPoints} pts
                          </span>
                          {progress && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 tabular-nums text-[11px] font-semibold ${
                                capReached
                                  ? 'bg-[#EAF7EE] text-[#15803D]'
                                  : 'bg-[#FEF4E6] text-[#B45309]'
                              }`}
                            >
                              {capReached && <CheckCircle2 className="h-3 w-3" />}
                              You: {progress.cappedPoints}/{cat.maxPoints}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Points Breakdown Sections */}
                      <div className="mt-4 space-y-3">
                        {cat.sections.map((section) => (
                          <div
                            key={section.heading}
                            className="rounded-lg border border-[#DFECEA] bg-[#F4F7F6]/70 p-3"
                          >
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#3F5755]">
                                {section.heading}
                              </span>
                              {section.badge && (
                                <span className="rounded-full border border-[#FCD9A8] bg-[#FEF4E6] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                                  {section.badge}
                                </span>
                              )}
                            </div>

                            <div className="divide-y divide-[#DFECEA]">
                              {section.items.map((item) => (
                                <div
                                  key={item.label}
                                  className="flex items-center justify-between gap-3 py-1.5 first:pt-0 last:pb-0"
                                >
                                  <div className="min-w-0">
                                    <p className="text-xs font-medium text-[#132625]">
                                      {item.label}
                                    </p>
                                    {item.note && (
                                      <p className="text-[11px] text-[#5A7270]">{item.note}</p>
                                    )}
                                  </div>
                                  <span
                                    className={`shrink-0 rounded-md px-2 py-0.5 font-display tabular-nums text-xs font-bold ${
                                      item.points === '0 pts'
                                        ? 'bg-[#FDECEC] text-[#DC2626]'
                                        : 'bg-[#FFFFFF] text-[#0F766E] ring-1 ring-[#CFE0DD]'
                                    }`}
                                  >
                                    {item.points}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Proof Needed & Plain-English Tip */}
                    <div className="mt-4 space-y-2 border-t border-[#DFECEA] pt-3 text-xs">
                      <div className="flex items-start gap-2 text-[#3F5755]">
                        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                        <p>
                          <span className="font-semibold text-[#132625]">Proof needed: </span>
                          {cat.proofNeeded}
                        </p>
                      </div>
                      <div className="flex items-start gap-2 rounded-lg bg-[#FEF4E6]/65 px-2.5 py-2 text-[#7C4A03]">
                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                        <p className="text-[11px] leading-relaxed">{cat.exampleOrRule}</p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Official 8 Matrix Tables (Exact PDF Cross-Reference View) */
        <div className="space-y-3 rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4 shadow-[0_1px_3px_rgba(19,38,37,0.04)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFECEA] pb-3">
            <div className="flex items-center gap-2 text-xs text-[#3F5755]">
              <Info className="h-4 w-4 text-[#0F766E]" />
              <span>
                Official Kongu Engineering College SAP Point Allocation Matrix (switch to{' '}
                <button
                  type="button"
                  onClick={() => setViewMode('guide')}
                  className="font-semibold text-[#0F766E] underline hover:text-[#115E59]"
                >
                  Easy Guide
                </button>{' '}
                for plain-English rules and examples).
              </span>
            </div>
          </div>

          {/* 1. Paper / Poster / Project Presentation */}
          {matchesMatrix('1 paper poster project presentation inside outside premier prize 150') && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th rowSpan={2} className={`${cellHeader} w-10`}>Sl.</th>
                    <th rowSpan={2} className={`${cellHeader} min-w-[180px] text-left`}>Activity</th>
                    <th colSpan={3} className={cellHeader}>Presented</th>
                    <th colSpan={3} className={cellHeader}>Prize</th>
                    <th rowSpan={2} className={`${cellHeader} w-20`}>Max Points</th>
                  </tr>
                  <tr>
                    <th className={subHeader}>Inside</th>
                    <th className={subHeader}>Outside</th>
                    <th className={subHeader}>Premier</th>
                    <th className={subHeader}>Inside</th>
                    <th className={subHeader}>Outside</th>
                    <th className={subHeader}>Premier</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cellSl}>1</td>
                    <td className={cellActivity}>Paper / Poster / Project Presentation</td>
                    <td className={cellData}>5</td>
                    <td className={cellData}>10</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>30</td>
                    <td className={cellData}>50</td>
                    <td className={cellMax}>150</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 2. Project to Paper / Patent / Product / Copyright */}
          {matchesMatrix('2 project to paper patent product copyright sci wos scopus journal conference applied published obtained 100') && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th rowSpan={2} className={`${cellHeader} w-10`}>Sl.</th>
                    <th rowSpan={2} className={`${cellHeader} min-w-[180px] text-left`}>Activity</th>
                    <th colSpan={2} className={cellHeader}>SCI Indexed</th>
                    <th colSpan={2} className={cellHeader}>WOS / Scopus Journal / Conf.</th>
                    <th rowSpan={2} className={cellHeader}>Other Journal / Conf.</th>
                    <th colSpan={3} className={cellHeader}>Patent</th>
                    <th colSpan={2} className={cellHeader}>Copyright</th>
                    <th rowSpan={2} className={`${cellHeader} w-20`}>Max. Points</th>
                  </tr>
                  <tr>
                    <th className={subHeader}>Submitted</th>
                    <th className={subHeader}>Published</th>
                    <th className={subHeader}>Submitted</th>
                    <th className={subHeader}>Published</th>
                    <th className={subHeader}>Applied</th>
                    <th className={subHeader}>Published</th>
                    <th className={subHeader}>Obtained</th>
                    <th className={subHeader}>Applied</th>
                    <th className={subHeader}>Published</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cellSl}>2</td>
                    <td className={cellActivity}>Project to Paper / Patent / Product Copyright</td>
                    <td className={cellData}>10</td>
                    <td className={cellData}>50</td>
                    <td className={cellData}>10</td>
                    <td className={cellData}>30</td>
                    <td className={cellData}>5</td>
                    <td className={cellData}>10</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>100</td>
                    <td className={cellData}>05</td>
                    <td className={cellData}>10</td>
                    <td className={cellMax}>100</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 3. Non-Credit VAC / Non-Formal Courses / IPT */}
          {matchesMatrix('3 non-credit value added courses non formal courses ipt physical 5 days 10 days 25 50') && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className={`${cellHeader} w-10`}>Sl.</th>
                    <th className={`${cellHeader} text-left`}>Activity</th>
                    <th className={`${cellHeader} w-44`}>Non-Credit VAC / IPT (Per Activity)</th>
                    <th className={`${cellHeader} w-20`}>Max Points</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td rowSpan={2} className={cellSl}>3</td>
                    <td className={cellActivity}>
                      Non-Credit Value Added Courses (Non Formal Courses) / IPT (minimum 10 days Physical)
                    </td>
                    <td className={cellData}>25</td>
                    <td rowSpan={2} className={cellMax}>50</td>
                  </tr>
                  <tr>
                    <td className={cellActivity}>IPT (minimum 5 days Physical)</td>
                    <td className={cellData}>10</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 4. GATE / CAT / Govt Exams / Placement / Internship / Entrepreneurship */}
          {matchesMatrix('4 gate cat gre govt exams placement internship entrepreneurship startup workshop released product 150') && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th rowSpan={2} className={`${cellHeader} w-10`}>Sl.</th>
                    <th rowSpan={2} className={`${cellHeader} min-w-[180px] text-left`}>Activity</th>
                    <th colSpan={2} className={cellHeader}>GATE / CAT / GRE</th>
                    <th rowSpan={2} className={cellHeader}>Cleared Govt Exams</th>
                    <th rowSpan={2} className={cellHeader}>Placed</th>
                    <th rowSpan={2} className={cellHeader}>Placed with Internship</th>
                    <th rowSpan={2} className={cellHeader}>Internship without Placement (Min. 1 month)</th>
                    <th colSpan={3} className={cellHeader}>Entrepreneurship</th>
                    <th rowSpan={2} className={`${cellHeader} w-20`}>Max. Points</th>
                  </tr>
                  <tr>
                    <th className={subHeader}>Appeared</th>
                    <th className={subHeader}>Qualified</th>
                    <th className={subHeader}>Workshop attended</th>
                    <th className={subHeader}>Registered for Startup</th>
                    <th className={subHeader}>Released Product</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cellSl}>4</td>
                    <td className={cellActivity}>
                      GATE / CAT / Govt Exams / Placement / Internship / Entrepreneurship
                    </td>
                    <td className={cellData}>25</td>
                    <td className={cellData}>100</td>
                    <td className={cellData}>100</td>
                    <td className={cellData}>100</td>
                    <td className={cellData}>100</td>
                    <td className={cellData}>25</td>
                    <td className={cellData}>10</td>
                    <td className={cellData}>50</td>
                    <td className={cellData}>100</td>
                    <td className={cellMax}>150</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 5. Techno Managerial Events */}
          {matchesMatrix('5 techno managerial events hackathon coding inside outside state national international physical prizes 50') && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th rowSpan={2} className={`${cellHeader} w-10`}>Sl.</th>
                    <th rowSpan={2} className={`${cellHeader} min-w-[160px] text-left`}>Activity</th>
                    <th colSpan={3} className={cellHeader}>Participated (Only Physical)</th>
                    <th colSpan={3} className={cellHeader}>Prizes</th>
                    <th rowSpan={2} className={`${cellHeader} w-20`}>Max Points</th>
                  </tr>
                  <tr>
                    <th className={subHeader}>Inside</th>
                    <th className={subHeader}>Outside (State / National)</th>
                    <th className={subHeader}>Outside (International)</th>
                    <th className={subHeader}>Inside</th>
                    <th className={subHeader}>Outside (State / National)</th>
                    <th className={subHeader}>Outside (International)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cellSl}>5</td>
                    <td className={cellActivity}>Techno Managerial Events</td>
                    <td className={cellData}>2</td>
                    <td className={cellData}>5</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>10</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>50</td>
                    <td className={cellMax}>50</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 6. Sports & Games */}
          {matchesMatrix('6 sports games zone state inter zone national international prizes 100') && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th rowSpan={2} className={`${cellHeader} w-10`}>Sl.</th>
                    <th rowSpan={2} className={`${cellHeader} min-w-[140px] text-left`}>Activity</th>
                    <th colSpan={4} className={cellHeader}>Participated</th>
                    <th colSpan={4} className={cellHeader}>Prizes</th>
                    <th rowSpan={2} className={`${cellHeader} w-20`}>Max. Points</th>
                  </tr>
                  <tr>
                    <th className={subHeader}>Inside</th>
                    <th className={subHeader}>Zone / Outside</th>
                    <th className={subHeader}>State / Inter Zone</th>
                    <th className={subHeader}>National / Inter National</th>
                    <th className={subHeader}>Inside</th>
                    <th className={subHeader}>Zone / Outside</th>
                    <th className={subHeader}>State / Inter Zone</th>
                    <th className={subHeader}>National / Inter National</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cellSl}>6</td>
                    <td className={cellActivity}>Sports &amp; Games</td>
                    <td className={cellData}>2</td>
                    <td className={cellData}>10</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>50 / 100</td>
                    <td className={cellData}>5</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>40</td>
                    <td className={cellData}>100</td>
                    <td className={cellMax}>100</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 7. Membership & Social Activities */}
          {matchesMatrix('7 membership social activities ncc nss professional society cells clubs blood donation camp 100') && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th rowSpan={2} className={`${cellHeader} w-10`}>Sl.</th>
                    <th rowSpan={2} className={`${cellHeader} min-w-[160px] text-left`}>Activity</th>
                    <th colSpan={3} className={cellHeader}>Membership</th>
                    <th colSpan={3} className={cellHeader}>Social Activities</th>
                    <th rowSpan={2} className={`${cellHeader} w-20`}>Max. Points</th>
                  </tr>
                  <tr>
                    <th className={subHeader}>NCC / NSS</th>
                    <th className={subHeader}>Professional Society</th>
                    <th className={subHeader}>Cells / Clubs</th>
                    <th className={subHeader}>Activities such as Blood donation</th>
                    <th className={subHeader}>1 to 2 Weeks (NSS/NCC Camp etc.)</th>
                    <th className={subHeader}>More than 2 weeks</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cellSl}>7</td>
                    <td className={cellActivity}>Membership &amp; Social activities</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>5</td>
                    <td className={cellData}>2</td>
                    <td className={cellData}>5</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>30</td>
                    <td className={cellMax}>100</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* 8. Leadership / Organizing Events */}
          {matchesMatrix('8 leadership organizing events chairman secretary treasurer joint vice ec member class representative placement cell iv ipt coordinator 50') && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr>
                    <th className={`${cellHeader} w-10`}>Sl.</th>
                    <th className={`${cellHeader} min-w-[160px] text-left`}>Activity</th>
                    <th className={cellHeader}>Chairman / Secretary / Treasurer etc.</th>
                    <th className={cellHeader}>Joint Secretary / Vice Chairman etc.</th>
                    <th className={cellHeader}>EC Member</th>
                    <th className={cellHeader}>
                      Class Representative / Placement Coordinator / Cell Coordinator / IV or IPT Coordinator
                    </th>
                    <th className={`${cellHeader} w-20`}>Max. Points</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cellSl}>8</td>
                    <td className={cellActivity}>Leadership / Organizing Events</td>
                    <td className={cellData}>20</td>
                    <td className={cellData}>10</td>
                    <td className={cellData}>5</td>
                    <td className={cellData}>5</td>
                    <td className={cellMax}>50</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
