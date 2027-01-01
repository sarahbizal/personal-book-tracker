import { useState } from "react";
import Button from "../layout/Button";

interface QuoteItemProps {
  text: string;
  page: number | null;
  //Left out for viewers, which hides the button
  onEdit?: () => void;
  isEditDisabled: boolean;
}

const MAX_COLLAPSED_LENGTH = 150;

//Drops the last word, since the cut usually lands in the middle of it
function shorten(text: string) {
  return `${text.slice(0, MAX_COLLAPSED_LENGTH).replace(/\s+\S*$/, "")}…`;
}

function QuoteItem({ text, page, onEdit, isEditDisabled }: QuoteItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const isLong = text.length > MAX_COLLAPSED_LENGTH;
  const toggleLabel = isExpanded ? "Show less" : "Show more";

  const handleToggle = () => {
    setIsExpanded((prev) => !prev);
  };

  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="border-gold flex min-w-0 flex-[1_1_16rem] flex-col gap-1 border-l-2 pl-4">
        {/* pre-line keeps the line breaks I typed, like in a poem */}
        <blockquote className="max-w-[60ch] wrap-break-word whitespace-pre-line">
          {isLong && !isExpanded ? shorten(text) : text}
        </blockquote>
        {isLong && (
          <button
            type="button"
            aria-expanded={isExpanded}
            //The start of the quote tells these buttons apart too
            aria-label={`${toggleLabel}: ${text.slice(0, 40)}`}
            onClick={handleToggle}
            className="text-gold cursor-pointer self-start py-1 underline underline-offset-4"
          >
            {toggleLabel}
          </button>
        )}
        {page !== null && <p className="text-muted">Page {page}</p>}
      </div>
      {onEdit && (
        <Button
          opensDialog
          //The start of the quote tells the edit buttons apart
          ariaLabel={`Edit quote: ${text.slice(0, 40)}`}
          isDisabled={isEditDisabled}
          onClick={onEdit}
        >
          Edit quote
        </Button>
      )}
    </li>
  );
}

export default QuoteItem;
