import { HEIKLE_AKTIONEN, type ProtokollAktion } from './modell';

/**
 * Was der Server ins Protokoll schreibt (Entscheidung 0027) und welcher Satz
 * dazu gehört. Server und App lesen dieselbe Liste, ein Test dort prüft, dass
 * keine Aktion fehlt.
 */
export const SERVER_AKTIONEN: Readonly<Record<string, ProtokollAktion>> = {
	'abzeichen-abgenommen': 'abzeichen-entfernt',
	'abzeichen-vergeben': 'abzeichen-vergeben',
	'admin-entzogen': 'admin-herabgestuft',
	'admin-gegeben': 'admin-ernannt',
	'aktion-abgemeldet': 'aktion-abgemeldet',
	'aktion-angemeldet': 'aktion-angemeldet',
	'album-geloescht': 'album-geloescht',
	'album-zurueckgeholt': 'album-zurueckgeholt',
	'anfrage-gestellt': 'anfrage-gestellt',
	'anhang-geloescht': 'anhang-geloescht',
	'anhang-zurueckgeholt': 'anhang-zurueckgeholt',
	'anmeldung-abgelehnt': 'anmeldung-abgelehnt',
	'anmeldung-bestaetigt': 'anmeldung-bestaetigt',
	'aus-gruppe-genommen': 'aus-gruppe-genommen',
	'brief-geschickt': 'elternbrief-geschickt',
	'einladung-eingeloest': 'einladung-eingeloest',
	'einladung-erstellt': 'einladung-erstellt',
	'einladung-zurueckgezogen': 'einladung-zurueckgezogen',
	'endgueltig-geloescht': 'endgueltig-geloescht',
	'einwilligung-widerrufen': 'einwilligung-widerrufen',
	'foto-zustimmung': 'foto-zustimmung-geaendert',
	'fotos-ausgeschaltet': 'fotos-ausgeschaltet',
	'fotos-eingeschaltet': 'fotos-eingeschaltet',
	'fotos-freigabe-zurueck': 'fotos-freigabe-zurueck',
	'fotos-freigegeben': 'fotos-freigegeben',
	'fotos-geloescht': 'fotos-geloescht',
	'fotos-zurueckgeholt': 'fotos-zurueckgeholt',
	'fundstueck-ausgetragen': 'fundstueck-ausgetragen',
	'fundstueck-geloescht': 'fundstueck-geloescht',
	'fundstueck-zurueckgeholt': 'fundstueck-zurueckgeholt',
	'gruppe-angelegt': 'gruppe-angelegt',
	'gruppe-bearbeitet': 'gruppe-bearbeitet',
	'gruppencode-erstellt': 'gruppencode-erstellt',
	'in-gruppe-gegeben': 'kind-zugeordnet',
	'info-geschickt': 'info-geschickt',
	'kind-angelegt': 'kind-angelegt',
	'kind-bearbeitet': 'kind-bearbeitet',
	'kind-geloescht': 'kind-geloescht',
	'konto-entfernt': 'konto-entfernt',
	'kueche-namen': 'kueche-karte-angesehen',
	'leitung-beigetreten': 'leitung-beigetreten',
	'leitung-eingeladen': 'leitung-eingeladen',
	'link-erstellt': 'passwort-link-erstellt',
	'link-verwendet': 'passwort-link-verwendet',
	'loeschung-abgelehnt': 'loeschung-abgelehnt',
	'loeschung-beantragt': 'loeschung-beantragt',
	'loeschung-bestaetigt': 'loeschung-bestaetigt',
	'loeschung-zurueckgezogen': 'loeschung-zurueckgezogen',
	'minis-gruppe-gesetzt': 'minis-gruppe-gesetzt',
	'nicht-mehr-dabei': 'nicht-mehr-dabei',
	'notfallkarte-geoeffnet': 'notfallkarte-geoeffnet',
	'notfallkarte-gespeichert': 'notfallkarte-gespeichert',
	'papierkorb-frist': 'papierkorb-frist',
	'papierkorb-fristen': 'papierkorb-fristen',
	'post-zurueckgezogen': 'post-zurueckgezogen',
	'protokoll-angesehen': 'protokoll-angesehen',
	'rechte-geaendert': 'rechte-geaendert',
	'rollen-geaendert': 'rollen-geaendert',
	'ursprung-abgegeben': 'ursprung-abgegeben',
	'ursprung-hinzugefuegt': 'ursprung-hinzugefuegt',
	'ursprung-weitergegeben': 'ursprung-weitergegeben',
	'wieder-dabei': 'wieder-dabei',
	wiederhergestellt: 'wiederhergestellt'
};

/** Für den Filter „Nur heikle Aktionen“ am Server. */
export const HEIKEL_AM_SERVER: readonly string[] = Object.keys(SERVER_AKTIONEN).filter((a) =>
	HEIKLE_AKTIONEN.includes(SERVER_AKTIONEN[a])
);
