// Your soil result: the simple answer for a farmer, shown right after "Continue".
// A big happy or sad face, one headline and the sugar level. "View detailed
// analysis" opens the Analysis Results screen with the chart.

import ResultFace from '../components/ResultFace';
import type { LatestResult } from '../models/latestResult';
import type { Page } from './navigation';
import { describeResult, PROVISIONAL_NOTE } from './resultWording';

interface Props {
  latest: LatestResult; // the analysis to show
  showLatestDetails: () => void; // open the chart for this reading
  setPage: (page: Page) => void; // switch to another screen
}

export default function ResultSummaryPage({ latest, showLatestDetails, setPage }: Props) {
  const { score } = latest.result;
  const wording = describeResult(latest.result);

  return (
    <>
      <section className="page-intro">
        <p className="eyebrow">SOIL RESULT</p>
        <h1>Your soil result</h1>
        <p>From {latest.fileName}</p>
      </section>

      <section className={`summary-card summary-${score.replace(' ', '-')}`}>
        <ResultFace score={score} size={150} />
        <span className="summary-label">{wording.label}</span>
        <h2>{wording.headline}</h2>
        <p className="summary-detail">{wording.detail}</p>
        <button className="primary-button" onClick={showLatestDetails}>
          View detailed analysis →
        </button>
        <p className="summary-note">{PROVISIONAL_NOTE}</p>
      </section>

      <div className="form-actions">
        <button className="secondary-button" onClick={() => setPage('dashboard')}>
          Back to Dashboard
        </button>
        <button className="secondary-button" onClick={() => setPage('analysis')}>
          New Analysis
        </button>
      </div>
    </>
  );
}
