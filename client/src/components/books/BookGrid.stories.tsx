import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect } from "storybook/test";
import BookGrid from "./BookGrid";
import { EMBLEM_PATHS } from "./clothCovers";

const meta: Meta<typeof BookGrid> = {
  component: BookGrid,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof BookGrid>;

export const Primary: Story = {
  args: {
    books: [
      {
        id: 1,
        title: "Title One",
        author: "Author One",
        genre: "Fantasy",
        readStatus: "read",
        emblem: null,
        synopsis: null,
        seriesId: null,
        seriesPosition: null,
      },
      {
        id: 2,
        title: "Title Two",
        author: "Author Two",
        genre: "Horror",
        readStatus: "want to read",
        emblem: "teacup",
        synopsis: null,
        seriesId: null,
        seriesPosition: null,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const drawings = canvasElement.querySelectorAll("svg path");
    await expect(drawings[0]).toHaveAttribute("d", EMBLEM_PATHS.flame);
    await expect(drawings[1]).toHaveAttribute("d", EMBLEM_PATHS.teacup);
  },
};

export const Empty: Story = {
  args: {
    books: [],
  },
};
