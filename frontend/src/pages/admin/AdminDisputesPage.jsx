import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import { Textarea } from '../../components/common/Textarea';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { Pagination } from '../../components/common/Pagination';
import { statusMeta, humanize } from '../../utils/enums';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';

const PAGE_SIZE = 20;

const COMPENSATION_STATUSES = ['RECORDED_NOT_TRANSFERRED', 'WAIVED', 'REVIEW'];
const COMPENSATION_OPTIONS = COMPENSATION_STATUSES.map((value) => ({
  value,
  label: humanize(value),
}));

function CompensationBadge({ value }) {
  if (!value) return <span className="text-on-surface-variant">—</span>;
  const meta = statusMeta('compensationStatus', value);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState([]);
  const [compensations, setCompensations] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingStatusId, setSavingStatusId] = useState(null);

  const [resolveTarget, setResolveTarget] = useState(null);
  const [upheld, setUpheld] = useState(true);
  const [note, setNote] = useState('');
  const [resolving, setResolving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [disputeData, compensationData] = await Promise.all([
        adminService.getDisputes(),
        adminService.getCompensations({ page, size: PAGE_SIZE }),
      ]);
      setDisputes(Array.isArray(disputeData) ? disputeData : []);
      setCompensations(compensationData?.content || []);
      setTotalPages(compensationData?.totalPages || 1);
      setTotalElements(compensationData?.totalElements || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const openResolve = (dispute) => {
    setResolveTarget(dispute);
    setUpheld(true);
    setNote('');
  };

  const handleResolve = async () => {
    if (!resolveTarget) return;
    setResolving(true);
    try {
      await adminService.resolveDispute(resolveTarget.id, { upheld, note: note.trim() || undefined });
      toast.success(upheld ? 'Dispute upheld.' : 'Dispute denied.');
      setResolveTarget(null);
      setNote('');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setResolving(false);
    }
  };

  const handleCompensationStatus = async (compensation, nextStatus) => {
    if (nextStatus === compensation.status) return;
    setSavingStatusId(compensation.id);
    try {
      await adminService.updateCompensationStatus(compensation.id, nextStatus);
      toast.success('Compensation status updated.');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSavingStatusId(null);
    }
  };

  return (
    <div className="space-y-10">
      <div>
        <PageHeader
          title="Disputes & compensation"
          eyebrow="Admin"
          icon="gavel"
          description="Resolve disputed cancellations and manage recorded compensation rows."
        />

        {loading && <SkeletonList count={3} lines={2} />}
        {!loading && error && <ErrorState title="Couldn't load disputes" message={error} onRetry={load} />}

        {!loading && !error && (
          <>
            {/* Disputed cancellations */}
            <section className="mb-8">
              <h2 className="font-editorial text-xl font-medium text-primary mb-4">Disputed cancellations</h2>
              {disputes.length === 0 ? (
                <EmptyState icon="gavel" title="No open disputes" description="There are no disputed cancellations to review." />
              ) : (
                <div className="space-y-4">
                  {disputes.map((dispute) => (
                    <Card key={dispute.id} className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-on-surface">Cancellation #{dispute.id}</p>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            Ride <span className="font-mono">#{dispute.rideId ?? '—'}</span>
                            {' · '}Booking <span className="font-mono">#{dispute.bookingId ?? '—'}</span>
                            {' · '}Actor <span className="font-mono">{dispute.actorId || '—'}</span>
                            {dispute.actorRole ? ` (${humanize(dispute.actorRole)})` : ''}
                          </p>
                        </div>
                        <Badge variant={dispute.disputed ? 'warning' : 'neutral'}>
                          {dispute.disputed ? 'Disputed' : 'Not disputed'}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                        <span>Minutes before: <span className="text-on-surface">{dispute.minutesBefore ?? '—'}</span></span>
                        <span>Policy: <span className="text-on-surface">{dispute.policyCode || '—'}</span></span>
                        <span>Created: <span className="text-on-surface">{formatDate(dispute.createdAt)}</span></span>
                      </div>
                      {dispute.reason && (
                        <p className="text-sm text-on-surface"><span className="text-on-surface-variant">Reason: </span>{dispute.reason}</p>
                      )}
                      {dispute.explanation && (
                        <p className="text-xs text-on-surface-variant leading-relaxed">{dispute.explanation}</p>
                      )}
                      <div className="flex justify-end">
                        <Button variant="secondary" size="sm" onClick={() => openResolve(dispute)}>Resolve</Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>

            {/* Compensations */}
            <section>
              <h2 className="font-editorial text-xl font-medium text-primary mb-4">Compensation records</h2>
              {compensations.length === 0 ? (
                <EmptyState icon="receipt_long" title="No compensation records" description="Compensation rows recorded by the backend will appear here." />
              ) : (
                <Card padding="p-0" className="overflow-hidden">
                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-surface-container-low text-on-surface-variant">
                        <tr>
                          <th className="text-left font-semibold px-4 py-3">Record</th>
                          <th className="text-left font-semibold px-4 py-3">Cancellation</th>
                          <th className="text-left font-semibold px-4 py-3">Beneficiary</th>
                          <th className="text-left font-semibold px-4 py-3">Amount</th>
                          <th className="text-left font-semibold px-4 py-3">Status</th>
                          <th className="text-left font-semibold px-4 py-3">Created</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border">
                        {compensations.map((compensation) => (
                          <tr key={compensation.id} className="hover:bg-surface-container-low/60">
                            <td className="px-4 py-3 text-on-surface">
                              #{compensation.id}
                              {compensation.explanation && (
                                <p className="text-xs text-on-surface-variant">{compensation.explanation}</p>
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-on-surface">{compensation.cancellationId || '—'}</td>
                            <td className="px-4 py-3 font-mono text-xs text-on-surface">{compensation.beneficiaryId || '—'}</td>
                            <td className="px-4 py-3 text-on-surface">
                              {formatCurrency(compensation.amount, compensation.currency || 'USD')}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <CompensationBadge value={compensation.status} />
                                <Select
                                  value={compensation.status || ''}
                                  onChange={(e) => handleCompensationStatus(compensation, e.target.value)}
                                  options={COMPENSATION_OPTIONS}
                                  className="py-1.5 text-xs"
                                  disabled={savingStatusId === compensation.id}
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3 text-on-surface-variant">{formatDate(compensation.createdAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <div className="md:hidden divide-y divide-brand-border">
                    {compensations.map((compensation) => (
                      <div key={compensation.id} className="p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-semibold text-on-surface">
                            {formatCurrency(compensation.amount, compensation.currency || 'USD')}
                          </span>
                          <CompensationBadge value={compensation.status} />
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                          <span>Cancellation: <span className="font-mono text-on-surface">{compensation.cancellationId || '—'}</span></span>
                          <span>Beneficiary: <span className="font-mono text-on-surface">{compensation.beneficiaryId || '—'}</span></span>
                          <span>Created: <span className="text-on-surface">{formatDate(compensation.createdAt)}</span></span>
                        </div>
                        {compensation.explanation && (
                          <p className="text-xs text-on-surface-variant">{compensation.explanation}</p>
                        )}
                        <Select
                          label="Status"
                          value={compensation.status || ''}
                          onChange={(e) => handleCompensationStatus(compensation, e.target.value)}
                          options={COMPENSATION_OPTIONS}
                          disabled={savingStatusId === compensation.id}
                        />
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
            </section>
          </>
        )}
      </div>

      <Modal
        isOpen={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        title="Resolve dispute"
        subtitle={resolveTarget ? `Cancellation #${resolveTarget.id}` : ''}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <Select
            label="Outcome"
            value={upheld ? 'UPHELD' : 'DENIED'}
            onChange={(e) => setUpheld(e.target.value === 'UPHELD')}
            options={[
              { value: 'UPHELD', label: 'Uphold the cancellation policy' },
              { value: 'DENIED', label: 'Deny — rule in favour of the actor' },
            ]}
          />
          <Textarea
            label="Note (optional)"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Resolution rationale for the audit trail"
          />
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button variant="secondary" onClick={() => setResolveTarget(null)} disabled={resolving}>Cancel</Button>
            <Button variant="primary" onClick={handleResolve} loading={resolving}>Resolve</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
