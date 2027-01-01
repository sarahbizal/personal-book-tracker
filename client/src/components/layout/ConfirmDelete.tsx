import { useState, type ReactNode } from "react";
import Button from "./Button";
import ErrorMessage from "./ErrorMessage";

interface ConfirmDeleteProps {
  //The question, and what can't be undone
  children: ReactNode;
  onDelete: () => Promise<void>;
  onKeep: () => void;
}

//Outside the component so it's the same function every render. Otherwise React would call it again each time
const focusOnMount = (element: HTMLElement | null) => element?.focus();

//Show this instead of the form, because pressing Enter in a field could still save it
function ConfirmDelete({ children, onDelete, onKeep }: ConfirmDeleteProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setError(null);
    setIsDeleting(true);
    try {
      await onDelete();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-7">
      {/* The button that had focus is gone, so this keeps keyboard and screen reader users in place */}
      <p ref={focusOnMount} tabIndex={-1}>
        {children}
      </p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" isDisabled={isDeleting} onClick={handleDelete}>
          {isDeleting ? "Deleting..." : "Yes, delete it"}
        </Button>
        <Button isDisabled={isDeleting} onClick={onKeep}>
          Keep it
        </Button>
      </div>
    </div>
  );
}

export default ConfirmDelete;
