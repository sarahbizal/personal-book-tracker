import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import BookCard from "./BookCard";

const meta: Meta<typeof BookCard> = {
  component: BookCard,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <div className="w-48">
          <Story />
        </div>
      </MemoryRouter>
    ),
  ],
  args: {
    id: 1,
    title: "Title",
    author: "Author",
    genre: "Genre",
    readStatus: "reading",
    emblem: null,
  },
};
export default meta;

type Story = StoryObj<typeof BookCard>;

export const Primary: Story = {};
