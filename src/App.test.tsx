// Tests for the upload page. Run them with: npm run test
//
// Each test renders the page, acts like a user (uploading files, clicking boxes)
// and checks what appears on screen.
import { render, screen, within } from '@testing-library/react';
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

// Picks the given files in the page's file input, like a user would.
async function upload(...files: File[]) {
  await userEvent.upload(screen.getByLabelText('Upload sensor CSV files'), files);
}

describe('App', () => {
  it('shows a section for each uploaded file, named after its sample column', async () => {
    render(<App />);
    await upload(makeValidFile('Sample A'), makeValidFile('Sample B'));
    expect(await screen.findByRole('heading', { name: 'File 1: Sample A' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'File 2: Sample B' })).toBeInTheDocument();
  });

  it('shows an error for a bad file and still loads the good ones', async () => {
    render(<App />);
    await upload(makeCsvFile('broken.csv', 'not,a,spectrum\n1,2,3'), makeValidFile('Sample A'));
    expect(await screen.findByRole('alert')).toHaveTextContent('broken.csv');
    expect(screen.getByRole('heading', { name: 'File 1: Sample A' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /broken/ })).not.toBeInTheDocument();
  });

  it('only shows the comparison chart once 2 files are ticked', async () => {
    render(<App />);
    await upload(makeValidFile('Sample A'), makeValidFile('Sample B'));
    const compareBoxes = await screen.findAllByRole('checkbox', { name: 'Compare' });
    const countCharts = () => screen.getAllByRole('img').length;

    expect(screen.getByText(/at least 2 files/)).toBeInTheDocument();
    expect(countCharts()).toBe(2);

    await userEvent.click(compareBoxes[0]);
    expect(screen.getByText(/at least 2 files/)).toBeInTheDocument();

    await userEvent.click(compareBoxes[1]);
    expect(screen.queryByText(/at least 2 files/)).not.toBeInTheDocument();
    expect(countCharts()).toBe(3);
  });

  it('removing a ticked file also removes it from the comparison', async () => {
    render(<App />);
    await upload(makeValidFile('Sample A'), makeValidFile('Sample B'));
    for (const checkbox of await screen.findAllByRole('checkbox', { name: 'Compare' })) {
      await userEvent.click(checkbox);
    }
    const firstSection = screen
      .getByRole('heading', { name: 'File 1: Sample A' })
      .closest('section')!;
    await userEvent.click(within(firstSection).getByRole('button', { name: 'Remove' }));

    expect(screen.queryByText('Sample A', { exact: false })).not.toBeInTheDocument();
    expect(screen.getByText(/at least 2 files/)).toBeInTheDocument();
  });

  it('loads the two lab sample files', async () => {
    render(<App />);
    await userEvent.click(screen.getByRole('button', { name: 'Load sample files' }));
    expect(screen.getByRole('heading', { name: 'File 1: Sample 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'File 2: Sample 2' })).toBeInTheDocument();
  });
});
