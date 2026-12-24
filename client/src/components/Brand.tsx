import React from 'react';
import { Link } from 'react-router-dom';

const Brand = ({ to = '/' }: { to?: string }) => (
  <Link to={to} className="inline-flex items-center gap-2 font-display font-semibold text-2xl tracking-tight" aria-label="InceptIQ home">
    <svg viewBox="0 0 36 36" fill="none" className="h-9 w-9" aria-hidden="true">
      <circle cx="18" cy="18" r="11" stroke="currentColor" strokeWidth="2.3" />
      <circle cx="18" cy="18" r="4" fill="currentColor" />
      <ellipse cx="18" cy="18" rx="19" ry="6" stroke="currentColor" strokeWidth="2" transform="rotate(-38 18 18)" />
    </svg>
    InceptIQ
  </Link>
);

export default Brand;
