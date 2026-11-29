// Tests for parseData. Run them with: npm run test
//
// The two real lab files are used so we know the parser works on actual exports,
// not just on small examples written for the tests.
import sample1CsvText from '../assets/sample-data-1.csv?raw';
import sample2CsvText from '../assets/sample-data-2.csv?raw';
import { parseData, ParseDataError } from './parseData';
import { loadSampleData } from '../Visualization/sampleData';

describe('parseData', () => {
  it('parses the real Sample 1 file (trailing blank columns, no overflow)', () => {
    const reading = parseData(sample1CsvText, 'sample1', 'Sample 1');
    expect(reading.wavelengths).toHaveLength(68);
    expect(reading.wavelengths[0]).toBe(230);
    expect(reading.wavelengths.at(-1)).toBe(900);
    expect(reading.absorbance[0]).toBe(2.856);
    expect(reading.absorbance).not.toContain(null);
  });

  it('parses the real Sample 2 file with OVRFLW from 230 to 310 nm as null', () => {
    const reading = parseData(sample2CsvText, 'sample2', 'Sample 2');
    expect(reading.wavelengths).toHaveLength(68);
    expect(reading.absorbance.slice(0, 9)).toEqual(Array(9).fill(null));
    expect(reading.absorbance[9]).toBe(3.723);
  });

  it('keeps the id and label it is given', () => {
    const reading = parseData('Wavelength (nm),S\n230,1', 'my-id', 'S');
    expect(reading.id).toBe('my-id');
    expect(reading.label).toBe('S');
  });

  it('never turns OVRFLW into zero', () => {
    expect(parseData('Wavelength (nm),S\n230,OVRFLW\n240,0', 'x', 'S').absorbance).toEqual([
      null,
      0,
    ]);
  });

  it('treats a blank cell as null', () => {
    expect(parseData('Wavelength (nm),S\n230,\n240,0.5', 'x', 'S').absorbance).toEqual([null, 0.5]);
  });

  it('handles Windows line endings', () => {
    const reading = parseData('Wavelength (nm),S\r\n230,0.1\r\n240,0.2\r\n', 'x', 'S');
    expect(reading.wavelengths).toEqual([230, 240]);
    expect(reading.absorbance).toEqual([0.1, 0.2]);
  });

  it('uses the sample column header as the label when none is given', () => {
    expect(parseData(sample1CsvText, 'a').label).toBe('Sample 1');
    expect(parseData(sample2CsvText, 'b').label).toBe('Sample 2');
  });

  // Each of these is a broken file. parseData should refuse it with a clear
  // ParseDataError instead of quietly returning NaN or wrong numbers.
  describe('malformed input', () => {
    it.each([
      ['an empty file', ''],
      ['a missing wavelength column', 'Wave,S\n230,1'],
      ['no sample column', 'Wavelength (nm)\n230'],
      ['a header with no rows', 'Wavelength (nm),S\n'],
      ['a non-numeric wavelength', 'Wavelength (nm),S\nabc,1'],
      ['a non-numeric absorbance', 'Wavelength (nm),S\n230,abc'],
      ['wavelengths that decrease', 'Wavelength (nm),S\n240,1\n230,1'],
      ['a repeated wavelength', 'Wavelength (nm),S\n230,1\n230,1'],
    ])('rejects %s', (_description, csvText) => {
      expect(() => parseData(csvText, 'x')).toThrow(ParseDataError);
    });

    it('rejects a label that does not match the sample column', () => {
      expect(() => parseData('Wavelength (nm),Sample 1\n230,1', 'x', 'Sample 9')).toThrow(
        'The file has no "Sample 9" column.',
      );
    });
  });
});

describe('loadSampleData', () => {
  it('loads both samples with the right ids and labels', () => {
    expect(loadSampleData().map((reading) => [reading.id, reading.label])).toEqual([
      ['sample1', 'Sample 1'],
      ['sample2', 'Sample 2'],
    ]);
  });
});
