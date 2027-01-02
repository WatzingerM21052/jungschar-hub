/** Die Browsertests laden die API mit. Ihre Typen von Cloudflare kennt die App sonst nicht. */
declare module 'cloudflare:sockets' {
	export function connect(ziel: unknown, wie?: unknown): unknown;
}
