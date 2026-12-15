import { getClothCover } from "./clothCovers";

interface ClothCoverProps {
  id: number;
  title: string;
  author: string;
}

//Fills the width it's given. The text is sized in cqw (% of the cover's width) so it scales with the cover
function ClothCover({ id, title, author }: ClothCoverProps) {
  const { color, emblem } = getClothCover(id);

  return (
    //Hidden from screen readers because the title and author are always written next to it
    <div aria-hidden="true" className="@container w-full">
      <div
        className="aspect-2/3 border-l-[6cqw] border-black/25 p-[4cqw] shadow-lg shadow-black/40"
        style={{ backgroundColor: color }}
      >
        <div className="border-gold text-gold flex h-full flex-col items-center gap-[4cqw] border p-[5cqw] text-center">
          <p className="line-clamp-4 w-full shrink-0 text-[10cqw] leading-tight font-medium wrap-break-word">
            {title}
          </p>
          <svg
            viewBox="44 104 112 112"
            className="min-h-0 w-1/2 flex-1 fill-none stroke-current stroke-[2.6]"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={emblem} />
          </svg>
          <p className="line-clamp-2 w-full shrink-0 text-[7cqw] leading-tight wrap-break-word">
            {author}
          </p>
        </div>
      </div>
    </div>
  );
}

export default ClothCover;
