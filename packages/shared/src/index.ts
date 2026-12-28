export * from './enums.js';
export * from './schemas.js';

/**
 * Haversine distance in kilometers between two lat/lng coordinates.
 */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface MatchStudentContext {
  skills: string[];
  latitude?: number | null;
  longitude?: number | null;
  availabilities?: Array<{ dayOfWeek: number; startTime: string; endTime: string }>;
}

export interface MatchJobContext {
  requiredSkills: string[];
  latitude?: number | null;
  longitude?: number | null;
  shifts?: Array<{ dayOfWeek: number; startTime: string; endTime: string }>;
  employerVerified?: boolean;
}

export interface MatchResult {
  score: number;
  reasons: string[];
  distanceKm: number | null;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Smart Job Matching Engine:
 * - 45% Skills overlap
 * - 25% Shift availability overlap
 * - 20% Geographic proximity
 * - 10% Verified employer trust signal
 */
export function computeJobMatchScore(
  student: MatchStudentContext,
  job: MatchJobContext
): MatchResult {
  const reasons: string[] = [];

  // 1. Skills (45 pts)
  const studentSkills = new Set(student.skills.map((s) => s.toLowerCase().trim()));
  let skillScore = 30; // default baseline when job has no specific skill requirement
  if (job.requiredSkills.length > 0) {
    const matched = job.requiredSkills.filter((s) => studentSkills.has(s.toLowerCase().trim()));
    skillScore = Math.round((matched.length / job.requiredSkills.length) * 45);
    if (matched.length > 0) {
      reasons.push(`Khớp ${matched.length}/${job.requiredSkills.length} kỹ năng`);
    }
  }

  // 2. Schedule overlap (25 pts)
  let scheduleScore = 15;
  if (job.shifts && job.shifts.length > 0 && student.availabilities && student.availabilities.length > 0) {
    const matchedShifts = job.shifts.filter((shift) =>
      student.availabilities!.some(
        (avail) =>
          avail.dayOfWeek === shift.dayOfWeek &&
          toMinutes(avail.startTime) <= toMinutes(shift.startTime) &&
          toMinutes(avail.endTime) >= toMinutes(shift.endTime)
      )
    );
    scheduleScore = Math.round((matchedShifts.length / job.shifts.length) * 25);
    if (matchedShifts.length > 0) {
      reasons.push(`Trùng ${matchedShifts.length}/${job.shifts.length} ca rảnh`);
    }
  }

  // 3. Distance (20 pts)
  let distanceKm: number | null = null;
  let distanceScore = 10;
  if (
    student.latitude != null &&
    student.longitude != null &&
    job.latitude != null &&
    job.longitude != null
  ) {
    distanceKm = Number(
      calculateDistanceKm(student.latitude, student.longitude, job.latitude, job.longitude).toFixed(1)
    );
    if (distanceKm <= 2) {
      distanceScore = 20;
      reasons.push(`Rất gần (${distanceKm} km)`);
    } else if (distanceKm <= 5) {
      distanceScore = 16;
      reasons.push(`Cách ${distanceKm} km`);
    } else if (distanceKm <= 10) {
      distanceScore = 10;
    } else {
      distanceScore = 4;
    }
  }

  // 4. Employer verification (10 pts)
  const trustScore = job.employerVerified ? 10 : 4;
  if (job.employerVerified) {
    reasons.push('NTD đã xác minh');
  }

  const score = Math.min(100, Math.max(0, skillScore + scheduleScore + distanceScore + trustScore));
  return { score, reasons, distanceKm };
}
