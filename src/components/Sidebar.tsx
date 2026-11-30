// The green menu on the left (at the top on phones): logo, navigation buttons
// and the user badge. Part of Brianna's So Sweet design.

import logo from '../assets/logo.png';
import type { Page } from '../pages/navigation';

interface Props {
  page: Page; // the screen being shown, so its button is highlighted
  setPage: (page: Page) => void; // switch to another screen
}

export default function Sidebar({ page, setPage }: Props) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <img src={logo} alt="So Sweet logo" className="brand-logo" />
        <div>
          <h2>So Sweet</h2>
          <span>Soil Health Insights</span>
        </div>
      </div>

      <nav className="navigation">
        <p className="nav-heading">MENU</p>

        <button
          className={page === 'dashboard' ? 'nav-item active' : 'nav-item'}
          onClick={() => setPage('dashboard')}
        >
          <span>⌂</span> Dashboard
        </button>

        <button
          className={page === 'analysis' ? 'nav-item active' : 'nav-item'}
          onClick={() => setPage('analysis')}
        >
          <span>＋</span> New Analysis
        </button>

        <button
          className={page === 'history' ? 'nav-item active' : 'nav-item'}
          onClick={() => setPage('history')}
        >
          <span>◷</span> History
        </button>

        <p className="nav-heading support-heading">SUPPORT</p>

        <button className="nav-item" onClick={() => alert('Help and support coming soon.')}>
          <span>?</span> Help & Support
        </button>
      </nav>

      <div className="sidebar-bottom">
        <div className="user-avatar">U</div>
        <div>
          <strong>Research User</strong>
          <span>Soil Research</span>
        </div>
      </div>
    </aside>
  );
}
