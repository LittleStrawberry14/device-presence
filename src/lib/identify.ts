type Label = { browser: string; device: string };
export type Properties = { getSuperProperties(): Label; extendSuperProperties(label: Label): void };

const LABELS = {
	desktop: { browser: 'Discord Client', device: 'Desktop' },
	web: { browser: 'Chrome', device: 'Desktop' },
	embedded: { browser: 'Discord Embedded', device: 'Xbox' },
	vr: { browser: 'Discord VR', device: 'Meta Quest 3' },
};

export type Device = keyof typeof LABELS | 'mobile';

/**
 * @description Changes client properties only during the handshake; Discord shares them with other requests.
 * @template T Handshake result.
 * @param properties Shared client properties.
 * @param device Use `mobile` to leave the properties untouched.
 * @param identify Original handshake.
 * @returns The handshake result.
 */
export function identifyAs<T>(properties: Properties, device: Device, identify: () => T): T {
	if (device === 'mobile') return identify();
	const { browser, device: originalDevice } = properties.getSuperProperties();
	try {
		properties.extendSuperProperties(LABELS[device]);
		return identify();
	} finally {
		properties.extendSuperProperties({ browser, device: originalDevice });
	}
}
