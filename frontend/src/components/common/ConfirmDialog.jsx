import { Modal } from './Modal';
import { Button } from './Button';

/**
 * Confirmation dialog built on the existing Modal.
 * @param {{
 *   isOpen: boolean,
 *   onClose: Function,
 *   onConfirm: Function,
 *   title: string,
 *   message?: string,
 *   confirmLabel?: string,
 *   cancelLabel?: string,
 *   variant?: 'primary'|'danger',
 *   loading?: boolean,
 *   children?: React.ReactNode,
 * }} props
 */
export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  children,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-md">
      {message && <p className="text-sm text-on-surface-variant leading-relaxed">{message}</p>}
      {children}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-6">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant={variant} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
