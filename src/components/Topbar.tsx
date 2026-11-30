// The bar along the top: "So Sweet / <screen name>" and the Local Workspace status.

import type { Page } from '../pages/navigation';

interface Props {
  page: Page; // the screen being shown
}

export default function Topbar({ page }: Props) {
  return (
    <header className="topbar">
      <div>
        <span className="breadcrumb">So Sweet / </span>
        <strong>
          {page === 'dashboard' && 'Dashboard'}
          {page === 'analysis' && 'New Analysis'}
          {page === 'summary' && 'Soil Result'}
          {page === 'results' && 'Analysis Results'}
          {page === 'history' && 'History'}
        </strong>
      </div>

      <div className="topbar-status">
        <span className="status-dot"></span>
        Local Workspace
      </div>
    </header>
  );
}
