import { patcher } from '@unbound-app/api';

import { patchDevicePresence, restoreDevice } from '~/patches';

export function start() {
	patchDevicePresence();
}

export function stop() {
	patcher.unpatchAll();
	restoreDevice();
}
