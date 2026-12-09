import { describe, expect, it } from 'vitest';
import { OfflineAudioContext as NodeOffline } from 'node-web-audio-api';
import type { SfxName } from '../core/types';
import { SFX_NAMES, SFX_RECIPES, laneToPan, playSynthSfx, sfxLengthSec } from './sfx';

const SAMPLE_RATE = 44100;

async function renderSfx(name: SfxName, opts?: { accent?: boolean; volume?: number }) {
  const length = Math.ceil((sfxLengthSec(name) + 0.1) * SAMPLE_RATE);
  const ctx = new NodeOffline(2, length, SAMPLE_RATE) as unknown as OfflineAudioContext;
  playSynthSfx(ctx, ctx.destination, name, {
    when: 0.01,
    pan: 0,
    volume: opts?.volume ?? 1,
    accent: opts?.accent ?? false,
  });
  const buffer = await ctx.startRendering();
  let peak = 0;
  let energy = 0;
  const data = buffer.getChannelData(0);
  for (const v of data) {
    peak = Math.max(peak, Math.abs(v));
    energy += v * v;
  }
  return { peak, rms: Math.sqrt(energy / data.length) };
}

describe('efek suara sintesis', () => {
  it('setiap SfxName punya resep', () => {
    const all: SfxName[] = [
      'ketuk',
      'meleset',
      'skill',
      'pilih',
      'kembali',
      'hitung',
      'tonggak',
      'metronom',
    ];
    expect([...SFX_NAMES].sort()).toEqual([...all].sort());
    for (const name of all) expect(SFX_RECIPES[name].length).toBeGreaterThan(0);
  });

  it('efek suara pendek: paling lama 0,6 detik', () => {
    for (const name of SFX_NAMES) expect(sfxLengthSec(name)).toBeLessThanOrEqual(0.6);
    expect(sfxLengthSec('ketuk')).toBeLessThanOrEqual(0.12);
    expect(sfxLengthSec('metronom')).toBeLessThanOrEqual(0.1);
  });

  it('lajur dipetakan ke posisi stereo kiri ke kanan', () => {
    expect(laneToPan(undefined)).toBe(0);
    expect(laneToPan(0)).toBeLessThan(laneToPan(1));
    expect(laneToPan(2)).toBeCloseTo(0, 5);
    expect(laneToPan(4)).toBeGreaterThan(0);
    expect(Math.abs(laneToPan(-5))).toBeLessThanOrEqual(0.6);
    expect(Math.abs(laneToPan(99))).toBeLessThanOrEqual(0.6);
  });

  for (const name of [
    'ketuk',
    'meleset',
    'skill',
    'pilih',
    'kembali',
    'hitung',
    'tonggak',
    'metronom',
  ] as const) {
    it(`${name} berbunyi tanpa clipping`, async () => {
      const { peak, rms } = await renderSfx(name);
      expect(rms).toBeGreaterThan(0.005);
      expect(peak).toBeLessThan(1);
    });
  }

  it('klik metronom beraksen lebih keras dan volume mengecilkan bunyi', async () => {
    const plain = await renderSfx('metronom');
    const accent = await renderSfx('metronom', { accent: true });
    const quiet = await renderSfx('metronom', { volume: 0.25 });
    expect(accent.rms).toBeGreaterThan(plain.rms);
    expect(quiet.rms).toBeLessThan(plain.rms * 0.5);
  });
});
