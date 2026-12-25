import {
  AMBIGUOUS_RULE_FLAGS,
  CONFIGURABLE_POINT_VALUES,
  SAP_CONFIG,
  SEMESTER_TRACKING_POLICY,
} from '../config/sapPointsConfig';
import { SAP_CATEGORIES } from '../data/sapCategories';
import type {
  CategoryBreakdownItem,
  OfficialSAPCategoryId,
  SemesterBreakdownItem,
  StudentSAPSummary,
  SubmissionFormCategoryId,
} from '../types/sap';
import type { StudentSubmission, SubmissionFormData } from '../types/submission';

export interface PointsEvaluation {
  officialCategoryId: OfficialSAPCategoryId;
  recommendedPoints: number;
  pointsNote: string;
  ambiguityNotice?: string;
  stageGroupKey?: string;
  stageRank?: number;
}

const P = CONFIGURABLE_POINT_VALUES;

export function getOfficialCategoryForForm(
  formCategoryId: SubmissionFormCategoryId,
  formData?: SubmissionFormData
): OfficialSAPCategoryId {
  switch (formCategoryId) {
    case 'form-1-events':
      if (
        formData?.formCategory === 'form-1-events' &&
        (formData.eventType === 'Paper Presentation' ||
          formData.eventType === 'Project Presentation' ||
          formData.eventType === 'Poster Presentation')
      ) {
        return 'cat-1';
      }
      return 'cat-5';
    case 'form-2-courses':
      return 'cat-3';
    case 'form-3-ipt':
      if (
        formData?.formCategory === 'form-3-ipt' &&
        formData.trainingType === 'Internship' &&
        formData.internshipEmploymentType === 'Internship with Job'
      ) {
        return 'cat-4';
      }
      return 'cat-3';
    case 'form-4-membership':
      if (
        formData?.formCategory === 'form-4-membership' &&
        formData.position !== 'Member'
      ) {
        return 'cat-8';
      }
      return 'cat-7';
    case 'form-5-research':
      return 'cat-2';
    case 'form-6-career':
      return 'cat-4';
    case 'form-7-sports':
      return 'cat-6';
  }
}

export function normalizeTitle(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function classifyForm4MembershipOrSocial(
  organizationName: string,
  socialActivityDetails?: string
): {
  points: number;
  note: string;
  ambiguityNotice?: string;
} {
  const orgLower = organizationName.toLowerCase();
  const socialLower = (socialActivityDetails ?? '').trim().toLowerCase();

  if (socialLower.length > 0) {
    if (socialLower.includes('blood')) {
      return {
        points: P.cat7.socialBloodDonationOrShort,
        note: 'Form 4 Social Activity (Blood Donation) under Cat 7.',
        ambiguityNotice: AMBIGUOUS_RULE_FLAGS.CAT7_SOCIAL_ALIGNMENT.description,
      };
    }
    if (socialLower.includes('camp') || socialLower.includes('week') || socialLower.includes('guard')) {
      return {
        points: P.cat7.social1To2Weeks,
        note: 'Form 4 Social Activity (NSS/NCC Camp) under Cat 7 — confirm duration tier.',
        ambiguityNotice: AMBIGUOUS_RULE_FLAGS.CAT7_SOCIAL_ALIGNMENT.description,
      };
    }
    return {
      points: P.cat7.socialBloodDonationOrShort,
      note: 'Form 4 Social Activity carried out through NSS/NCC — confirm duration tier.',
      ambiguityNotice: AMBIGUOUS_RULE_FLAGS.CAT7_SOCIAL_ALIGNMENT.description,
    };
  }

  if (orgLower.includes('ncc') || orgLower.includes('nss')) {
    return {
      points: P.cat7.membershipNccNss,
      note: 'Membership — NCC / NSS (20 pts).',
    };
  }

  if (
    orgLower.includes('csi') ||
    orgLower.includes('iste') ||
    orgLower.includes('ieee') ||
    orgLower.includes('acm') ||
    orgLower.includes('indian society') ||
    orgLower.includes('professional society') ||
    orgLower.includes('computer society')
  ) {
    return {
      points: P.cat7.membershipProfessionalSociety,
      note: 'Membership — Professional Society (5 pts).',
    };
  }

  return {
    points: P.cat7.membershipCellsClubs,
    note: 'Membership — Cells / Clubs (2 pts).',
    ambiguityNotice:
      'Confirm whether the entered organization is a College Club/Cell (2 pts), Professional Society (5 pts), or NCC/NSS (20 pts).',
  };
}

function classifyForm4LeadershipPosition(
  position: 'Chairman' | 'Secretary' | 'Other applicable leadership positions' | 'Member',
  detail?: string
): {
  points: number;
  note: string;
  ambiguityNotice?: string;
} {
  if (position === 'Chairman' || position === 'Secretary') {
    return {
      points: P.cat8.chairmanSecretaryTreasurer,
      note: `Leadership Office Bearer (${position}) under Cat 8 (20 pts).`,
    };
  }

  const d = (detail ?? '').toLowerCase();
  if (d.includes('treasurer') || d.includes('chairman') || d.includes('secretary')) {
    if (d.includes('joint') || d.includes('vice')) {
      return {
        points: P.cat8.jointSecretaryViceChairman,
        note: `Leadership (${detail}) under Cat 8 (10 pts).`,
      };
    }
    return {
      points: P.cat8.chairmanSecretaryTreasurer,
      note: `Leadership (${detail}) under Cat 8 (20 pts).`,
    };
  }

  if (d.includes('joint') || d.includes('vice')) {
    return {
      points: P.cat8.jointSecretaryViceChairman,
      note: `Leadership (${detail}) under Cat 8 (10 pts).`,
    };
  }

  return {
    points: P.cat8.otherLeadershipBaseline,
    note: `Leadership / Coordinator role (${detail || position}) under Cat 8.`,
    ambiguityNotice: AMBIGUOUS_RULE_FLAGS.FORM4_POSITION_CLASSIFICATION.description,
  };
}

/**
 * Computes rule-suggested SAP points for all 7 official forms.
 * Values remain strictly informational until a Coordinator reviews and approves.
 */
export function evaluateSubmissionPoints(formData: SubmissionFormData): PointsEvaluation {
  switch (formData.formCategory) {
    case 'form-1-events': {
      const hasPrize = formData.prizeWon !== 'Participated';
      const isPresentation =
        formData.eventType === 'Paper Presentation' ||
        formData.eventType === 'Project Presentation' ||
        formData.eventType === 'Poster Presentation';

      if (isPresentation) {
        if (hasPrize) {
          if (formData.insideOutside === 'Inside') {
            return {
              officialCategoryId: 'cat-1',
              recommendedPoints: P.cat1.prizeInside,
              pointsNote: `Prize (${formData.prizeWon}) Inside College (replaces presentation points).`,
            };
          }
          if (formData.institutionType === 'Premier Institution') {
            return {
              officialCategoryId: 'cat-1',
              recommendedPoints: P.cat1.prizePremier,
              pointsNote: `Prize (${formData.prizeWon}) at Premier Institution (replaces presentation points).`,
            };
          }
          return {
            officialCategoryId: 'cat-1',
            recommendedPoints: P.cat1.prizeOutside,
            pointsNote: `Prize (${formData.prizeWon}) Outside College (replaces presentation points).`,
          };
        }

        if (formData.insideOutside === 'Inside') {
          return {
            officialCategoryId: 'cat-1',
            recommendedPoints: P.cat1.presentedInside,
            pointsNote: 'Presented Inside College.',
          };
        }
        if (formData.institutionType === 'Premier Institution') {
          return {
            officialCategoryId: 'cat-1',
            recommendedPoints: P.cat1.presentedPremier,
            pointsNote: 'Presented at Premier Institution.',
          };
        }
        return {
          officialCategoryId: 'cat-1',
          recommendedPoints: P.cat1.presentedOutside,
          pointsNote: 'Presented Outside College (Non-Premier).',
        };
      }

      const isAmbiguousType =
        formData.eventType === 'Hackathon' || formData.eventType === 'Contest';
      const ambiguityNotice = isAmbiguousType
        ? AMBIGUOUS_RULE_FLAGS.FORM1_HACKATHON_CONTEST.description
        : AMBIGUOUS_RULE_FLAGS.FORM1_TECHNO_PHYSICAL_CHECK.description;

      if (hasPrize) {
        if (formData.insideOutside === 'Inside') {
          return {
            officialCategoryId: 'cat-5',
            recommendedPoints: P.cat5.prizeInside,
            pointsNote: `Prize (${formData.prizeWon}) Inside College under Cat 5 (replaces participation points).`,
            ambiguityNotice,
          };
        }
        if (formData.level === 'International Level') {
          return {
            officialCategoryId: 'cat-5',
            recommendedPoints: P.cat5.prizeOutsideInternational,
            pointsNote: `Prize (${formData.prizeWon}) Outside International under Cat 5 (replaces participation points).`,
            ambiguityNotice,
          };
        }
        return {
          officialCategoryId: 'cat-5',
          recommendedPoints: P.cat5.prizeOutsideStateNational,
          pointsNote: `Prize (${formData.prizeWon}) Outside National/State under Cat 5 (replaces participation points).`,
          ambiguityNotice,
        };
      }

      if (formData.insideOutside === 'Inside') {
        return {
          officialCategoryId: 'cat-5',
          recommendedPoints: P.cat5.participatedInsidePhysical,
          pointsNote: 'Participated Inside College under Cat 5 (physical attendance required).',
          ambiguityNotice,
        };
      }
      if (formData.level === 'International Level') {
        return {
          officialCategoryId: 'cat-5',
          recommendedPoints: P.cat5.participatedOutsideInternationalPhysical,
          pointsNote: 'Participated Outside International under Cat 5 (physical attendance required).',
          ambiguityNotice,
        };
      }
      return {
        officialCategoryId: 'cat-5',
        recommendedPoints: P.cat5.participatedOutsideStateNationalPhysical,
        pointsNote: 'Participated Outside National/State under Cat 5 (physical attendance required).',
        ambiguityNotice,
      };
    }

    case 'form-2-courses': {
      if (formData.totalDays >= 10) {
        return {
          officialCategoryId: 'cat-3',
          recommendedPoints: P.cat3.vacOrIptMin10PhysicalDays,
          pointsNote: `${formData.courseType} (${formData.totalDays} days ≥ 10 days) under Cat 3.`,
          ambiguityNotice: AMBIGUOUS_RULE_FLAGS.FORM2_PHYSICAL_DURATION_CHECK.description,
        };
      }
      return {
        officialCategoryId: 'cat-3',
        recommendedPoints: 0,
        pointsNote: `Duration (${formData.totalDays} days) is below the 10-day minimum for Non-Credit VAC / Non-Formal Courses.`,
        ambiguityNotice: AMBIGUOUS_RULE_FLAGS.FORM2_PHYSICAL_DURATION_CHECK.description,
      };
    }

    case 'form-3-ipt': {
      if (
        formData.trainingType === 'Internship' &&
        formData.internshipEmploymentType === 'Internship with Job'
      ) {
        return {
          officialCategoryId: 'cat-4',
          recommendedPoints: P.cat4.placedWithInternship,
          pointsNote: `Internship with Job (${formData.totalDays} days) mapped to Cat 4 (Placed with Internship = 100 pts).`,
          ambiguityNotice: AMBIGUOUS_RULE_FLAGS.FORM3_INTERNSHIP_ROUTING.description,
        };
      }

      if (formData.totalDays >= 10) {
        return {
          officialCategoryId: 'cat-3',
          recommendedPoints: P.cat3.vacOrIptMin10PhysicalDays,
          pointsNote: `${formData.trainingType} (${formData.totalDays} days ≥ 10 days) under Cat 3.`,
          ambiguityNotice:
            formData.trainingType === 'Internship' && formData.totalDays >= 28
              ? AMBIGUOUS_RULE_FLAGS.FORM3_INTERNSHIP_ROUTING.description
              : undefined,
        };
      }
      if (formData.totalDays >= 5) {
        return {
          officialCategoryId: 'cat-3',
          recommendedPoints: P.cat3.iptMin5PhysicalDays,
          pointsNote: `${formData.trainingType} (${formData.totalDays} days, 5–9 days tier) under Cat 3.`,
        };
      }
      return {
        officialCategoryId: 'cat-3',
        recommendedPoints: 0,
        pointsNote: `Duration (${formData.totalDays} days) is below the 5-day physical minimum.`,
      };
    }

    case 'form-4-membership': {
      if (formData.position === 'Member') {
        const res = classifyForm4MembershipOrSocial(
          formData.organizationName,
          formData.socialActivityDetails
        );
        return {
          officialCategoryId: 'cat-7',
          recommendedPoints: res.points,
          pointsNote: res.note,
          ambiguityNotice: res.ambiguityNotice,
        };
      }

      const lead = classifyForm4LeadershipPosition(
        formData.position,
        formData.leadershipPositionDetail
      );
      return {
        officialCategoryId: 'cat-8',
        recommendedPoints: lead.points,
        pointsNote: lead.note,
        ambiguityNotice: lead.ambiguityNotice,
      };
    }

    case 'form-5-research': {
      const titleKey = normalizeTitle(formData.title);
      switch (formData.classificationType) {
        case 'SCI Indexed Journal': {
          const isPublished = formData.stage === 'Published';
          return {
            officialCategoryId: 'cat-2',
            recommendedPoints: isPublished ? P.cat2.sciPublished : P.cat2.sciSubmitted,
            pointsNote: isPublished ? 'SCI Indexed — Published.' : 'SCI Indexed — Submitted.',
            stageGroupKey: `sci::${titleKey}`,
            stageRank: isPublished ? 2 : 1,
          };
        }
        case 'Web of Science / Scopus Journal / Conference': {
          const isPublished = formData.stage === 'Published';
          return {
            officialCategoryId: 'cat-2',
            recommendedPoints: isPublished ? P.cat2.wosScopusPublished : P.cat2.wosScopusSubmitted,
            pointsNote: isPublished
              ? 'Web of Science / Scopus — Published.'
              : 'Web of Science / Scopus — Submitted.',
            stageGroupKey: `wos::${titleKey}`,
            stageRank: isPublished ? 2 : 1,
          };
        }
        case 'Other Journal / Conference':
          return {
            officialCategoryId: 'cat-2',
            recommendedPoints: P.cat2.otherJournalConf,
            pointsNote: `Other Journal / Conference — ${formData.stage}.`,
          };
        case 'Patent': {
          const rankMap: Record<string, { pts: number; rank: number }> = {
            Applied: { pts: P.cat2.patentApplied, rank: 1 },
            Published: { pts: P.cat2.patentPublished, rank: 2 },
            Obtained: { pts: P.cat2.patentObtained, rank: 3 },
          };
          const chosen = rankMap[formData.stage] ?? { pts: P.cat2.patentApplied, rank: 1 };
          return {
            officialCategoryId: 'cat-2',
            recommendedPoints: chosen.pts,
            pointsNote: `Patent — ${formData.stage}.`,
            stageGroupKey: `patent::${titleKey}`,
            stageRank: chosen.rank,
          };
        }
        case 'Copyright': {
          const isObtained = formData.stage === 'Obtained' || formData.stage === 'Published';
          return {
            officialCategoryId: 'cat-2',
            recommendedPoints: isObtained
              ? P.cat2.copyrightObtainedOrPublished
              : P.cat2.copyrightApplied,
            pointsNote: isObtained ? 'Copyright — Obtained / Published.' : 'Copyright — Applied.',
            ambiguityNotice: isObtained
              ? AMBIGUOUS_RULE_FLAGS.CAT2_COPYRIGHT_ALIGNMENT.description
              : undefined,
            stageGroupKey: `copyright::${titleKey}`,
            stageRank: isObtained ? 2 : 1,
          };
        }
      }
      break;
    }

    case 'form-6-career': {
      switch (formData.track) {
        case 'GATE / CAT / GRE': {
          const examKey = normalizeTitle(formData.examType || 'gate');
          const qualified = formData.examStatus === 'Qualified';
          return {
            officialCategoryId: 'cat-4',
            recommendedPoints: qualified ? P.cat4.gateQualified : P.cat4.gateAppeared,
            pointsNote: qualified
              ? `${formData.examType || 'Exam'} — Qualified (100 pts).`
              : `${formData.examType || 'Exam'} — Appeared (25 pts).`,
            stageGroupKey: `exam::${examKey}::${normalizeTitle(formData.examRollNumber || '')}`,
            stageRank: qualified ? 2 : 1,
          };
        }
        case 'Government Examinations':
          return {
            officialCategoryId: 'cat-4',
            recommendedPoints: P.cat4.clearedGovtExams,
            pointsNote: 'Cleared Government Examinations (100 pts).',
          };
        case 'Placement':
          return {
            officialCategoryId: 'cat-4',
            recommendedPoints: P.cat4.placed,
            pointsNote: 'Placed (100 pts).',
          };
        case 'Internship': {
          if (formData.internshipCategory === 'Placed with Internship') {
            return {
              officialCategoryId: 'cat-4',
              recommendedPoints: P.cat4.placedWithInternship,
              pointsNote: 'Placed with Internship (100 pts).',
            };
          }
          const months = formData.internshipDurationMonths ?? 0;
          if (months >= 1) {
            return {
              officialCategoryId: 'cat-4',
              recommendedPoints: P.cat4.internshipWithoutPlacementMin1Month,
              pointsNote: 'Internship without Placement (minimum 1 month, 25 pts).',
            };
          }
          return {
            officialCategoryId: 'cat-4',
            recommendedPoints: 0,
            pointsNote: 'Internship without placement requires minimum 1 month duration.',
          };
        }
        case 'Entrepreneurship': {
          switch (formData.entrepreneurshipMilestone) {
            case 'Workshop Attended':
              return {
                officialCategoryId: 'cat-4',
                recommendedPoints: P.cat4.entrepreneurshipWorkshop,
                pointsNote: 'Entrepreneurship — Workshop Attended (10 pts).',
              };
            case 'Startup Registered':
              return {
                officialCategoryId: 'cat-4',
                recommendedPoints: P.cat4.entrepreneurshipStartupRegistered,
                pointsNote: 'Entrepreneurship — Startup Registered (50 pts).',
              };
            case 'Product Released':
              return {
                officialCategoryId: 'cat-4',
                recommendedPoints: P.cat4.entrepreneurshipProductReleased,
                pointsNote: 'Entrepreneurship — Product Released (100 pts).',
              };
          }
          break;
        }
      }
      break;
    }

    case 'form-7-sports': {
      const hasPrize = formData.prizeWon !== 'Participated';
      if (hasPrize) {
        switch (formData.participationLevel) {
          case 'Inside':
            return {
              officialCategoryId: 'cat-6',
              recommendedPoints: P.cat6.prizeInside,
              pointsNote: `Sports Prize (${formData.prizeWon}) — Inside College (replaces participation points).`,
            };
          case 'Zone / Outside':
            return {
              officialCategoryId: 'cat-6',
              recommendedPoints: P.cat6.prizeZoneOutside,
              pointsNote: `Sports Prize (${formData.prizeWon}) — Zone / Outside (replaces participation points).`,
            };
          case 'State / Inter-Zone':
            return {
              officialCategoryId: 'cat-6',
              recommendedPoints: P.cat6.prizeStateInterZone,
              pointsNote: `Sports Prize (${formData.prizeWon}) — State / Inter-Zone (replaces participation points).`,
            };
          case 'National':
          case 'International':
            return {
              officialCategoryId: 'cat-6',
              recommendedPoints: P.cat6.prizeNationalInternational,
              pointsNote: `Sports Prize (${formData.prizeWon}) — ${formData.participationLevel} (replaces participation points).`,
            };
        }
      }

      switch (formData.participationLevel) {
        case 'Inside':
          return {
            officialCategoryId: 'cat-6',
            recommendedPoints: P.cat6.participatedInside,
            pointsNote: 'Sports Participated — Inside College.',
          };
        case 'Zone / Outside':
          return {
            officialCategoryId: 'cat-6',
            recommendedPoints: P.cat6.participatedZoneOutside,
            pointsNote: 'Sports Participated — Zone / Outside.',
          };
        case 'State / Inter-Zone':
          return {
            officialCategoryId: 'cat-6',
            recommendedPoints: P.cat6.participatedStateInterZone,
            pointsNote: 'Sports Participated — State / Inter-Zone.',
          };
        case 'National':
          return {
            officialCategoryId: 'cat-6',
            recommendedPoints: P.cat6.participatedNational,
            pointsNote: 'Sports Participated — National.',
            ambiguityNotice: AMBIGUOUS_RULE_FLAGS.CAT6_NAT_INTL_MERGED.description,
          };
        case 'International':
          return {
            officialCategoryId: 'cat-6',
            recommendedPoints: P.cat6.participatedInternational,
            pointsNote: 'Sports Participated — International (confirm 50 vs 100 per merged table cell).',
            ambiguityNotice: AMBIGUOUS_RULE_FLAGS.CAT6_NAT_INTL_MERGED.description,
          };
      }
      break;
    }
  }

  return {
    officialCategoryId: getOfficialCategoryForForm(formData.formCategory),
    recommendedPoints: 0,
    pointsNote: 'Pending coordinator classification.',
  };
}

export function extractSpecificActivityType(formData: SubmissionFormData): string {
  switch (formData.formCategory) {
    case 'form-1-events':
      return formData.eventType;
    case 'form-2-courses':
      return formData.courseType === 'Other' && formData.otherCourseType
        ? formData.otherCourseType
        : formData.courseType;
    case 'form-3-ipt':
      return formData.trainingType === 'Other' && formData.otherTrainingType
        ? formData.otherTrainingType
        : formData.trainingType;
    case 'form-4-membership':
      if (formData.socialActivityDetails?.trim()) return 'Social Activity (NSS/NCC)';
      return formData.position === 'Member' ? 'Club / Society Membership' : 'Leadership / Organizing';
    case 'form-5-research':
      return formData.classificationType;
    case 'form-6-career':
      return formData.track;
    case 'form-7-sports':
      return 'Sports & Games';
  }
}

export function extractActivityTitle(formData: SubmissionFormData): string {
  switch (formData.formCategory) {
    case 'form-1-events':
      return formData.title;
    case 'form-2-courses':
      return formData.courseTitle;
    case 'form-3-ipt': {
      const label =
        formData.trainingType === 'Other' && formData.otherTrainingType
          ? formData.otherTrainingType
          : formData.trainingType;
      return `${label} — ${formData.companyName}`;
    }
    case 'form-4-membership': {
      const roleLabel =
        formData.position === 'Other applicable leadership positions' &&
        formData.leadershipPositionDetail
          ? formData.leadershipPositionDetail
          : formData.position;
      if (formData.socialActivityDetails?.trim()) {
        return `${formData.organizationName} (${roleLabel}) — ${formData.socialActivityDetails.slice(0, 48)}`;
      }
      return `${formData.organizationName} (${roleLabel})`;
    }
    case 'form-5-research':
      return formData.title;
    case 'form-6-career':
      if (formData.track === 'GATE / CAT / GRE') {
        return `${formData.examType || 'Competitive Exam'} (${formData.examStatus})`;
      }
      if (formData.track === 'Government Examinations') {
        return formData.govtExamName || 'Government Examination';
      }
      if (formData.track === 'Placement') {
        return `Placed — ${formData.companyName || 'Company'}`;
      }
      if (formData.track === 'Internship') {
        return `${formData.internshipCategory || 'Internship'} — ${formData.companyName || 'Company'}`;
      }
      return (
        formData.productNameAndUrl ||
        formData.startupEntityAndRegNo ||
        formData.workshopDetails ||
        'Entrepreneurship'
      );
    case 'form-7-sports':
      return `${formData.tournamentName} (${formData.sportName})`;
  }
}

export function extractParticipationDate(formData: SubmissionFormData): string {
  switch (formData.formCategory) {
    case 'form-2-courses':
    case 'form-3-ipt':
      return formData.fromDate;
    default:
      return formData.date;
  }
}

export function checkDuplicateSubmission(
  existingSubmissions: StudentSubmission[],
  studentId: string,
  formData: SubmissionFormData
): { isDuplicate: boolean; reason?: string } {
  const studentSubs = existingSubmissions.filter(
    (s) => s.studentId === studentId && s.verificationStatus !== 'rejected'
  );
  const candidateEval = evaluateSubmissionPoints(formData);
  const candidateTitle = normalizeTitle(extractActivityTitle(formData));
  const candidateDate = extractParticipationDate(formData);

  for (const sub of studentSubs) {
    const subEval = evaluateSubmissionPoints(sub.formData);

    // Prevent downgrading/repeating an identical or lower stage on research/exams
    if (candidateEval.stageGroupKey && subEval.stageGroupKey === candidateEval.stageGroupKey) {
      const prevRank = subEval.stageRank ?? 0;
      const nextRank = candidateEval.stageRank ?? 0;
      if (nextRank <= prevRank) {
        return {
          isDuplicate: true,
          reason: `This achievement has already been submitted at an equal or higher stage ("${sub.activityTitle}").`,
        };
      }
      continue;
    }

    if (
      sub.formCategoryId === formData.formCategory &&
      normalizeTitle(sub.activityTitle) === candidateTitle &&
      sub.participationDate === candidateDate
    ) {
      return {
        isDuplicate: true,
        reason: `A matching submission ("${sub.activityTitle}" on ${candidateDate}) already exists.`,
      };
    }
  }

  return { isDuplicate: false };
}

/**
 * Matches a submission to a student by studentId, registerNumber, or email
 * so legacy rows or lateral-entry records never split across identifiers.
 */
export function doesSubmissionBelongToStudent(
  submission: Pick<StudentSubmission, 'studentId' | 'registerNumber' | 'email'>,
  student: { id?: string; registerNumber?: string; email?: string }
): boolean {
  const subId = (submission.studentId ?? '').trim().toLowerCase();
  const stuId = (student.id ?? '').trim().toLowerCase();
  if (subId && stuId && subId === stuId) {
    return true;
  }

  const subReg = (submission.registerNumber ?? '').trim().toUpperCase();
  const stuReg = (student.registerNumber ?? '').trim().toUpperCase();
  if (subReg && stuReg && subReg === stuReg) {
    return true;
  }

  const subEmail = (submission.email ?? '').trim().toLowerCase();
  const stuEmail = (student.email ?? '').trim().toLowerCase();
  if (subEmail && stuEmail && subEmail === stuEmail) {
    return true;
  }

  return false;
}

/**
 * Computes a student's SAP progress strictly from COORDINATOR-APPROVED points
 * accumulated from Semester IV onwards (`semester >= 4`, continuous through
 * Semester VIII without reset), applying official per-category ceilings.
 *
 * - Semester I & II: Not Applicable (excluded from mandatory SAP total).
 * - Semester III: Optional Historical Data (archived separately; never fabricated).
 * - Semester IV–VIII: Official cumulative tracking toward 150 approved points.
 */
export function recalculateStudentSubmissionsAndSummary(
  studentId: string,
  allSubmissions: StudentSubmission[],
  studentIdentity?: { registerNumber?: string; email?: string }
): {
  updatedStudentSubmissions: StudentSubmission[];
  summary: StudentSAPSummary;
} {
  const identity = {
    id: studentId,
    registerNumber: studentIdentity?.registerNumber,
    email: studentIdentity?.email,
  };
  const studentSubs = [
    ...allSubmissions.filter((s) => doesSubmissionBelongToStudent(s, identity)),
  ].sort((a, b) => (a.submittedAt ?? '').localeCompare(b.submittedAt ?? ''));

  const trackingSubs = studentSubs.filter(
    (s) => s.semester >= SAP_CONFIG.officialTrackingStartSemester
  );
  const optionalSem3Subs = studentSubs.filter(
    (s) => s.semester === SAP_CONFIG.optionalHistoricalSemester
  );

  const breakdown: CategoryBreakdownItem[] = SAP_CATEGORIES.map((cat) => {
    const catSubs = trackingSubs.filter((s) => s.officialCategoryId === cat.id);
    const approvedSubs = catSubs.filter((s) => s.verificationStatus === 'approved');
    const pendingSubs = catSubs.filter((s) => s.verificationStatus === 'pending');
    const rejectedSubs = catSubs.filter((s) => s.verificationStatus === 'rejected');

    const rawApprovedPoints = approvedSubs.reduce((acc, item) => acc + item.approvedPoints, 0);
    const cappedPoints = Math.min(cat.maxPoints, rawApprovedPoints);
    const pendingPoints = pendingSubs.reduce((acc, item) => acc + item.recommendedPoints, 0);

    return {
      categoryId: cat.id,
      categoryName: cat.name,
      shortName: cat.shortName,
      rawApprovedPoints,
      cappedPoints,
      pendingPoints,
      maxPoints: cat.maxPoints,
      submissionCount: catSubs.length,
      approvedCount: approvedSubs.length,
      pendingCount: pendingSubs.length,
      rejectedCount: rejectedSubs.length,
    };
  });

  // Compute running cumulative total from Semester IV onwards without resetting
  let runningTargetRaw = 0;
  const cumulativeByCategory = new Map<OfficialSAPCategoryId, number>();
  const semesterBreakdown: SemesterBreakdownItem[] = SEMESTER_TRACKING_POLICY.map((policy) => {
    const semSubs = studentSubs.filter((s) => s.semester === policy.semester);
    const semApprovedSubs = semSubs.filter((s) => s.verificationStatus === 'approved');
    const semApprovedRaw = semApprovedSubs.reduce((sum, item) => sum + item.approvedPoints, 0);

    if (policy.countsTowardTarget) {
      for (const item of semApprovedSubs) {
        const catMeta = SAP_CATEGORIES.find((c) => c.id === item.officialCategoryId);
        const catMax = catMeta?.maxPoints ?? 150;
        const prevCatPts = cumulativeByCategory.get(item.officialCategoryId) ?? 0;
        const nextCatPts = Math.min(catMax, prevCatPts + item.approvedPoints);
        runningTargetRaw += nextCatPts - prevCatPts;
        cumulativeByCategory.set(item.officialCategoryId, nextCatPts);
      }
    }

    return {
      semester: policy.semester,
      roman: policy.roman,
      shortTag: policy.shortTag,
      status: policy.status,
      countsTowardTarget: policy.countsTowardTarget,
      submissionCount: semSubs.length,
      approvedCount: semApprovedSubs.length,
      pendingCount: semSubs.filter((s) => s.verificationStatus === 'pending').length,
      rejectedCount: semSubs.filter((s) => s.verificationStatus === 'rejected').length,
      semesterApprovedPoints: semApprovedRaw,
      cumulativeTargetPoints: policy.countsTowardTarget ? runningTargetRaw : 0,
    };
  });

  const uncappedApprovedPoints = breakdown.reduce((sum, item) => sum + item.rawApprovedPoints, 0);
  const earnedPoints = breakdown.reduce((sum, item) => sum + item.cappedPoints, 0);
  const pendingPoints = breakdown.reduce((sum, item) => sum + item.pendingPoints, 0);
  const historicalOptionalApprovedPoints = optionalSem3Subs
    .filter((s) => s.verificationStatus === 'approved')
    .reduce((sum, item) => sum + item.approvedPoints, 0);
  const remainingPoints = Math.max(0, SAP_CONFIG.targetPoints - earnedPoints);
  const achievementPercentage = Math.min(
    100,
    Number(((earnedPoints / SAP_CONFIG.targetPoints) * 100).toFixed(2))
  );

  const approvedCount = studentSubs.filter((s) => s.verificationStatus === 'approved').length;
  const pendingCount = studentSubs.filter((s) => s.verificationStatus === 'pending').length;
  const rejectedCount = studentSubs.filter((s) => s.verificationStatus === 'rejected').length;

  return {
    updatedStudentSubmissions: studentSubs,
    summary: {
      studentId,
      officialStartSemester: SAP_CONFIG.officialTrackingStartSemester,
      targetPoints: SAP_CONFIG.targetPoints,
      earnedPoints,
      pendingPoints,
      uncappedApprovedPoints,
      historicalOptionalApprovedPoints,
      historicalOptionalCount: optionalSem3Subs.length,
      remainingPoints,
      achievementPercentage,
      targetAchieved: earnedPoints >= SAP_CONFIG.targetPoints,
      totalSubmissions: studentSubs.length,
      approvedCount,
      pendingCount,
      rejectedCount,
      categoryBreakdown: breakdown,
      semesterBreakdown,
    },
  };
}
