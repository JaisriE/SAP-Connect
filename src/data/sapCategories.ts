import { OFFICIAL_CATEGORY_CONFIG, OFFICIAL_STUDENT_FORMS } from '../config/sapPointsConfig';
import type { SAPCategory } from '../types/sap';
import { SAP_RULES } from './sapRules';

export const SUBMISSION_FORM_OPTIONS = OFFICIAL_STUDENT_FORMS;

export const SAP_CATEGORIES: SAPCategory[] = [
  {
    ...OFFICIAL_CATEGORY_CONFIG['cat-1'],
    description:
      'Academic paper, poster, or project presentations delivered at intra-college, external, or premier institution technical forums.',
    eligibilitySummary: 'Valid presentation or prize certificate issued by the organizing institution.',
    officialConditions: [
      'Premier institutions include IITs, NITs, Government Colleges, PSG, etc.',
      'Non-Premier institutions include other colleges.',
      'When a prize is won at an event, Prize points replace presentation points for that event.',
      'Individual category ceiling is 150 points.',
    ],
    rules: SAP_RULES.filter((r) => r.officialCategoryId === 'cat-1'),
    mappedFormIds: ['form-1-events'],
  },
  {
    ...OFFICIAL_CATEGORY_CONFIG['cat-2'],
    description:
      'Research publications in SCI, Web of Science / Scopus, or other peer-reviewed journals/conferences, as well as Patents and Copyrights.',
    eligibilitySummary:
      'Official submission acknowledgement, publication proof, patent filing/grant, or copyright certificate.',
    officialConditions: [
      'Progression across stages (e.g., Submitted → Published, or Patent Applied → Published → Obtained) awards only the incremental point difference up to the stage value.',
      'Released Product carries 100 points under Sl. 4 (Entrepreneurship).',
      'Individual category ceiling is 100 points.',
    ],
    rules: SAP_RULES.filter((r) => r.officialCategoryId === 'cat-2'),
    mappedFormIds: ['form-5-research'],
  },
  {
    ...OFFICIAL_CATEGORY_CONFIG['cat-3'],
    description:
      'Non-credit value-added courses, non-formal courses, certification/1-credit courses, and In-Plant Training (IPT) meeting physical duration norms.',
    eligibilitySummary:
      'Physical attendance of minimum 5 days for IPT (10 pts) or minimum 10 days for Non-Credit VAC / Non-Formal Courses / IPT (25 pts).',
    officialConditions: [
      'Non-Credit VAC / Non-Formal Courses / IPT with minimum 10 physical days earn 25 points per activity.',
      'IPT with minimum 5 physical days earns 10 points.',
      'Activities below 5 physical days or purely online without physical requirement earn 0 points under this category rule.',
      'Form 3 requires 2–3 geotagged photos, completion certificate (PDF), and signed report (PDF).',
      'Individual category ceiling is 50 points.',
    ],
    rules: SAP_RULES.filter((r) => r.officialCategoryId === 'cat-3'),
    mappedFormIds: ['form-2-courses', 'form-3-ipt'],
  },
  {
    ...OFFICIAL_CATEGORY_CONFIG['cat-4'],
    description:
      'National competitive examinations, government exam clearances, campus/off-campus placements, 1-month+ internships, and entrepreneurship milestones.',
    eligibilitySummary:
      'Official hall ticket/scorecard, offer letter, startup registration, or released product documentation.',
    officialConditions: [
      'GATE/CAT/GRE Qualified (100 pts) upgrades Appeared (25 pts) for the same exam attempt.',
      'Internship without Placement requires a minimum duration of 1 month (25 pts); Placed with Internship earns 100 pts.',
      'Entrepreneurship milestones cover Workshop Attended (10 pts), Startup Registered (50 pts), and Product Released (100 pts).',
      'Individual category ceiling is 150 points.',
    ],
    rules: SAP_RULES.filter((r) => r.officialCategoryId === 'cat-4'),
    mappedFormIds: ['form-3-ipt', 'form-6-career'],
  },
  {
    ...OFFICIAL_CATEGORY_CONFIG['cat-5'],
    description:
      'Physical participation and prizes in hackathons, coding contests, ideathons, technical quizzes, and techno-managerial events.',
    eligibilitySummary:
      'Participation requires physical attendance ("Participated (Only Physical)" per official guidelines).',
    officialConditions: [
      'Participation points apply strictly to physical events (Inside: 2, Outside State/National: 5, Outside International: 20).',
      'Prize points (Inside: 10, Outside State/National: 20, Outside International: 50) replace participation points for the same event.',
      'Individual category ceiling is 50 points.',
    ],
    rules: SAP_RULES.filter((r) => r.officialCategoryId === 'cat-5'),
    mappedFormIds: ['form-1-events'],
  },
  {
    ...OFFICIAL_CATEGORY_CONFIG['cat-6'],
    description:
      'Participation and podium finishes across intra-college, zonal, state/inter-zone, national, and international sports and games.',
    eligibilitySummary:
      'Official sports participation or merit certificate countersigned by Physical Director / Organizing Body.',
    officialConditions: [
      'Merged National / International participation column (50 / 100): coordinator confirms exact value during verification.',
      'Prize points replace participation points for the same tournament.',
      'Individual category ceiling is 100 points.',
    ],
    rules: SAP_RULES.filter((r) => r.officialCategoryId === 'cat-6'),
    mappedFormIds: ['form-7-sports'],
  },
  {
    ...OFFICIAL_CATEGORY_CONFIG['cat-7'],
    description:
      'Active memberships in NCC/NSS, professional societies, and college clubs/cells, alongside blood donation and social outreach camps.',
    eligibilitySummary: 'Valid membership ID/receipt or social service / blood donation certificate.',
    officialConditions: [
      'Membership: NCC/NSS (20 pts), Professional Society (5 pts), Cells/Clubs (2 pts).',
      'Social Activities: Flagged for coordinator confirmation due to compressed vs full matrix column alignment (Blood donation / 1–2 weeks / >2 weeks).',
      'Individual category ceiling is 100 points.',
    ],
    rules: SAP_RULES.filter((r) => r.officialCategoryId === 'cat-7'),
    mappedFormIds: ['form-4-membership'],
  },
  {
    ...OFFICIAL_CATEGORY_CONFIG['cat-8'],
    description:
      'Student leadership roles in associations, clubs, cells, and departmental coordination responsibilities.',
    eligibilitySummary: 'Official appointment letter or faculty-verified certificate specifying role and tenure.',
    officialConditions: [
      'Chairman / Secretary / Treasurer etc.: 20 pts.',
      'Joint Secretary / Vice Chairman etc.: 10 pts.',
      'EC Member: 5 pts.',
      'Class Representative / Placement Coordinator / Cell Coordinator / IV or IPT Coordinator: 5 pts.',
      'Individual category ceiling is 50 points.',
    ],
    rules: SAP_RULES.filter((r) => r.officialCategoryId === 'cat-8'),
    mappedFormIds: ['form-4-membership'],
  },
];
