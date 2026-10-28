import { describe, expect, it } from 'vitest';
import { invitationMessage } from './notify';

describe('invitationMessage', () => {
  const inv = { to: 'paul@corp.com', projectCode: 'MIGR', projectName: 'Migration <ERP>', role: 'viewer' as const, by: 'ann@corp.com', appUrl: 'https://x/exec' };

  it('names the project, the role and links to it, in French then English', () => {
    const m = invitationMessage(inv);
    expect(m.subject).toContain('« Migration <ERP> »');
    expect(m.text).toMatch(/ann@corp\.com vous donne accès[\s\S]*Lecteur[\s\S]*https:\/\/x\/exec\?projet=MIGR[\s\S]*Viewer/);
    expect(m.html).toContain('href="https://x/exec?projet=MIGR"');
    expect(m.html).toContain('Migration &lt;ERP&gt;');
    expect(m.html).not.toContain('<ERP>');
  });

  it('drops the link outside a web app', () => {
    expect(invitationMessage({ ...inv, appUrl: '' }).text).not.toContain('projet=');
  });
});
