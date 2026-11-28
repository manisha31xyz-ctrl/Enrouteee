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
import { statusMeta } from '../../utils/enums';
import { formatDate, extractApiError } from '../../utils/formatters';

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

function StatusBadge({ value }) {
  if (!value) return <span className="text-on-surface-variant">—</span>;
  const meta = statusMeta('verificationStatus', value);
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}

const MODE_COPY = {
  approve: { title: 'Approve driver', label: 'Approve', variant: 'primary', noteLabel: 'Note (optional)' },
  reject: { title: 'Reject driver', label: 'Reject', variant: 'danger', noteLabel: 'Reason (optional)' },
  suspend: { title: 'Suspend driver', label: 'Suspend', variant: 'danger', noteLabel: 'Reason (required)' },
};

export default function AdminVerificationsPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [decision, setDecision] = useState(null); // { mode, driver }
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getVerifications({
        status: status === 'ALL' ? undefined : status,
        page,
        size: PAGE_SIZE,
      });
      setItems(data?.content || []);
      setTotalPages(data?.totalPages || 1);
      setTotalElements(data?.totalElements || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(0);
  };

  const openDecision = (mode, driver) => {
    setDecision({ mode, driver });
    setNote('');
  };

  const handleConfirm = async () => {
    if (!decision) return;
    const { mode, driver } = decision;
    if (mode === 'suspend' && !note.trim()) {
      toast.error('A suspension reason is required.');
      return;
    }
    setSaving(true);
    try {
      if (mode === 'suspend') {
        await adminService.suspendDriver(driver.userId, note.trim());
      } else {
        await adminService.decideVerification(driver.userId, {
          approve: mode === 'approve',
          note: note.trim() || undefined,
        });
      }
      toast.success(mode === 'approve' ? 'Driver approved.' : mode === 'reject' ? 'Driver rejected.' : 'Driver suspended.');
      setDecision(null);
      setNote('');
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const copy = decision ? MODE_COPY[decision.mode] : MODE_COPY.approve;

  return (
    <div>
      <PageHeader
        title="Verifications"
        eyebrow="Admin"
        icon="verified_user"
        description="Review driver documents and manage verification status."
        actions={<span className="text-sm text-on-surface-variant">{totalElements} profiles</span>}
      />

      <Card className="mb-6">
        <Select
          label="Status"
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          options={STATUS_FILTERS}
          wrapperClassName="sm:w-64"
        />
      </Card>

      {loading && <SkeletonList count={4} lines={2} />}
      {!loading && error && <ErrorState title="Couldn't load verifications" message={error} onRetry={load} />}

      {!loading && !error && items.length === 0 && (
        <EmptyState
          icon="verified_user"
          title="No profiles found"
          description="No driver verification profiles match this filter."
        />
      )}

      {!loading && !error && items.length > 0 && (
        <Card padding="p-0" className="overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-container-low text-on-surface-variant">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Driver</th>
                  <th className="text-left font-semibold px-4 py-3">License</th>
                  <th className="text-left font-semibold px-4 py-3">Expiry</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                  <th className="text-left font-semibold px-4 py-3">Trusted</th>
                  <th className="text-right font-semibold px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {items.map((driver) => (
                  <tr key={driver.userId} className="hover:bg-surface-container-low/60">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs text-on-surface">{driver.userId}</p>
                      {driver.rejectionReason && (
                        <p className="text-xs text-error mt-0.5">{driver.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-on-surface">{driver.licenseNumber || '—'}</td>
                    <td className="px-4 py-3 text-on-surface-variant">{formatDate(driver.licenseExpiry)}</td>
                    <td className="px-4 py-3"><StatusBadge value={driver.verificationStatus} /></td>
                    <td className="px-4 py-3">
                      <Badge variant={driver.trusted ? 'success' : 'neutral'}>
                        {driver.trusted ? 'Trusted' : 'Standard'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button variant="primary" size="sm" onClick={() => openDecision('approve', driver)}>Approve</Button>
                        <Button variant="secondary" size="sm" onClick={() => openDecision('reject', driver)}>Reject</Button>
                        <Button variant="danger" size="sm" onClick={() => openDecision('suspend', driver)}>Suspend</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-brand-border">
            {items.map((driver) => (
              <div key={driver.userId} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-mono text-xs text-on-surface break-all">{driver.userId}</p>
                  <StatusBadge value={driver.verificationStatus} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                  <span>License: <span className="text-on-surface">{driver.licenseNumber || '—'}</span></span>
                  <span>Expiry: <span className="text-on-surface">{formatDate(driver.licenseExpiry)}</span></span>
                  <span>Trusted: <span className="text-on-surface">{driver.trusted ? 'Yes' : 'No'}</span></span>
                </div>
                {driver.rejectionReason && (
                  <p className="text-xs text-error">{driver.rejectionReason}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button variant="primary" size="sm" onClick={() => openDecision('approve', driver)}>Approve</Button>
                  <Button variant="secondary" size="sm" onClick={() => openDecision('reject', driver)}>Reject</Button>
                  <Button variant="danger" size="sm" onClick={() => openDecision('suspend', driver)}>Suspend</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />

      <Modal
        isOpen={Boolean(decision)}
        onClose={() => setDecision(null)}
        title={copy.title}
        subtitle={decision?.driver?.userId}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <Textarea
            label={copy.noteLabel}
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={decision?.mode === 'suspend' ? 'Explain why this driver is being suspended' : 'Optional note for the audit trail'}
          />
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button variant="secondary" onClick={() => setDecision(null)} disabled={saving}>Cancel</Button>
            <Button variant={copy.variant} onClick={handleConfirm} loading={saving}>{copy.label}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
