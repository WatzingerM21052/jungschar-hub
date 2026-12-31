<script lang="ts">
	import Schnellkacheln from '#lib/components/Schnellkacheln.svelte';
	import { meineSchnellwege } from '#lib/demo/schnellwege.svelte.ts';
	import Karte from './Karte.svelte';

	/* Die vier wichtigsten Werkzeuge je Rolle oder die selbst gewählten (0033); alles andere unter „Alle Werkzeuge“. */
</script>

<Karte titel="Werkzeuge" weg={{ text: 'Alle Werkzeuge', pfad: '/leitung/werkzeuge' }} frei>
	<Schnellkacheln wege={meineSchnellwege('leitung')} />
</Karte>
