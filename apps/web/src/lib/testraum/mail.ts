/** E-Mails, die man selbst auslöst (Entscheidung 0057). */
import { emailForm, holen, ruf } from './konto';
import { codeAus } from './einladungen';

/** `fehlerSeit` bekommt nur der Admin: Seit dann geht keine E-Mail hinaus. */
export type MailStand = { an: boolean; fehlerSeit?: number | null };
export const mailStandHolen = () => holen<MailStand>('/mail');
export const passwortMail = (email: string) =>
	ruf<{ ok: true }>('/passwort', { email: emailForm(email) }, 'mail');
export const codeMail = () => ruf<{ ok: true }>('/code', {}, 'mail');
export const emailBestaetigen = (code: string) =>
	ruf<{ ok: true }>('/bestaetigen', { code }, 'mail');
export const einladungMail = (link: string, email: string) =>
	ruf<{ ok: true }>('/einladung', { code: codeAus(link), email: emailForm(email) }, 'mail');
