import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Checkbox } from '../../components/common/Checkbox';
import { Modal } from '../../components/common/Modal';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { Pagination } from '../../components/common/Pagination';
import { roleLabel } from '../../utils/enums';
import { formatDate, extractApiError } from '../../utils/formatters';

const PAGE_SIZE = 20;

const ROLE_FILTERS = [
  { value: 'ALL', label: 'All roles' },
  { value: 'PASSENGER', label: 'Passenger' },
  { value: 'DRIVER', label: 'Driver' },
  { value: 'BOTH', label: 'Driver & passenger' },
  { value: 'ADMIN', label: 'Admin' },
];

const EDIT_ROLE_OPTIONS = ROLE_FILTERS.filter((r) => r.value !== 'ALL').map((r) => ({
  value: r.value,
  label: r.label,
}));

function ActiveBadge({ active }) {
  return <Badge variant={active ? 'success' : 'error'}>{active ? 'Active' : 'Inactive'}</Badge>;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [role, setRole] = useState('ALL');
  const [queryInput, setQueryInput] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editing, setEditing] = useState(null);
  const [editRole, setEditRole] = useState('PASSENGER');
  const [editActive, setEditActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getUsers({
        role: role === 'ALL' ? undefined : role,
        q: q || undefined,
        page,
        size: PAGE_SIZE,
      });
      setUsers(data?.content || []);
      setTotalPages(data?.totalPages || 1);
      setTotalElements(data?.totalElements || 0);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [role, q, page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRoleChange = (value) => {
    setRole(value);
    setPage(0);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(0);
    setQ(queryInput.trim());
  };

  const openEdit = (user) => {
    setEditing(user);
    setEditRole(user.role || 'PASSENGER');
    setEditActive(Boolean(user.active));
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await adminService.updateUser(editing.id, { role: editRole, active: editActive });
      toast.success('User updated.');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Users"
        eyebrow="Admin"
        icon="group"
        description="Search, inspect and adjust account roles and active status."
        actions={<span className="text-sm text-on-surface-variant">{totalElements} accounts</span>}
      />

      <Card className="mb-6">
        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Input
            label="Search"
            placeholder="Name, email or phone"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            icon={<span className="material-symbols-outlined text-[20px]">search</span>}
            wrapperClassName="flex-1"
          />
          <Select
            label="Role"
            value={role}
            onChange={(e) => handleRoleChange(e.target.value)}
            options={ROLE_FILTERS}
            wrapperClassName="sm:w-56"
          />
          <Button type="submit" variant="primary">Search</Button>
        </form>
      </Card>

      {loading && <SkeletonList count={4} lines={2} />}
      {!loading && error && <ErrorState title="Couldn't load users" message={error} onRetry={load} />}

      {!loading && !error && users.length === 0 && (
        <EmptyState
          icon="group"
          title="No users found"
          description="Try a different search term or role filter."
        />
      )}

      {!loading && !error && users.length > 0 && (
        <Card padding="p-0" className="overflow-hidden">
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-container-low text-on-surface-variant">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Account</th>
                  <th className="text-left font-semibold px-4 py-3">Role</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                  <th className="text-left font-semibold px-4 py-3">Rating</th>
                  <th className="text-left font-semibold px-4 py-3">Rides</th>
                  <th className="text-left font-semibold px-4 py-3">Joined</th>
                  <th className="text-right font-semibold px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-surface-container-low/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={user.fullName} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-on-surface truncate">{user.fullName || '—'}</p>
                          <p className="text-xs text-on-surface-variant truncate">{user.email || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-on-surface">{roleLabel(user.role)}</td>
                    <td className="px-4 py-3"><ActiveBadge active={user.active} /></td>
                    <td className="px-4 py-3 text-on-surface">{user.rating ? Number(user.rating).toFixed(1) : '—'}</td>
                    <td className="px-4 py-3 text-on-surface">{user.totalRides ?? '—'}</td>
                    <td className="px-4 py-3 text-on-surface-variant">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="secondary" size="sm" onClick={() => openEdit(user)}>Edit</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-brand-border">
            {users.map((user) => (
              <div key={user.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={user.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="font-semibold text-on-surface truncate">{user.fullName || '—'}</p>
                      <p className="text-xs text-on-surface-variant truncate">{user.email || '—'}</p>
                    </div>
                  </div>
                  <ActiveBadge active={user.active} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                  <span>Role: <span className="text-on-surface">{roleLabel(user.role)}</span></span>
                  <span>Rating: <span className="text-on-surface">{user.rating ? Number(user.rating).toFixed(1) : '—'}</span></span>
                  <span>Rides: <span className="text-on-surface">{user.totalRides ?? '—'}</span></span>
                  <span>Joined: <span className="text-on-surface">{formatDate(user.createdAt)}</span></span>
                </div>
                <Button variant="secondary" size="sm" onClick={() => openEdit(user)}>Edit</Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Pagination page={page} totalPages={totalPages} totalElements={totalElements} onPageChange={setPage} />

      <Modal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit user"
        subtitle={editing?.email}
      >
        <div className="space-y-4">
          <Select
            label="Role"
            value={editRole}
            onChange={(e) => setEditRole(e.target.value)}
            options={EDIT_ROLE_OPTIONS}
          />
          <Checkbox
            label="Account active"
            hint="Inactive accounts cannot sign in or book rides."
            checked={editActive}
            onChange={(e) => setEditActive(e.target.checked)}
          />
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} loading={saving}>Save changes</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
