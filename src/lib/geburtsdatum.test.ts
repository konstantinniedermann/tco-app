import { describe, expect, it } from 'vitest';
import { geburtsdatumText } from './geburtsdatum.ts';

describe('geburtsdatumText', () => {
	it('zeigt das gespeicherte Datum als TT.MM.JJJJ, ohne Umweg über die Zeitzone', () => {
		expect(geburtsdatumText('1980-02-01')).toBe('01.02.1980');
		expect(geburtsdatumText('2024-12-31')).toBe('31.12.2024');
	});

	it('kein Datum → leer', () => {
		expect(geburtsdatumText(null)).toBe('');
	});
});
