import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import primaryBookCover from "../../assets/primary-book-cover.jpg";
import BookCard from "./BookCard";

const meta: Meta<typeof BookCard> = {
  component: BookCard,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    id: 1,
    title: "Title",
    author: "Author",
    genre: "Genre",
    readStatus: "reading",
  },
};
export default meta;

type Story = StoryObj<typeof BookCard>;

export const Primary: Story = {
  args: {
    coverImageUrl: primaryBookCover,
  },
};

export const NoCoverImage: Story = {
  args: {
    coverImageUrl: null,
  },
};

export const InvalidCoverUrl: Story = {
  args: {
    coverImageUrl: "image",
  },
};
