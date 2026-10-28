import { describe, expect, it } from 'vitest';
import { assignmentMessage, invitationMessage } from './notify';

describe('invitationMessage', () => {
  const inv = { to: 'paul@corp.com', projectCode: 'MIGR', projectName: 'Migration <ERP>', role: 'viewer' as const, by: 'ann@corp.com', appUrl: 'https://x/exec' };

  it('names the project, the role and links to it, in French then English', () => {
    const m = invitationMessage(inv);
    expect(m.subject).toContain('« Migration <ERP> »');
    expect(m.text).toMatch(/ann@corp\.com vous donne accès[\s\S]*Lecteur[\s\S]*https:\/\/x\/exec\?projet=MIGR[\s\S]*Viewer/);
    expect(m.html).toContain('href="https://x/exec?projet=MIGR"');
    expect(m.html).toContain('Migration &lt;ERP&gt;');
    expect(m.html).not.toContain('<ERP>');
    expect(m.html).toContain('href="https://x/exec?page=aide"');
  });

  it('names the inviter and shows the project colour, falling back on a safe one', () => {
    const m = invitationMessage({ ...inv, byName: 'Ann Smith', projectColor: '#1f845a' });
    expect(m.text).toContain('Ann Smith vous donne accès');
    expect(m.html).toContain('background:#1f845a');
    expect(invitationMessage({ ...inv, projectColor: 'red;x:1' }).html).not.toContain('red;x');
  });

  it('warns about the Google authorization screen on first opening, in both languages', () => {
    const m = invitationMessage(inv);
    expect(m.text).toMatch(/Google vous demande d'autoriser[\s\S]*Google asks you to allow/);
    expect(m.html).toContain('rechargez-la une fois');
    expect(m.html).toContain('reload it once');
  });

  it('drops the link outside a web app', () => {
    expect(invitationMessage({ ...inv, appUrl: '' }).text).not.toContain('projet=');
  });
});

describe('assignmentMessage', () => {
  const a = { to: 'paul@corp.com', byName: 'Ann', projectCode: 'MIGR', projectName: 'Migration', taskId: 'T-1', title: 'Recette <SI>', due: '2026-11-30', appUrl: 'https://x/exec', hasAccess: true };

  it('says who handed over which card, the due date, and links to the card', () => {
    const m = assignmentMessage(a);
    expect(m.subject).toBe('[MyAssistant] Ann vous a confié « Recette <SI> »');
    expect(m.text).toMatch(/Ann vous a confié la carte « Recette <SI> » du projet « Migration » \(MIGR\)[\s\S]*Échéance : 30\/11\/2026[\s\S]*https:\/\/x\/exec\?projet=MIGR&carte=T-1/);
    expect(m.html).toContain('href="https://x/exec?projet=MIGR&amp;carte=T-1"');
    expect(m.html).toContain('Recette &lt;SI&gt;');
  });

  it('handles no due date, no web app and no access', () => {
    const m = assignmentMessage({ ...a, due: '', appUrl: '', hasAccess: false });
    expect(m.text).toContain('Pas d\'échéance');
    expect(m.text).toContain('pas encore membre');
    expect(m.text).not.toContain('carte=');
  });
});
