import type { Season } from '../../../../shared/types';
import ChristmasAnimation from './ChristmasAnimation';
import EasterAnimation from './EasterAnimation';
import './seasonal.css';

export default function SeasonalLayer({ season, paused }: { season: Season; paused: boolean }) {
  return (
    <div className={`seasonal-layer seasonal-layer--${season}`} aria-hidden="true">
      {season === 'christmas' ? (
        <ChristmasAnimation paused={paused} />
      ) : (
        <EasterAnimation paused={paused} />
      )}
    </div>
  );
}
