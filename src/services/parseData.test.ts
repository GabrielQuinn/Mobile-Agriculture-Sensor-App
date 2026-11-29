import csv1 from '../assets/sample-data-1.csv?raw';
import csv2 from '../assets/sample-data-2.csv?raw';
import { parseData, ParseDataError } from './parseData';
import { loadSampleData } from '../Visualization/sampleData';

describe('parseData', () => {
  it('parses the real Sample 1 file (trailing blank columns, no overflow)', () => {
    const r = parseData(csv1, 'sample1', 'Sample 1');
    expect(r.wavelengths).toHaveLength(68);
    expect(r.wavelengths[0]).toBe(230);
    expect(r.wavelengths.at(-1)).toBe(900);
    expect(r.absorbance[0]).toBe(2.856);
    expect(r.absorbance).not.toContain(null);
  });

  it('parses the real Sample 2 file with OVRFLW from 230 to 310 nm as null', () => {
    const r = parseData(csv2, 'sample2', 'Sample 2');
    expect(r.wavelengths).toHaveLength(68);
    expect(r.absorbance.slice(0, 9)).toEqual(Array(9).fill(null));
    expect(r.absorbance[9]).toBe(3.723);
  });

  it('keeps the id and label it is given', () => {
    const r = parseData('Wavelength (nm),S\n230,1', 'my-id', 'S');
    expect(r.id).toBe('my-id');
    expect(r.label).toBe('S');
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
    const r = parseData('Wavelength (nm),S\r\n230,0.1\r\n240,0.2\r\n', 'x', 'S');
    expect(r.wavelengths).toEqual([230, 240]);
    expect(r.absorbance).toEqual([0.1, 0.2]);
  });

  it('uses the sample column header as the label when none is given', () => {
    expect(parseData(csv1, 'a').label).toBe('Sample 1');
    expect(parseData(csv2, 'b').label).toBe('Sample 2');
  });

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
    ])('rejects %s', (_name, csv) => {
      expect(() => parseData(csv, 'x')).toThrow(ParseDataError);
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
    expect(loadSampleData().map((r) => [r.id, r.label])).toEqual([
      ['sample1', 'Sample 1'],
      ['sample2', 'Sample 2'],
    ]);
  });
});
