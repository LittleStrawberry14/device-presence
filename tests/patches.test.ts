import { flux, metro, startPlugin, stopPlugin } from '@unbound-app/api/testing';
import { expect, test } from 'bun:test';

test('corrects a fast connection that reports Mobile, but only once', async () => {
	const original = { browser: 'Discord iOS', device: 'iPhone' };
	const properties = { ...original };
	let reported = 'mobile';
	let connected = false;
	let reconnects = 0;
	const socket = {
		sessionId: 'phone',
		isSessionEstablished: () => connected,
		_doIdentify() {
			reported = properties.browser === 'Discord VR' ? 'vr' : 'mobile';
		},
		_doFastConnectIdentify() {
			// Discord has already sent the native fast-connect payload.
			connected = true;
		},
		webSocket: {
			close() {
				reconnects++;
				socket._doIdentify();
				flux.emit('Sessions');
			},
		},
	};
	metro.register({ socket }, 'modules/gateway/GatewaySocketSingleton.tsx');
	metro.register(
		{
			getSuperProperties: () => properties,
			extendSuperProperties: (label: typeof properties) => Object.assign(properties, label),
		},
		'../discord_common/js/packages/analytics-utils/getSuperProperties.tsx',
	);
	flux.seed({
		Sessions: { getSessions: () => ({ phone: { sessionId: 'phone', clientInfo: { client: reported } } }) },
		SelectedChannel: { getVoiceChannelId: () => null },
	});
	await startPlugin();
	try {
		socket._doFastConnectIdentify();
		await flux.dispatch({ type: 'CONNECTION_OPEN' });
		await Bun.sleep(700);
		expect(reported).toBe('vr');
		expect(properties).toEqual(original);
		await flux.dispatch({ type: 'CONNECTION_OPEN' });
		await Bun.sleep(700);
		expect(reconnects).toBe(1);
	} finally {
		await stopPlugin();
	}
});
