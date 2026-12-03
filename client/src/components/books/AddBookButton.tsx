interface AddBookButtonProps {
  onClick: () => void;
}

function AddBookButton({ onClick }: AddBookButtonProps) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={onClick}>
      Add a book
    </button>
  );
}

export default AddBookButton;
