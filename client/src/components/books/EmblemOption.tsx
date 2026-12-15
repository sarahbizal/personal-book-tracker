import type { Emblem } from "../../types/book";
import EmblemIcon from "./EmblemIcon";

//The emblem is called coil in the database
const LABELS: Partial<Record<Emblem, string>> = { coil: "serpent" };

interface EmblemOptionProps {
  emblem: Emblem | null;
  groupName: string;
  isSelected: boolean;
  onSelect: () => void;
}

function EmblemOption({
  emblem,
  groupName,
  isSelected,
  onSelect,
}: EmblemOptionProps) {
  return (
    //High contrast mode removes backgrounds, so the selected tile opts out to keep its gold
    <label className="border-line forced-colors:has-checked:forced-color-adjust-none has-checked:bg-gold has-checked:text-page not-has-checked:hover:bg-page has-focus-visible:outline-gold relative flex min-h-11 flex-col items-center justify-center rounded-sm border p-1.5 text-center text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
      {/* Invisible but still covers the tile, so clicks and the keyboard work like any radio button */}
      <input
        type="radio"
        name={groupName}
        checked={isSelected}
        onChange={onSelect}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
      {emblem && (
        <EmblemIcon
          name={emblem}
          //Gold would disappear on the selected tile's gold background
          className={`size-11 stroke-3 forced-colors:text-current ${isSelected ? "text-page" : "text-gold"}`}
        />
      )}
      <span className="first-letter:uppercase">
        {emblem ? (LABELS[emblem] ?? emblem) : "Surprise me"}
      </span>
    </label>
  );
}

export default EmblemOption;
