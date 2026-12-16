import { useId, useRef } from "react";
import Button from "../layout/Button";

interface TagInputProps {
  label: string;
  //Like "trope", for the button names
  itemName: string;
  text: string;
  names: string[];
  suggestions: string[];
  onChangeText: (text: string) => void;
  onAdd: () => void;
  onRemove: (name: string) => void;
}

function TagInput({
  label,
  itemName,
  text,
  names,
  suggestions,
  onChangeText,
  onAdd,
  onRemove,
}: TagInputProps) {
  const suggestionsId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    //Enter would submit the whole form
    e.preventDefault();
    onAdd();
  };

  //The clicked button disappears or the box empties, so the keyboard focus goes back to the box
  const handleAdd = () => {
    onAdd();
    inputRef.current?.focus();
  };

  const handleRemove = (name: string) => {
    onRemove(name);
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <label className="field-label flex-1">
          {label}
          <input
            ref={inputRef}
            type="text"
            //The server's limit
            maxLength={50}
            list={suggestionsId}
            value={text}
            onChange={(e) => onChangeText(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </label>
        <Button ariaLabel={`Add ${itemName}`} onClick={handleAdd}>
          Add
        </Button>
      </div>
      <datalist id={suggestionsId}>
        {suggestions.map((suggestion) => (
          <option key={suggestion} value={suggestion} />
        ))}
      </datalist>
      {names.length > 0 && (
        <ul aria-label={label} className="flex flex-wrap gap-2">
          {names.map((name) => (
            <li key={name} className="max-w-full">
              <button
                type="button"
                aria-label={`Remove ${name}`}
                onClick={() => handleRemove(name)}
                className="border-muted hover:bg-page flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-sm border px-3 text-left text-base"
              >
                <span className="min-w-0 wrap-break-word">{name}</span>
                <span>✕</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default TagInput;
