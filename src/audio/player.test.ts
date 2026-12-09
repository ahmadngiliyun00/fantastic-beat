import { describe, expect, it } from 'vitest';
import { createBufferPlayer, type PlayerContext } from './player';
import { SCHEDULE_MARGIN_SEC } from './clock';

interface FakeSource {
  buffer: AudioBuffer | null;
  playbackRate: { value: number; setValueAtTime(v: number, t: number): void };
  onended: (() => void) | null;
  starts: Array<[number, number]>;
  stopped: boolean;
  connect(): void;
  disconnect(): void;
  start(when: number, offset: number): void;
  stop(): void;
  finish(): void;
}

function fakeContext(latency = 0.02) {
  const sources: FakeSource[] = [];
  const clock = { ctx: 0, perf: 0 };
  const ctx = {
    get currentTime() {
      return clock.ctx;
    },
    outputLatency: latency,
    state: 'running' as AudioContextState,
    resume: async () => undefined,
    createBufferSource() {
      const source: FakeSource = {
        buffer: null,
        playbackRate: {
          value: 1,
          setValueAtTime(v) {
            this.value = v;
          },
        },
        onended: null,
        starts: [],
        stopped: false,
        connect: () => undefined,
        disconnect: () => undefined,
        start(when, offset) {
          this.starts.push([when, offset]);
        },
        stop() {
          this.stopped = true;
          this.onended?.();
        },
        finish() {
          this.onended?.();
        },
      };
      sources.push(source);
      return source as unknown as AudioBufferSourceNode;
    },
  };
  // Jam palsu: konteks dan performance.now() maju bersama.
  const advance = (sec: number) => {
    clock.ctx += sec;
    clock.perf += sec * 1000;
  };
  return { ctx: ctx as PlayerContext, sources, clock, advance };
}

const buffer = { duration: 60 } as AudioBuffer;
const destination = {} as AudioNode;

function setup(audioOffsetMs = 0, latency = 0.02) {
  const fake = fakeContext(latency);
  fake.clock.ctx = 1;
  fake.clock.perf = 1000;
  const player = createBufferPlayer(
    buffer,
    { audioOffsetMs },
    { ctx: fake.ctx, destination, perfNow: () => fake.clock.perf },
  );
  return { ...fake, player };
}

describe('pemutar buffer', () => {
  it('identitas dan durasi', () => {
    const { player } = setup();
    expect(player.kind).toBe('buffer');
    expect(player.syncQuality).toBe('tepat');
    expect(player.durationSec).toBe(60);
    expect(player.playing).toBe(false);
  });

  it('lead-in negatif menjadwalkan buffer setelah jeda hening', async () => {
    const { player, sources } = setup();
    await player.play(-3);
    expect(sources).toHaveLength(1);
    const [when, offset] = sources[0]!.starts[0]!;
    expect(when).toBeCloseTo(1 + SCHEDULE_MARGIN_SEC + 3, 9);
    expect(offset).toBe(0);
    expect(player.playing).toBe(true);
  });

  it('now() mengikuti waktu yang terdengar, termasuk latensi keluaran', async () => {
    const { player, advance } = setup(0, 0.02);
    await player.play(-3);
    // Tepat saat play: ctxMulai = 1,12 dan yang terdengar 0,98.
    expect(player.now()).toBeCloseTo(-3 - SCHEDULE_MARGIN_SEC - 0.02, 9);
    advance(4.14);
    expect(player.now()).toBeCloseTo(1, 9);
  });

  it('offset audio mengurangi waktu-lagu', async () => {
    const { player, advance } = setup(40);
    await player.play(10);
    advance(SCHEDULE_MARGIN_SEC + 0.02 + 2);
    expect(player.now()).toBeCloseTo(12 - 0.04, 9);
  });

  it('toSongTime memetakan timestamp input lampau dengan tepat', async () => {
    const { player, advance, clock } = setup();
    await player.play(0);
    advance(5);
    const frame = player.now();
    expect(player.toSongTime(clock.perf - 25)).toBeCloseTo(frame - 0.025, 9);
  });

  it('pause membekukan waktu-lagu dan play melanjutkan dari posisi yang diminta', async () => {
    const { player, advance, sources } = setup();
    await player.play(0);
    advance(3);
    const at = player.now();
    await player.pause();
    expect(player.playing).toBe(false);
    expect(sources[0]!.stopped).toBe(true);
    advance(10);
    expect(player.now()).toBeCloseTo(at, 9);
    await player.play(at - 2);
    expect(sources).toHaveLength(2);
    expect(sources[1]!.starts[0]![1]).toBeCloseTo(at - 2, 9);
  });

  it('setRate saat bermain mengubah playbackRate tanpa melompatkan waktu-lagu', async () => {
    const { player, advance, sources } = setup();
    await player.play(10);
    advance(2);
    const before = player.now();
    player.setRate(0.75);
    expect(sources[0]!.playbackRate.value).toBe(0.75);
    expect(player.now()).toBeCloseTo(before, 9);
    advance(4);
    // 20 ms latensi pertama masih kecepatan lama, sisanya 0,75.
    expect(player.now()).toBeCloseTo(before + 0.02 + 3.98 * 0.75, 9);
  });

  it('setRate sebelum play dipakai saat mulai, termasuk panjang lead-in', async () => {
    const { player, sources } = setup();
    player.setRate(0.75);
    await player.play(-3);
    expect(sources[0]!.playbackRate.value).toBe(0.75);
    expect(sources[0]!.starts[0]![0]).toBeCloseTo(1 + SCHEDULE_MARGIN_SEC + 4, 9);
  });

  it('setRate saat lead-in menjadwal ulang buffer dari posisi sekarang', async () => {
    const { player, advance, sources } = setup();
    await player.play(-3);
    advance(1);
    const before = player.now();
    player.setRate(0.75);
    expect(sources).toHaveLength(2);
    expect(sources[0]!.stopped).toBe(true);
    // Jangkar baru kontinu di ctxMulai baru; sebelum itu masih lead-in hening, selisih kecil tidak terdengar.
    expect(Math.abs(player.now() - before)).toBeLessThan(0.05);
    const ctxStart = 2 + SCHEDULE_MARGIN_SEC;
    const songAtStart = -3 + (ctxStart - (1 + SCHEDULE_MARGIN_SEC));
    expect(sources[1]!.starts[0]![0]).toBeCloseTo(ctxStart - songAtStart / 0.75, 9);
    expect(sources[1]!.starts[0]![1]).toBe(0);
  });

  it('kecepatan di luar 0,5 sampai 1 dipotong', async () => {
    const { player, sources } = setup();
    player.setRate(3);
    await player.play(0);
    expect(sources[0]!.playbackRate.value).toBe(1);
  });

  it('nudge positif memundurkan waktu-lagu', async () => {
    const { player, advance } = setup();
    await player.play(0);
    advance(2);
    const before = player.now();
    player.nudge(30);
    expect(player.now()).toBeCloseTo(before - 0.03, 9);
    player.nudge(-10);
    expect(player.now()).toBeCloseTo(before - 0.02, 9);
  });

  it('onEnded dipanggil saat buffer habis, bukan saat pause atau stop', async () => {
    const { player, sources } = setup();
    const calls: number[] = [];
    const off = player.onEnded(() => calls.push(1));
    await player.play(0);
    await player.pause();
    expect(calls).toHaveLength(0);
    await player.play(0);
    sources[1]!.finish();
    expect(calls).toHaveLength(1);
    expect(player.playing).toBe(false);
    off();
    await player.play(0);
    sources[2]!.finish();
    expect(calls).toHaveLength(1);
  });

  it('stop mengembalikan posisi ke awal', async () => {
    const { player, advance } = setup();
    await player.play(5);
    advance(3);
    await player.stop();
    expect(player.playing).toBe(false);
    expect(player.now()).toBe(0);
  });

  it('play melanjutkan konteks yang tertangguh', async () => {
    const fake = fakeContext();
    let resumed = 0;
    const ctx = Object.assign(fake.ctx, {
      state: 'suspended' as AudioContextState,
      resume: async () => {
        resumed++;
      },
    });
    const player = createBufferPlayer(
      buffer,
      { audioOffsetMs: 0 },
      { ctx, destination, perfNow: () => fake.clock.perf },
    );
    await player.play(0);
    expect(resumed).toBe(1);
  });

  it('dispose menghentikan suara dan play berikutnya tidak bersuara', async () => {
    const { player, sources } = setup();
    await player.play(0);
    player.dispose();
    expect(sources[0]!.stopped).toBe(true);
    await player.play(0);
    expect(sources).toHaveLength(1);
    expect(player.playing).toBe(false);
  });
});
