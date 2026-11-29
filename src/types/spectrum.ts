// The shape of ONE sensor reading after its file has been parsed.
// The parser (src/services/parseData.ts) creates objects of this shape,
// and the chart (src/Visualization/spectrumChart.tsx) draws them.
// This is the "contract" between processing and visualization:
// agree on any change with Gabe before making it.

export interface SpectrumReading {
  id: string; // unique name for this reading, e.g. "sample1" or "file-3"
  label: string; // shown to the user, e.g. "Sample 1"
  wavelengths: number[]; // nm, e.g. 230, 240, ... 900
  absorbance: (number | null)[]; // same length; null = instrument OVRFLW (no valid reading)
  peak?: { wavelength: number; absorbance: number }; // supplied by processing once the lab defines it
}
