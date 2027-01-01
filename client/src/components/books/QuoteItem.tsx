import Button from "../layout/Button";

interface QuoteItemProps {
  text: string;
  page: number | null;
  //Left out for viewers, which hides the button
  onEdit?: () => void;
  isEditDisabled: boolean;
}

function QuoteItem({ text, page, onEdit, isEditDisabled }: QuoteItemProps) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="border-gold flex min-w-0 flex-[1_1_16rem] flex-col gap-1 border-l-2 pl-4">
        {/* pre-line keeps the line breaks I typed, like in a poem */}
        <blockquote className="max-w-[60ch] wrap-break-word whitespace-pre-line">
          {text}
        </blockquote>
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
