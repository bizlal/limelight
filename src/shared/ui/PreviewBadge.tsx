interface PreviewBadgeProps {
  label?: string;
}

export function PreviewBadge({ label = 'Preview' }: PreviewBadgeProps) {
  return <span className="lmlt-preview-badge">{label}</span>;
}
