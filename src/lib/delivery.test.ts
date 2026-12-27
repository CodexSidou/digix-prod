import { beforeAll, describe, expect, it } from 'vitest';
import { decryptSecret, encryptSecret, maskKey, signWebhook, verifyWebhookSignature } from './delivery';

process.env.APP_ENCRYPTION_KEY = 'test-encryption-key-32-chars-minimum!!';

beforeAll(() => {
  process.env.APP_ENCRYPTION_KEY = 'test-encryption-key-32-chars-minimum!!';
});

describe('delivery crypto', () => {
  it('round-trips an encrypted secret with AES-256-GCM', () => {
    const secret = 'STEAM-ABCD-EFGH-IJKL';
    const encrypted = encryptSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(encrypted).not.toBe(secret);
    expect(decryptSecret(encrypted)).toBe(secret);
  });

  it('produces different ciphertexts for the same plaintext', () => {
    expect(encryptSecret('same-secret')).not.toBe(encryptSecret('same-secret'));
  });

  it('masks a key and keeps only the last 4 characters visible', () => {
    expect(maskKey('ABCD-EFGH-IJKL-7890')).toBe('XXXX-7890');
    expect(maskKey('7890')).toBe('XXXX-7890');
  });

  it('verifies webhook signatures and rejects tampering', () => {
    const payload = JSON.stringify({ id: 'evt_1', type: 'checkout.paid', data: { id: 'co_1' } });
    const sig = signWebhook(payload, 'chargily_secret');
    expect(verifyWebhookSignature(payload, sig, 'chargily_secret')).toBe(true);
    expect(verifyWebhookSignature(payload + ' ', sig, 'chargily_secret')).toBe(false);
    expect(verifyWebhookSignature(payload, sig, 'wrong')).toBe(false);
  });
});
