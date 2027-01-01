<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
</script>

<!--
	Steht einmal in einem Teil, dem durch eingeschränkte Rechte (`glRechtFehlt`)
	jede Aktion fehlt (Spez. §1, Paket 5b Task 6). Ansehen bleibt erlaubt.
-->
<div class="nicht-frei">
	<Icon name="lock" groesse={20} />
	<p><strong>Gerade nicht freigeschaltet</strong> Frag bei der Jungschar-Leitung nach.</p>
</div>

<style>
	.nicht-frei {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		padding: var(--abstand-3) var(--abstand-4);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		background: var(--flaeche);
		color: var(--text-leise);
		font-size: var(--text-klein);
		line-height: 1.4;
	}
	p {
		margin: 0;
	}
	strong {
		display: block;
		color: var(--text);
		font-size: var(--text-mittel);
	}
</style>
