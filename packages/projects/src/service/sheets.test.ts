import { beforeEach, describe, expect, it } from 'vitest';
import { FakeGas } from './fake-gas';
import { CENTRAL_LOCK, withLock } from './sheets';

let gas: FakeGas;

beforeEach(() => {
  gas = new FakeGas();
  gas.install();
});

/** Bail posé par une autre exécution, encore valable `ms` millisecondes. */
function leasedElsewhere(key: string, ms: number): void {
  CacheService.getScriptCache().put('projects:lock:' + key, 'other|' + (Date.now() + ms), 360);
}

describe('withLock', () => {
  it('lets two projects write at the same time', () => {
    leasedElsewhere('wb-A', 60000);
    expect(withLock('wb-B', () => 'B')).toBe('B');
    expect(withLock(CENTRAL_LOCK, () => 'central')).toBe('central');
    expect(gas.slept).toBe(0);
  });

  it('waits for the same project, then gives up with a readable message', () => {
    leasedElsewhere('wb-A', 60000);
    expect(() => withLock('wb-A', () => 'A')).toThrow(/en cours de modification/);
    expect(gas.slept).toBeGreaterThanOrEqual(30000);
  });

  it('takes over a lease left by an execution that was killed', () => {
    leasedElsewhere('wb-A', -1);
    expect(withLock('wb-A', () => 'A')).toBe('A');
  });

  it('is reentrant and frees the project afterwards, even on error', () => {
    expect(withLock('wb-A', () => withLock('wb-A', () => 'inner'))).toBe('inner');
    expect(() => withLock('wb-A', () => { throw new Error('boom'); })).toThrow('boom');
    expect(CacheService.getScriptCache().get('projects:lock:wb-A')).toBeNull();
    expect(withLock('wb-A', () => 'again')).toBe('again');
    expect(gas.slept).toBe(0);
  });
});
