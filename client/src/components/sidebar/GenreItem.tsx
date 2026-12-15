interface GenreItemProps {
  name: string;
  isSelected: boolean;
  onClick: () => void;
}

function GenreItem({ name, isSelected, onClick }: GenreItemProps) {
  return (
    <li className="max-w-full">
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={onClick}
        className="aria-pressed:bg-gold aria-pressed:text-page not-aria-pressed:hover:bg-panel min-h-11 w-full cursor-pointer rounded-sm px-3.5 py-2 text-left font-medium wrap-break-word"
      >
        {name}
      </button>
    </li>
  );
}

export default GenreItem;
