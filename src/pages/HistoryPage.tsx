// History: the list of readings. For now this is the two lab samples;
// saved readings from src/storage will be listed here next.

import type { SpectrumReading } from '../types/spectrum';
import type { View } from './navigation';

interface Props {
  sampleReadings: SpectrumReading[]; // the readings to list
  showSamples: (sampleId: View) => void; // open the results screen for one of them
}

export default function HistoryPage({ sampleReadings, showSamples }: Props) {
  return (
    <>
      <section className="page-intro">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1>Analysis History</h1>
        <p>Browse the available sample readings.</p>
      </section>

      <section className="history-card">
        <div className="history-header">
          <h2>Previous Samples</h2>
          <span>{sampleReadings.length} samples</span>
        </div>

        {sampleReadings.map((reading) => (
          <div className="recent-row" key={reading.id}>
            <div className="sample-icon">⌁</div>
            <div className="recent-info">
              <strong>{reading.label}</strong>
              <span>Wavelengths: 230–900 nm</span>
            </div>
            <span className="sample-tag">Lab sample</span>
            <button className="small-button" onClick={() => showSamples(reading.id as View)}>
              View
            </button>
          </div>
        ))}
      </section>
    </>
  );
}
