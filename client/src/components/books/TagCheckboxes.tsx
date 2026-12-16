interface TagCheckboxesProps {
  label: string;
  options: string[];
  selectedOptions: string[];
  onToggleOption: (option: string) => void;
}

function TagCheckboxes({
  label,
  options,
  selectedOptions,
  onToggleOption,
}: TagCheckboxesProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-muted text-base">{label}</legend>
      <div className="flex flex-wrap gap-x-5">
        {options.map((option) => (
          <label key={option} className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              checked={selectedOptions.includes(option)}
              onChange={() => onToggleOption(option)}
              className="accent-gold size-5 min-h-0 p-0"
            />
            <span className="first-letter:uppercase">{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default TagCheckboxes;
