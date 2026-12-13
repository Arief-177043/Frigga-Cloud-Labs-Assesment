// Order matters: this is the pipeline from left to right.
export const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const toDateInput = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');
