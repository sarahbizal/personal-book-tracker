import { useId } from "react";
import { EMBLEMS, type Emblem } from "../../types/book";
import EmblemOption from "./EmblemOption";

interface EmblemPickerProps {
  //null means the cover picks one
  value: Emblem | null;
  onChange: (value: Emblem | null) => void;
}

function EmblemPicker({ value, onChange }: EmblemPickerProps) {
  //Radios with the same name are one group, which is what makes the arrow keys work
  const groupName = useId();

  return (
    <fieldset className="min-w-0">
      <legend className="text-muted mb-1 text-base">Cover emblem</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(4.5rem,100%),1fr))] gap-2">
        <div className="col-span-full">
          <EmblemOption
            emblem={null}
            groupName={groupName}
            isSelected={value === null}
            onSelect={() => onChange(null)}
          />
        </div>
        {EMBLEMS.map((emblem) => (
          <EmblemOption
            key={emblem}
            emblem={emblem}
            groupName={groupName}
            isSelected={value === emblem}
            onSelect={() => onChange(emblem)}
          />
        ))}
      </div>
    </fieldset>
  );
}

export default EmblemPicker;
