import React from 'react';

export function PublicBrand({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className={`public-brand${inverse ? ' is-inverse' : ''}`}>
      <span className="public-brand-mark"><img src="/AppIcon.png" alt="" /></span>
      <span className="public-brand-copy"><strong>Srirangam</strong><small>Travels | Logistics | Transport</small></span>
    </span>
  );
}