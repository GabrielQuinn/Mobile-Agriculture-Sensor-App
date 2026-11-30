// Draws one or more spectrum readings as lines on a Plotly graph.
// One reading = a single graph. Two or more readings = a comparison on the same graph.
//
// Usage: <SpectrumChart readings={[sample1, sample2]} />
//
// Besides the lines, the chart also shows:
//  - grey shaded bands where the instrument went off scale (OVRFLW / null values)
//  - a large circle on the peak (reading.peak if given, otherwise the highest valid value)
//  - a Full screen / Exit full screen button (where the browser supports it)

import { useEffect, useRef, useState } from 'react';
import Plotly from 'plotly.js-basic-dist-min';
import type { SpectrumReading } from '../types/spectrum';

// Line colours, used in order: first reading blue, second orange, and so on.
const LINE_COLORS = ['#1f6fb2', '#c4561a', '#2f855a', '#7b3fa0'];

// Finds the stretches of wavelengths where absorbance is null (instrument went off scale).
// Returns [firstWavelength, lastWavelength] for each stretch, e.g. [[230, 310]].
function findOffScaleRanges(reading: SpectrumReading): [number, number][] {
  const ranges: [number, number][] = [];
  let rangeStart: number | null = null; // wavelength where the current off-scale stretch began

  reading.wavelengths.forEach((wavelength, index) => {
    const isOffScale = reading.absorbance[index] === null;
    if (isOffScale) {
      if (rangeStart === null) rangeStart = wavelength; // a new stretch begins
    } else if (rangeStart !== null) {
      ranges.push([rangeStart, reading.wavelengths[index - 1]]); // the stretch just ended
      rangeStart = null;
    }
  });

  // The file ended while still off scale.
  if (rangeStart !== null) {
    ranges.push([rangeStart, reading.wavelengths[reading.wavelengths.length - 1]]);
  }
  return ranges;
}

// Largest valid value. Display convenience only: replace with reading.peak from processing.
function findHighestValidPoint(reading: SpectrumReading) {
  let highest: { wavelength: number; absorbance: number } | null = null;

  reading.wavelengths.forEach((wavelength, index) => {
    const value = reading.absorbance[index];
    if (value !== null && (highest === null || value > highest.absorbance)) {
      highest = { wavelength, absorbance: value };
    }
  });
  return highest;
}

// What you must pass in.
interface Props {
  readings: SpectrumReading[]; // one line per reading
  height?: number; // chart height in pixels
}

export default function SpectrumChart({ readings, height = 460 }: Props) {
  const chartDiv = useRef<HTMLDivElement>(null); // the <div> Plotly draws into

  const wrapperDiv = useRef<HTMLDivElement>(null); // button + chart; this is what goes full screen
  const [isFullScreen, setIsFullScreen] = useState(false); // true while the wrapper fills the screen

  // Keep isFullScreen correct however full screen ends: our button, Esc,
  // or the phone's back gesture. The browser fires "fullscreenchange" each time.
  useEffect(() => {
    const onFullScreenChange = () =>
      setIsFullScreen(document.fullscreenElement === wrapperDiv.current);
    document.addEventListener('fullscreenchange', onFullScreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullScreenChange);
  }, []);

  // One button does both: enter full screen, or leave it if already in it.
  // (Before, only the chart went full screen, so the button disappeared and
  // there was no way back on a phone without an Esc key.)
  function toggleFullScreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrapperDiv.current?.requestFullscreen();
  }

  // Runs after the div is on the page, and again whenever `readings` changes.
  useEffect(() => {
    const chartElement = chartDiv.current;
    if (!chartElement || readings.length === 0) return;

    // Distance between two wavelengths (10 nm in the lab files).
    // Used to make the off-scale bands cover the full width of their points.
    const wavelengthStep = readings[0].wavelengths[1] - readings[0].wavelengths[0];

    const lines: Partial<Plotly.PlotData>[] = []; // what Plotly calls "traces"
    const offScaleBands: Partial<Plotly.Shape>[] = []; // grey shaded rectangles
    const offScaleLabels: Partial<Plotly.Annotations>[] = []; // "Off scale" text

    readings.forEach((reading, readingIndex) => {
      const color = LINE_COLORS[readingIndex % LINE_COLORS.length];

      // One line per reading.
      lines.push({
        x: reading.wavelengths,
        y: reading.absorbance,
        type: 'scatter',
        mode: 'lines+markers',
        name: reading.label, // legend text
        connectgaps: false, // break the line where the value is null (OVRFLW)
        line: { color, width: 2.5 },
        marker: { size: 5, color },
        hovertemplate: `%{x} nm<br>Absorbance %{y:.3f}<extra>${reading.label}</extra>`,
      });

      // Highlight the peak: the lab's value if processing supplied one, otherwise the highest point.
      const peak = reading.peak ?? findHighestValidPoint(reading);
      if (peak) {
        lines.push({
          x: [peak.wavelength],
          y: [peak.absorbance],
          type: 'scatter',
          mode: 'markers',
          showlegend: false,
          marker: { size: 13, color: '#ffffff', line: { color, width: 3 } },
          hovertemplate: `${reading.peak ? 'Peak' : 'Highest valid value'}<br>%{x} nm, %{y:.3f}<extra>${reading.label}</extra>`,
        });
      }

      // Shade each off-scale stretch and label it.
      findOffScaleRanges(reading).forEach(([rangeStart, rangeEnd]) => {
        offScaleBands.push({
          type: 'rect',
          xref: 'x',
          yref: 'paper', // y from 0 to 1 = full height of the chart
          x0: rangeStart - wavelengthStep / 2,
          x1: rangeEnd + wavelengthStep / 2,
          y0: 0,
          y1: 1,
          fillcolor: 'rgba(85,102,111,0.13)',
          line: { width: 0 },
          layer: 'below', // draw behind the lines
        });
        offScaleLabels.push({
          x: (rangeStart + rangeEnd) / 2, // centred in the band
          xref: 'x',
          y: 0.97,
          yref: 'paper',
          showarrow: false,
          yanchor: 'top',
          // When comparing, say which reading the band belongs to.
          text: readings.length > 1 ? `Off scale<br>(${reading.label})` : 'Off scale',
          font: { size: 12, color: '#55666f' },
        });
      });
    });

    const layout: Partial<Plotly.Layout> = {
      margin: { l: 64, r: 24, t: 16, b: 56 },
      paper_bgcolor: '#ffffff',
      plot_bgcolor: '#ffffff',
      font: { family: 'Segoe UI, system-ui, sans-serif', color: '#14232b', size: 14 },
      xaxis: { title: { text: 'Wavelength (nm)' }, gridcolor: '#e6ecef', zeroline: false },
      yaxis: { title: { text: 'Absorbance' }, gridcolor: '#e6ecef', rangemode: 'tozero' },
      legend: { orientation: 'h', y: -0.2 }, // legend under the chart
      hovermode: 'closest',
      shapes: offScaleBands,
      annotations: offScaleLabels,
    };

    // Draw the chart, or update it if it is already drawn.
    Plotly.react(chartElement, lines as Plotly.Data[], layout, {
      responsive: true, // resize with the window
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
    });

    // Remove the old chart when the component unmounts or the data changes.
    return () => {
      Plotly.purge(chartElement);
    };
  }, [readings]);

  return (
    // The wrapper goes full screen (not just the chart), so the button stays visible.
    // White background: otherwise the browser shows black around it in full screen.
    <div ref={wrapperDiv} style={{ background: 'white' }}>
      {/* Neel's full-screen button: makes just this graph fill the screen.
          Press it again (or Esc) to exit. Hidden where the browser can't do it
          (e.g. iPhone Safari). */}
      {document.fullscreenEnabled && (
        <button type="button" onClick={toggleFullScreen}>
          {isFullScreen ? 'Exit full screen' : 'Full screen'}
        </button>
      )}
      <div
        ref={chartDiv}
        // In full screen, fill the screen minus room for the button.
        // Plotly redraws at the new size by itself (responsive: true above).
        style={{
          width: '100%',
          height: isFullScreen ? 'calc(100vh - 48px)' : height,
          background: 'white',
        }}
        role="img"
        aria-label="Absorbance versus wavelength chart"
      />
    </div>
  );
}
