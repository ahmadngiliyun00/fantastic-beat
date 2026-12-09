import { describe, expect, it } from 'vitest';
import { AppError } from '../core';
import { isQuotaError, toStorageError } from './errors';

describe('toStorageError', () => {
  it.each([
    ['QuotaExceededError standar', new DOMException('x', 'QuotaExceededError')],
    ['nama Firefox lama', { name: 'NS_ERROR_DOM_QUOTA_REACHED' }],
    ['kode WebKit lama', { name: 'Error', code: 22 }],
    ['kode Firefox lama', { name: 'Error', code: 1014 }],
  ])('%s menjadi penyimpanan-penuh', (_label, error) => {
    expect(isQuotaError(error)).toBe(true);
    const mapped = toStorageError(error);
    expect(mapped.code).toBe('penyimpanan-penuh');
    expect(mapped.cause).toBe(error);
  });

  it('galat lain menjadi tidak-dikenal dengan pesan Indonesia', () => {
    const mapped = toStorageError(new Error('boom'));
    expect(mapped.code).toBe('tidak-dikenal');
    expect(mapped.message).toMatch(/^Ada yang tidak beres/);
    expect(isQuotaError(null)).toBe(false);
    expect(isQuotaError('QuotaExceededError')).toBe(false);
  });

  it('AppError diteruskan apa adanya', () => {
    const original = new AppError('paket-rusak', 'rusak');
    expect(toStorageError(original)).toBe(original);
  });
});
