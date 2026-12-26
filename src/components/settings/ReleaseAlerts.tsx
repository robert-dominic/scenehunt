import { canNotify, setReleaseAlerts, useBackgroundChecks } from '../../store/releases';
import { useSettings } from '../../store/settings';
import { Toggle } from '../ui/Toggle';

/** The alerts switch, with an honest note on what this browser can do. */
export function ReleaseAlerts() {
  const { notify } = useSettings();
  const background = useBackgroundChecks();
  let help = 'Get a notification when new movies come out or something on your watchlist is released.';
  if (!canNotify) help = 'This browser does not support notifications. New releases still show on the bell.';
  else if (notify && background) help = 'On. SceneHunt checks about once a day, even while it is closed.';
  else if (notify) help = 'On while SceneHunt is open. For alerts when it is closed, install it with Chrome or Edge.';
  return (
    <Toggle label="New release alerts" help={help} checked={notify} disabled={!canNotify} onChange={(on) => void setReleaseAlerts(on)} />
  );
}
