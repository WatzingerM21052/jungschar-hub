<script lang="ts">
	/*
	 * User 30.11.: Legenden stehen nicht mehr auf der Seite, sondern im
	 * ⓘ-Dialog des Abschnitts. Erklärt die gestrichelten Erlaubnis-Kacheln.
	 */
</script>

<p class="legende">
	<span class="muster" aria-hidden="true"></span>
	<span
		><b>Gestrichelt</b> heißt: Die Leitung hat das vorgeschlagen. Es gilt schon und wartet, bis die Eltern
		es bestätigen.</span
	>
</p>

<style>
	.legende {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-2);
		margin: 0;
	}
	.muster {
		width: 22px;
		height: 14px;
		margin-top: 0.25em;
		flex-shrink: 0;
		border-radius: var(--radius-klein);
		background: var(--vorschlag-flaeche);
		border: 1.5px dashed var(--vorschlag-rand);
	}
</style>
