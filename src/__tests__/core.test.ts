import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMoonPhaseInfo,
  getRealisticSkyState,
  getSkyArcProgress,
} from '../services/prayerApi';
import { RAMADAN_HERO_THEMES } from '../data/ramadanHeroes';

const SAMPLE_TIMINGS = {
  Fajr: '05:30',
  Sunrise: '07:00',
  Dhuhr: '12:15',
  Maghrib: '17:00',
  Isha: '18:30',
};

function atTime(hour: number, minute: number, second = 0): Date {
  return new Date(2027, 2, 15, hour, minute, second);
}

test('sky lighting keeps all lamps strictly OFF during sunrise, midday, and pre-Maghrib sunset', () => {
  for (const [h, m] of [
    [6, 58],
    [7, 15],
    [10, 0],
    [12, 30],
    [16, 15],
    [16, 55],
    [16, 59],
  ]) {
    const state = getRealisticSkyState(SAMPLE_TIMINGS, atTime(h, m));
    assert.equal(
      state.lanternOpacity,
      0,
      `Expected lanternOpacity=0 at ${h}:${String(m).padStart(2, '0')}, got ${state.lanternOpacity}`
    );
  }
});

test('sun disc vanishes strictly at Maghrib with zero overlap against illuminated night mosque', () => {
  const atMaghrib = getRealisticSkyState(SAMPLE_TIMINGS, atTime(17, 0));
  assert.equal(atMaghrib.sunOpacity, 0, 'Sun must be fully hidden at Maghrib');

  const afterMaghrib = getRealisticSkyState(SAMPLE_TIMINGS, atTime(17, 6));
  assert.equal(afterMaghrib.sunOpacity, 0, 'Sun must remain hidden after Maghrib');
  assert.ok(afterMaghrib.lanternOpacity > 0, 'Lamps must turn ON smoothly after Maghrib');

  const night = getRealisticSkyState(SAMPLE_TIMINGS, atTime(21, 0));
  assert.equal(night.stage, 'night');
  assert.equal(night.sunOpacity, 0);
  assert.equal(night.lanternOpacity, 1);
  assert.ok(night.starOpacity > 0.9);
});

test('manual realistic sky overrides return expected stages and lamp states', () => {
  assert.equal(getRealisticSkyState(SAMPLE_TIMINGS, atTime(12, 0), 'sunrise').lanternOpacity, 0);
  assert.equal(getRealisticSkyState(SAMPLE_TIMINGS, atTime(12, 0), 'day').lanternOpacity, 0);
  assert.equal(getRealisticSkyState(SAMPLE_TIMINGS, atTime(12, 0), 'sunset').lanternOpacity, 0);
  const n = getRealisticSkyState(SAMPLE_TIMINGS, atTime(12, 0), 'night');
  assert.equal(n.lanternOpacity, 1);
  assert.equal(n.sunOpacity, 0);
});

test('moon phase illumination and sky arc stay safely bounded', () => {
  for (let day = 1; day <= 30; day += 3) {
    const info = getMoonPhaseInfo(new Date(2027, 1, day), 'auto');
    assert.ok(info.illumination >= 0 && info.illumination <= 1);
    assert.ok(info.labelKu.length > 0);
  }
  const arc = getSkyArcProgress(SAMPLE_TIMINGS, atTime(12, 15));
  assert.ok(arc.progress >= 0 && arc.progress <= 1);
});

test('all three locked Ramadan hero themes have clean live moon and valid sun arc bounds', () => {
  for (const id of ['cappadocia', 'istanbul', 'old_cairo']) {
    const theme = RAMADAN_HERO_THEMES.find((t) => t.id === id);
    assert.ok(theme, `Missing locked theme: ${id}`);
    assert.equal(theme.hasBakedMoon, false, `${id} should use dynamic live moon`);
    assert.ok(theme.sunArc.xMin < theme.sunArc.xMax);
    assert.ok(theme.sunArc.peakY < theme.sunArc.horizonY);
    assert.ok(theme.lanterns.length >= 2);
  }
});
