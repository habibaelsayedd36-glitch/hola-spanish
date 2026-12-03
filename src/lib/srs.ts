import { addDays } from "./dates";

export const BOX_INTERVALS = [0, 1, 2, 4, 7, 14, 30];
export const MAX_BOX = BOX_INTERVALS.length - 1;

/** 0 = صعب، 1 = جيد، 2 = سهل */
export type Rating = 0 | 1 | 2;

export function nextBox(box: number, rating: Rating): number {
  if (rating === 0) return Math.max(0, box - 1);
  if (rating === 1) return Math.min(MAX_BOX, box + 1);
  return Math.min(MAX_BOX, box + 2);
}

export function nextReviewDay(day: string, box: number): string {
  return addDays(day, BOX_INTERVALS[Math.max(0, Math.min(MAX_BOX, box))]);
}

export function boxLabel(box: number): string {
  if (box <= 0) return "جديدة";
  if (box <= 2) return "قيد التعلّم";
  if (box <= 4) return "مألوفة";
  return "متقنة";
}
