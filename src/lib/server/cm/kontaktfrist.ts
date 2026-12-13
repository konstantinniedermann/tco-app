import { jahrInZuerich } from '../datum.ts';

/**
 * K-42, FR-19: Kontaktdaten und offene Partner-Anfragen eines Turniers gelten bis zum 1.1. nach
 * dem Turnierjahr (Schweizer Kalenderzeit), für den CM-Admin wie für Partner und Angefragte.
 */
export const kontaktSichtbar = (turnierjahr: number, jetzt: Date) =>
	turnierjahr >= jahrInZuerich(jetzt);
