import type { Season } from '../../../../shared/types';
import ChristmasAnimation from './ChristmasAnimation';
import EasterAnimation from './EasterAnimation';
import NewYearAnimation from './NewYearAnimation';
import './seasonal.css';

const ANIMATIONS: Record<Season, (props: { paused: boolean }) => JSX.Element> = {
  christmas: ChristmasAnimation,
  newyear: NewYearAnimation,
  easter: EasterAnimation,
};

export default function SeasonalLayer({ season, paused }: { season: Season; paused: boolean }) {
  const Animation = ANIMATIONS[season];
  return (
    <div className={`seasonal-layer seasonal-layer--${season}`} aria-hidden="true">
      <Animation paused={paused} />
    </div>
  );
}
