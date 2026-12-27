/** Größe einer Datei zum Lesen, z. B. „340 KB“ oder „2,4 MB“. */
export function dateigroesse(bytes: number): string {
	const kb = Math.max(1, Math.round(bytes / 1000));
	if (kb < 1000) return `${kb} KB`;
	return `${(bytes / 1_000_000).toLocaleString('de-AT', { maximumFractionDigits: 1 })} MB`;
}
