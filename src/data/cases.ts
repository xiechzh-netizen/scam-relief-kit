export type PublicCase = {
  id: string;
  title: string;
  summary: string;
  sourceOrganization: string;
  sourceUrl: string;
  publishedAt: string;
  verifiedBy: string;
  verifiedAt: string;
};

type PublicCaseCandidate = Partial<PublicCase>;

function isDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function hasVerifiedCaseSource(candidate: PublicCaseCandidate): candidate is PublicCase {
  if (
    !candidate.id?.trim()
    || !candidate.title?.trim()
    || !candidate.summary?.trim()
    || !candidate.sourceOrganization?.trim()
    || !candidate.verifiedBy?.trim()
    || !isDate(candidate.publishedAt)
    || !isDate(candidate.verifiedAt)
  ) return false;

  try {
    return new URL(candidate.sourceUrl ?? '').protocol === 'https:';
  } catch {
    return false;
  }
}

export function filterVerifiedCases(candidates: PublicCaseCandidate[]): PublicCase[] {
  return candidates.filter(hasVerifiedCaseSource);
}

const caseCandidates: PublicCaseCandidate[] = [];

export const publicCases = filterVerifiedCases(caseCandidates);
