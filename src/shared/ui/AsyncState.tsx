import type { ReactNode } from 'react';
import { FiAlertCircle, FiMusic } from 'react-icons/fi';

export function SkeletonGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="lmlt-card-grid" aria-label="Loading music" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="lmlt-skeleton-card" key={index} aria-hidden="true">
          <span className="lmlt-skeleton lmlt-skeleton-art" />
          <span className="lmlt-skeleton lmlt-skeleton-line" />
          <span className="lmlt-skeleton lmlt-skeleton-line lmlt-skeleton-line-short" />
        </div>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  message: string;
  action?: ReactNode;
  error?: boolean;
}

export function EmptyState({
  title,
  message,
  action,
  error = false,
}: EmptyStateProps) {
  const StateIcon = error ? FiAlertCircle : FiMusic;
  return (
    <div className="lmlt-empty-state" role={error ? 'alert' : 'status'}>
      <span className="lmlt-empty-state-icon" aria-hidden="true">
        <StateIcon />
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
      {action}
    </div>
  );
}
