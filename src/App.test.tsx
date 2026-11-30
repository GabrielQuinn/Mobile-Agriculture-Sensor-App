// Tests for the So Sweet app screens (src/App.tsx). Run them with: npm run test
//
// Each test renders the app, acts like a user (clicking, uploading a file)
// and checks what appears on screen.
// The file helpers below come from Neel's tests for his upload demo.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

// Plotly needs a real browser to draw, so the tests replace it with stubs.
vi.mock('plotly.js-basic-dist-min', () => ({ default: { react: vi.fn(), purge: vi.fn() } }));

// jsdom's File has no .text() (every real browser does), so add it for these test files.
function makeCsvFile(fileName: string, fileText: string): File {
  const file = new File([fileText], fileName, { type: 'text/csv' });
  return Object.assign(file, { text: async () => fileText });
}
// A small valid lab file whose sample column is called `label`.
function makeValidFile(label: string): File {
  return makeCsvFile(`${label}.csv`, `Wavelength (nm),${label}\n230,0.1\n240,0.2\n`);
}

// Opens the New Analysis screen from the sidebar.
async function openNewAnalysis() {
  await userEvent.click(screen.getByRole('button', { name: /New Analysis/ }));
}

// Picks a file in the "Sensor Data" card, like a user would.
async function uploadCsv(file: File) {
  await userEvent.upload(screen.getByLabelText('Choose CSV file'), file);
}

describe('App', () => {
  it('lists the two lab samples on the dashboard', () => {
    render(<App />);

    expect(screen.getAllByText('Sample 1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sample 2').length).toBeGreaterThan(0);
  });

  it('does not show a pass/fail result or score before the lab gives us its rules', () => {
    render(<App />);

    expect(screen.queryByText('PASS')).not.toBeInTheDocument();
    expect(screen.queryByText(/Meets requirement/)).not.toBeInTheDocument();
    expect(screen.queryByText(/matches the lab baseline/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\/ 100/)).not.toBeInTheDocument();
  });

  it('uploading a valid CSV unlocks Continue, without needing a strip photo', async () => {
    render(<App />);
    await openNewAnalysis();
    const continueButton = screen.getByRole('button', { name: /Continue/ });
    expect(continueButton).toBeDisabled();

    await uploadCsv(makeValidFile('Sample A'));

    expect(await screen.findByText(/Sample A\.csv/)).toBeInTheDocument();
    expect(continueButton).toBeEnabled();
  });

  it('shows the uploaded reading on the results screen', async () => {
    render(<App />);
    await openNewAnalysis();
    await uploadCsv(makeValidFile('Sample A'));
    await userEvent.click(await screen.findByRole('button', { name: /Continue/ }));

    expect(screen.getByRole('heading', { name: 'Analysis Results' })).toBeInTheDocument();
    expect(screen.getByText('Sample A')).toBeInTheDocument(); // the sample column's name
    expect(screen.getAllByRole('img', { name: /Absorbance versus wavelength/ })).toHaveLength(1);
  });

  it('shows an error for a file that is not a lab CSV and keeps Continue locked', async () => {
    render(<App />);
    await openNewAnalysis();

    await uploadCsv(makeCsvFile('broken.csv', 'not,a,spectrum\n1,2,3'));

    expect(await screen.findByRole('alert')).toHaveTextContent('broken.csv');
    expect(screen.getByRole('button', { name: /Continue/ })).toBeDisabled();
  });
});
