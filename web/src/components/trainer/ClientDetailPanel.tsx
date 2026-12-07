import { useEffect, useState } from 'react';
import { Check, Dumbbell, Flame, RefreshCw, Scale, Scissors, Send, Trash2, X, Zap } from 'lucide-react';
import { SPLITS } from '@/data/splits';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';
import type { ClientStatus, CoachClient, CoachMessage } from '@/types';

type DetailTab = 'compliance' | 'assign' | 'metrics' | 'messages';

interface ClientDetailPanelProps {
  client: CoachClient | null;
  messages: CoachMessage[];
}

export function ClientDetailPanel({ client, messages }: ClientDetailPanelProps) {
  const { t, pick } = useI18n();
  const updateCoachClient = useAppStore((s) => s.updateCoachClient);
  const deleteCoachClient = useAppStore((s) => s.deleteCoachClient);
  const assignProgramToClient = useAppStore((s) => s.assignProgramToClient);
  const logClientCheckIn = useAppStore((s) => s.logClientCheckIn);
  const sendCoachMessage = useAppStore((s) => s.sendCoachMessage);
  const markClientMessagesRead = useAppStore((s) => s.markClientMessagesRead);
  const refreshClientTelemetry = useAppStore((s) => s.refreshClientTelemetry);
  const coachLibraryExercises = useAppStore((s) => s.coachLibraryExercises);
  const assignCoachExerciseToClient = useAppStore((s) => s.assignCoachExerciseToClient);
  const showToast = useAppStore((s) => s.showToast);

  const [tab, setTab] = useState<DetailTab>('compliance');
  const [splitId, setSplitId] = useState('ul4');
  const [kcal, setKcal] = useState('2500');
  const [protein, setProtein] = useState('165');
  const [carbs, setCarbs] = useState('280');
  const [fat, setFat] = useState('70');
  const [notes, setNotes] = useState('');

  const [newWeight, setNewWeight] = useState('');
  const [newWaist, setNewWaist] = useState('');
  const [newChest, setNewChest] = useState('');
  const [newArm, setNewArm] = useState('');

  const [msgText, setMsgText] = useState('');
  const [selectedExId, setSelectedExId] = useState('');

  useEffect(() => {
    if (!client) return;
    setSplitId(client.splitId);
    setKcal(String(client.targetKcal));
    setProtein(String(client.targetProtein));
    setCarbs(String(client.targetCarbs));
    setFat(String(client.targetFat));
    setNotes(client.notes ?? '');
    setNewWeight(String(client.currentWeightKg));
    setNewWaist(client.waistCm != null ? String(client.waistCm) : '');
    setNewChest(client.chestCm != null ? String(client.chestCm) : '');
    setNewArm(client.armCm != null ? String(client.armCm) : '');
  }, [client]);

  useEffect(() => {
    if (client && tab === 'messages') {
      markClientMessagesRead(client.id);
    }
  }, [client, tab, markClientMessagesRead]);

  if (!client) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 36 }}>
        <div className="muted">{t.trainer.selectClientHint}</div>
      </div>
    );
  }

  const clientMsgs = messages.filter((m) => m.clientId === client.id);
  const weightDelta = +(client.currentWeightKg - client.startWeightKg).toFixed(1);
  const kcalPct = Math.min(
    100,
    Math.round((client.todayKcalLogged / Math.max(1, client.targetKcal)) * 100)
  );

  const autoBalanceMacros = () => {
    const k = Math.max(1200, parseInt(kcal, 10) || 2400);
    const p = Math.round(client.currentWeightKg * 2.0);
    const f = Math.round((k * 0.25) / 9);
    const c = Math.max(50, Math.round((k - p * 4 - f * 9) / 4));
    setProtein(String(p));
    setCarbs(String(c));
    setFat(String(f));
  };

  const applyNutritionPreset = (type: 'cut_fast' | 'cut_lean' | 'maint' | 'bulk_clean') => {
    const baseMaintenance = Math.round(client.currentWeightKg * 32);
    const nextKcal =
      type === 'cut_fast'
        ? Math.max(1300, baseMaintenance - 600)
        : type === 'cut_lean'
          ? Math.max(1400, baseMaintenance - 350)
          : type === 'maint'
            ? baseMaintenance
            : baseMaintenance + 300;
    const p = Math.round(client.currentWeightKg * (type.startsWith('cut') ? 2.2 : 2.0));
    const f = Math.round((nextKcal * 0.25) / 9);
    const c = Math.max(50, Math.round((nextKcal - p * 4 - f * 9) / 4));
    setKcal(String(nextKcal));
    setProtein(String(p));
    setCarbs(String(c));
    setFat(String(f));
  };

  const handleAssignProgram = () => {
    assignProgramToClient(client.id, {
      splitId,
      targetKcal: Math.max(1200, parseInt(kcal, 10) || 2400),
      targetProtein: parseInt(protein, 10) || 160,
      targetCarbs: parseInt(carbs, 10) || 250,
      targetFat: parseInt(fat, 10) || 65,
      notes: notes.trim(),
    });
    showToast(t.trainer.programSentToast);
  };

  const handleLogCheckIn = () => {
    const w = parseFloat(newWeight);
    if (!w || w < 30) return;
    logClientCheckIn(client.id, {
      weightKg: w,
      waistCm: parseFloat(newWaist) || undefined,
      chestCm: parseFloat(newChest) || undefined,
      armCm: parseFloat(newArm) || undefined,
    });
    showToast(t.trainer.checkInSaved);
  };

  const handleSendMsg = (override?: string) => {
    const txt = (override ?? msgText).trim();
    if (!txt) return;
    sendCoachMessage(client.id, txt, 'coach');
    if (!override) setMsgText('');
  };

  const renderWeightChart = () => {
    if (client.weightHistory.length < 2) {
      return <div className="muted">{t.progress.needMoreLogs}</div>;
    }
    const vals = client.weightHistory.map((p) => p.weightKg);
    const min = Math.min(...vals) - 1;
    const max = Math.max(...vals) + 1;
    const span = Math.max(1, max - min);
    const pts = vals
      .map((v, i) => {
        const x = 16 + (i / (vals.length - 1)) * 288;
        const y = 92 - ((v - min) / span) * 72;
        return `${x},${y}`;
      })
      .join(' ');

    return (
      <svg
        viewBox="0 0 320 110"
        style={{
          width: '100%',
          height: 120,
          background: 'var(--inner-bg)',
          borderRadius: 12,
          border: '1px solid var(--outline)',
        }}
      >
        <polyline fill="none" stroke="var(--primary-bright)" strokeWidth="3" points={pts} />
      </svg>
    );
  };

  return (
    <div className="bento-tile" style={{ justifyContent: 'flex-start' }}>
      <div className="card-title">
        <div>
          <div style={{ fontSize: 17 }}>{client.name}</div>
          <div className="muted">
            {client.email || 'Offline Profile'} • {client.splitId} • {client.targetKcal} kcal
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {client.traineeId && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void refreshClientTelemetry(client.id)}
              title={t.trainer.refreshSync}
            >
              <RefreshCw size={14} />
            </button>
          )}
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => deleteCoachClient(client.id)}
            aria-label={t.common.delete}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 12 }}>
        {(
          [
            ['compliance', t.trainer.tabCompliance],
            ['assign', t.trainer.tabAssign],
            ['metrics', t.trainer.tabMetrics],
            ['messages', `${t.trainer.tabMessages} (${clientMsgs.length})`],
          ] as [DetailTab, string][]
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            className={`chip ${tab === k ? 'active' : ''}`}
            onClick={() => setTab(k)}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === 'compliance' && (
        <div>
          <div className="grid-2" style={{ marginBottom: 10 }}>
            <div className="stat-box">
              <div className="stat-label">{t.trainer.workoutTodayLbl}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <span className={`badge ${client.workoutDoneToday ? 'ok' : 'warn'}`}>
                  {client.workoutDoneToday ? t.trainer.done : t.trainer.pending}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    updateCoachClient(client.id, { workoutDoneToday: !client.workoutDoneToday })
                  }
                >
                  {client.workoutDoneToday ? <X size={13} /> : <Check size={13} />}
                </button>
              </div>
            </div>

            <div className="stat-box">
              <div className="stat-label">{t.trainer.foodTodayLbl}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <span className={`badge ${client.mealsLoggedToday ? 'ok' : 'err'}`}>
                  {!client.mealsLoggedToday && <X size={11} aria-hidden="true" />}
                  <span>{client.mealsLoggedToday ? t.trainer.done : t.trainer.pending}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    updateCoachClient(client.id, { mealsLoggedToday: !client.mealsLoggedToday })
                  }
                >
                  {client.mealsLoggedToday ? <X size={13} /> : <Check size={13} />}
                </button>
              </div>
            </div>
          </div>

          <div className="stat-box" style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span>{t.trainer.kcalTodayLbl}</span>
              <strong className="tabular-nums">
                <bdi dir="ltr">{client.todayKcalLogged} / {client.targetKcal} kcal</bdi> ({kcalPct}%)
              </strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${kcalPct}%` }} />
            </div>
            <div className="muted" style={{ marginTop: 6 }}>
              Target Macros: {client.targetProtein}g P • {client.targetCarbs}g C • {client.targetFat}g F
            </div>
          </div>

          <div className="grid-2">
            <div className="stat-box">
              <div className="stat-label">{t.trainer.streakLbl}</div>
              <div className="stat-val" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>{client.streakDays}</span>
                <Flame size={17} color="var(--amber)" />
              </div>
            </div>
            <div>
              <label className="field-label">{t.trainer.statusLbl}</label>
              <select
                className="input"
                value={client.status}
                onChange={(e) =>
                  updateCoachClient(client.id, { status: e.target.value as ClientStatus })
                }
              >
                <option value="active">{t.trainer.statusActive}</option>
                <option value="needs_attention">{t.trainer.statusAttention}</option>
                <option value="at_risk">{t.trainer.statusAtRisk}</option>
                <option value="paused">{t.trainer.statusPaused}</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {tab === 'assign' && (
        <div>
          <div className="grid-2" style={{ marginBottom: 8 }}>
            <div>
              <label className="field-label">{t.plan.splitLbl}</label>
              <select
                className="input"
                value={splitId}
                onChange={(e) => setSplitId(e.target.value)}
              >
                {SPLITS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {pick(s.ar, s.en)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">{t.progress.clientKcalPh}</label>
              <input
                className="input"
                type="number"
                value={kcal}
                onChange={(e) => setKcal(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-3" style={{ marginBottom: 8 }}>
            <div>
              <label className="field-label">{t.trainer.proteinLbl}</label>
              <input
                className="input"
                type="number"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">{t.trainer.carbsLbl}</label>
              <input
                className="input"
                type="number"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">{t.trainer.fatLbl}</label>
              <input
                className="input"
                type="number"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
              />
            </div>
          </div>

          <div className="chip-row" style={{ marginBottom: 8 }}>
            <button type="button" className="chip" onClick={() => applyNutritionPreset('cut_fast')}>
              <Flame size={13} color="var(--amber)" />
              <span>{t.trainer.presetCutFast}</span>
            </button>
            <button type="button" className="chip" onClick={() => applyNutritionPreset('cut_lean')}>
              <Scissors size={13} color="var(--cyan)" />
              <span>{t.trainer.presetCutLean}</span>
            </button>
            <button type="button" className="chip" onClick={() => applyNutritionPreset('maint')}>
              <Scale size={13} color="var(--muted)" />
              <span>{t.trainer.presetMaint}</span>
            </button>
            <button type="button" className="chip" onClick={() => applyNutritionPreset('bulk_clean')}>
              <Dumbbell size={13} color="var(--emerald)" />
              <span>{t.trainer.presetBulkClean}</span>
            </button>
            <button type="button" className="chip" onClick={autoBalanceMacros}>
              <Zap size={13} color="var(--primary-bright)" />
              <span>{t.trainer.autoMacrosBtn}</span>
            </button>
          </div>

          <label className="field-label">{t.progress.clientNotesPh}</label>
          <textarea
            className="input"
            rows={3}
            placeholder={t.trainer.nutritionNotesHint}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ marginBottom: 10 }}
          />

          <button type="button" className="btn btn-emerald" style={{ width: '100%' }} onClick={handleAssignProgram}>
            <Send size={15} />
            <span>{t.trainer.sendProgramBtn}</span>
          </button>

          <div className="stat-box" style={{ marginTop: 12 }}>
            <label className="field-label">{t.exerciseLib.assignExerciseLbl}</label>
            {coachLibraryExercises.length === 0 ? (
              <div className="muted">{t.exerciseLib.noCoachExYet}</div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <select
                  className="input"
                  value={selectedExId || coachLibraryExercises[0]?.id || ''}
                  onChange={(e) => setSelectedExId(e.target.value)}
                >
                  {coachLibraryExercises.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {pick(ex.name_ar, ex.name_en)} ({t.exerciseLib.muscleNames[ex.muscle_group]})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    const targetId = selectedExId || coachLibraryExercises[0]?.id;
                    if (!targetId) return;
                    assignCoachExerciseToClient(targetId, client.id);
                    showToast(t.exerciseLib.assignedExToast);
                  }}
                >
                  {t.exerciseLib.assignExBtn}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'metrics' && (
        <div>
          <div className="grid-3" style={{ marginBottom: 10 }}>
            <div className="stat-box">
              <div className="stat-label">{t.trainer.startWeightLbl}</div>
              <div className="stat-val" style={{ fontSize: 17 }}>{client.startWeightKg} kg</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">{t.trainer.currentWeightLbl}</div>
              <div className="stat-val" style={{ fontSize: 17 }}>{client.currentWeightKg} kg</div>
            </div>
            <div className="stat-box">
              <div className="stat-label">{t.trainer.weightChangeLbl}</div>
              <div
                className="stat-val"
                style={{ fontSize: 17, color: weightDelta <= 0 ? 'var(--emerald)' : 'var(--cyan)' }}
              >
                {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>{renderWeightChart()}</div>

          <div className="grid-2" style={{ marginBottom: 8 }}>
            <input
              className="input"
              type="number"
              step="0.1"
              placeholder={t.progress.weightPh}
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
            />
            <input
              className="input"
              type="number"
              step="0.5"
              placeholder={t.progress.waistPh}
              value={newWaist}
              onChange={(e) => setNewWaist(e.target.value)}
            />
          </div>
          <div className="grid-2" style={{ marginBottom: 8 }}>
            <input
              className="input"
              type="number"
              step="0.5"
              placeholder={t.progress.chestPh}
              value={newChest}
              onChange={(e) => setNewChest(e.target.value)}
            />
            <input
              className="input"
              type="number"
              step="0.5"
              placeholder={t.progress.armPh}
              value={newArm}
              onChange={(e) => setNewArm(e.target.value)}
            />
          </div>

          <button type="button" className="btn" style={{ width: '100%' }} onClick={handleLogCheckIn}>
            {t.trainer.logCheckInBtn}
          </button>
        </div>
      )}

      {tab === 'messages' && (
        <div>
          <div className="chat-box">
            {clientMsgs.length === 0 ? (
              <div className="muted">{t.trainer.msgPh}</div>
            ) : (
              clientMsgs.map((m) => (
                <div key={m.id} className={`msg ${m.senderRole === 'coach' ? 'user' : 'bot'}`}>
                  <div style={{ fontSize: 10, opacity: 0.75, marginBottom: 2 }}>
                    {m.senderName} • {m.dateISO}
                  </div>
                  {m.text}
                </div>
              ))
            )}
          </div>

          <div className="chip-row" style={{ marginBottom: 8 }}>
            {t.trainer.quickMsgs.map((qm) => (
              <button
                key={qm}
                type="button"
                className="chip"
                onClick={() => handleSendMsg(qm)}
              >
                {qm}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              placeholder={t.trainer.msgPh}
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendMsg();
              }}
            />
            <button type="button" className="btn" onClick={() => handleSendMsg()}>
              <Send size={15} />
              <span>{t.trainer.sendMsgBtn}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
