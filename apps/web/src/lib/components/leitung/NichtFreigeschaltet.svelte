<script lang="ts" module>
	/** Der Erklärsatz an einer Stelle, damit er überall wörtlich gleich bleibt (Paket 5b Task 6). */
	export const NICHT_FREIGESCHALTET =
		'Diese Aktion ist für dich gerade nicht freigeschaltet. Frag bei der Jungschar-Leitung nach.';
	const TEILWEISE = 'Was grau ist oder fehlt, ist für dich gerade nicht freigeschaltet.';
</script>

<script lang="ts">
	/** `teilweise`: Manches geht hier trotzdem. */
	let { teilweise = false }: { teilweise?: boolean } = $props();
</script>

<!--
	Steht einmal in einem Teil, dem durch eingeschränkte Rechte (`glRechtFehlt`)
	jede Aktion fehlt (Spez. §1, Paket 5b Task 6). Ansehen bleibt erlaubt.
-->
<p class="nicht-frei">{teilweise ? TEILWEISE : NICHT_FREIGESCHALTET}</p>

<style>
	.nicht-frei {
		margin: 0;
		padding: var(--abstand-3) var(--abstand-4);
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--text-stark);
		font-size: var(--text-mittel);
		line-height: 1.5;
	}
</style>
