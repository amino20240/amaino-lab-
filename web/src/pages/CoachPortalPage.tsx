import { useState } from 'react';
import {
  AlertCircle,
  Dumbbell,
  GraduationCap,
  Plus,
  Users,
  Utensils,
} from 'lucide-react';
import { StatCard } from '@/components/common/StatCard';
import { AddClientModal } from '@/components/trainer/AddClientModal';
import { ClientDetailPanel } from '@/components/trainer/ClientDetailPanel';
import {
  ClientListPanel,
  type ClientFilter,
  type ClientSort,
} from '@/components/trainer/ClientListPanel';
import { CoachCustomExerciseModal } from '@/components/trainer/CoachCustomExerciseModal';
import { useI18n } from '@/hooks/useI18n';
import { useAppStore } from '@/stores/useAppStore';

export function CoachPortalPage() {
  const { t } = useI18n();
  const clients = useAppStore((s) => s.clients);
  const coachMessages = useAppStore((s) => s.coachMessages);
  const bulkUpdateClients = useAppStore((s) => s.bulkUpdateClients);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedClientId, setSelectedClientId] = useState<string | null>(clients[0]?.id ?? null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ClientFilter>('all');
  const [sort, setSort] = useState<ClientSort>('compliance');
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);

  const activeClient =
    clients.find((c) => c.id === selectedClientId) ?? clients[0] ?? null;

  const total = clients.length;
  const workoutPct = total
    ? Math.round((clients.filter((c) => c.workoutDoneToday).length / total) * 100)
    : 0;
  const mealPct = total
    ? Math.round((clients.filter((c) => c.mealsLoggedToday).length / total) * 100)
    : 0;
  const attentionCount = clients.filter(
    (c) => c.status === 'needs_attention' || c.status === 'at_risk'
  ).length;

  const toggleBulkId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkAssignSplit = (splitId: string) => {
    bulkUpdateClients(selectedIds, { splitId });
    setSelectedIds([]);
    showToast(t.trainer.bulkSuccess);
  };

  const handleBulkSendNote = () => {
    const msg = window.prompt(t.trainer.bulkNotePrompt);
    if (!msg?.trim()) return;
    bulkUpdateClients(selectedIds, { broadcastMessage: msg.trim() });
    setSelectedIds([]);
    showToast(t.trainer.bulkSuccess);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="bento-tile">
        <div className="card-title">
          <span className="card-title-inline">
            <GraduationCap size={18} className="card-title-icon" />
            <span>{t.progress.portalTitle}</span>
          </span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={() => setStudioOpen(true)}>
              <Plus size={14} />
              <span>{t.exerciseLib.createCustomBtn}</span>
            </button>
            <span className="badge ok tabular-nums">{total}</span>
          </div>
        </div>
        <p className="muted" style={{ marginTop: 0, marginBottom: 14 }}>
          {t.progress.portalSubtitle}
        </p>

        <div className="bento-stats-4">
          <div className="stat-box">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Users size={13} color="var(--primary-bright)" />
              <span>{t.trainer.totalClients}</span>
            </div>
            <div className="stat-val">{total}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <AlertCircle size={13} color="var(--amber)" />
              <span>{t.trainer.attentionCount}</span>
            </div>
            <div className="stat-val">{attentionCount}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Dumbbell size={13} color="var(--emerald)" />
              <span>{t.trainer.workoutCompliance}</span>
            </div>
            <div className="stat-val">{workoutPct}%</div>
          </div>
          <div className="stat-box">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Utensils size={13} color="var(--cyan)" />
              <span>{t.trainer.mealCompliance}</span>
            </div>
            <div className="stat-val">{mealPct}%</div>
          </div>
        </div>
      </section>

      <div className="trainer-layout">
        <ClientListPanel
          clients={clients}
          messages={coachMessages}
          selectedClientId={activeClient?.id ?? null}
          selectedIds={selectedIds}
          search={search}
          filter={filter}
          sort={sort}
          page={page}
          pageSize={6}
          onSearchChange={setSearch}
          onFilterChange={setFilter}
          onSortChange={setSort}
          onPageChange={setPage}
          onSelectClient={(id) => setSelectedClientId(id)}
          onToggleBulkId={toggleBulkId}
          onBulkAssignSplit={handleBulkAssignSplit}
          onBulkSendNote={handleBulkSendNote}
          onOpenAddModal={() => setAddOpen(true)}
        />

        <ClientDetailPanel client={activeClient} messages={coachMessages} />
      </div>

      <AddClientModal open={addOpen} onClose={() => setAddOpen(false)} />
      <CoachCustomExerciseModal
        open={studioOpen}
        editingExercise={null}
        onClose={() => setStudioOpen(false)}
      />
    </div>
  );
}
