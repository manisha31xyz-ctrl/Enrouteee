import { useCallback, useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { Pagination } from '../../components/common/Pagination';
import { formatCurrency, formatDate, extractApiError } from '../../utils/formatters';

const PAGE_SIZE = 20;

const num = (value) => (value === null || value === undefined ? '—' : value);

function PricingItem({ label, value }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</p>
      <p className="font-editorial text-xl font-medium text-primary mt-1">{value}</p>
    </div>
  );
}

export default function AdminAuditPage() {
  const [pricing, setPricing] = useState(null);
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pricingData, logsData] = await Promise.all([
        adminService.getPricingConfig(),
        adminService.getAuditLogs({ page, size: PAGE_SIZE }),
      ]);
      setPricing(pricingData);
      setLogs(logsData?.content || []);
      setTotalPages(logsData?.totalPages || 1);
      setTotalElements(logsData?.totalElements || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Audit log"
        eyebrow="Admin"
        icon="receipt_long"
        description="Read-only pricing configuration and the administrative audit trail."
      />

      {loading && <SkeletonList count={3} lines={2} />}
      {!loading && error && <ErrorState title="Couldn't load the audit log" message={error} onRetry={load} />}

      {!loading && !error && (
        <div className="space-y-8">
          {/* Pricing configuration (read-only) */}
          <section>
            <h2 className="font-editorial text-xl font-medium text-primary mb-4">Pricing configuration</h2>
            <Card className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <PricingItem label="Per mile" value={formatCurrency(pricing?.perMile)} />
              <PricingItem label="Per minute" value={formatCurrency(pricing?.perMinute)} />
              <PricingItem label="Fuel per mile" value={formatCurrency(pricing?.fuelPerMile)} />
              <PricingItem label="Minimum price" value={formatCurrency(pricing?.minPrice)} />
              <PricingItem label="Maximum price" value={formatCurrency(pricing?.maxPrice)} />
              <PricingItem label="Min multiplier" value={num(pricing?.minMultiplier)} />
              <PricingItem label="Max multiplier" value={num(pricing?.maxMultiplier)} />
            </Card>
          </section>

          {/* Audit trail */}
          <section>
            <h2 className="font-editorial text-xl font-medium text-primary mb-4">
              Audit trail
              <span className="ml-2 text-sm font-normal text-on-surface-variant">{totalElements} entries</span>
            </h2>

            {logs.length === 0 ? (
              <EmptyState icon="receipt_long" title="No audit entries" description="Administrative actions will be recorded here." />
            ) : (
              <Card padding="p-0" className="overflow-hidden">
                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-surface-container-low text-on-surface-variant">
                      <tr>
                        <th className="text-left font-semibold px-4 py-3">Time</th>
                        <th className="text-left font-semibold px-4 py-3">Actor</th>
                        <th className="text-left font-semibold px-4 py-3">Action</th>
                        <th className="text-left font-semibold px-4 py-3">Target</th>
                        <th className="text-left font-semibold px-4 py-3">Detail</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border">
                      {logs.map((log) => (
                        <tr key={log.id} className="hover:bg-surface-container-low/60 align-top">
                          <td className="px-4 py-3 text-on-surface-variant whitespace-nowrap">{formatDate(log.createdAt)}</td>
                          <td className="px-4 py-3 font-mono text-xs text-on-surface">{log.actorId || '—'}</td>
                          <td className="px-4 py-3 text-on-surface">{log.action || '—'}</td>
                          <td className="px-4 py-3 text-on-surface-variant">
                            {log.targetType || '—'}
                            {log.targetId ? <span className="font-mono"> #{log.targetId}</span> : null}
                          </td>
                          <td className="px-4 py-3 text-on-surface-variant max-w-md">{log.detail || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile cards */}
                <div className="md:hidden divide-y divide-brand-border">
                  {logs.map((log) => (
                    <div key={log.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-semibold text-on-surface">{log.action || '—'}</span>
                        <span className="text-xs text-on-surface-variant whitespace-nowrap">{formatDate(log.createdAt)}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                        <span>Actor: <span className="font-mono text-on-surface">{log.actorId || '—'}</span></span>
                        <span>Target: <span className="text-on-surface">{log.targetType || '—'}{log.targetId ? ` #${log.targetId}` : ''}</span></span>
                      </div>
                      {log.detail && <p className="text-xs text-on-surface-variant">{log.detail}</p>}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />
          </section>
        </div>
      )}
    </div>
  );
}
