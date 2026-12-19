import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";
import type { Book } from "../../types/book";
import BookGrid from "./BookGrid";
import { EMBLEM_PATHS, getClothCover } from "./clothCovers";

const meta: Meta<typeof BookGrid> = {
  component: BookGrid,
  args: { series: [], isGroupingSeries: true },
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
type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

const book = (
  id: number,
  title: string,
  seriesId: number | null = null,
  seriesPosition: number | null = null,
): Book => ({
  id,
  title,
  author: "Tamsyn Muir",
  genre: "Fantasy",
  readStatus: "read",
  emblem: null,
  synopsis: null,
  seriesId,
  seriesPosition,
});

//In the server's author-then-title order, with Gideon left out like a filter would
const LOCKED_TOMB = [
  book(10, "Alecto the Ninth", 1, 4),
  book(11, "A Single Book"),
  book(12, "Harrow the Ninth", 1, 2),
  book(13, "Nona the Ninth", 1, 3),
  book(14, "Princess Floralinda", 2, 1),
];
const SERIES = [
  { id: 1, name: "The Locked Tomb", bookCount: 3 },
  { id: 2, name: "Floralinda", bookCount: 1 },
];

const cardTitles = (canvas: Canvas) =>
  canvas
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);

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

export const GroupsSeries: Story = {
  args: { books: LOCKED_TOMB, series: SERIES },
  play: async ({ canvas }) => {
    //The series sits where Alecto was, and the one-book series stays a book card
    await expect(cardTitles(canvas)).toEqual([
      "The Locked Tomb",
      "A Single Book",
      "Princess Floralinda",
    ]);
    const card = canvas.getByRole("link", { name: /The Locked Tomb/ });
    await expect(card).toHaveAttribute("href", "/series/1");
    await expect(within(card).getByText("Series · 3 books")).toBeVisible();
    //Harrow is the lowest-numbered book here, so its cover goes on top
    await expect(getClothCover(12).emblem).not.toBe(getClothCover(10).emblem);
    await expect(card.querySelector("svg path")).toHaveAttribute(
      "d",
      EMBLEM_PATHS[getClothCover(12).emblem],
    );
  },
};

export const CountsOnlyMatchingBooks: Story = {
  args: {
    books: [LOCKED_TOMB[2]],
    series: SERIES,
  },
  play: async ({ canvas }) => {
    await expect(cardTitles(canvas)).toEqual(["The Locked Tomb"]);
    await expect(canvas.getByText("Series · 1 matching book")).toBeVisible();
  },
};

export const TitleSearchShowsBooks: Story = {
  args: { books: LOCKED_TOMB, series: SERIES, isGroupingSeries: false },
  play: async ({ canvas }) => {
    await expect(cardTitles(canvas)).toEqual(
      LOCKED_TOMB.map(({ title }) => title),
    );
  },
};

//Right after adding a book, the books can come back before the series total catches up
export const StaleTotalSaysAllBooks: Story = {
  args: {
    books: [LOCKED_TOMB[0], LOCKED_TOMB[2], LOCKED_TOMB[3]],
    series: [{ id: 1, name: "The Locked Tomb", bookCount: 2 }],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Series · 3 books")).toBeVisible();
  },
};

export const UnnumberedBooksGoLastForCover: Story = {
  args: {
    books: [book(20, "Anthology", 1), book(21, "Gideon the Ninth", 1, 1)],
    series: SERIES,
  },
  play: async ({ canvas }) => {
    const card = canvas.getByRole("link", { name: /The Locked Tomb/ });
    await expect(getClothCover(21).emblem).not.toBe(getClothCover(20).emblem);
    await expect(card.querySelector("svg path")).toHaveAttribute(
      "d",
      EMBLEM_PATHS[getClothCover(21).emblem],
    );
  },
};

//Like when GET /series fails
export const UnknownSeriesShowsBooks: Story = {
  args: { books: LOCKED_TOMB, series: [] },
  play: async ({ canvas }) => {
    await expect(cardTitles(canvas)).toEqual(
      LOCKED_TOMB.map(({ title }) => title),
    );
  },
};
