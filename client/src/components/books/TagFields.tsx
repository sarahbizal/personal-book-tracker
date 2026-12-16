import { addTag } from "../../bookForm";
import {
  AUTHOR_IDENTITIES,
  SEASONS,
  type Tag,
  type TagFormValues,
  type TagType,
} from "../../types/book";
import TagCheckboxes from "./TagCheckboxes";
import TagInput from "./TagInput";

interface TagFieldsProps {
  values: TagFormValues;
  suggestions: Tag[];
  onChange: (values: TagFormValues) => void;
}

function namesOf(tags: Tag[], type: TagType) {
  return tags.filter((tag) => tag.type === type).map((tag) => tag.name);
}

function TagFields({ values, suggestions, onChange }: TagFieldsProps) {
  const { tags } = values;

  const removeTag = (type: TagType, name: string) => {
    onChange({
      ...values,
      tags: tags.filter((tag) => tag.type !== type || tag.name !== name),
    });
  };

  const toggleTag = (type: TagType, name: string) => {
    if (namesOf(tags, type).includes(name)) {
      removeTag(type, name);
    } else {
      onChange({ ...values, tags: addTag(tags, { type, name }) });
    }
  };

  return (
    <details>
      <summary className="cursor-pointer py-2 text-xl font-medium">
        Tags (optional)
        {tags.length > 0 && (
          <span className="text-muted text-base"> · {tags.length} chosen</span>
        )}
      </summary>
      <div className="flex flex-col gap-4 pt-3">
        <TagCheckboxes
          label="Season"
          options={SEASONS}
          selectedOptions={namesOf(tags, "season")}
          onToggleOption={(name) => toggleTag("season", name)}
        />
        <TagCheckboxes
          label="Author identity"
          options={AUTHOR_IDENTITIES}
          selectedOptions={namesOf(tags, "author identity")}
          onToggleOption={(name) => toggleTag("author identity", name)}
        />
        <TagInput
          label="Tropes"
          itemName="trope"
          text={values.trope}
          names={namesOf(tags, "trope")}
          suggestions={namesOf(suggestions, "trope")}
          onChangeText={(trope) => onChange({ ...values, trope })}
          onAdd={() =>
            onChange({
              ...values,
              tags: addTag(tags, { type: "trope", name: values.trope }),
              trope: "",
            })
          }
          onRemove={(name) => removeTag("trope", name)}
        />
        <TagInput
          label="Moods"
          itemName="mood"
          text={values.mood}
          names={namesOf(tags, "mood")}
          suggestions={namesOf(suggestions, "mood")}
          onChangeText={(mood) => onChange({ ...values, mood })}
          onAdd={() =>
            onChange({
              ...values,
              tags: addTag(tags, { type: "mood", name: values.mood }),
              mood: "",
            })
          }
          onRemove={(name) => removeTag("mood", name)}
        />
      </div>
    </details>
  );
}

export default TagFields;
