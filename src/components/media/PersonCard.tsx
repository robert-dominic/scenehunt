import { Link } from 'react-router-dom';
import { Portrait } from './Portrait';

interface PersonCardProps {
  id: number;
  name: string;
  role: string;
  profile: string | null;
}

export const PersonCard = ({ id, name, role, profile }: PersonCardProps) => (
  <Link to={`/person/${id}`} viewTransition className="block rounded-lg transition-transform active:scale-[0.98] hover:brightness-110">
    <Portrait path={profile} name={name} />
    <p className="mt-2 truncate leading-snug font-semibold">{name}</p>
    <p className="truncate text-base text-muted">{role}</p>
  </Link>
);
