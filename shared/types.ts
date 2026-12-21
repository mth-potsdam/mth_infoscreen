interface StopLocation {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export interface Stop extends StopLocation {
  // Which transit modes (e.g. "BUS", "SUBURBAN", "REGIONAL_RAIL") to show
  // departures for at this stop. Empty means unfiltered (show everything).
  selectedModes: string[];
}

export interface NearbyStop extends StopLocation {
  distanceMeters: number;
  // The modes actually served at this stop, as reported by the transit
  // API — used to build the mode picker in the admin panel.
  availableModes: string[];
}

export interface Departure {
  stopId: string;
  stopName: string;
  line: string;
  product: string;
  direction: string;
  plannedWhen: string | null;
  when: string | null;
  delaySeconds: number | null;
  platform: string | null;
  cancelled: boolean;
}

export interface DeparturesResponse {
  generatedAt: string;
  dataAsOf: string | null;
  stale: boolean;
  staleStops: string[];
  refreshIntervalSeconds: number;
  departures: Departure[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string | null;
  end: string | null;
  location: string | null;
  description: string | null;
  // URL to the event's registration page, rendered as a QR code in the
  // detail view. Null when unmapped or empty for this event.
  registrationLink: string | null;
  // Whether this event should appear in the detail-view rotation, driven
  // by an admin-mapped Yes/No column on the Microsoft List.
  showDetails: boolean;
}

export interface EventsResponse {
  generatedAt: string;
  dataAsOf: string | null;
  stale: boolean;
  refreshIntervalSeconds: number;
  // How long the display should show the events overview vs. each
  // showDetails event's own detail page, in seconds. Bundled here (rather
  // than a separate admin-only endpoint) since the public display needs
  // them without authenticating.
  overviewDurationSeconds: number;
  detailDurationSeconds: number;
  events: CalendarEvent[];
}

export type Season = 'christmas' | 'newyear' | 'easter';

export type ManualSeason = Season | 'none';

export interface SeasonalSettings {
  autoEnabled: boolean;
  // Forces a season's animation regardless of date; 'none' leaves it to
  // the automatic trigger (if enabled).
  manualSeason: ManualSeason;
}

// Calendar dates (YYYY-MM-DD, Europe/Berlin), inclusive.
export interface SeasonWindow {
  start: string;
  end: string;
}

export interface SeasonalStatus extends SeasonalSettings {
  activeSeason: Season | null;
  activeSource: 'manual' | 'automatic' | null;
  // The current window if one is running, otherwise the next upcoming one.
  windows: Record<Season, SeasonWindow>;
}

export interface SeasonResponse {
  season: Season | null;
}

export interface FacilityLocation {
  address: string;
  lat: number | null;
  lon: number | null;
}

export interface GraphColumnMapping {
  title: string;
  start: string;
  end: string;
  location: string;
  description: string;
  // Name of a column containing the event's registration link. Empty
  // means not configured (no QR code is shown).
  registrationLink: string;
  // Name of a Yes/No column controlling the detail-view rotation. Empty
  // means not configured (no events get a detail page).
  showDetails: string;
  // Name of a Yes/No column controlling whether an event appears on the
  // infoscreen at all. Empty means not configured (all events are shown,
  // subject only to the date-based filtering).
  visible: string;
}

export interface GraphSettingsPublic {
  // Whether GRAPH_TENANT_ID, GRAPH_CLIENT_ID and GRAPH_CLIENT_SECRET are all
  // set in the environment — these are configured via the .env file, not
  // the admin UI, so their values are never exposed to the client.
  credentialsConfigured: boolean;
  siteId: string | null;
  siteName: string | null;
  listId: string | null;
  listName: string | null;
  columnMapping: GraphColumnMapping | null;
  refreshIntervalSeconds: number;
}

export interface GraphSite {
  id: string;
  name: string;
  webUrl: string;
}

export interface GraphList {
  id: string;
  name: string;
}

export interface GraphColumn {
  name: string;
  displayName: string;
}

export interface TestConnectionResult {
  ok: boolean;
  step?: 'token' | 'site' | 'list' | 'items';
  error?: string;
}

export interface MediaItem {
  id: string;
  filename: string;
  originalName: string;
  type: 'image' | 'video';
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface SlideshowMediaItem {
  id: string;
  filename: string;
  type: 'image' | 'video';
}

export interface SlideshowResponse {
  overviewDurationSeconds: number;
  itemDurationSeconds: number;
  items: SlideshowMediaItem[];
}
