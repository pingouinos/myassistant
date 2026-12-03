import { describe, expect, it } from 'vitest';
import { parseXml, planPeople, planRows, readPlanFile, PlanRowOptions } from './plan-import';
import { parseDep } from './deps';

/** Fichier comme en écrit l'export « Microsoft Project » de Celoxis : espace de noms, tâche 0 récapitulative. */
const SAMPLE = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Project xmlns="http://schemas.microsoft.com/project">
  <Name>Avion &amp; Banc.xml</Name>
  <Title>Banc d'essai moteur</Title>
  <MinutesPerDay>480</MinutesPerDay>
  <ExtendedAttributes><ExtendedAttribute><FieldID>188743731</FieldID></ExtendedAttribute></ExtendedAttributes>
  <Tasks>
    <Task><UID>0</UID><ID>0</ID><Name>Banc d'essai moteur</Name><OutlineLevel>0</OutlineLevel><Summary>1</Summary></Task>
    <Task><UID>1</UID><ID>1</ID><Name>Conception</Name><OutlineNumber>1</OutlineNumber><OutlineLevel>1</OutlineLevel><Summary>1</Summary>
      <Start>2026-01-05T08:00:00</Start><Finish>2026-01-16T17:00:00</Finish></Task>
    <Task><UID>2</UID><ID>2</ID><Name>Spécification</Name><OutlineNumber>1.1</OutlineNumber><OutlineLevel>2</OutlineLevel>
      <Start>2026-01-05T08:00:00</Start><Finish>2026-01-09T17:00:00</Finish><PercentComplete>100</PercentComplete>
      <Notes><![CDATA[Voir <le> cahier des charges]]></Notes></Task>
    <Task><UID>3</UID><ID>3</ID><Name>Plans</Name><OutlineNumber>1.2</OutlineNumber><OutlineLevel>2</OutlineLevel>
      <Start>2026-01-12T08:00:00</Start><Finish>2026-01-17T00:00:00</Finish><PercentComplete>40</PercentComplete>
      <PredecessorLink><PredecessorUID>2</PredecessorUID><Type>1</Type><LinkLag>4800</LinkLag><LagFormat>7</LagFormat></PredecessorLink></Task>
    <Task><UID>4</UID><ID>4</ID><Name>Revue de conception</Name><OutlineNumber>1.3</OutlineNumber><OutlineLevel>2</OutlineLevel><Milestone>1</Milestone>
      <Start>2026-01-16T17:00:00</Start><Finish>2026-01-16T17:00:00</Finish>
      <PredecessorLink><PredecessorUID>3</PredecessorUID><Type>0</Type></PredecessorLink>
      <PredecessorLink><PredecessorUID>99</PredecessorUID><Type>1</Type></PredecessorLink></Task>
    <Task><UID>5</UID><ID>5</ID><Name>Ancienne piste</Name><OutlineLevel>1</OutlineLevel><Active>0</Active></Task>
    <Task><UID>6</UID><ID>6</ID><Name>Essais</Name><OutlineLevel>1</OutlineLevel>
      <Start>2026-01-19T08:00:00</Start><Finish>2026-01-23T17:00:00</Finish>
      <PredecessorLink><PredecessorUID>4</PredecessorUID><Type>3</Type><LinkLag>-14400</LinkLag><LagFormat>8</LagFormat></PredecessorLink>
      <PredecessorLink><PredecessorUID>1</PredecessorUID><Type>1</Type><LinkLag>500</LinkLag><LagFormat>19</LagFormat></PredecessorLink></Task>
  </Tasks>
  <Resources>
    <Resource><UID>0</UID><IsNull>1</IsNull></Resource>
    <Resource><UID>1</UID><Name>Alice Martin</Name><EmailAddress>alice@example.com</EmailAddress></Resource>
    <Resource><UID>2</UID><Name>Bob Durand</Name></Resource>
  </Resources>
  <Assignments>
    <Assignment><TaskUID>3</TaskUID><ResourceUID>1</ResourceUID><Units>1</Units></Assignment>
    <Assignment><TaskUID>3</TaskUID><ResourceUID>2</ResourceUID><Units>0.5</Units></Assignment>
    <Assignment><TaskUID>6</TaskUID><ResourceUID>-65535</ResourceUID><Units>1</Units></Assignment>
  </Assignments>
</Project>`;

function options(extra: Partial<PlanRowOptions> = {}): PlanRowOptions {
  let n = 0;
  return { parentId: '', parentDepth: 0, order: 0, people: new Map(), source: 'Import', by: 'me@example.com', newId: () => 'T-' + (++n), ...extra };
}

describe('parseXml', () => {
  it('ignores prefixes, comments, attributes and decodes entities', () => {
    const doc = parseXml('<?xml version="1.0"?><!-- x --><a:Root b="1>2"><a:Item>x &lt; y &#233;</a:Item><Empty/></a:Root>');
    const root = doc.children[0];
    expect(root.name).toBe('Root');
    expect(root.children.map(c => c.name)).toEqual(['Item', 'Empty']);
    expect(root.children[0].text).toBe('x < y é');
  });
});

describe('readPlanFile', () => {
  const plan = readPlanFile(SAMPLE);

  it('reads the project, skips the summary task 0 and inactive tasks', () => {
    expect(plan.name).toBe('Banc d\'essai moteur');
    expect(plan.tasks.map(t => t.name)).toEqual(['Conception', 'Spécification', 'Plans', 'Revue de conception', 'Essais']);
    expect(plan.skipped).toBe(1);
    expect(plan.customFields).toBe(true);
  });

  it('reads dates, a midnight finish as the day before, milestones and notes', () => {
    const [, spec, plans, review] = plan.tasks;
    expect(spec).toMatchObject({ start: '2026-01-05', end: '2026-01-09', percent: 100, notes: 'Voir <le> cahier des charges' });
    expect(plans).toMatchObject({ start: '2026-01-12', end: '2026-01-16', percent: 40 });
    expect(review).toMatchObject({ milestone: true, start: '2026-01-16', end: '2026-01-16' });
  });

  it('reads link types and lags in days (working, elapsed, percent)', () => {
    expect(plan.tasks[2].links).toEqual([{ uid: '2', type: 'FS', lag: 1 }]);
    expect(plan.tasks[3].links[0]).toEqual({ uid: '3', type: 'FF', lag: 0 });
    expect(plan.tasks[4].links).toEqual([{ uid: '4', type: 'SS', lag: -1 }, { uid: '1', type: 'FS', lag: null }]);
  });

  it('reads assigned people with their units', () => {
    expect(plan.tasks[2].people).toEqual([
      { name: 'Alice Martin', email: 'alice@example.com', units: 1 },
      { name: 'Bob Durand', email: '', units: 0.5 }
    ]);
    expect(plan.tasks[4].people).toEqual([]);
    expect(planPeople(plan).map(p => p.name)).toEqual(['Alice Martin', 'Bob Durand']);
  });

  it('refuses a file that is not a plan', () => {
    expect(() => readPlanFile('<html><body>hello</body></html>')).toThrow(/planning XML/);
    expect(() => readPlanFile('<Project><Tasks></Tasks></Project>')).toThrow(/aucune tâche/);
  });

  it('falls back on the outline number when the level is missing', () => {
    const p = readPlanFile('<Project><Tasks><Task><UID>1</UID><Name>A</Name><OutlineNumber>1</OutlineNumber></Task>' +
      '<Task><UID>2</UID><Name>B</Name><OutlineNumber>1.1</OutlineNumber></Task></Tasks></Project>');
    expect(p.tasks.map(t => t.level)).toEqual([1, 2]);
  });
});

describe('planRows', () => {
  it('builds the tree, keeps leaf dates only and plans dated branches', () => {
    const { rows, warnings } = planRows(readPlanFile(SAMPLE), options());
    const by = (title: string) => rows.find(r => r.title === title)!;
    expect(by('Conception')).toMatchObject({ parentId: '', start: '', end: '', inPlanning: true, order: 0 });
    expect(by('Spécification')).toMatchObject({ parentId: by('Conception').id, state: 'Done', progress: null, order: 0, start: '2026-01-05' });
    expect(by('Plans')).toMatchObject({ state: 'In progress', progress: 40, order: 1 });
    expect(by('Revue de conception')).toMatchObject({ milestone: true, start: '2026-01-16', end: '2026-01-16' });
    expect(by('Essais')).toMatchObject({ parentId: '', order: 1, source: 'Import' });
    expect(warnings).toEqual({ flattened: 0, percentLags: 1, missingLinks: 1 });
  });

  it('turns links into the app tokens', () => {
    const { rows } = planRows(readPlanFile(SAMPLE), options());
    const by = (title: string) => rows.find(r => r.title === title)!;
    expect(by('Plans').dependencies).toEqual([by('Spécification').id + ':FS+1']);
    expect(by('Revue de conception').dependencies).toEqual([by('Plans').id + ':FF']);
    const essais = by('Essais').dependencies.map(parseDep);
    expect(essais).toEqual([{ id: by('Revue de conception').id, type: 'SS', lag: -1 }, { id: by('Conception').id, type: 'FS', lag: 0 }]);
  });

  it('matches people to known ones and keeps non-100 % assignments', () => {
    const people = new Map([['bob durand', { name: 'Bob Durand', email: 'bob@example.com' }]]);
    const { rows } = planRows(readPlanFile(SAMPLE), options({ people }));
    const plans = rows.find(r => r.title === 'Plans')!;
    expect(plans.ownerPeople).toEqual([{ name: 'Alice Martin', email: 'alice@example.com' }, { name: 'Bob Durand', email: 'bob@example.com' }]);
    expect(plans.assignments).toEqual({ 'bob@example.com': 50 });
  });

  it('flattens levels beyond the limit under the chosen parent', () => {
    const xml = '<Project><Tasks>' + [1, 2, 3, 4, 5].map(l => `<Task><UID>${l}</UID><Name>L${l}</Name><OutlineLevel>${l}</OutlineLevel><Start>2026-02-0${l}T08:00:00</Start></Task>`).join('') +
      '<Task><UID>9</UID><Name>L5b</Name><OutlineLevel>5</OutlineLevel></Task></Tasks></Project>';
    const { rows, warnings } = planRows(readPlanFile(xml), options({ parentId: 'P', parentDepth: 3, order: 4 }));
    const by = (title: string) => rows.find(r => r.title === title)!;
    expect(by('L1').parentId).toBe('P');
    expect(by('L1').order).toBe(4);
    expect(by('L2').parentId).toBe(by('L1').id);
    expect(by('L3').parentId).toBe(by('L2').id);
    expect(by('L4').parentId).toBe(by('L2').id);
    expect(by('L5').parentId).toBe(by('L2').id);
    expect(by('L5b').parentId).toBe(by('L2').id);
    expect(warnings.flattened).toBe(3);
    // L3 n'a plus d'enfant : il redevient une feuille datée.
    expect(by('L3')).toMatchObject({ start: '2026-02-03', inPlanning: true });
    expect(by('L2')).toMatchObject({ start: '', inPlanning: true });
  });
});
