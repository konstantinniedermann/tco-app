import { describe, expect, it } from 'vitest';
import { lizenznummerInForm } from './lizenznummer.ts';

describe('lizenznummerInForm', () => {
	it('nimmt neun Ziffern mit Punkten, Leerzeichen, Strichen oder ohne an und schreibt sie wie Swiss Tennis', () => {
		for (const roh of [
			'123.45.678.9',
			'123456789',
			'123 45 678 9',
			' 123.45 678.9 ',
			'12.345.6789',
			'123-45-678-9'
		]) {
			expect(lizenznummerInForm(roh)).toBe('123.45.678.9');
		}
	});

	it('behält führende Nullen', () => {
		expect(lizenznummerInForm('012345670')).toBe('012.34.567.0');
	});

	it('weist alles ab, was nicht genau neun Ziffern sind', () => {
		for (const roh of ['', '12345678', '1234567890', '123.45.678.X', 'AB1234567']) {
			expect(lizenznummerInForm(roh)).toBeNull();
		}
	});
});
