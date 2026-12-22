<script lang="ts">
	/*
	 * Sprungmarken neben dem Stammblatt (Entwurf F), seit Paket 5 (30.11.)
	 * gemeinsam für Familie und Leitung. `onspringen` klappt z. B. einen
	 * zugeklappten Abschnitt auf (bei der Notfallkarte der Leitung
	 * protokolliert, darum entscheidet das die Seite).
	 */
	let {
		marken,
		onspringen
	}: {
		marken: readonly { id: string; text: string }[];
		onspringen?: (id: string) => void;
	} = $props();
</script>

<nav class="sprungmarken" aria-label="Sprungmarken">
	<ul>
		{#each marken as m (m.id)}
			<li><a href="#{m.id}" onclick={() => onspringen?.(m.id)}>{m.text}</a></li>
		{/each}
	</ul>
</nav>

<style>
	.sprungmarken {
		position: sticky;
		top: 32px;
		max-height: calc(100vh - 64px);
		overflow-y: auto;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0 0 0 var(--abstand-3);
		border-left: 2px solid var(--farbe-linie);
		display: grid;
		gap: 2px;
	}
	a {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 0 var(--abstand-3);
		border-radius: var(--radius-klein);
		color: var(--text-leise);
		font-size: var(--text-mittel);
		font-weight: 700;
		text-decoration: none;
	}
	a:hover {
		background: var(--flaeche);
		color: var(--akzent);
	}
</style>
