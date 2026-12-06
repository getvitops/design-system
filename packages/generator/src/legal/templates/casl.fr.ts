/**
 * Canada's Anti-Spam Legislation (CASL) paragraph, in Canadian French — federal, so
 * shared by the French `ca` and `qc` privacy policies.
 *
 * The French twin of `casl.ts` (`caslSection`) and must change with it: same
 * condition, same facts, prose translated only. See that file for why the paragraph
 * is this small and when it renders.
 */
import type { PolicyVars } from '../derive.ts';

export function caslSectionFr(v: PolicyVars): string {
  if (!v.newsletterSignup) return '';
  return `
### Messages électroniques commerciaux

Si vous vous abonnez à notre infolettre ou demandez autrement à recevoir des messages électroniques commerciaux de notre part, nous considérons cette demande comme votre consentement à les recevoir. En vertu de la Loi canadienne anti-pourriel (LCAP), chacun de ces messages doit indiquer qui l’a envoyé et offrir un moyen de se désabonner, et vous pouvez retirer votre consentement en tout temps au moyen du lien « Se désabonner » contenu dans un message ou en communiquant avec nous à l’adresse ${v.mailingAddress}.
`;
}
