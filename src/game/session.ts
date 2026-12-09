import type { GameSession } from '../core/services';
import { lowerIndex } from '../core/time';
import type {
  ActiveSkillKind,
  ChartNote,
  Grade,
  Judgement,
  JudgementKind,
  NoteStatus,
  SessionConfig,
  SessionEvent,
  SessionSnapshot,
  SessionState,
} from '../core/types';
import { copySnapshot, createSnapshot, validateSnapshot } from './checkpoint';
import {
  classifyDelta,
  deltaMsBetween,
  effectiveWindows,
  isLateMiss,
  type JudgementWindows,
} from './judge';
import {
  COMBO_BREAK_MIN,
  FINISH_DELAY_SEC,
  HOLD_RELEASE_GRACE_MS,
  HOLD_TICK_SEC,
  MAX_ENERGY,
  MAX_LIFE,
  START_LIFE,
  accuracyOf,
  energyGainFor,
  gradeFor,
  holdTickCount,
  holdTickPoints,
  isComboMilestone,
  lifeGainFor,
  missLifeLoss,
  multiplierFor,
  multiplierProgressFor,
  notePoints,
} from './scoring';

interface ActiveHold {
  index: number;
  /** Nomor tick berikutnya, mulai 1. Tick ke-k jatuh di note.t + k x 0,1 detik. */
  nextTick: number;
  totalTicks: number;
}

type Listener = (e: SessionEvent) => void;

// Toleransi perbandingan waktu dalam detik untuk tick hold dan ekor hold.
const TIME_EPS = 1e-9;

function isOpen(status: NoteStatus): boolean {
  return status === 'menunggu' || status === 'ditahan';
}

/** Indeks pertama pada array naik yang nilainya >= target; panjang array bila tidak ada. */
function firstAtLeast(sorted: readonly number[], target: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((sorted[mid] as number) < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function createGameSession(config: SessionConfig): GameSession {
  const { chart, modifiers } = config;
  const notes: readonly ChartNote[] = chart.notes;
  const laneCount: number = chart.meta.laneCount;
  const skill = modifiers.skill;
  const tutorial = config.tutorial === true;

  const statuses: NoteStatus[] = [];
  const laneNotes: number[][] = Array.from({ length: laneCount }, () => []);
  const noteTimes: number[] = [];
  // Maksimum berjalan dari waktu ekor, untuk visibleRange: hold panjang yang kepalanya sudah lewat
  // masih harus digambar selama ekornya di layar.
  const maxEndPrefix: number[] = [];
  let runningMaxEnd = Number.NEGATIVE_INFINITY;
  notes.forEach((note, i) => {
    const valid = Number.isInteger(note.lane) && note.lane >= 0 && note.lane < laneCount;
    // Nada di lajur yang tidak ada tidak bisa dimainkan; dianggap selesai agar lagu tetap bisa tamat.
    statuses.push(valid ? 'menunggu' : 'selesai');
    if (valid) (laneNotes[note.lane] as number[]).push(i);
    noteTimes.push(note.t);
    runningMaxEnd = Math.max(runningMaxEnd, note.t + Math.max(0, note.dur));
    maxEndPrefix.push(runningMaxEnd);
  });
  const lastEnd = notes.length > 0 ? runningMaxEnd : 0;

  const lanePointer: number[] = new Array<number>(laneCount).fill(0);
  const activeHolds: Array<ActiveHold | null> = new Array<ActiveHold | null>(laneCount).fill(null);
  const listeners = new Set<Listener>();
  let resolvedCount = statuses.filter((s) => !isOpen(s)).length;
  let nextSection = 0;
  let assisted = false;

  // State diubah di tempat, bukan diganti objek baru tiap frame: HUD dan renderer memegang rujukan
  // yang sama dan loop 60 fps tidak perlu alokasi tambahan.
  const state: SessionState = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    multiplier: 1,
    multiplierProgress: 0,
    energy: 0,
    life: START_LIFE,
    counts: { sempurna: 0, bagus: 0, oke: 0, meleset: 0 },
    accuracy: 1,
    skillActive: null,
    skillActiveUntil: null,
    shieldCharges: 0,
    failed: false,
    finished: false,
    judgedCount: 0,
    totalNotes: notes.length,
    lanesHeld: new Array<boolean>(laneCount).fill(false),
    t: 0,
  };

  function emit(e: SessionEvent): void {
    for (const listener of listeners) listener(e);
  }

  function skillIs(kind: ActiveSkillKind): boolean {
    return state.skillActive === kind;
  }

  function windowsNow(): JudgementWindows {
    const scale = skillIs('gravitasi-nol') ? skill.magnitude : 1;
    return effectiveWindows(config.tolerance, modifiers.windowBonusMs, scale);
  }

  function pointMultiplierFromSkill(): number {
    return skillIs('gema-ganda') ? skill.magnitude : 1;
  }

  function endSkill(): void {
    const kind = state.skillActive;
    if (kind === null) return;
    state.skillActive = null;
    state.skillActiveUntil = null;
    state.shieldCharges = 0;
    emit({ type: 'skill-end', kind });
  }

  function expireSkill(t: number): void {
    if (state.skillActiveUntil !== null && t >= state.skillActiveUntil) endSkill();
  }

  function refreshMultiplier(): void {
    const next = multiplierFor(state.combo, modifiers.multiplierStep);
    state.multiplierProgress = multiplierProgressFor(state.combo, modifiers.multiplierStep);
    if (next !== state.multiplier) {
      state.multiplier = next;
      emit({ type: 'multiplier', value: next });
    }
  }

  function addEnergy(amount: number): void {
    // Energi tidak bertambah selama skill aktif (02-DESAIN-GAME bagian 7.2).
    if (amount <= 0 || state.skillActive !== null) return;
    const before = state.energy;
    state.energy = Math.min(MAX_ENERGY, before + amount);
    if (before < MAX_ENERGY && state.energy >= MAX_ENERGY) emit({ type: 'energy-full' });
  }

  function addLife(amount: number): void {
    const factor = skillIs('pemulihan') ? 2 : 1;
    state.life = Math.min(MAX_LIFE, state.life + amount * factor);
  }

  function fail(t: number): void {
    state.failed = true;
    emit({ type: 'fail', t });
  }

  function applyHit(kind: JudgementKind): void {
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    // Pengali dihitung dari combo setelah nada ini, jadi nada ke-10 sudah mendapat x2.
    refreshMultiplier();
    state.score += notePoints(
      kind,
      state.multiplier,
      modifiers.scoreMultiplier,
      pointMultiplierFromSkill(),
    );
    if (isComboMilestone(state.combo)) emit({ type: 'combo-milestone', combo: state.combo });
    addEnergy(energyGainFor(kind, state.combo, modifiers.energyGainMultiplier));
    addLife(lifeGainFor(kind));
  }

  function applyMiss(t: number): void {
    if (skillIs('perisai-kilat') && state.shieldCharges > 0) {
      state.shieldCharges -= 1;
      emit({ type: 'shield-used', remaining: state.shieldCharges });
      if (state.shieldCharges === 0) endSkill();
      return;
    }
    const previousCombo = state.combo;
    state.combo = 0;
    if (previousCombo >= COMBO_BREAK_MIN) emit({ type: 'combo-break', previousCombo });
    refreshMultiplier();
    if (tutorial) return;
    state.life = Math.max(
      0,
      state.life - missLifeLoss(chart.meta.difficulty, modifiers.missLifeDrainMultiplier),
    );
    if (state.life <= 0 && !config.noFail) fail(t);
  }

  function judge(index: number, kind: JudgementKind, deltaMs: number, t: number): Judgement {
    const note = notes[index] as ChartNote;
    const judgement: Judgement = { kind, noteId: note.id, lane: note.lane, deltaMs, t };
    state.counts[kind] += 1;
    state.judgedCount += 1;
    state.accuracy = accuracyOf(state.counts);
    emit({ type: 'judgement', judgement });
    if (kind === 'meleset') applyMiss(t);
    else applyHit(kind);
    return judgement;
  }

  function resolve(index: number, status: NoteStatus): void {
    if (isOpen(statuses[index] as NoteStatus) && !isOpen(status)) resolvedCount += 1;
    statuses[index] = status;
  }

  /** Memajukan penunjuk lajur melewati nada yang sudah dinilai dan menandai nada yang terlewat. */
  function sweepLane(lane: number, t: number): void {
    const indices = laneNotes[lane] as number[];
    let ptr = lanePointer[lane] as number;
    const w = windowsNow();
    while (ptr < indices.length && !state.failed) {
      const index = indices[ptr] as number;
      if (statuses[index] !== 'menunggu') {
        ptr += 1;
        continue;
      }
      if (!isLateMiss(deltaMsBetween(t, (notes[index] as ChartNote).t), w)) break;
      resolve(index, 'meleset');
      ptr += 1;
      judge(index, 'meleset', Number.NaN, t);
    }
    lanePointer[lane] = ptr;
  }

  function awardTicksUntil(hold: ActiveHold, t: number, lane: number): void {
    const note = notes[hold.index] as ChartNote;
    while (
      hold.nextTick <= hold.totalTicks &&
      note.t + hold.nextTick * HOLD_TICK_SEC <= t + TIME_EPS
    ) {
      const points = holdTickPoints(
        state.multiplier,
        modifiers.scoreMultiplier,
        modifiers.holdScoreMultiplier,
        pointMultiplierFromSkill(),
      );
      state.score += points;
      hold.nextTick += 1;
      emit({ type: 'hold-tick', noteId: note.id, lane, points });
    }
  }

  function endHold(lane: number, complete: boolean): void {
    const hold = activeHolds[lane];
    if (!hold) return;
    activeHolds[lane] = null;
    resolve(hold.index, 'selesai');
    emit({ type: 'hold-end', noteId: (notes[hold.index] as ChartNote).id, lane, complete });
  }

  function advanceHold(lane: number, t: number): void {
    const hold = activeHolds[lane];
    if (!hold) return;
    const note = notes[hold.index] as ChartNote;
    awardTicksUntil(hold, t, lane);
    if (t + TIME_EPS >= note.t + note.dur) {
      awardTicksUntil(hold, Number.POSITIVE_INFINITY, lane);
      endHold(lane, true);
    }
  }

  function releaseHold(lane: number, t: number): void {
    const hold = activeHolds[lane];
    if (!hold) return;
    const note = notes[hold.index] as ChartNote;
    awardTicksUntil(hold, t, lane);
    const complete = deltaMsBetween(note.t + note.dur, t) <= HOLD_RELEASE_GRACE_MS;
    if (complete) awardTicksUntil(hold, Number.POSITIVE_INFINITY, lane);
    endHold(lane, complete);
  }

  function isPlayableLane(lane: number): boolean {
    return Number.isInteger(lane) && lane >= 0 && lane < laneCount;
  }

  function press(lane: number, t: number): Judgement | null {
    if (!isPlayableLane(lane) || !Number.isFinite(t) || state.failed || state.finished) return null;
    expireSkill(t);
    releaseHold(lane, t);
    state.lanesHeld[lane] = true;
    sweepLane(lane, t);
    if (state.failed) return null;

    const indices = laneNotes[lane] as number[];
    const index = indices[lanePointer[lane] as number];
    if (index === undefined) return null;
    const note = notes[index] as ChartNote;
    const deltaMs = deltaMsBetween(t, note.t);
    const kind = classifyDelta(deltaMs, windowsNow());
    if (kind === null) return null;

    lanePointer[lane] = (lanePointer[lane] as number) + 1;
    if (kind !== 'meleset' && note.dur > 0) {
      statuses[index] = 'ditahan';
      activeHolds[lane] = { index, nextTick: 1, totalTicks: holdTickCount(note.dur) };
    } else {
      resolve(index, kind === 'meleset' ? 'meleset' : 'kena');
    }
    return judge(index, kind, deltaMs, t);
  }

  function release(lane: number, t: number): void {
    if (!isPlayableLane(lane)) return;
    state.lanesHeld[lane] = false;
    if (!Number.isFinite(t) || state.failed || state.finished) return;
    releaseHold(lane, t);
  }

  function activateSkill(t: number): boolean {
    if (!Number.isFinite(t) || state.failed || state.finished) return false;
    expireSkill(t);
    if (state.skillActive !== null || state.energy < MAX_ENERGY) return false;
    state.energy = 0;
    state.skillActive = skill.kind;
    state.skillActiveUntil = t + skill.durationSec;
    if (skill.kind === 'perisai-kilat')
      state.shieldCharges = Math.max(0, Math.floor(skill.magnitude));
    if (skill.kind === 'pemulihan') state.life = Math.min(MAX_LIFE, state.life + skill.magnitude);
    emit({ type: 'skill-start', kind: skill.kind, until: state.skillActiveUntil });
    return true;
  }

  function update(t: number): void {
    if (!Number.isFinite(t)) return;
    state.t = t;
    if (state.failed || state.finished) return;
    expireSkill(t);

    const sections = chart.sections;
    while (nextSection < sections.length) {
      const section = sections[nextSection];
      if (!section || section.t > t) break;
      emit({ type: 'section', index: nextSection, label: section.label, t: section.t });
      nextSection += 1;
    }

    for (let lane = 0; lane < laneCount; lane++) {
      sweepLane(lane, t);
      if (state.failed) return;
    }
    for (let lane = 0; lane < laneCount; lane++) advanceHold(lane, t);

    if (resolvedCount === notes.length && t - lastEnd > FINISH_DELAY_SEC) {
      state.finished = true;
      emit({ type: 'finish', t });
    }
  }

  function visibleRange(fromT: number, toT: number): [number, number] {
    if (notes.length === 0 || !(fromT <= toT)) return [0, -1];
    const first = firstAtLeast(maxEndPrefix, fromT);
    const last = lowerIndex(noteTimes, toT);
    if (first >= notes.length || last < first) return [0, -1];
    return [first, last];
  }

  function snapshot(t: number): SessionSnapshot {
    return createSnapshot({ t, state, notes, statuses, assisted });
  }

  function restore(s: SessionSnapshot): void {
    validateSnapshot(s, notes.length);
    const copy = copySnapshot(s);
    Object.assign(state, copy.state, {
      t: copy.t,
      lanesHeld: new Array<boolean>(laneCount).fill(false),
    });
    resolvedCount = 0;
    copy.noteStatuses.forEach((status, i) => {
      // Posisi lajur tidak ikut disimpan, jadi hold tidak bisa diteruskan setelah dipulihkan.
      const restored: NoteStatus = status === 'ditahan' ? 'selesai' : status;
      statuses[i] = restored;
      if (!isOpen(restored)) resolvedCount += 1;
    });
    activeHolds.fill(null);
    laneNotes.forEach((indices, lane) => {
      let ptr = 0;
      while (ptr < indices.length && statuses[indices[ptr] as number] !== 'menunggu') ptr += 1;
      lanePointer[lane] = ptr;
    });
    // Bagian yang awalnya sudah dilewati tidak dipancarkan ulang, agar checkpoint tidak tertimpa.
    nextSection = chart.sections.filter((section) => section.t <= copy.t).length;
    assisted = true;
  }

  return {
    config,
    state,
    press,
    release,
    activateSkill,
    update,
    noteStatus: (index: number): NoteStatus => statuses[index] ?? 'selesai',
    visibleRange,
    on(listener: Listener): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    snapshot,
    restore,
    grade: (): Grade => gradeFor(state.accuracy, state.failed),
  };
}
