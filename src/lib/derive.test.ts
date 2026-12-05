import { describe, expect, it } from 'vitest';
import type { Application } from '../types/application';
import { ageInDays, isFollowUpDue } from './derive';

const TODAY = new Date(2026, 11, 5);

const app = (patch: Partial<Application> = {}): Application => ({
  id: 'a1',
  dateApplied: '2026-11-20',
  company: 'Acme',
  position: 'Designer',
  status: 'Applied',
  ...patch,
});

describe('ageInDays', () => {
  it('counts days since applying until the status changes', () => {
    expect(ageInDays(app(), TODAY)).toBe(15);
  });

  it('stops at Date Modified: how long the change took', () => {
    const rejected = app({ status: 'Rejected', modifiedDate: '2026-11-29' });
    expect(ageInDays(rejected, TODAY)).toBe(9);
    expect(ageInDays(rejected, new Date(2027, 0, 30))).toBe(9);
  });

  it('is 0 when the status changed the day you applied', () => {
    expect(ageInDays(app({ status: 'Skipped', modifiedDate: '2026-11-20' }), TODAY)).toBe(0);
  });

  it('is null without a readable date applied', () => {
    expect(ageInDays(app({ dateApplied: '' }), TODAY)).toBeNull();
  });
});

describe('isFollowUpDue', () => {
  it('is due when still Applied, never changed, and 10+ days old', () => {
    expect(isFollowUpDue(app(), 10, TODAY)).toBe(true);
    expect(isFollowUpDue(app({ dateApplied: '2026-11-30' }), 10, TODAY)).toBe(false);
  });

  it('is never due once the status has changed', () => {
    expect(isFollowUpDue(app({ modifiedDate: '2026-11-25' }), 10, TODAY)).toBe(false);
    expect(isFollowUpDue(app({ status: 'Rejected' }), 10, TODAY)).toBe(false);
  });
});
