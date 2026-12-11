// Calendrier des échéances : jours fériés, reports, listes par statut sur 2027, fichier .ics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paques, feriesLocaux } from '../src/commun/jours-feries.js';
import * as D from '../src/commun/echeances-2027.js';
import { reporter, nemeJourOuvreApres, echeancesDe, echeancesCloture, fichierIcs, plier, lienGoogleAgenda, joursRestants } from '../src/commun/echeances.js';

const an = (p) => echeancesDe(D, p, '2027-01-01', '2027-12-31');
const ids = (l) => l.map((e) => e.id);
const base = { micro: 'trimestriel', tva: 'franchise', salaries: 'non', cloture: 12, zone: 'metropole' };

test('Pâques et jours fériés', () => {
  assert.equal(paques(2026).toISOString().slice(0, 10), '2026-04-05');
  assert.equal(paques(2027).toISOString().slice(0, 10), '2027-03-28');
  const f = feriesLocaux(2027);
  assert.equal(f.size, 11);
  assert.ok(f.has('2027-05-17') && f.has('2027-05-06') && f.has('2027-03-29'));
  assert.ok(feriesLocaux(2027, 'alsace-moselle').has('2027-03-26'));
});

test('report : week-end, puis jour férié derrière un week-end', () => {
  assert.equal(reporter('2027-01-31').date, '2027-02-01');
  assert.deepEqual(reporter('2027-10-31'), { date: '2027-11-02', reporte: { depuis: '2027-10-31', raison: 'dimanche' } });
  assert.equal(reporter('2027-05-15').date, '2027-05-18'); // samedi, dimanche de Pentecôte, lundi de Pentecôte
  assert.equal(reporter('2026-12-05').date, '2026-12-07'); // la DSN du 5 décembre 2026 affichée le 7 par impots.gouv
  assert.equal(reporter('2027-03-15').reporte, null);
});

test('2e jour ouvré suivant le 1er mai', () => {
  assert.equal(nemeJourOuvreApres('2026-05-01', 2), '2026-05-05'); // + 15 jours = 20/05/2026, date donnée par service-public
  assert.equal(nemeJourOuvreApres('2027-05-01', 2), '2027-05-04');
});

test('micro trimestriel, franchise, sans salarié : 4 déclarations URSSAF, CFE, facture électronique', () => {
  const l = an({ ...base, forme: 'micro' });
  assert.deepEqual(ids(l), ['micro-trim-01', 'micro-trim-04', 'micro-trim-07', 'facture-electronique', 'micro-trim-10', 'cfe-solde']);
  assert.deepEqual(l.map((e) => e.date), ['2027-02-01', '2027-04-30', '2027-08-02', '2027-09-01', '2027-11-02', '2027-12-15']);
});

test('micro mensuel : 12 déclarations, la dernière de l’année pour novembre', () => {
  const l = an({ ...base, forme: 'micro', micro: 'mensuel' }).filter((e) => e.id.startsWith('micro-'));
  assert.equal(l.length, 12);
  assert.equal(l[1].date, '2027-03-01'); // 28 février 2027 = dimanche
  assert.match(l[11].titre, /novembre 2027/);
});

test('société à l’IS, TVA mensuelle, moins de 50 salariés, véhicules', () => {
  const l = an({ ...base, forme: 'societe', tva: 'mensuel', salaries: 'moins50', vehicules: true });
  const i = ids(l);
  for (const x of ['is-acompte-1', 'is-acompte-2', 'is-acompte-3', 'is-acompte-4', 'is-solde', 'is-liasse', 'cfe-solde', 'vehicules-janvier', 'facture-electronique']) assert.ok(i.includes(x), x);
  assert.equal(l.filter((e) => e.id.startsWith('tva-mois')).length, 12);
  assert.equal(l.filter((e) => e.id.startsWith('dsn-moins50')).length, 12);
  assert.ok(!i.some((x) => x.startsWith('micro') || x.startsWith('dsn-plus50') || x === 'ei-liasse' || x === 'tva-ca12'));
  assert.equal(l.find((e) => e.id === 'is-solde').date, '2027-05-18');
  assert.equal(l.find((e) => e.id === 'is-liasse').date, '2027-05-19');
});

test('ancien régime simplifié : dernière CA12 et véhicules en mai', () => {
  const l = an({ ...base, forme: 'societe', tva: 'trimestriel', ancienRsi: true, vehicules: true });
  assert.equal(l.find((e) => e.id === 'tva-ca12').date, '2027-05-04');
  assert.ok(ids(l).includes('vehicules-mai') && !ids(l).includes('vehicules-janvier'));
  assert.equal(l.filter((e) => e.id.startsWith('tva-trim')).length, 4);
});

test('entreprise individuelle au réel : liasse 2031/2035, pas d’IS', () => {
  const l = an({ ...base, forme: 'ei', tva: 'mensuel', salaries: 'plus50' });
  assert.ok(ids(l).includes('ei-liasse'));
  assert.ok(!ids(l).some((x) => x.startsWith('is-') || x.startsWith('vehicules')));
  assert.equal(l.filter((e) => e.id.startsWith('dsn-plus50')).length, 12);
});

test('clôture au 30 juin : solde IS le 15 octobre, déclaration le 15 octobre (30/09 + 15 j)', () => {
  const c = echeancesCloture(2027, 6);
  assert.deepEqual(c.map((e) => e.legal).sort(), ['2027-10-15', '2027-10-15']);
  const c3 = echeancesCloture(2027, 9); // clos le 30/09/2026 : solde 15/01/2027 ; liasse 31/12/2026 + 15 = 15/01/2027
  assert.ok(c3.some((e) => e.legal === '2027-01-15' && /solde/.test(e.titre)));
  const l = an({ ...base, forme: 'societe', cloture: 6 });
  assert.ok(!ids(l).includes('is-solde') && l.some((e) => e.calcule));
});

test('Alsace-Moselle : le report tient compte des 2 jours en plus', () => {
  const l = an({ ...base, forme: 'micro', zone: 'alsace-moselle' });
  assert.equal(l.length, 6);
});

test('fichier .ics valide : CRLF, lignes de 75 octets au plus, UID uniques, alarmes', () => {
  const l = an({ ...base, forme: 'societe', tva: 'mensuel', salaries: 'moins50' });
  const ics = fichierIcs(l, { rappels: [15, 7, 1], cle: 'societe', maintenant: new Date('2026-12-11T10:00:00Z') });
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(ics), 'pas de LF seul');
  const enc = new TextEncoder();
  for (const ligne of ics.split('\r\n')) assert.ok(enc.encode(ligne).length <= 75, ligne);
  const uids = ics.replace(/\r\n /g, '').match(/^UID:.*$/gm);
  assert.equal(uids.length, l.length);
  assert.equal(new Set(uids).size, uids.length);
  assert.equal((ics.match(/BEGIN:VALARM/g) || []).length, l.length * 3);
  assert.ok(ics.includes('TRIGGER:-PT15H') && ics.includes('TRIGGER:-PT351H'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270518'));
});

test('pliage : un caractère accentué n’est jamais coupé', () => {
  const p = plier('DESCRIPTION:' + 'é'.repeat(100));
  for (const x of p.split('\r\n')) assert.ok(new TextEncoder().encode(x).length <= 75);
  assert.equal(p.replace(/\r\n /g, ''), 'DESCRIPTION:' + 'é'.repeat(100));
});

test('lien Google Agenda et jours restants', () => {
  const e = an({ ...base, forme: 'micro' })[0];
  assert.match(lienGoogleAgenda(e), /dates=20270201%2F20270202/);
  assert.equal(joursRestants('2027-02-01', '2027-01-25'), 7);
});

test('chaque date du fichier de données a une source officielle et une règle', () => {
  for (const e of D.ECHEANCES) {
    assert.match(e.source, /^https:\/\/(www\.impots\.gouv\.fr|entreprendre\.service-public\.gouv\.fr|www\.autoentrepreneur\.urssaf\.fr)\//, e.id);
    assert.ok(e.regle && e.titre && e.date.startsWith('2027'), e.id);
  }
});
