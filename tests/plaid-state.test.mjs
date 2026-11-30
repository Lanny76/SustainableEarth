import test from 'node:test';
import assert from 'node:assert/strict';
import { PlaidState } from '../server/utils/plaidState.ts';

test('tokens are isolated by authenticated user ID', () => {
  const state = new PlaidState();
  state.setToken(1, 'fake-token-a');
  state.setToken(2, 'fake-token-b');
  assert.equal(state.getToken(1), 'fake-token-a');
  assert.equal(state.getToken(2), 'fake-token-b');
  assert.equal(state.getToken(3), undefined);
});

test('imports deduplicate per user and within one batch', () => {
  const state = new PlaidState();
  const items = [{ transaction_id: 'a' }, { transaction_id: 'a' }, { transaction_id: 'b' }];
  assert.equal(state.unimported(1, items).length, 2);
  state.markImported(1, ['a']);
  assert.deepEqual(state.unimported(1, items), [{ transaction_id: 'b' }]);
  assert.equal(state.unimported(2, items).length, 2);
});

test('concurrent imports for one user are rejected; other users can proceed', async () => {
  const state = new PlaidState();
  let release;
  const first = state.exclusive(1, () => new Promise(resolve => { release = resolve; }));
  assert.equal(await state.exclusive(1, async () => true), undefined);
  assert.equal(await state.exclusive(2, async () => true), true);
  release(true);
  assert.equal(await first, true);
  await assert.rejects(state.exclusive(1, async () => { throw new Error('test'); }));
  assert.equal(await state.exclusive(1, async () => true), true);
});
