import {
  Check,
  CheckSquare,
  Clock,
  Dumbbell,
  MessageSquare,
  Square,
  UserPlus,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { SPLITS } from '@/data/splits';
import { useI18n } from '@/hooks/useI18n';
import type { CoachClient, CoachMessage } from '@/types';

export type ClientFilter =
  | 'all'
  | 'active'
  | 'needs_attention'
  | 'at_risk'
  | 'missed_workout'
  | 'missed_food';

export type ClientSort = 'compliance' | 'name' | 'streak';

interface ClientListPanelProps {
  clients: CoachClient[];
  messages: CoachMessage[];
  selectedClientId: string | null;
  selectedIds: string[];
  search: string;
  filter: ClientFilter;
  sort: ClientSort;
  page: number;
  pageSize: number;
  onSearchChange: (v: string) => void;
  onFilterChange: (f: ClientFilter) => void;
  onSortChange: (s: ClientSort) => void;
  onPageChange: (p: number) => void;
  onSelectClient: (id: string) => void;
  onToggleBulkId: (id: string) => void;
  onBulkAssignSplit: (splitId: string) => void;
  onBulkSendNote: () => void;
  onOpenAddModal: () => void;
}

export function ClientListPanel({
  clients,
  messages,
  selectedClientId,
  selectedIds,
  search,
  filter,
  sort,
  page,
  pageSize,
  onSearchChange,
  onFilterChange,
  onSortChange,
  onPageChange,
  onSelectClient,
  onToggleBulkId,
  onBulkAssignSplit,
  onBulkSendNote,
  onOpenAddModal,
}: ClientListPanelProps) {
  const { t, pick } = useI18n();

  const statusBadge = (c: CoachClient) => {
    if (c.status === 'active') return <span className="badge ok">{t.trainer.filterActive}</span>;
    if (c.status === 'needs_attention') return <span className="badge warn">{t.trainer.filterAttention}</span>;
    if (c.status === 'at_risk') {
      return (
        <span className="badge err">
          <X size={11} aria-hidden="true" />
          <span>{t.trainer.filterAtRisk}</span>
        </span>
      );
    }
    return <span className="badge">{t.trainer.statusPaused}</span>;
  };

  const unreadFor = (clientId: string) =>
    messages.filter((m) => m.clientId === clientId && m.senderRole === 'trainee' && !m.read).length;

  const filtered = clients
    .filter((c) => {
      if (filter === 'active' && c.status !== 'active') return false;
      if (filter === 'needs_attention' && c.status !== 'needs_attention') return false;
      if (filter === 'at_risk' && c.status !== 'at_risk') return false;
      if (filter === 'missed_workout' && c.workoutDoneToday) return false;
      if (filter === 'missed_food' && c.mealsLoggedToday) return false;

      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        c.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'streak') return b.streakDays - a.streakDays;
      const scoreA = (a.workoutDoneToday ? 1 : 0) + (a.mealsLoggedToday ? 1 : 0);
      const scoreB = (b.workoutDoneToday ? 1 : 0) + (b.mealsLoggedToday ? 1 : 0);
      return scoreA - scoreB;
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="bento-tile" style={{ justifyContent: 'flex-start' }}>
      <div className="card-title">
        <span className="card-title-inline">
          <Users size={16} className="card-title-icon" />
          <span className="tabular-nums">
            {t.trainer.totalClients} ({filtered.length})
          </span>
        </span>
        <button type="button" className="btn btn-sm" onClick={onOpenAddModal}>
          <UserPlus size={14} />
          <span>{t.trainer.addNewClientBtn}</span>
        </button>
      </div>

      <input
        className="input"
        placeholder={t.progress.searchClientPh}
        value={search}
        onChange={(e) => {
          onSearchChange(e.target.value);
          onPageChange(1);
        }}
        style={{ marginBottom: 8 }}
      />

      <select
        className="input"
        value={sort}
        onChange={(e) => onSortChange(e.target.value as ClientSort)}
        style={{ marginBottom: 8 }}
      >
        <option value="compliance">{t.trainer.sortCompliance}</option>
        <option value="name">{t.trainer.sortName}</option>
        <option value="streak">{t.trainer.sortStreak}</option>
      </select>

      <div className="chip-row" style={{ marginBottom: 10 }}>
        {(
          [
            ['all', t.trainer.filterAll],
            ['active', t.trainer.filterActive],
            ['needs_attention', t.trainer.filterAttention],
            ['at_risk', t.trainer.filterAtRisk],
            ['missed_workout', t.trainer.filterMissedWorkout],
            ['missed_food', t.trainer.filterMissedFood],
          ] as [ClientFilter, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`chip ${filter === key ? 'active' : ''}`}
            onClick={() => {
              onFilterChange(key);
              onPageChange(1);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {selectedIds.length > 0 && (
        <div className="stat-box" style={{ marginBottom: 10, borderColor: 'var(--primary)' }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
            {t.trainer.bulkSelected} {selectedIds.length}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <select
              className="input"
              defaultValue=""
              style={{ flex: 1, minWidth: 130 }}
              onChange={(e) => {
                if (e.target.value) {
                  onBulkAssignSplit(e.target.value);
                  e.target.value = '';
                }
              }}
            >
              <option value="">{t.trainer.bulkAssignSplit}</option>
              {SPLITS.map((s) => (
                <option key={s.id} value={s.id}>
                  {pick(s.ar, s.en)}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-sm" onClick={onBulkSendNote}>
              {t.trainer.bulkSendNote}
            </button>
          </div>
        </div>
      )}

      {pageItems.length === 0 ? (
        <div className="muted">{t.progress.noClients}</div>
      ) : (
        pageItems.map((c) => {
          const isSelected = c.id === selectedClientId;
          const isBulkChecked = selectedIds.includes(c.id);
          const unread = unreadFor(c.id);

          return (
            <div
              key={c.id}
              className={`client-row ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelectClient(c.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBulkId(c.id);
                    }}
                    aria-label="Select client"
                  >
                    {isBulkChecked ? (
                      <CheckSquare size={16} color="var(--primary-bright)" />
                    ) : (
                      <Square size={16} color="var(--muted)" />
                    )}
                  </button>
                  <strong style={{ fontSize: 13 }}>{c.name}</strong>
                </div>
                <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                  {unread > 0 && (
                    <span className="badge info tabular-nums">
                      <MessageSquare size={10} /> {unread}
                    </span>
                  )}
                  {statusBadge(c)}
                </div>
              </div>

              <div className="muted tabular-nums" style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>
                  {c.targetKcal} kcal • {c.currentWeightKg} kg
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Dumbbell size={12} color={c.workoutDoneToday ? 'var(--emerald)' : 'var(--muted)'} />
                    {c.workoutDoneToday ? <Check size={12} color="var(--emerald)" /> : <Clock size={12} color="var(--muted)" />}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Utensils size={12} color={c.mealsLoggedToday ? 'var(--emerald)' : 'var(--muted)'} />
                    {c.mealsLoggedToday ? <Check size={12} color="var(--emerald)" /> : <Clock size={12} color="var(--muted)" />}
                  </span>
                </span>
              </div>
            </div>
          );
        })
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            {t.trainer.prevPage}
          </button>
          <span className="muted tabular-nums">
            {t.trainer.pageLbl} <bdi dir="ltr">{safePage} / {totalPages}</bdi>
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            {t.trainer.nextPage}
          </button>
        </div>
      )}
    </div>
  );
}
