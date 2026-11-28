import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { ShieldAlert, ShieldCheck, Plus, Pencil, Trash2, Phone, Mail, ExternalLink } from 'lucide-react';
import { safetyService } from '../../services/safetyService';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Textarea } from '../../components/common/Textarea';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { PageHeader } from '../../components/common/PageHeader';
import { extractApiError, formatDate, formatTime } from '../../utils/formatters';
import { humanize, statusMeta } from '../../utils/enums';

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  phone: z.string().trim().min(1, 'Phone number is required'),
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  relationship: z.string().optional(),
});

const incidentSchema = z.object({
  category: z.string().min(1, 'Please select a category'),
  description: z.string().trim().min(1, 'Please describe what happened').max(1000, 'Description cannot exceed 1000 characters'),
  rideId: z.string().optional(),
});

const CATEGORY_OPTIONS = [
  { value: 'HARASSMENT', label: 'Harassment' },
  { value: 'UNSAFE_DRIVING', label: 'Unsafe driving' },
  { value: 'NO_SHOW', label: 'No-show' },
  { value: 'OTHER', label: 'Other' },
];

const EMPTY_CONTACT = { name: '', phone: '', email: '', relationship: '' };

function trackingHref(path) {
  if (!path) return null;
  return path.startsWith('/') || path.startsWith('http') ? path : `/${path}`;
}

export default function SafetyCenterPage() {
  const { user } = useAuth();
  const {
    data: contacts,
    loading: contactsLoading,
    error: contactsError,
    refetch: refetchContacts,
  } = useFetch(() => safetyService.getContacts(), []);
  const {
    data: events,
    loading: eventsLoading,
    error: eventsError,
    refetch: refetchEvents,
  } = useFetch(() => safetyService.getMyEvents(), []);

  // SOS state
  const [sosOpen, setSosOpen] = useState(false);
  const [sosLoading, setSosLoading] = useState(false);
  const [sosMessage, setSosMessage] = useState('');
  const [sosResult, setSosResult] = useState(null);

  // Contact modal state
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const contactForm = useForm({
    resolver: zodResolver(contactSchema),
    defaultValues: EMPTY_CONTACT,
  });

  const incidentForm = useForm({
    resolver: zodResolver(incidentSchema),
    defaultValues: { category: '', description: '', rideId: '' },
  });

  const openAddContact = () => {
    setEditingContact(null);
    contactForm.reset(EMPTY_CONTACT);
    setContactModalOpen(true);
  };

  const openEditContact = (contact) => {
    setEditingContact(contact);
    contactForm.reset({
      name: contact.name || '',
      phone: contact.phone || '',
      email: contact.email || '',
      relationship: contact.relationship || '',
    });
    setContactModalOpen(true);
  };

  const onSubmitContact = async (data) => {
    const payload = {
      name: data.name,
      phone: data.phone,
      email: data.email || undefined,
      relationship: data.relationship || undefined,
    };
    try {
      if (editingContact) {
        await safetyService.updateContact(editingContact.id, payload);
        toast.success('Emergency contact updated.');
      } else {
        await safetyService.addContact(payload);
        toast.success('Emergency contact added.');
      }
      setContactModalOpen(false);
      refetchContacts();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save the contact.'));
    }
  };

  const onConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await safetyService.deleteContact(deleteTarget.id);
      toast.success('Emergency contact removed.');
      setDeleteTarget(null);
      refetchContacts();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not remove the contact.'));
    } finally {
      setDeleting(false);
    }
  };

  const onConfirmSos = async () => {
    setSosLoading(true);
    try {
      const res = await safetyService.triggerSos({ message: sosMessage || undefined });
      setSosResult(res);
      setSosOpen(false);
      setSosMessage('');
      toast.success('SOS sent — your emergency contacts have been alerted.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not send SOS. Please call emergency services.'));
    } finally {
      setSosLoading(false);
    }
  };

  const onSubmitIncident = async (data) => {
    try {
      await safetyService.reportIncident({
        rideId: data.rideId?.trim() || undefined,
        category: data.category,
        description: data.description,
      });
      toast.success('Incident reported. Our safety team will review it.');
      incidentForm.reset({ category: '', description: '', rideId: '' });
      refetchEvents();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not submit the report.'));
    }
  };

  const contactList = Array.isArray(contacts) ? contacts : [];
  const eventList = Array.isArray(events) ? events : [];

  const verifiedBadges = [
    ['Email verified', user?.emailVerified],
    ['Phone verified', user?.phoneVerified],
    ['ID verified', user?.idVerified],
  ].filter(([, verified]) => verified === true);

  return (
    <div>
      <PageHeader
        title="Safety centre"
        eyebrow="Your safety"
        icon="shield"
        description="Manage emergency contacts, trigger an SOS, report incidents, and review your safety history."
      />

      {/* Verification notice */}
      <Card padding="p-4" className="mb-6 border-brand-border">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-on-surface">Verification comes from the backend</p>
            <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
              Email, phone, and ID verification badges are shown only when the backend confirms them.
              We never display a verification badge that the server has not approved.
            </p>
            {verifiedBadges.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {verifiedBadges.map(([label]) => (
                  <Badge key={label} variant="success">
                    {label}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Emergency SOS */}
      <Card className="mb-6 border-error/30">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-error-container text-error flex items-center justify-center shrink-0">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="flex-1">
            <h2 className="font-editorial text-2xl font-medium text-primary">Emergency SOS</h2>
            <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
              Alert your emergency contacts and share your live location in one tap. Use this in an
              emergency — you will be asked to confirm first.
            </p>
          </div>
          <Button
            variant="danger"
            size="lg"
            onClick={() => setSosOpen(true)}
            className="w-full md:w-auto"
          >
            <ShieldAlert className="w-5 h-5" />
            Trigger SOS
          </Button>
        </div>

        {sosResult?.recipientStatuses?.length > 0 && (
          <div className="mt-6 pt-5 border-t border-brand-border">
            <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-3">
              Contacts notified
            </p>
            <div className="flex flex-col gap-3">
              {sosResult.recipientStatuses.map((recipient, index) => {
                const meta = statusMeta('notificationStatus', recipient.status);
                return (
                  <div
                    key={recipient.contactId ?? index}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <span className="text-sm font-semibold text-on-surface">
                      {recipient.name || 'Contact'}
                    </span>
                    {recipient.channel && <Badge variant="neutral">{humanize(recipient.channel)}</Badge>}
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      {/* Emergency contacts */}
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="font-editorial text-2xl font-medium text-primary">Emergency contacts</h2>
        <Button variant="outline" size="sm" onClick={openAddContact}>
          <Plus className="w-4 h-4" />
          Add contact
        </Button>
      </div>

      {contactsLoading && <SkeletonList count={2} lines={2} />}
      {!contactsLoading && contactsError && (
        <ErrorState
          title="Couldn't load contacts"
          message={contactsError}
          onRetry={refetchContacts}
        />
      )}
      {!contactsLoading && !contactsError && contactList.length === 0 && (
        <EmptyState
          icon="contact_phone"
          title="No emergency contacts yet"
          description="Add trusted people who should be notified if you trigger an SOS."
          actionLabel="Add contact"
          onAction={openAddContact}
        />
      )}
      {!contactsLoading && !contactsError && contactList.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {contactList.map((contact) => (
            <Card key={contact.id} padding="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-on-surface truncate">{contact.name}</p>
                    {contact.relationship && <Badge variant="neutral">{contact.relationship}</Badge>}
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-sm text-on-surface-variant">
                    <Phone className="w-4 h-4 shrink-0" />
                    <span className="truncate">{contact.phone}</span>
                  </div>
                  {contact.email && (
                    <div className="flex items-center gap-2 mt-1.5 text-sm text-on-surface-variant">
                      <Mail className="w-4 h-4 shrink-0" />
                      <span className="truncate">{contact.email}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditContact(contact)}
                    aria-label={`Edit ${contact.name}`}
                    className="p-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(contact)}
                    aria-label={`Delete ${contact.name}`}
                    className="p-2 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Report an incident */}
      <h2 className="font-editorial text-2xl font-medium text-primary mt-10 mb-4">Report an incident</h2>
      <Card>
        <form
          onSubmit={incidentForm.handleSubmit(onSubmitIncident)}
          noValidate
          className="space-y-5"
        >
          <Select
            label="Category"
            placeholder="Select a category"
            options={CATEGORY_OPTIONS}
            error={incidentForm.formState.errors.category?.message}
            {...incidentForm.register('category')}
          />
          <Textarea
            label="What happened?"
            rows={5}
            maxLength={1000}
            placeholder="Describe the incident in as much detail as you're comfortable sharing..."
            error={incidentForm.formState.errors.description?.message}
            hint="Maximum 1000 characters."
            {...incidentForm.register('description')}
          />
          <Input
            label="Ride ID (optional)"
            placeholder="Paste the related ride ID"
            error={incidentForm.formState.errors.rideId?.message}
            {...incidentForm.register('rideId')}
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={incidentForm.formState.isSubmitting}
            className="w-full sm:w-auto"
          >
            Submit report
          </Button>
        </form>
      </Card>

      {/* My safety events */}
      <h2 className="font-editorial text-2xl font-medium text-primary mt-10 mb-4">My safety events</h2>

      {eventsLoading && <SkeletonList count={3} lines={2} />}
      {!eventsLoading && eventsError && (
        <ErrorState
          title="Couldn't load safety events"
          message={eventsError}
          onRetry={refetchEvents}
        />
      )}
      {!eventsLoading && !eventsError && eventList.length === 0 && (
        <EmptyState
          icon="history"
          title="No safety events"
          description="SOS alerts and incident reports you create will appear here."
        />
      )}
      {!eventsLoading && !eventsError && eventList.length > 0 && (
        <div className="space-y-4">
          {eventList.map((event) => {
            const meta = statusMeta('notificationStatus', event.notifyStatus);
            const href = trackingHref(event.trackingPath);
            return (
              <Card key={event.id} padding="p-4">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="forest">{humanize(event.type)}</Badge>
                    {event.rideId && (
                      <span className="text-xs text-on-surface-variant">Ride {event.rideId}</span>
                    )}
                  </div>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>
                {event.note && (
                  <p className="text-sm text-on-surface-variant leading-relaxed mt-3">{event.note}</p>
                )}
                <div className="flex items-center justify-between gap-3 flex-wrap mt-3">
                  <p className="text-xs text-on-surface-variant">
                    {formatDate(event.createdAt)} · {formatTime(event.createdAt)}
                  </p>
                  {href && (
                    <a
                      href={href}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      View tracking
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* SOS confirm dialog */}
      <ConfirmDialog
        isOpen={sosOpen}
        onClose={() => {
          if (!sosLoading) setSosOpen(false);
        }}
        onConfirm={onConfirmSos}
        title="Trigger SOS?"
        message="This will immediately alert all of your emergency contacts and share your live location with them."
        confirmLabel="Send SOS"
        cancelLabel="Cancel"
        variant="danger"
        loading={sosLoading}
      >
        <div className="mt-4">
          <Textarea
            label="Message (optional)"
            rows={3}
            maxLength={280}
            placeholder="Add a short note for your contacts..."
            value={sosMessage}
            onChange={(e) => setSosMessage(e.target.value)}
          />
        </div>
      </ConfirmDialog>

      {/* Contact add/edit modal */}
      <Modal
        isOpen={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        title={editingContact ? 'Edit emergency contact' : 'Add emergency contact'}
        subtitle="These people are notified when you trigger an SOS."
      >
        <form
          onSubmit={contactForm.handleSubmit(onSubmitContact)}
          noValidate
          className="space-y-5"
        >
          <Input
            label="Full name"
            placeholder="e.g. Priya Sharma"
            error={contactForm.formState.errors.name?.message}
            {...contactForm.register('name')}
          />
          <Input
            label="Phone number"
            type="tel"
            placeholder="e.g. +1 555 0100"
            error={contactForm.formState.errors.phone?.message}
            {...contactForm.register('phone')}
          />
          <Input
            label="Email (optional)"
            type="email"
            placeholder="e.g. priya@example.com"
            error={contactForm.formState.errors.email?.message}
            {...contactForm.register('email')}
          />
          <Input
            label="Relationship (optional)"
            placeholder="e.g. Sister, Partner, Friend"
            error={contactForm.formState.errors.relationship?.message}
            {...contactForm.register('relationship')}
          />
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button
              variant="secondary"
              type="button"
              onClick={() => setContactModalOpen(false)}
              disabled={contactForm.formState.isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={contactForm.formState.isSubmitting}>
              {editingContact ? 'Save changes' : 'Add contact'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={onConfirmDelete}
        title="Remove emergency contact?"
        message={
          deleteTarget
            ? `${deleteTarget.name} will no longer be notified when you trigger an SOS.`
            : ''
        }
        confirmLabel="Remove"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
