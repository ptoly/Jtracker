import type { Application } from '../types/application';
import { parseIsoDate } from './dates';

export const DEFAULT_FOLLOW_UP_DAYS = 10;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(fromIso: string, today: Date): number {
  const diff = startOfDay(today).getTime() - parseIsoDate(fromIso).getTime();
  return Math.round(diff / MS_PER_DAY);
}

/**
 * Whole days from applying to the last status change (Date Modified), so a
 * rejection shows how long it took; until the status changes, days since
 * applying, counting up. Null when the date applied is missing or unreadable.
 */
export function ageInDays(app: Application, today: Date = new Date()): number | null {
  if (!app.dateApplied) return null;
  const end = app.modifiedDate ? parseIsoDate(app.modifiedDate) : today;
  const days = daysBetween(app.dateApplied, end);
  return Number.isNaN(days) ? null : days;
}

/**
 * The only follow-up rule: status is Applied, it has never changed (no Date
 * Modified), and at least `followUpDays` have passed since applying. Nothing
 * else is ever due.
 */
export function isFollowUpDue(
  app: Application,
  followUpDays: number = DEFAULT_FOLLOW_UP_DAYS,
  today: Date = new Date(),
): boolean {
  if (app.status !== 'Applied' || app.modifiedDate !== undefined) return false;
  const age = ageInDays(app, today);
  return age !== null && age >= followUpDays;
}
