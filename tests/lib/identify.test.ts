import { expect, test } from 'bun:test';

import { identifyAs } from '~/lib/identify';

test('nested and failed identifications restore the outer label and finally the original phone', () => {
	const state = { browser: 'Discord Android', device: 'Pixel' };
	const properties = {
		getSuperProperties: () => state,
		extendSuperProperties: (label: typeof state) => Object.assign(state, label),
	};
	expect(() =>
		identifyAs(properties, 'embedded', () => {
			expect(state.browser).toBe('Discord Embedded');
			identifyAs(properties, 'vr', () => expect(state.device).toBe('Meta Quest 3'));
			expect(state.browser).toBe('Discord Embedded');
			throw new Error('disconnected');
		}),
	).toThrow('disconnected');
	expect(state).toEqual({ browser: 'Discord Android', device: 'Pixel' });
});
