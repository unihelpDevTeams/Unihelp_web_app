const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

export const gradePoints = { A: 5, B: 4, C: 3, D: 2, E: 1, F: 0 };

export function flattenAcademicRecords(records = []) {
  return records.flatMap((record, recordIndex) => (record.semesters || []).map((semester, semesterIndex) => ({
    id: `${record.id || recordIndex}-${semesterIndex}`,
    recordId: record.id,
    semester: semester.name || `Semester ${semesterIndex + 1}`,
    units: finite(semester.units),
    gpa: finite(semester.gpa),
    createdAt: record.createdAt,
  }))).filter((semester) => semester.units > 0);
}

export function academicAnalytics(records = []) {
  const semesters = flattenAcademicRecords(records);
  const totalUnits = semesters.reduce((sum, semester) => sum + semester.units, 0);
  const totalPoints = semesters.reduce((sum, semester) => sum + semester.units * semester.gpa, 0);
  const averageGpa = semesters.length ? semesters.reduce((sum, semester) => sum + semester.gpa, 0) / semesters.length : 0;
  const best = semesters.reduce((result, semester) => !result || semester.gpa > result.gpa ? semester : result, null);
  const lowest = semesters.reduce((result, semester) => !result || semester.gpa < result.gpa ? semester : result, null);
  const trend = semesters.length > 1 ? semesters[semesters.length - 1].gpa - semesters[semesters.length - 2].gpa : 0;
  const distribution = semesters.reduce((result, semester) => {
    const band = Object.entries(gradePoints).find(([, points]) => Math.round(semester.gpa) === points)?.[0] || "—";
    result[band] = (result[band] || 0) + 1;
    return result;
  }, {});
  return { semesters, totalUnits, totalPoints, weightedGpa: totalUnits ? totalPoints / totalUnits : 0, averageGpa, best, lowest, trend, distribution };
}

export function projectCgpa(currentPoints, currentUnits, remainingUnits, gpa) {
  const points = finite(currentPoints) + finite(remainingUnits) * finite(gpa);
  const units = finite(currentUnits) + finite(remainingUnits);
  return units ? points / units : 0;
}

export function requiredGpaForTarget(currentPoints, currentUnits, remainingUnits, target) {
  const remaining = finite(remainingUnits);
  if (!remaining) return null;
  return (finite(target) * (finite(currentUnits) + remaining) - finite(currentPoints)) / remaining;
}

export function csvFromRecords(records = []) {
  const rows = [["Semester", "Credit units", "GPA", "CGPA"]];
  records.forEach((record) => (record.semesters || []).forEach((semester) => rows.push([
    semester.name || "Semester", semester.units || "", semester.gpa || "", record.cgpa || "",
  ])));
  return rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
}

export function insightForAnalytics(analytics) {
  if (!analytics.semesters.length) return "Add and save semester records to receive personalized insights.";
  if (analytics.trend > 0.01) return `Your latest GPA improved by ${analytics.trend.toFixed(2)} compared with the previous semester.`;
  if (analytics.trend < -0.01) return `Your latest GPA declined by ${Math.abs(analytics.trend).toFixed(2)} compared with the previous semester.`;
  return `Your recorded semesters average ${analytics.averageGpa.toFixed(2)} GPA points. Keep logging results to reveal a longer-term trend.`;
}
