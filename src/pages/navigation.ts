// The screens of the app. App.tsx shows one at a time.
export type Page = 'dashboard' | 'analysis' | 'summary' | 'results' | 'history';

// Which lab sample(s) the charts show: one of them, or both together.
export type View = 'sample1' | 'sample2' | 'both';
