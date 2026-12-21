import type { ManualSeason, Season, SeasonWindow } from '../../../shared/types';
import { useSaveSeasonalSettings, useSeasonalStatus } from '../api/queries';

const SEASON_LABELS: Record<Season, string> = {
  christmas: 'Weihnachten',
  newyear: 'Neujahr',
  easter: 'Ostern',
};

const MANUAL_OPTIONS: { value: ManualSeason; label: string }[] = [
  { value: 'none', label: 'Keine manuelle Aktivierung' },
  { value: 'christmas', label: 'Weihnachten jetzt anzeigen' },
  { value: 'newyear', label: 'Neujahr jetzt anzeigen' },
  { value: 'easter', label: 'Ostern jetzt anzeigen' },
];

function formatDate(date: string): string {
  const [year, month, day] = date.split('-');
  return `${day}.${month}.${year}`;
}

function formatWindow(window: SeasonWindow): string {
  return `${formatDate(window.start)} – ${formatDate(window.end)}`;
}

export default function SeasonalAnimationsPage() {
  const status = useSeasonalStatus();
  const save = useSaveSeasonalSettings();
  const data = status.data;

  return (
    <div className="admin-page">
      <h1>Saisonale Animationen</h1>
      <p className="admin-attribution">
        Während Abfahrten und Veranstaltungen angezeigt werden, kann eine saisonale Animation
        eingeblendet werden: zur Weihnachtszeit fallender Schnee mit vorbeifliegendem
        Weihnachtsmann, zum Jahreswechsel ein Feuerwerk und zur Osterzeit eine Wiese mit bunten
        Eiern, die ein Osterhase einsammelt.
      </p>

      {!data ? (
        <p>Wird geladen…</p>
      ) : (
        <>
          <div className="admin-season-status">
            {data.activeSeason ? (
              <p className="admin-success">
                Aktiv: <strong>{SEASON_LABELS[data.activeSeason]}</strong>
                {data.activeSource === 'manual' ? ' (manuell aktiviert)' : ' (automatisch)'}
              </p>
            ) : (
              <p>Derzeit ist keine saisonale Animation aktiv.</p>
            )}
          </div>

          <h2>Automatische Aktivierung</h2>
          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={data.autoEnabled}
              disabled={save.isPending}
              onChange={(e) => save.mutate({ autoEnabled: e.target.checked })}
            />
            Animationen automatisch zur jeweiligen Saison anzeigen
          </label>
          <ul className="admin-season-windows">
            <li>
              Weihnachtszeit: {formatWindow(data.windows.christmas)}
              <span className="admin-attribution"> (jedes Jahr 17.–27. Dezember)</span>
            </li>
            <li>
              Jahreswechsel: {formatWindow(data.windows.newyear)}
              <span className="admin-attribution">
                {' '}
                (30. Dezember bis einschließlich zweitem Werktag Mo–Fr im neuen Jahr, Neujahr zählt
                nicht)
              </span>
            </li>
            <li>
              Osterzeit: {formatWindow(data.windows.easter)}
              <span className="admin-attribution">
                {' '}
                (eine Woche vor Karfreitag bis Ostermontag)
              </span>
            </li>
          </ul>

          <h2>Manuelle Aktivierung</h2>
          <p className="admin-attribution">
            Eine manuelle Auswahl hat Vorrang vor der automatischen Aktivierung und bleibt aktiv,
            bis sie hier wieder zurückgesetzt wird.
          </p>
          {MANUAL_OPTIONS.map((option) => (
            <label key={option.value} className="admin-checkbox">
              <input
                type="radio"
                name="manualSeason"
                checked={data.manualSeason === option.value}
                disabled={save.isPending}
                onChange={() => save.mutate({ manualSeason: option.value })}
              />
              {option.label}
            </label>
          ))}

          {save.isError && (
            <p className="admin-error">
              Speichern fehlgeschlagen: {(save.error as Error)?.message}
            </p>
          )}
          <p className="admin-attribution">
            Änderungen werden sofort gespeichert und erscheinen innerhalb einer Minute auf dem
            Infoscreen.
          </p>
        </>
      )}
    </div>
  );
}
