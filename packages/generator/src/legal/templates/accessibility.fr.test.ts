/**
 * The French accessibility statement is the twin of the English one: for the same config it must
 * render the same structure (headings, bullets) and assert nothing the English does not.
 */
import { describe, expect, test } from 'vite-plus/test';
import type { Config } from '../../config.ts';
import { derivePolicyVars } from '../derive.ts';
import { parseMarkdown } from '../render.ts';
import { statementConfig } from '../statement-fixture.ts';
import { accessibilityStatement } from './accessibility.ts';
import { accessibilityStatementFr } from './accessibility.fr.ts';
import { REVIEW_NOTICE_FR } from './shared.ts';

const fr = (cfg: Config) => accessibilityStatementFr(derivePolicyVars(cfg, 'fr'));
const en = (cfg: Config) => accessibilityStatement(derivePolicyVars(cfg));

const headings = (md: string) => md.split('\n').filter((l) => /^#{1,3} /.test(l)).length;
const bulletLines = (md: string) => md.split('\n').filter((l) => l.startsWith('- ')).length;

const CASES: { label: string; cfg: Config }[] = [
  { label: 'no conformance claim', cfg: statementConfig() },
  {
    label: 'partial with limitations',
    cfg: statementConfig({
      conformance: 'partial',
      testedOn: '2026-10-01',
      testing: ['automated', 'keyboard', 'screen-reader', 'external-audit'],
      auditor: 'Audit Exemple inc.',
      limitations: [
        {
          content: 'Module de réservation',
          issue: 'Il exige une souris',
          alternative: 'Appelez-nous',
          plannedFix: 'Printemps 2027',
        },
      ],
      testedWith: { browsers: ['Chrome', 'Firefox'], assistiveTech: ['NVDA sous Windows'] },
      responseDays: 3,
      feedbackUrl: 'https://acme.example/commentaires',
      feedbackOwner: 'notre gestionnaire Web',
      policies: [
        { title: 'Politique d’accessibilité', url: 'https://acme.example/p' },
        { title: 'Plan' },
      ],
      lastUpdated: '2026-11-01',
      reviewCadence: 'annually',
    }),
  },
  {
    label: 'AODA mandatory',
    cfg: statementConfig(
      {
        law: 'aoda',
        mandatory: true,
        conformance: 'full',
        formats: ['gros caractères'],
        supports: ['sous-titrage'],
        inPerson: '1, rue Elgin, en semaine de 9 h à 17 h',
        responseDays: 1,
        policiesOnRequest: true,
      },
      { accessibility: { contrastToggle: true } },
    ),
  },
  {
    label: 'contact by email only',
    cfg: statementConfig({}, {}, { phone: undefined, address: undefined }),
  },
];

describe('accessibilityStatementFr', () => {
  for (const { label, cfg } of CASES) {
    test(`${label}: renders cleanly, with the title and banner, in parity with the English`, () => {
      const out = fr(cfg);
      expect(out).not.toContain('${');
      expect(out).not.toMatch(/\bundefined\b|\bnull\b/);
      expect(out.startsWith('# Déclaration d’accessibilité\n')).toBe(true);
      expect(out).toContain(REVIEW_NOTICE_FR);
      expect(headings(out)).toBe(headings(en(cfg)));
      expect(bulletLines(out)).toBe(bulletLines(en(cfg)));
      // Within the renderer's closed markdown subset (it throws otherwise).
      expect(() => parseMarkdown(out)).not.toThrow();
    });
  }

  test('an empty statement makes no claim: no conformance, no test date, no statute', () => {
    const out = fr(statementConfig());
    expect(out).not.toMatch(/respecte entièrement|respecte partiellement|pour la dernière fois le/);
    expect(out).not.toContain('LAPHO');
    expect(out).not.toContain('Contraste élevé');
    expect(out).not.toMatch(/NVDA|JAWS|VoiceOver|TalkBack/);
    expect(out).toContain('Nous ne connaissons actuellement aucun problème d’accessibilité');
    expect(out).toContain(
      'vise à respecter les Règles pour l’accessibilité des contenus Web (WCAG) 2.1, niveau AA',
    );
  });

  test('states the facts it is given, in French', () => {
    const partial = fr(CASES[1]!.cfg);
    expect(partial).toContain('respecte partiellement cette norme');
    expect(partial).toContain(
      'Nous avons testé le site Web pour la dernière fois le 1er octobre 2026, au moyen de tests automatisés',
    );
    expect(partial).toContain('et d’un audit externe réalisé par Audit Exemple inc.\n');
    expect(partial).toContain(
      '- **Module de réservation** : Il exige une souris. Autre solution : Appelez-nous. Correction prévue : Printemps 2027.',
    );
    expect(partial).toContain('dans un délai de 3 jours ouvrables');
    expect(partial).toContain('Dernière mise à jour : 1er novembre 2026');

    const aoda = fr(CASES[2]!.cfg);
    expect(aoda).toContain(
      'Loi de 2005 sur l’accessibilité pour les personnes handicapées de l’Ontario (LAPHO)',
    );
    expect(aoda).toContain(
      'La LAPHO oblige notre organisation à respecter les WCAG 2.0, niveau AA.',
    );
    expect(aoda).toContain('dans un délai de 1 jour ouvrable ');
    expect(aoda).toContain('« Contraste élevé »');

    const email = fr(CASES[3]!.cfg);
    expect(email).toContain('- Courriel : [access@acme.example](mailto:access@acme.example)');
    expect(email).not.toContain('Téléphone :');
  });

  test('a lone mandatory flag names no statute', () => {
    const out = fr(statementConfig({ mandatory: true }));
    expect(out).toContain('La loi oblige notre organisation');
    expect(out).not.toContain('LAPHO');
  });
});
