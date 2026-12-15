import type { Emblem } from "../../types/book";
import { EMBLEM_PATHS } from "./clothCovers";

interface EmblemIconProps {
  name: Emblem;
  className: string;
}

function EmblemIcon({ name, className }: EmblemIconProps) {
  return (
    <svg
      viewBox="44 104 112 112"
      aria-hidden="true"
      className={`fill-none stroke-current ${className}`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={EMBLEM_PATHS[name]} />
    </svg>
  );
}

export default EmblemIcon;
