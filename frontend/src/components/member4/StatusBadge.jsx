import React from 'react';

export default function StatusBadge({ status }) {
  const slug = String(status || 'Pending')
    .toLowerCase()
    .replace(/\s+/g, '-');

  return (
    <span className={`status-badge status-${slug}`}>
      <span className="status-dot" aria-hidden="true" />
      {status}
    </span>
  );
}
