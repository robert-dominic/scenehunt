import { isChristmas } from '../lib/season';
import { useSettings } from '../store/settings';

export const useFestive = () => useSettings().festive && isChristmas;
