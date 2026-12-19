// Circular avatar badge with deterministic gradient background and crisp initials.
import { getInitials, avatarGradient } from '../api.js';

export default function Avatar({ name, size = 'md' }) {
  return (
    <span
      className={`avatar avatar--${size}`}
      style={{ background: avatarGradient(name) }}
      title={name}
      aria-label={name}
    >
      {getInitials(name)}
    </span>
  );
}
