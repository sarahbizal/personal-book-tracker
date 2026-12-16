import { useState } from "react";
import { toBookBody, toTags } from "../../bookForm";
import type {
  Book,
  BookChanges,
  BookFormValues,
  Tag,
  TagFormValues,
} from "../../types/book";
import Button from "../layout/Button";
import ErrorMessage from "../layout/ErrorMessage";
import BookFields from "./BookFields";
import TagFields from "./TagFields";

interface EditBookFormProps {
  book: Book;
  tags: Tag[];
  genres: string[];
  tagSuggestions: Tag[];
  onSubmit: (changes: BookChanges) => Promise<void>;
  onCancel: () => void;
}

function EditBookForm({
  book,
  tags,
  genres,
  tagSuggestions,
  onSubmit,
  onCancel,
}: EditBookFormProps) {
  const [values, setValues] = useState<BookFormValues>({
    title: book.title,
    author: book.author,
    genre: book.genre,
    readStatus: book.readStatus,
    emblem: book.emblem,
    synopsis: book.synopsis ?? "",
  });
  const [tagValues, setTagValues] = useState<TagFormValues>({
    tags: tags.map(({ type, name }) => ({ type, name })),
    trope: "",
    mood: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await onSubmit({ ...toBookBody(values), tags: toTags(tagValues) });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      <BookFields values={values} genres={genres} onChange={setValues} />
      <TagFields
        values={tagValues}
        suggestions={tagSuggestions}
        onChange={setTagValues}
      />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" isDisabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save changes"}
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

export default EditBookForm;
