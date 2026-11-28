import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { driverService } from '../../services/driverService';
import { PageHeader } from '../../components/common/PageHeader';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { SkeletonList } from '../../components/common/Skeleton';
import { extractApiError, formatDate, formatTime } from '../../utils/formatters';
import { statusMeta, humanize } from '../../utils/enums';
import { BadgeCheck, Upload, ShieldCheck, FileText, Send, Clock } from 'lucide-react';

const DOC_TYPES = [
  { value: 'LICENSE', label: "Driver's licence" },
  { value: 'ID', label: 'Government ID' },
  { value: 'INSURANCE', label: 'Insurance certificate' },
  { value: 'REGISTRATION', label: 'Vehicle registration' },
  { value: 'VEHICLE_PHOTO', label: 'Vehicle photo' },
  { value: 'OTHER', label: 'Other document' },
];

const licenceSchema = z.object({
  licenseNumber: z.string().trim().min(1, 'Enter your licence number'),
  licenseExpiry: z.string().min(1, 'Enter the licence expiry date'),
});

export default function DriverVerificationPage() {
  const [profile, setProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [docType, setDocType] = useState('LICENSE');
  const fileRef = useRef(null);

  const licenceForm = useForm({
    resolver: zodResolver(licenceSchema),
    defaultValues: { licenseNumber: '', licenseExpiry: '' },
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      // TODO [SPRING BOOT]: Driver verification profile | GET /api/drivers/me | response: DriverProfileDto
      const [profileData, documentsData, historyData] = await Promise.all([
        driverService.getMyProfile(),
        driverService.getMyDocuments().catch(() => []),
        driverService.getMyHistory().catch(() => []),
      ]);
      setProfile(profileData);
      setDocuments(Array.isArray(documentsData) ? documentsData : []);
      setHistory(Array.isArray(historyData) ? historyData : []);
      licenceForm.reset({
        licenseNumber: profileData?.licenseNumber || '',
        licenseExpiry: profileData?.licenseExpiry || '',
      });
    } catch (err) {
      setError(extractApiError(err, 'Could not load your verification profile.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const onSubmitLicence = async (data) => {
    try {
      // TODO [SPRING BOOT]: Update licence info | PUT /api/drivers/me | response: DriverProfileDto
      const updated = await driverService.updateMyProfile({
        licenseNumber: data.licenseNumber,
        licenseExpiry: data.licenseExpiry,
      });
      setProfile(updated);
      toast.success('Licence details saved.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save your licence details.'));
    }
  };

  const onUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      // TODO [SPRING BOOT]: Upload verification document | POST /api/drivers/me/documents | request: multipart(file, docType) | response: DriverDocumentDto
      await driverService.uploadDocument(file, docType);
      toast.success('Document uploaded.');
      const updated = await driverService.getMyDocuments().catch(() => []);
      setDocuments(Array.isArray(updated) ? updated : []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not upload the document.'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onSubmitForReview = async () => {
    setSubmitting(true);
    try {
      // TODO [SPRING BOOT]: Submit for review | POST /api/drivers/me/submit | response: DriverProfileDto
      const updated = await driverService.submitForReview();
      setProfile(updated);
      toast.success('Submitted for verification.');
      const historyData = await driverService.getMyHistory().catch(() => []);
      setHistory(Array.isArray(historyData) ? historyData : []);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not submit for review.'));
    } finally {
      setSubmitting(false);
    }
  };

  const status = profile?.verificationStatus
    ? statusMeta('verificationStatus', profile.verificationStatus)
    : null;
  const canSubmit =
    documents.length > 0 &&
    profile?.verificationStatus !== 'APPROVED' &&
    profile?.verificationStatus !== 'SUSPENDED';

  if (loading) {
    return (
      <div>
        <PageHeader title="Driver verification" eyebrow="Get verified" icon="verified_user" />
        <SkeletonList count={3} lines={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Driver verification" eyebrow="Get verified" icon="verified_user" />
        <ErrorState title="Couldn't load verification" message={error} onRetry={load} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Driver verification"
        eyebrow="Get verified"
        icon="verified_user"
        description="Submit your licence and documents so an administrator can verify your driver profile."
      />

      {/* Status */}
      <Card className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-brand-pill text-primary flex items-center justify-center shrink-0">
            <BadgeCheck className="w-7 h-7" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {status && <Badge variant={status.variant}>{status.label}</Badge>}
              {profile?.trusted && <Badge variant="lime"><ShieldCheck className="w-3 h-3" />Trusted driver</Badge>}
            </div>
            <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">
              {profile?.verificationStatus === 'APPROVED'
                ? 'Your driver profile is verified. Passengers can see your trusted badge.'
                : 'Your verification status is shown to you only. Badges are displayed to others once an administrator approves your profile.'}
            </p>
            {profile?.rejectionReason && (
              <p className="text-sm text-error mt-2 leading-relaxed">
                Reason: {profile.rejectionReason}
              </p>
            )}
          </div>
          <Button
            variant="primary"
            onClick={onSubmitForReview}
            loading={submitting}
            disabled={!canSubmit}
            className="w-full sm:w-auto"
          >
            <Send className="w-4 h-4" />
            Submit for review
          </Button>
        </div>
        {documents.length === 0 && (
          <p className="text-xs text-on-surface-variant mt-4">
            Upload at least one document to enable submission.
          </p>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Licence details */}
        <Card>
          <h2 className="font-editorial text-2xl font-medium text-primary mb-4">Licence details</h2>
          <form onSubmit={licenceForm.handleSubmit(onSubmitLicence)} noValidate className="space-y-5">
            <Input
              label="Licence number"
              placeholder="e.g. DL-1234567"
              error={licenceForm.formState.errors.licenseNumber?.message}
              {...licenceForm.register('licenseNumber')}
            />
            <Input
              label="Expiry date"
              type="date"
              error={licenceForm.formState.errors.licenseExpiry?.message}
              {...licenceForm.register('licenseExpiry')}
            />
            <Button type="submit" loading={licenceForm.formState.isSubmitting} className="w-full sm:w-auto">
              Save licence details
            </Button>
          </form>
        </Card>

        {/* Documents */}
        <Card>
          <h2 className="font-editorial text-2xl font-medium text-primary mb-4">Documents</h2>

          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <Select
              label="Document type"
              options={DOC_TYPES}
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              wrapperClassName="flex-1 w-full"
            />
            <input
              ref={fileRef}
              type="file"
              id="doc-upload"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={onUpload}
              disabled={uploading}
            />
            <label
              htmlFor="doc-upload"
              className={`inline-flex items-center justify-center gap-2 rounded-full bg-secondary-container text-on-secondary-fixed hover:bg-secondary-fixed-dim text-sm font-semibold px-5 py-3 transition-colors cursor-pointer whitespace-nowrap w-full sm:w-auto ${
                uploading ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading…' : 'Upload'}
            </label>
          </div>
          <p className="text-xs text-on-surface-variant mt-2">Accepted formats: image or PDF.</p>

          <div className="mt-5">
            {documents.length === 0 ? (
              <EmptyState
                icon="upload_file"
                title="No documents uploaded"
                description="Upload your licence, ID and insurance to complete verification."
              />
            ) : (
              <ul className="space-y-2">
                {documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center gap-3 rounded-xl border border-brand-border bg-surface-container-low px-3 py-2.5"
                  >
                    <FileText className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-on-surface truncate">
                        {humanize(doc.docType)}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {doc.contentType || 'file'} · {formatDate(doc.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      {/* History */}
      <h2 className="font-editorial text-2xl font-medium text-primary mt-10 mb-4">Verification history</h2>
      {history.length === 0 ? (
        <EmptyState
          icon="history"
          title="No verification activity yet"
          description="Each review decision will be recorded here with a timestamp."
        />
      ) : (
        <ol className="space-y-3">
          {history.map((entry) => {
            const meta = statusMeta('verificationStatus', entry.status);
            return (
              <li key={entry.id}>
                <Card padding="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        <span className="text-xs text-on-surface-variant">
                          {formatDate(entry.createdAt)} · {formatTime(entry.createdAt)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="text-sm text-on-surface-variant mt-2 leading-relaxed">{entry.note}</p>
                      )}
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
