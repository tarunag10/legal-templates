import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLLECTIONS_KEY,
  addToCollection,
  removeFromCollection,
  serializeCollections,
  parseCollections,
} from '../src/collections.js';

test('addToCollection trims, dedupes and ignores empty values', () => {
  let state = addToCollection({}, '  Housing  ', ' landlord-repair-notice ');
  assert.deepEqual(state, { Housing: ['landlord-repair-notice'] });

  state = addToCollection(state, 'Housing', 'landlord-repair-notice');
  assert.deepEqual(state, { Housing: ['landlord-repair-notice'] });

  assert.deepEqual(addToCollection(state, '   ', 'refund-request'), state);
  assert.deepEqual(addToCollection(state, 'Housing', ''), state);
  assert.deepEqual(addToCollection(null, 'Housing', 'refund-request'), {
    Housing: ['refund-request'],
  });
});

test('removeFromCollection removes an id and drops empty collections', () => {
  const state = { Pack: ['refund-request', 'council-escalation'], Other: ['subject-access-request'] };

  assert.deepEqual(removeFromCollection(state, 'Pack', 'refund-request'), {
    Pack: ['council-escalation'],
    Other: ['subject-access-request'],
  });
  assert.deepEqual(removeFromCollection(state, 'Other', 'subject-access-request'), {
    Pack: ['refund-request', 'council-escalation'],
  });
  // Unknown collection or id leaves state untouched.
  assert.equal(removeFromCollection(state, 'Nope', 'x'), state);
  assert.deepEqual(removeFromCollection(state, 'Pack', 'not-there'), state);
});

test('parseCollections rejects junk and sanitises names and ids', () => {
  assert.deepEqual(parseCollections('not json'), {});
  assert.deepEqual(parseCollections('null'), {});
  assert.deepEqual(parseCollections('[]'), {});
  assert.deepEqual(parseCollections(''), {});
  assert.deepEqual(parseCollections('{"  " : ["refund-request"]}'), {});
  assert.deepEqual(parseCollections('{"Pack": ["refund-request", 7, null, "", "refund-request"]}'), {
    Pack: ['refund-request'],
  });
  assert.deepEqual(parseCollections('{"Pack": []}'), {});
  assert.deepEqual(parseCollections('{"Pack": "not-an-array"}'), {});
});

test('serializeCollections round-trips through parseCollections', () => {
  const state = { Pack: ['refund-request'] };
  assert.deepEqual(parseCollections(serializeCollections(state)), state);
  assert.equal(serializeCollections(null), '{}');
  assert.equal(COLLECTIONS_KEY, 'open-access-uk:legal-templates:collections');
});
