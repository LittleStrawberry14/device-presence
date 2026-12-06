import { defineSettings, setting } from '@unbound-app/settings/schema';

export default defineSettings({
	device: setting.choice({
		title: 'DEVICE',
		subtitle: 'DEVICE_HINT',
		default: 'vr',
		displayAs: 'radio',
		options: {
			mobile: 'MOBILE',
			desktop: 'DESKTOP',
			web: 'WEB',
			embedded: 'CONSOLE',
			vr: 'VR',
		},
	}),
});
