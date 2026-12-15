interface StarsProps {
  rating: number;
}

const STARS = [1, 2, 3, 4, 5];

//Hidden from screen readers because the rating is always written next to it
function Stars({ rating }: StarsProps) {
  return (
    <span aria-hidden="true" className="text-gold flex gap-1">
      {STARS.map((star) => (
        <svg
          key={star}
          viewBox="0 0 20 20"
          className={`size-5.5 stroke-current stroke-[1.3] ${star <= rating ? "fill-current" : "fill-none"}`}
        >
          <path d="M10,1.5 L12.5,7.3 L18.8,7.9 L14,12 L15.5,18.2 L10,14.9 L4.5,18.2 L6,12 L1.2,7.9 L7.5,7.3Z" />
        </svg>
      ))}
    </span>
  );
}

export default Stars;
