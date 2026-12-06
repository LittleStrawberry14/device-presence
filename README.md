# Device Presence

Choose which device Discord shows you as online from. In Unbound, open **Device Presence → Settings → Show this phone as** and pick Mobile, Desktop, Web, Console, or VR.

The plugin changes the device reported by the existing Discord connection. It does not read your account token or open extra connections. Changing the setting briefly reconnects Discord; during a voice call it waits until you leave. Other clients decide which indicators to display.

## Build

```sh
bun install --frozen-lockfile
bun --bun run build
bun test
```

Licensed under the GNU General Public License v3. See [LICENSE](LICENSE).
