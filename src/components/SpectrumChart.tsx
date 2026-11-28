// Draw one or more spectrumreadings as lines on a Plotly Graph

// One reading = single grapH and two readings = compariason on the same graph

import { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-basic-dist-min';
import type { SpectrumReading } from '../types/spectrum';

// What you must pass in, e.g. <SpectrumChart readings={[sample1, sample2]} />
interface Props {
  readings: SpectrumReading[];
}

export default function SpectrumChart({ readings }: Props) {
  const chartDiv = useRef<HTMLDivElement>(null); // the <div> Plotly draws into

  // Runs after the div is on the page, and again whenever `readings` changes.

   useEffect(() => {
    const div = chartDiv.current;
    if (!div) return;

     // One line per reading.
    const traces: Plotly.Data[] = readings.map((r) => ({
      x: r.wavelengths,
      y: r.absorbance,
      name: r.label,        // legend text
      type: 'scatter',
      mode: 'lines+markers',
      connectgaps: false,   // break the line where value is null (OVRFLW)
    }));

    const layout: Partial<Plotly.Layout> = {
      xaxis: { title: { text: 'Wavelength (nm)' } },
      yaxis: { title: { text: 'Absorbance' } },
      margin: { t: 20 },
    };

      Plotly.react(div, traces, layout, { responsive: true }); // draw or update
    return () => Plotly.purge(div); // remove old chart before redrawing
    }, [readings]);

  return (
    <div>
      {/* Makes just this graph fill the whole screen. Press Esc to exit. */}
      <button onClick={() => chartDiv.current?.requestFullscreen()}>Full screen</button>
      <div ref={chartDiv} style={{ width: '100%', height: 450, background: 'white' }} />
    </div>
    );
}