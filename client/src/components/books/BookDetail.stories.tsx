import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";
import { expect, fn, within } from "storybook/test";
import BookDetail from "./BookDetail";

const book = {
  id: 1,
  title: "Title",
  author: "Author",
  genre: "Fantasy",
  readStatus: "read" as const,
  emblem: null,
  synopsis: null,
  seriesId: null,
  seriesPosition: null,
  quotes: [],
  tags: [],
  series: null,
};

const noSections = { liked: null, disliked: null, moreLess: null };

const meta: Meta<typeof BookDetail> = {
  component: BookDetail,
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
};
export default meta;

type Story = StoryObj<typeof BookDetail>;

export const WithRatings: Story = {
  args: {
    book: {
      ...book,
      ratings: [
        {
          id: 2,
          rating: 5,
          dateFinished: "2025-06-15",
          bookReviewText: "Even better the second time",
          liked: "The worms",
          disliked: null,
          moreLess: "More of Alia",
        },
        {
          id: 1,
          rating: 4,
          dateFinished: null,
          bookReviewText: null,
          ...noSections,
        },
        //What a viewer gets for a rating that only has review text
        {
          id: 3,
          rating: null,
          dateFinished: null,
          bookReviewText: null,
          ...noSections,
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    const [reread, undated, reviewOnly] = canvas.getAllByRole("listitem");
    await expect(reread).toHaveTextContent("5 out of 5");
    //The day must not shift back one in time zones behind UTC
    await expect(reread).toHaveTextContent(/Finished .*15/);
    const rereadView = within(reread);
    await expect(
      rereadView.getByRole("heading", { name: "Overall Review" }),
    ).toBeVisible();
    await expect(reread).toHaveTextContent("Even better the second time");
    await expect(
      rereadView.getByRole("heading", { name: "Liked" }),
    ).toBeVisible();
    await expect(reread).toHaveTextContent("The worms");
    await expect(reread).toHaveTextContent("More of Alia");
    //An empty section gets no heading
    await expect(
      rereadView.queryByRole("heading", { name: "Disliked" }),
    ).toBeNull();
    await expect(undated).toHaveTextContent(/^4 out of 5$/);
    await expect(reviewOnly).toHaveTextContent("No stars or finish date");
  },
};

export const WithTags: Story = {
  args: {
    book: {
      ...book,
      ratings: [],
      tags: [
        { type: "author identity", name: "BIPOC" },
        { type: "mood", name: "Cozy" },
        { type: "season", name: "fall" },
        { type: "trope", name: "Found family" },
      ],
    },
  },
  play: async ({ canvas }) => {
    const tags = canvas.getByRole("list", { name: "Tags" });
    await expect(tags).toHaveTextContent("BIPOCCozyfallFound family");
    //Between the title and the author
    await expect(tags.previousElementSibling).toHaveTextContent("Title");
    await expect(tags.nextElementSibling).toHaveTextContent("Author");
  },
};

export const FiveStarsGetsFeather: Story = {
  args: {
    book: {
      ...book,
      ratings: [
        {
          id: 2,
          rating: 4,
          dateFinished: "2025-06-15",
          bookReviewText: null,
          ...noSections,
        },
        {
          id: 1,
          rating: 5,
          dateFinished: "2020-06-15",
          bookReviewText: null,
          ...noSections,
        },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("img")).toBeVisible();
  },
};

export const FourStarsHasNoFeather: Story = {
  args: {
    book: {
      ...book,
      ratings: [
        {
          id: 1,
          rating: 4,
          dateFinished: "2025-06-15",
          bookReviewText: null,
          ...noSections,
        },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("img")).toBeNull();
  },
};

export const NoRatings: Story = {
  args: {
    book: { ...book, ratings: [] },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No ratings yet")).toBeVisible();
  },
};

export const InSeries: Story = {
  args: {
    book: {
      ...book,
      seriesId: 1,
      seriesPosition: 2.5,
      series: { id: 1, name: "The Locked Tomb", rating: null },
      ratings: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "The Locked Tomb #2.5" }),
    ).toHaveAttribute("href", "/series/1");
  },
};

export const InSeriesWithoutNumber: Story = {
  args: {
    book: {
      ...book,
      seriesId: 1,
      series: { id: 1, name: "The Locked Tomb", rating: null },
      ratings: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("The Locked Tomb")).toBeVisible();
  },
};

export const WithSynopsis: Story = {
  args: {
    book: {
      ...book,
      synopsis: "A hobbit leaves home.\n\nThere's a dragon.",
      ratings: [],
    },
    onEditBook: fn(),
    onAddRating: fn(),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/There's a dragon/)).toBeVisible();
    const headings = canvas.getAllByRole("heading", { level: 2 });
    await expect(headings.map((heading) => heading.textContent)).toEqual([
      "Synopsis",
      "Ratings",
    ]);
  },
};

export const NoSynopsis: Story = {
  args: {
    book: { ...book, ratings: [] },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("heading", { name: "Synopsis" }),
    ).not.toBeInTheDocument();
  },
};

export const WithQuotes: Story = {
  args: {
    book: {
      ...book,
      synopsis: "A desert planet.",
      ratings: [],
      quotes: [
        { id: 1, text: "Fear is the mind-killer.", page: 8 },
        { id: 2, text: "The spice\nmust flow.", page: null },
      ],
    },
  },
  play: async ({ canvas }) => {
    const [withPage, withoutPage] = canvas.getAllByRole("listitem");
    await expect(withPage).toHaveTextContent("Fear is the mind-killer.Page 8");
    await expect(withoutPage).not.toHaveTextContent("Page");
    const headings = canvas.getAllByRole("heading", { level: 2 });
    await expect(headings.map((heading) => heading.textContent)).toEqual([
      "Synopsis",
      "Ratings",
      "Favorite Quotes",
    ]);
  },
};

//The limit lands in the middle of the next word
const longQuoteStart = `${"word ".repeat(28)}last`;

export const LongQuoteExpands: Story = {
  args: {
    book: {
      ...book,
      ratings: [],
      quotes: [
        { id: 1, text: `${longQuoteStart} crossing the end`, page: 8 },
        { id: 2, text: "a".repeat(150), page: null },
      ],
    },
  },
  play: async ({ canvas, userEvent }) => {
    const [long, atLimit] = canvas.getAllByRole("listitem");
    const quote = within(long).getByRole("blockquote");
    await expect(quote.textContent).toBe(`${longQuoteStart}…`);
    await expect(within(atLimit).queryByRole("button")).toBeNull();

    const toggle = within(long).getByRole("button", { name: /^Show more/ });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    await expect(quote.textContent).toBe(`${longQuoteStart} crossing the end`);
    await expect(toggle).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(
      within(long).getByRole("button", { name: /^Show less/ }),
    );
    await expect(quote.textContent).toBe(`${longQuoteStart}…`);
  },
};

export const ViewerSeesNoEmptyQuotes: Story = {
  args: {
    book: { ...book, ratings: [] },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("heading", { name: "Favorite Quotes" }),
    ).not.toBeInTheDocument();
  },
};
