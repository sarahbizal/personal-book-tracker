import { toTag, toTagValue } from "../../bookFilters";
import { SEASONS, type Tag, type TagType } from "../../types/book";

interface TypeFilterProps {
  tags: Tag[];
  //Like "season:fall"
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
}

const GROUPS: { type: TagType; label: string }[] = [
  { type: "season", label: "Season" },
  { type: "trope", label: "Trope" },
  { type: "mood", label: "Mood" },
  { type: "author identity", label: "Author identity" },
];

//The server sends the tags in alphabetical order, which is wrong for seasons
function tagsInGroup(tags: Tag[], type: TagType) {
  const group = tags.filter((tag) => tag.type === type);
  return type === "season"
    ? group.sort((a, b) => SEASONS.indexOf(a.name) - SEASONS.indexOf(b.name))
    : group;
}

function TypeFilter({ tags, selectedTag, onSelectTag }: TypeFilterProps) {
  //The server ignores capitalization, so a link can spell the tag differently than my books do
  const matchingTag = tags.find(
    (tag) => toTagValue(tag).toLowerCase() === selectedTag?.toLowerCase(),
  );
  //A link can also have a tag no book uses, and it still has to show as selected
  const unusedTag = selectedTag && !matchingTag ? toTag(selectedTag) : null;
  const shownTags = unusedTag ? [...tags, unusedTag] : tags;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    //"" is the Any option
    onSelectTag(e.target.value === "" ? null : e.target.value);
  };

  return (
    <label className="field-label">
      Type
      <select
        value={matchingTag ? toTagValue(matchingTag) : (selectedTag ?? "")}
        onChange={handleChange}
        //A long trope would otherwise make the dropdown wider than a phone
        className="max-w-60"
      >
        <option value="">Any</option>
        {GROUPS.map(({ type, label }) => {
          const group = tagsInGroup(shownTags, type);
          return (
            group.length > 0 && (
              <optgroup key={type} label={label}>
                {group.map((tag) => (
                  <option key={tag.name} value={toTagValue(tag)}>
                    {tag.name.charAt(0).toUpperCase() + tag.name.slice(1)}
                  </option>
                ))}
              </optgroup>
            )
          );
        })}
      </select>
    </label>
  );
}

export default TypeFilter;
