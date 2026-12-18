import type { Issue } from '../types';

const RECHECK_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

function formatAge(date: Date): string {
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months === 1 ? '' : 's'} ago`;
}

export function getHazardFreshness(issue: Pick<Issue, 'lastConfirmedAt' | 'createdAt'>): string {
  const hasConfirmation = Boolean(issue.lastConfirmedAt);
  const rawDate = issue.lastConfirmedAt || issue.createdAt;
  const date = new Date(rawDate);
  if (!rawDate || Number.isNaN(date.getTime())) return 'No community check recorded';

  const age = formatAge(date);
  return hasConfirmation ? `Last confirmed ${age}` : `Reported ${age} · no follow-up check`;
}

export function needsHazardReconfirmation(issue: Pick<Issue, 'lastConfirmedAt' | 'createdAt'>): boolean {
  const rawDate = issue.lastConfirmedAt || issue.createdAt;
  const date = new Date(rawDate);
  return !rawDate || Number.isNaN(date.getTime()) || Date.now() - date.getTime() > RECHECK_AFTER_MS;
}
