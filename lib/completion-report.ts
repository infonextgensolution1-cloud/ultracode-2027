// Completion report: three numbered before/after pairs (six photos) per job.
// Pure helpers only, so the admin screen, the report page and the tests share one rule.

export const REPORT_PAIR_NUMBERS = [1, 2, 3] as const;
export const REPORT_PHOTO_COUNT = REPORT_PAIR_NUMBERS.length * 2;

export type ReportPhoto = { stage: string; pair_no: number | null; media_id: string };
export type ReportPair = { pair: number; before: string | null; after: string | null };

export function buildCompletionPairs(photos: ReportPhoto[]): ReportPair[] {
  return REPORT_PAIR_NUMBERS.map((pair) => ({
    pair,
    before: photos.find((photo) => photo.pair_no === pair && photo.stage === "before")?.media_id ?? null,
    after: photos.find((photo) => photo.pair_no === pair && photo.stage === "after")?.media_id ?? null,
  }));
}

export function countCompletionPhotos(photos: ReportPhoto[]): number {
  return buildCompletionPairs(photos).reduce((total, pair) => total + (pair.before ? 1 : 0) + (pair.after ? 1 : 0), 0);
}

export function missingCompletionPhotos(photos: ReportPhoto[]): number {
  return REPORT_PHOTO_COUNT - countCompletionPhotos(photos);
}

export function isCompletionPair(value: unknown): value is 1 | 2 | 3 {
  return typeof value === "number" && (REPORT_PAIR_NUMBERS as readonly number[]).includes(value);
}

export function completionPhotoUrl(mediaId: string): string {
  return "/api/admin/media/" + encodeURIComponent(mediaId) + "/file";
}
