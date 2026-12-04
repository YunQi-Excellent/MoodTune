import { useEffect, useRef, useState } from 'react';
import { BUILTIN_SOUND_PRESETS } from '../../vendor/core/sound-presets.js';
import { EQ_FREQUENCIES } from '../../vendor/core/constants.js';

function bandValue(eq, frequencyHz) {
  const band = (eq?.bands || []).find(item => Number(item.frequencyHz) === frequencyHz);
  return band ? Number(band.gainDb) || 0 : 0;
}

function withBand(eq, frequencyHz, gainDb) {
  const bands = EQ_FREQUENCIES.map((frequency) => ({
    frequencyHz: frequency,
    gainDb: Number(frequency) === Number(frequencyHz) ? gainDb : bandValue(eq, frequency),
  }));
  return { ...eq, enabled: true, bands };
}

/**
 * 调音台：内置音效预设 + 10 段滑杆，改动即时落到音频图。
 * 预设只是起点，拖完滑杆就变成自定义值。
 */
export function EqPanel({ eq, onApply, t }) {
  const [local, setLocal] = useState(eq);
  const timer = useRef(null);
  const signature = `${eq?.preampDb ?? 0}:${(eq?.bands || []).map(band => Number(band.gainDb) || 0).join(',')}`;

  useEffect(() => {
    setLocal(eq);
  }, [signature]);

  function schedule(next) {
    setLocal(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onApply(next), 160);
  }

  function pickPreset(preset) {
    schedule({ ...preset.eq });
  }

  const groups = ['基础音色', '空间与动态'];

  return (
    <div className="mt-eq">
      <div className="mt-eq-presets">
        {groups.map((group) => (
          <div className="mt-eq-group" key={group}>
            <span className="mt-eq-group-label">{group}</span>
            {BUILTIN_SOUND_PRESETS.filter(preset => preset.group === group).map(preset => (
              <button
                key={preset.id}
                type="button"
                className="mt-eq-preset"
                title={preset.tagline}
                onClick={() => pickPreset(preset)}
              >
                {preset.name}
              </button>
            ))}
          </div>
        ))}
      </div>

      <div className="mt-eq-bands">
        {EQ_FREQUENCIES.map((frequency) => {
          const value = bandValue(local, frequency);
          return (
            <label className="mt-eq-band" key={frequency}>
              <span className="mt-eq-value">{value > 0 ? `+${value}` : value}</span>
              <input
                type="range"
                min="-12"
                max="12"
                step="1"
                value={value}
                onChange={event => schedule(withBand(local, frequency, Number(event.target.value)))}
              />
              <span className="mt-eq-freq">{frequency >= 1000 ? `${frequency / 1000}k` : frequency}</span>
            </label>
          );
        })}
        <label className="mt-eq-band mt-eq-preamp">
          <span className="mt-eq-value">{local?.preampDb ?? 0}</span>
          <input
            type="range"
            min="-12"
            max="3"
            step="1"
            value={local?.preampDb ?? 0}
            onChange={event => schedule({ ...local, preampDb: Number(event.target.value) })}
          />
          <span className="mt-eq-freq">前级</span>
        </label>
      </div>

      <div className="mt-eq-actions">
        <button type="button" onClick={() => pickPreset(BUILTIN_SOUND_PRESETS[0])}>
          {t('eq.reset')}
        </button>
      </div>
    </div>
  );
}
