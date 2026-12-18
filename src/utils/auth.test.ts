import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeAuthIdentifier,
  validateLoginForm,
  validateRegisterForm,
} from './auth';

test('normalizeAuthIdentifier accepts valid Bangladesh phones and usernames', () => {
  const phone = normalizeAuthIdentifier('+88 01789-631882');
  assert.deepEqual(phone, {
    key: 'phone:01789631882',
    display: '01789631882',
    kind: 'phone',
    syntheticEmail: '01789631882@asholproduct.local',
  });

  const user = normalizeAuthIdentifier('  Nusrat_BD99 ');
  assert.deepEqual(user, {
    key: 'user:nusrat_bd99',
    display: 'nusrat_bd99',
    kind: 'username',
    syntheticEmail: 'nusrat_bd99@asholproduct.local',
  });

  assert.equal(normalizeAuthIdentifier('01234567890'), null);
  assert.equal(normalizeAuthIdentifier('ab'), null);
  assert.equal(normalizeAuthIdentifier('bad user!'), null);
});

test('validateRegisterForm enforces full name, identifier, password strength, and confirmation', () => {
  const errs = validateRegisterForm(
    {
      fullName: 'A',
      identifier: '12',
      password: '123',
      confirmPassword: '456',
    },
    'en'
  );
  assert.ok(errs.fullName);
  assert.ok(errs.identifier);
  assert.ok(errs.password);
  assert.ok(errs.confirmPassword);

  const ok = validateRegisterForm(
    {
      fullName: 'Nusrat Jahan',
      identifier: '01712345678',
      password: 'password123',
      confirmPassword: 'password123',
    },
    'en'
  );
  assert.deepEqual(ok, {});
});

test('validateLoginForm rejects invalid identifier or empty password', () => {
  const errs = validateLoginForm({ identifier: '', password: '' }, 'bn');
  assert.ok(errs.identifier);
  assert.ok(errs.password);

  const ok = validateLoginForm({ identifier: 'nusrat_bd', password: 'secret' }, 'en');
  assert.deepEqual(ok, {});
});
