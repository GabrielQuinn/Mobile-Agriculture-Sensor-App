// A round face for a score: happy (good), sad (bad) or neutral (no data).

import type { Score } from '../services/scoreReading';

interface Props {
  score: Score;
  size?: number; // width and height in pixels
}

export default function ResultFace({ score, size = 65 }: Props) {
  // The mouth: curves up for good, down for bad, flat when there's no result.
  const mouth =
    score === 'good'
      ? 'M 30 58 Q 50 76 70 58'
      : score === 'bad'
        ? 'M 30 70 Q 50 52 70 70'
        : 'M 32 64 L 68 64';
  const label =
    score === 'good'
      ? 'Happy face: good result'
      : score === 'bad'
        ? 'Sad face: bad result'
        : 'Neutral face: no result';

  return (
    <svg
      className={`result-face result-face-${score.replace(' ', '-')}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={label}
    >
      <circle cx="50" cy="50" r="48" />
      <circle className="result-face-eye" cx="36" cy="40" r="5" />
      <circle className="result-face-eye" cx="64" cy="40" r="5" />
      <path className="result-face-mouth" d={mouth} />
    </svg>
  );
}
