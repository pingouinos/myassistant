import { describe, expect, it } from 'vitest';
import { projectOptionsFromLabels } from './projects';

describe('projectOptionsFromLabels', () => {
  it('keeps only the labels the user created, not Gmail system labels', () => {
    const options = projectOptionsFromLabels([
      { name: 'INBOX', type: 'system' },
      { name: 'PLM/Migration', type: 'user' },
      { name: 'STARRED', type: 'system' }
    ]);
    expect(options).toEqual([{ code: 'PLM/Migration', label: 'PLM/Migration' }]);
  });

  it('sorts without caring about case and drops duplicates and blanks', () => {
    const options = projectOptionsFromLabels([
      { name: 'zeta', type: 'user' },
      { name: 'Alpha', type: 'user' },
      { name: 'Alpha', type: 'user' },
      { name: '  ', type: 'user' }
    ]);
    expect(options.map(o => o.code)).toEqual(['Alpha', 'zeta']);
  });

  it('keeps the full nested name so sub-labels stay distinct', () => {
    const options = projectOptionsFromLabels([
      { name: 'PLM/Capital', type: 'user' },
      { name: 'PLM', type: 'user' }
    ]);
    expect(options.map(o => o.code)).toEqual(['PLM', 'PLM/Capital']);
  });
});
