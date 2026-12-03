import React, { useEffect, useState } from 'react';
import { BeachCadreConfig, BeachSandState, DailyBeachSandState } from '../types';
import { getStoredBeachCadreConfig, saveStoredBeachCadreConfig } from '../utils/beachCadreEngine';
import { getActiveInstructor, saveBeachCadreConfigToFirestore } from '../utils/firebaseSync';
import {
  BEACH_SAND_STATE_META,
  resolveEffectiveSandState,
  saveStoredDailySandState,
} from '../utils/waterlineGpsEngine';

interface BeachSandStateBarProps {
  dateStr: string;
  cadreConfig?: BeachCadreConfig | null;
  readOnly?: boolean;
  compact?: boolean;
  title?: string;
}

const ORDERED_STATES: BeachSandState[] = ['ferme', 'souple_haut', 'baches'];

function formatShortTime(ts?: number): string {
  if (!ts || !Number.isFinite(ts)) return '';
  try {
    return new Date(ts).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const BeachSandStateBar: React.FC<BeachSandStateBarProps> = ({
  dateStr,
  cadreConfig,
  readOnly = false,
  compact = false,
  title = 'État du sable du jour',
}) => {
  const [entry, setEntry] = useState<DailyBeachSandState | null>(() =>
    resolveEffectiveSandState(cadreConfig ?? getStoredBeachCadreConfig(), dateStr)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const sync = () => {
      const cfg = cadreConfig ?? getStoredBeachCadreConfig();
      setEntry(resolveEffectiveSandState(cfg, dateStr));
    };
    sync();

    const onCustomUpdate = () => sync();
    window.addEventListener('cv-sand-state-updated', onCustomUpdate);
    return () => {
      window.removeEventListener('cv-sand-state-updated', onCustomUpdate);
    };
  }, [dateStr, cadreConfig]);

  const handleSelect = async (nextState: BeachSandState) => {
    if (readOnly || saving) return;

    const author = getActiveInstructor() || 'Jérôme';
    const nextEntry: DailyBeachSandState = {
      dateStr,
      state: nextState,
      updatedAt: Date.now(),
      updatedBy: author,
    };

    setEntry(nextEntry);
    saveStoredDailySandState(nextEntry);

    const baseCfg = cadreConfig ?? getStoredBeachCadreConfig();
    const nextCfg: BeachCadreConfig = {
      ...baseCfg,
      sandState: nextEntry,
      updatedAt: nextEntry.updatedAt,
      updatedBy: author,
    };
    saveStoredBeachCadreConfig(nextCfg);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('cv-sand-state-updated', { detail: nextEntry }));
    }

    setSaving(true);
    try {
      await saveBeachCadreConfigToFirestore(nextCfg, author);
    } catch {
      // Sauvegarde locale déjà effective si hors-ligne
    } finally {
      setSaving(false);
    }
  };

  const activeMeta = entry ? BEACH_SAND_STATE_META[entry.state] : null;
  const timeLabel = formatShortTime(entry?.updatedAt);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 5 : 7,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: compact ? 10.5 : 11.5,
            fontWeight: 800,
            color: '#1e293b',
          }}
        >
          <span>🏖️ {title}</span>
          {!entry && (
            <span style={{ fontWeight: 600, color: '#64748b', fontSize: compact ? 10 : 10.5 }}>
              (non renseigné · 1 clic)
            </span>
          )}
        </div>

        {entry && activeMeta && (
          <span
            style={{
              fontSize: compact ? 9.5 : 10.5,
              fontWeight: 700,
              color: activeMeta.color,
              background: activeMeta.bg,
              border: `1px solid ${activeMeta.border}`,
              padding: '2px 7px',
              borderRadius: 6,
            }}
          >
            {activeMeta.emoji} {activeMeta.label}
            {entry.updatedBy ? ` · ${entry.updatedBy}` : ''}
            {timeLabel ? ` (${timeLabel})` : ''}
          </span>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: compact ? 5 : 6,
        }}
      >
        {ORDERED_STATES.map(stateKey => {
          const meta = BEACH_SAND_STATE_META[stateKey];
          const isActive = entry?.state === stateKey;
          return (
            <button
              key={stateKey}
              type="button"
              disabled={readOnly || saving}
              onClick={() => handleSelect(stateKey)}
              title={meta.description}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                padding: compact ? '6px 6px' : '8px 10px',
                borderRadius: 8,
                border: `1.5px solid ${isActive ? meta.color : '#cbd5e1'}`,
                background: isActive ? meta.bg : '#ffffff',
                color: isActive ? meta.color : '#334155',
                fontSize: compact ? 10.5 : 11.5,
                fontWeight: isActive ? 800 : 700,
                cursor: readOnly ? 'default' : 'pointer',
                boxShadow: isActive ? `0 1px 4px ${meta.border}` : 'none',
                transition: 'all 0.12s ease',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                opacity: readOnly && !isActive ? 0.65 : 1,
              }}
            >
              <span>{meta.emoji}</span>
              <span>{compact ? meta.shortLabel : meta.label}</span>
            </button>
          );
        })}
      </div>

      {!compact && activeMeta && (
        <div style={{ fontSize: 10.5, color: '#475569', lineHeight: 1.35 }}>
          {activeMeta.description}
        </div>
      )}
    </div>
  );
};
