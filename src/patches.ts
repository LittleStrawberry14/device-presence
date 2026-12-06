import { flux, metro, patcher, storage } from '@unbound-app/api';
import type { FluxStore } from '@unbound-app/api/flux';
import { settings } from '@unbound-app/settings';

import { identifyAs, type Properties } from '~/lib/identify';
import type { Sessions } from '~/lib/sessions';

type Socket = {
	_doIdentify(): void;
	_doFastConnectIdentify(): void;
	isSessionEstablished(): boolean;
	sessionId?: string;
	webSocket?: { close(code: number, reason: string): void };
};
type Voice = FluxStore & { getVoiceChannelId(): string | null };

let restore: (() => void) | undefined;

/** @description Reconnects once per device change, after any active call ends. */
export function patchDevicePresence(): void {
	const socket = metro.findByFilePath('modules/gateway/GatewaySocketSingleton.tsx')?.socket as
		| Socket
		| undefined;
	const properties = metro.findByFilePath(
		'../discord_common/js/packages/analytics-utils/getSuperProperties.tsx',
		{ interop: false },
	) as Properties | undefined;
	const sessions = flux.getStore('Sessions') as Sessions;
	const voice = flux.getStore('SelectedChannel') as Voice;
	if (
		!socket?._doIdentify ||
		!socket.isSessionEstablished ||
		!properties?.getSuperProperties ||
		!properties.extendSuperProperties ||
		!voice?.getVoiceChannelId ||
		!sessions?.getSessions
	) {
		logger.warn('Device presence skipped: Discord moved the connection or session helpers.');
		return;
	}
	let pending = true;
	let choice = settings.device;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const current = () => {
		if (!socket.sessionId) return;

		return Object.values(sessions.getSessions() ?? {}).find(
			(session) => session.sessionId === socket.sessionId,
		)?.clientInfo?.client;
	};
	const reconnect = () => {
		try {
			socket.webSocket?.close(1000, 'Device presence changed');
		} catch (error) {
			logger.warn('Failed to reconnect for device presence:', error);
		}
	};
	function schedule() {
		if (!pending) return;
		clearTimeout(timer);
		timer = setTimeout(() => {
			if (!pending || !socket!.isSessionEstablished() || voice.getVoiceChannelId()) return;
			const reported = current();
			if (!reported) return;
			pending = false;
			if (reported !== choice) reconnect();
		}, 600);
	}
	for (const method of ['_doIdentify', '_doFastConnectIdentify'] as const) {
		if (typeof socket[method] !== 'function') continue;
		patcher.instead(socket, method, ({ original, args, this: self }) => {
			// Fast connect can send its payload before this hook. Check the server's session before clearing pending.
			return identifyAs(properties, choice, () => original.apply(self, args));
		});
	}
	storage.onChange(
		({ store, key }) => store === addon.id && (key === null || key === 'device'),
		() => {
			if (choice === settings.device) return;
			choice = settings.device;
			pending = true;
			schedule();
		},
	);
	flux.onStoreChange(voice, schedule);
	flux.onStoreChange(sessions, schedule);
	flux.onAction('CONNECTION_OPEN', schedule);
	schedule();
	restore = () => {
		pending = false;
		clearTimeout(timer);
		if (
			socket.isSessionEstablished() &&
			!voice.getVoiceChannelId() &&
			current() &&
			current() !== 'mobile'
		)
			reconnect();
	};
}

/** @description Skips the reconnect during a call, so the real device takes effect on the next handshake. */
export function restoreDevice(): void {
	restore?.();
	restore = undefined;
}
