import type { Tag } from "../../types/book";

interface TagListProps {
  tags: Tag[];
}

function TagList({ tags }: TagListProps) {
  return (
    <ul aria-label="Tags" className="flex max-w-full flex-wrap gap-2">
      {tags.map((tag) => (
        <li
          key={`${tag.type} ${tag.name}`}
          className="border-line text-muted inline-block max-w-full rounded-sm border px-2.5 py-0.5 text-base wrap-break-word first-letter:uppercase"
        >
          {tag.name}
        </li>
      ))}
    </ul>
  );
}

export default TagList;
