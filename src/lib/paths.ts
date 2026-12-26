import type { Title } from '../types/tmdb';

export const pathOf = (t: Pick<Title, 'type' | 'id'>) => `/${t.type}/${t.id}`;
