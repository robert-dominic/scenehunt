import { useEffect } from 'react';

export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} | SceneHunt` : 'SceneHunt: find your next movie or show';
  }, [title]);
}
