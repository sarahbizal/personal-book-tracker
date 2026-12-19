import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, within } from "storybook/test";
import SeriesDetail from "./SeriesDetail";

const book = {
  author: "Tamsyn Muir",
  readStatus: "read" as const,
  emblem: null,
};

const meta: Meta<typeof SeriesDetail> = {
  component: SeriesDetail,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
  args: {
    series: {
      id: 1,
      name: "The Locked Tomb",
      rating: 5,
      review: null,
      //10 / 3, which has to show rounded
      averageRating: 3.3333333333333335,
      books: [
        {
          ...book,
          id: 1,
          title: "Gideon the Ninth",
          seriesPosition: 1,
          latestRating: 5,
        },
        {
          ...book,
          id: 2,
          title: "Harrow the Ninth",
          seriesPosition: 2,
          latestRating: 4,
        },
        {
          ...book,
          id: 3,
          title: "Nona the Ninth",
          readStatus: "reading",
          seriesPosition: 3,
          latestRating: 1,
        },
        {
          ...book,
          id: 4,
          title: "The Unwanted Guest",
          readStatus: "want to read",
          seriesPosition: null,
          latestRating: null,
        },
      ],
    },
  },
};
export default meta;

type Story = StoryObj<typeof SeriesDetail>;

export const Scored: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { level: 1, name: "The Locked Tomb" }),
    ).toBeVisible();
    const scoreRow = within(
      canvas.getByText("My score").parentElement!,
    );
    await expect(scoreRow.getByText("5 out of 5")).toBeVisible();
    await expect(
      canvas.getByText("Average of the books: 3.3 out of 5"),
    ).toBeVisible();

    const links = canvas.getAllByRole("link");
    await expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/books/1",
      "/books/2",
      "/books/3",
      "/books/4",
    ]);
    await expect(links[1]).toHaveTextContent("Book 2");
    await expect(links[1]).toHaveTextContent("4 out of 5");
    await expect(links[2]).toHaveTextContent("reading");
    await expect(links[3]).toHaveTextContent("want to read");
    //No number and no stars, so neither line shows
    await expect(links[3]).not.toHaveTextContent(/Book \d|out of 5/);
  },
};

export const WithReview: Story = {
  args: {
    series: {
      id: 1,
      name: "The Locked Tomb",
      rating: 5,
      review: "Funny and sad at once.\n\nHarrow was my favorite.",
      averageRating: 5,
      books: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("heading", { name: "Overall Review" }),
    ).toBeVisible();
    //toHaveTextContent would squash the line breaks, so this checks the text itself
    await expect(canvas.getByText(/Funny and sad at once/).textContent).toBe(
      "Funny and sad at once.\n\nHarrow was my favorite.",
    );
  },
};

export const NotScoredYet: Story = {
  args: {
    series: {
      id: 1,
      name: "The Locked Tomb",
      rating: null,
      review: null,
      averageRating: null,
      books: [
        {
          ...book,
          id: 1,
          title: "Gideon the Ninth",
          readStatus: "want to read",
          seriesPosition: 1,
          latestRating: null,
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Not rated yet")).toBeVisible();
    await expect(
      canvas.queryByRole("heading", { name: "Overall Review" }),
    ).not.toBeInTheDocument();
    await expect(
      canvas.getByText("No book in this series has stars yet"),
    ).toBeVisible();
  },
};

export const NoBooks: Story = {
  args: {
    series: {
      id: 1,
      name: "Leftover Series",
      rating: null,
      review: null,
      averageRating: null,
      books: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No books in this series yet")).toBeVisible();
    await expect(canvas.queryByRole("link")).not.toBeInTheDocument();
  },
};
