import { RotateCcw } from 'lucide-react';

/**
 * Top brand header with custom LoanLens wordmark, tagline, and reset action.
 */
function Header({ onReset, isDefaultState }) {
  return (
    <header className="site-header">
      <div className="brand-lockup">
        <div className="brand-mark" aria-hidden="true">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="10.5"
              cy="10.5"
              r="6.25"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M15.2 15.2L20 20"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M8 12.5V10.5M10.5 12.5V8.5M13 12.5V9.5"
              stroke="#FFFFFF"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="brand-text">
          <span className="brand-name">LoanLens</span>
          <p className="brand-tagline">Borrow with clarity.</p>
        </div>
      </div>

      <button
        type="button"
        className="reset-button"
        onClick={onReset}
        disabled={isDefaultState}
        aria-label="Reset calculator to default loan values"
      >
        <RotateCcw size={16} aria-hidden="true" />
        <span>Reset</span>
      </button>
    </header>
  );
}

export default Header;
