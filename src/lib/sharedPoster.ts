/**
 * Poster-to-detail shared element. Exactly one element may carry the "poster"
 * transition name at a time, so the tapped card claims it from anything else.
 */

/** The card last tapped for each title, so Back can return the poster to it. */
const tapped = new Map<string, string>();

export const wasTapped = (titleKey: string, cardId: string) => tapped.get(titleKey) === cardId;

export function claimSharedPoster(titleKey: string, cardId: string, poster: HTMLElement | null) {
  tapped.set(titleKey, cardId);
  document.querySelectorAll<HTMLElement>('[data-shared-poster]').forEach((el) => {
    el.style.viewTransitionName = '';
  });
  if (poster) poster.style.viewTransitionName = 'poster';
}
