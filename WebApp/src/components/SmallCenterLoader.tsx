import React from 'react';

export function SmallCenterLoader({ label = 'Loading…' }: { label?: string }) {
  return <div className="small-center-loader" role="status" aria-label={label}>
    <span className="small-center-spinner" aria-hidden="true" />
    <small>{label}</small>
  </div>;
}
