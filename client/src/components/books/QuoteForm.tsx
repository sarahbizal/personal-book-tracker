import { useState } from "react";
import type { Quote, QuoteValues } from "../../types/book";
import Button from "../layout/Button";
import ConfirmDelete from "../layout/ConfirmDelete";
import ErrorMessage from "../layout/ErrorMessage";

interface QuoteFormProps {
  //Both are left out when adding a new quote
  quote?: Quote;
  onDelete?: () => Promise<void>;
  onSubmit: (values: QuoteValues) => Promise<void>;
  onCancel: () => void;
}

function QuoteForm({ quote, onDelete, onSubmit, onCancel }: QuoteFormProps) {
  const [text, setText] = useState(quote?.text ?? "");
  const [page, setPage] = useState(String(quote?.page ?? ""));
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  //Stays false until I click "Keep it", so opening the form doesn't focus the delete button
  const [hasKept, setHasKept] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    //required lets a textarea with only spaces through
    const trimmed = text.trim();
    if (!trimmed) {
      setError("A quote needs some text");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ text: trimmed, page: page ? Number(page) : null });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAskDelete = () => {
    setError(null);
    setIsConfirmingDelete(true);
  };

  const handleKeep = () => {
    setIsConfirmingDelete(false);
    setHasKept(true);
  };

  if (onDelete && isConfirmingDelete) {
    return (
      <ConfirmDelete onDelete={onDelete} onKeep={handleKeep}>
        Delete this quote? It can't be brought back.
      </ConfirmDelete>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      <div className="flex flex-col gap-4">
        <label className="field-label">
          Quote
          <textarea
            rows={5}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <label className="field-label sm:max-w-48">
          Page (optional)
          <input
            type="number"
            min={1}
            step={1}
            value={page}
            onChange={(e) => setPage(e.target.value)}
          />
        </label>
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {/* Disabled while saving so a double click can't add the quote twice */}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" isDisabled={isSubmitting}>
          {isSubmitting ? "Saving..." : quote ? "Save changes" : "Save quote"}
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
        {onDelete && (
          <div className="ml-auto">
            <Button
              isDisabled={isSubmitting}
              isFocusedOnMount={hasKept}
              onClick={handleAskDelete}
            >
              Delete quote
            </Button>
          </div>
        )}
      </div>
    </form>
  );
}

export default QuoteForm;
