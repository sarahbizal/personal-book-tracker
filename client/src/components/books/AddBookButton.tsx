import Button from "../layout/Button";

interface AddBookButtonProps {
  onClick: () => void;
}

function AddBookButton({ onClick }: AddBookButtonProps) {
  return (
    <Button variant="primary" opensDialog onClick={onClick}>
      Add a book
    </Button>
  );
}

export default AddBookButton;
