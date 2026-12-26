import { useParams } from 'react-router-dom';
import { TitleScreen } from '../components/TitleScreen';

export function Component() {
  const { id } = useParams();
  return <TitleScreen key={id} type="movie" id={Number(id)} />;
}
