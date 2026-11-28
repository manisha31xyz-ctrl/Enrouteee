/**
 * Display helpers for backend enums (see com.enroute.common.domain.Enums).
 * Values are always rendered from backend data — these maps only control labels/colors.
 */

/** "IN_PROGRESS" -> "In progress" */
export function humanize(value) {
  if (value === null || value === undefined || value === '') return '—';
  return String(value)
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Badge variants supported by components/common/Badge.jsx */
const RIDE_STATUS_VARIANT = {
  SCHEDULED: 'lime',
  IN_PROGRESS: 'forest',
  COMPLETED: 'success',
  CANCELLED: 'error',
};

const BOOKING_STATUS_VARIANT = {
  PENDING: 'warning',
  CONFIRMED: 'lime',
  REJECTED: 'error',
  CANCELLED: 'neutral',
  COMPLETED: 'success',
};

const VERIFICATION_STATUS_VARIANT = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
  SUSPENDED: 'error',
};

const MODERATION_STATUS_VARIANT = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
};

const FRAUD_LABEL_VARIANT = {
  GENUINE_LIKELY: 'success',
  SUSPICIOUS: 'warning',
  POTENTIALLY_FRAUDULENT: 'error',
};

const RELIABILITY_CATEGORY_VARIANT = {
  INSUFFICIENT_HISTORY: 'neutral',
  LOW: 'error',
  MEDIUM: 'warning',
  HIGH: 'success',
};

const COMPENSATION_STATUS_VARIANT = {
  RECORDED_NOT_TRANSFERRED: 'warning',
  WAIVED: 'neutral',
  REVIEW: 'lime',
};

const NOTIFICATION_STATUS_VARIANT = {
  SENT: 'success',
  SKIPPED_NOT_CONFIGURED: 'neutral',
  FAILED: 'error',
};

const PAYMENT_STATUS_VARIANT = {
  NOT_COLLECTED: 'neutral',
  RECORDED: 'success',
  FAILED: 'error',
};

const REVIEW_VISIBILITY_VARIANT = {
  PUBLIC: 'success',
  HIDDEN_PENDING: 'warning',
  HIDDEN: 'neutral',
};

const REVIEW_VISIBILITY_LABEL = {
  PUBLIC: 'Verified review',
  HIDDEN_PENDING: 'Pending moderation',
  HIDDEN: 'Hidden',
};

const USERS_ROLE_LABEL = {
  PASSENGER: 'Passenger',
  DRIVER: 'Driver',
  BOTH: 'Driver & passenger',
  ADMIN: 'Admin',
};

export const BADGE_MAPS = {
  rideStatus: RIDE_STATUS_VARIANT,
  bookingStatus: BOOKING_STATUS_VARIANT,
  verificationStatus: VERIFICATION_STATUS_VARIANT,
  moderationStatus: MODERATION_STATUS_VARIANT,
  fraudLabel: FRAUD_LABEL_VARIANT,
  reliabilityCategory: RELIABILITY_CATEGORY_VARIANT,
  compensationStatus: COMPENSATION_STATUS_VARIANT,
  notificationStatus: NOTIFICATION_STATUS_VARIANT,
  paymentStatus: PAYMENT_STATUS_VARIANT,
  reviewVisibility: REVIEW_VISIBILITY_VARIANT,
};

/**
 * Resolve a { label, variant } pair for a status value.
 * @param {keyof BADGE_MAPS} kind
 * @param {string} value
 */
export function statusMeta(kind, value) {
  const map = BADGE_MAPS[kind] || {};
  const variant = map[value] || 'neutral';
  const label = REVIEW_VISIBILITY_LABEL[value] || USERS_ROLE_LABEL[value] || humanize(value);
  return { label, variant };
}

/** Human label for a user role value. */
export function roleLabel(value) {
  return USERS_ROLE_LABEL[value] || humanize(value);
}

export const LUGGAGE_OPTIONS = [
  { value: 'SMALL', label: 'Small — backpack' },
  { value: 'MEDIUM', label: 'Medium — carry-on' },
  { value: 'LARGE', label: 'Large — checked bag' },
];

export const ROLE_OPTIONS = [
  { value: 'PASSENGER', label: 'Passenger — book rides' },
  { value: 'DRIVER', label: 'Driver — offer rides' },
  { value: 'BOTH', label: 'Both — drive and ride' },
];
