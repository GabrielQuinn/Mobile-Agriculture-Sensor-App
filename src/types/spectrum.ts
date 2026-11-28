
//The shape of ONE sensor reading after its file has been parsed
// The parser creates objects of this shape, and the chart draws them
export interface SpectrumReading {
  id: string;                     // unique identifier for the reading
  label: string;                  // label for the reading
  wavelengths: number[];          // array of wavelength values
  absorbance: (number | null)[];  // array of absorbance values (can be null)
}