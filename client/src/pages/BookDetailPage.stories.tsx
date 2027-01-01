import type { Meta, StoryObj } from "@storybook/react-vite";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { expect, fn, spyOn, waitFor, within } from "storybook/test";
import { AuthContext } from "../components/auth/AuthContext";
import { EMBLEM_PATHS } from "../components/books/clothCovers";
import type {
  BookWithRatings,
  Quote,
  Rating,
  ReadStatus,
  Series,
  Tag,
} from "../types/book";
import BookDetailPage from "./BookDetailPage";

interface PageArgs {
  path: string;
  isAdmin: boolean;
  readStatus: ReadStatus;
  ratings: Rating[];
  quotes: Quote[];
  tags: Tag[];
  series: Series | null;
  patchFails: boolean;
  deleteResult: "works" | "fails" | "already gone";
  reloadAfterSave: "works" | "fails" | "never finishes";
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

//Stands in for the server. Only book 1 exists, and a PATCH or DELETE changes what the next GET sends
function fakeServer({
  readStatus,
  ratings: startingRatings,
  quotes: startingQuotes,
  tags,
  series: startingSeries,
  patchFails,
  deleteResult,
  reloadAfterSave,
}: PageArgs) {
  let isSaved = false;
  let book: BookWithRatings = {
    id: 1,
    title: "Dune",
    author: "Frank Herbert",
    genre: "Sci-fi",
    readStatus,
    emblem: null,
    synopsis: null,
    seriesId: startingSeries?.id ?? null,
    seriesPosition: startingSeries ? 1 : null,
    ratings: startingRatings,
    quotes: startingQuotes,
    tags,
    series: startingSeries,
  };

  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/genres")) return json(["Sci-fi"]);
    if (url.endsWith("/tags"))
      return json([{ type: "trope", name: "Chosen one" }]);
    if (url.endsWith("/series"))
      return json([{ id: 1, name: "Dune Chronicles", bookCount: 1 }]);
    const ratingId = Number(url.match(/\/ratings\/(\d+)$/)?.[1]);
    if (ratingId && init?.method === "DELETE") {
      if (deleteResult === "fails") {
        return json({ error: "Something went wrong" }, 500);
      }
      if (deleteResult === "already gone") {
        isSaved = true;
        return json({ error: `Rating ${ratingId} not found` }, 404);
      }
      const deleted = book.ratings.find((rating) => rating.id === ratingId);
      book = {
        ...book,
        ratings: book.ratings.filter((rating) => rating.id !== ratingId),
      };
      isSaved = true;
      return json(deleted);
    }
    if (ratingId) {
      const changes = JSON.parse(String(init?.body));
      book = {
        ...book,
        ratings: book.ratings.map((rating) =>
          rating.id === ratingId ? { ...rating, ...changes } : rating,
        ),
      };
      isSaved = true;
      return json(book.ratings.find((rating) => rating.id === ratingId));
    }
    if (url.endsWith("/books/1/quotes")) {
      const added = { id: 3, ...JSON.parse(String(init?.body)) };
      book = { ...book, quotes: [...book.quotes, added] };
      isSaved = true;
      return json(added, 201);
    }
    const quoteId = Number(url.match(/\/quotes\/(\d+)$/)?.[1]);
    if (quoteId) {
      const old = book.quotes.find((quote) => quote.id === quoteId);
      const isDelete = init?.method === "DELETE";
      if (isDelete && deleteResult === "already gone") {
        isSaved = true;
        return json({ error: `Quote ${quoteId} not found` }, 404);
      }
      const saved = isDelete
        ? old
        : { ...old, ...JSON.parse(String(init?.body)) };
      book = {
        ...book,
        quotes: isDelete
          ? book.quotes.filter((quote) => quote.id !== quoteId)
          : book.quotes.map((quote) => (quote.id === quoteId ? saved : quote)),
      };
      isSaved = true;
      return json(saved);
    }
    if (!url.endsWith("/books/1")) return json({ error: "Not found" }, 404);
    if (init?.method === "PATCH") {
      if (patchFails) return json({ error: "Something went wrong" }, 500);
      const { rating, series, ...changes } = JSON.parse(String(init.body));
      book = {
        ...book,
        ...changes,
        //Like the real server, which keeps an existing series' spelling and only sends the name in a GET
        ...(series !== undefined && {
          series:
            series &&
            (book.series?.name.toLowerCase() === series.name.toLowerCase()
              ? book.series
              : { id: 2, name: series.name, rating: null }),
          seriesPosition: series?.position ?? null,
        }),
        ratings: rating
          ? [
              ...book.ratings,
              {
                id: 3,
                bookReviewText: null,
                liked: null,
                disliked: null,
                moreLess: null,
                ...rating,
              },
            ]
          : book.ratings,
      };
      book = { ...book, seriesId: book.series?.id ?? null };
      isSaved = true;
      //The real PATCH sends the book without its ratings, quotes, tags, or series. JSON drops undefined fields
      return json({
        ...book,
        ratings: undefined,
        quotes: undefined,
        tags: undefined,
        series: undefined,
      });
    }
    if (isSaved && reloadAfterSave === "fails") throw new TypeError();
    if (isSaved && reloadAfterSave === "never finishes") {
      return new Promise<Response>(() => {});
    }
    //Newest finish first and undated last, like the real GET
    const ratings = book.ratings.toSorted((a, b) =>
      (b.dateFinished ?? "").localeCompare(a.dateFinished ?? ""),
    );
    return json({ ...book, ratings });
  };
}

const meta: Meta<PageArgs> = {
  args: {
    path: "/books/1",
    isAdmin: true,
    readStatus: "read",
    ratings: [],
    quotes: [],
    tags: [],
    series: null,
    patchFails: false,
    deleteResult: "works",
    reloadAfterSave: "works",
  },
  beforeEach: ({ args }) => {
    const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(
      fakeServer(args),
    );
    return () => fetchSpy.mockRestore();
  },
  render: ({ path, isAdmin }) => (
    <AuthContext
      value={{ isAdmin, login: fn(), logout: fn(), markLoggedOut: fn() }}
    >
      <MemoryRouter initialEntries={[path]}>
        {/* The page has no link between books, so this stands in for browser history */}
        <Link to="/books/1">Go to book 1</Link>
        <Routes>
          <Route path="/books/:id" element={<BookDetailPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext>
  ),
};
export default meta;

type Story = StoryObj<PageArgs>;

export const EditBook: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit book" }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit book" }));
    const title = dialog.getByLabelText("Title");
    await userEvent.clear(title);
    await userEvent.type(title, "Dune Messiah");
    await userEvent.click(dialog.getByRole("radio", { name: "skull" }));
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await expect(
      await canvas.findByRole("heading", { name: "Dune Messiah" }),
    ).toBeVisible();
    //The cover is hidden from screen readers, so there's no role or label to find it by
    await expect(
      canvasElement.querySelector("article svg path"),
    ).toHaveAttribute("d", EMBLEM_PATHS.skull);
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
  },
};

export const FailedSaveKeepsForm: Story = {
  args: { patchFails: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit book" }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit book" }));
    await userEvent.type(dialog.getByLabelText("Title"), " Messiah");
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
    await expect(dialog.getByLabelText("Title")).toHaveValue("Dune Messiah");
  },
};

//Starting from the old title would undo the first save
export const ReopenBeforeReload: Story = {
  args: { reloadAfterSave: "never finishes" },
  play: async ({ canvas, userEvent }) => {
    const editButton = await canvas.findByRole("button", { name: "Edit book" });
    await userEvent.click(editButton);
    await userEvent.type(canvas.getByLabelText("Title"), " Messiah");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await userEvent.click(editButton);

    await expect(canvas.getByLabelText("Title")).toHaveValue("Dune Messiah");
  },
};

//The response has no series name, so this only passes if the page keeps the one I sent
export const ReopenKeepsNewSeries: Story = {
  args: { reloadAfterSave: "never finishes" },
  play: async ({ canvas, userEvent }) => {
    const editButton = await canvas.findByRole("button", { name: "Edit book" });
    await userEvent.click(editButton);
    const series = canvas.getByLabelText("Series name (optional)");
    await waitFor(() =>
      expect(
        [...(series as HTMLInputElement).list!.options].map(
          (option) => option.value,
        ),
      ).toEqual(["Dune Chronicles"]),
    );
    await userEvent.type(series, "Dune Chronicles");
    await userEvent.type(canvas.getByLabelText("Number in series (optional)"), "1");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(canvas.getByText("Dune Chronicles #1")).toBeVisible();

    await userEvent.click(editButton);
    await expect(canvas.getByLabelText("Series name (optional)")).toHaveValue(
      "Dune Chronicles",
    );
    await expect(canvas.getByLabelText("Number in series (optional)")).toHaveValue(1);
  },
};

//Typing the name in lowercase keeps the saved spelling, like the server does
export const ReopenKeepsSeriesSpelling: Story = {
  args: {
    series: { id: 1, name: "Dune Chronicles", rating: null },
    reloadAfterSave: "never finishes",
  },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText("Dune Chronicles #1")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Edit book" }));
    const series = canvas.getByLabelText("Series name (optional)");
    await userEvent.clear(series);
    await userEvent.type(series, "dune chronicles");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await expect(canvas.getByText("Dune Chronicles #1")).toBeVisible();
  },
};

export const RemovingSeriesHidesItRightAway: Story = {
  args: {
    series: { id: 1, name: "Dune Chronicles", rating: null },
    reloadAfterSave: "never finishes",
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit book" }),
    );
    await userEvent.clear(canvas.getByLabelText("Series name (optional)"));
    await userEvent.clear(canvas.getByLabelText("Number in series (optional)"));
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await expect(canvas.queryByText(/Dune Chronicles/)).not.toBeInTheDocument();
  },
};

export const SuggestsSavedTags: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit book" }),
    );
    const suggestions = (label: string) =>
      [...canvas.getByLabelText<HTMLInputElement>(label).list!.options].map(
        (option) => option.value,
      );

    await waitFor(() => expect(suggestions("Tropes")).toEqual(["Chosen one"]));
    await expect(suggestions("Moods")).toEqual([]);
  },
};

//The response has no tags, so this only passes if the page keeps the ones I sent
export const ReopenKeepsNewTags: Story = {
  args: {
    tags: [{ type: "mood", name: "Epic" }],
    reloadAfterSave: "never finishes",
  },
  play: async ({ canvas, userEvent }) => {
    const editButton = await canvas.findByRole("button", { name: "Edit book" });
    await userEvent.click(editButton);
    await userEvent.click(canvas.getByText("Tags (optional)"));
    await userEvent.click(canvas.getByLabelText("summer"));
    await userEvent.click(canvas.getByRole("button", { name: "Remove Epic" }));
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(canvas.getByRole("list", { name: "Tags" })).toHaveTextContent(
      /^summer$/,
    );

    await userEvent.click(editButton);
    await expect(canvas.getByText("· 1 chosen")).toBeVisible();
    await expect(canvas.getByLabelText("summer")).toBeChecked();
  },
};

export const ReloadFailsAfterSave: Story = {
  args: { reloadAfterSave: "fails" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit book" }),
    );
    await userEvent.type(canvas.getByLabelText("Title"), " Messiah");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "That worked, but couldn't reload the book",
    );
    await expect(
      canvas.getByRole("heading", { name: "Dune Messiah" }),
    ).toBeVisible();
  },
};

const twoRatings: Rating[] = [
  {
    id: 2,
    rating: 5,
    dateFinished: "2025-06-15",
    bookReviewText: "Even better",
    liked: null,
    disliked: null,
    moreLess: null,
  },
  {
    id: 1,
    rating: 3,
    dateFinished: null,
    bookReviewText: "Too much sand",
    liked: null,
    disliked: null,
    moreLess: null,
  },
];

export const AddReread: Story = {
  args: { readStatus: "reading", ratings: twoRatings },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Add reread" }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Add reread" }));
    await userEvent.selectOptions(dialog.getByLabelText("Stars"), "4 stars");
    await userEvent.click(dialog.getByRole("button", { name: "Save rating" }));

    //Dated today, so it goes above the older ratings
    await waitFor(() =>
      expect(canvas.getAllByRole("listitem")).toHaveLength(3),
    );
    await expect(canvas.getAllByRole("listitem")[0]).toHaveTextContent(
      "4 out of 5",
    );
    await expect(canvas.getByText("Sci-fi · read")).toBeVisible();
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
  },
};

export const AddFirstRating: Story = {
  args: { readStatus: "want to read" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Add rating" }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Add rating" }));
    await userEvent.selectOptions(dialog.getByLabelText("Stars"), "5 stars");
    await userEvent.click(dialog.getByRole("button", { name: "Save rating" }));

    await expect(await canvas.findByText("5 out of 5")).toBeVisible();
    await expect(canvas.getByText("Sci-fi · read")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Add reread" }),
    ).toBeVisible();
  },
};

//The reload never finishes, so this only passes if the page uses the save's response
export const EditOneRating: Story = {
  args: { ratings: twoRatings, reloadAfterSave: "never finishes" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /no finish date$/ }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit rating" }));
    await expect(dialog.getByLabelText("Stars")).toHaveValue("3");
    await userEvent.selectOptions(dialog.getByLabelText("Stars"), "4 stars");
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    const [reread, first] = canvas.getAllByRole("listitem");
    await expect(reread).toHaveTextContent("5 out of 5");
    await expect(first).toHaveTextContent("4 out of 5");
    await expect(first).toHaveTextContent("Too much sand");
  },
};

//The new order only comes from the reload
export const ChangedDateReordersRatings: Story = {
  args: { ratings: twoRatings },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /no finish date$/ }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit rating" }));
    await userEvent.type(
      dialog.getByLabelText("Date finished (optional)"),
      "2025-08-01",
    );
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(canvas.getAllByRole("listitem")[0]).toHaveTextContent(
        "3 out of 5",
      ),
    );
  },
};

//The reload never finishes, so this only passes if the page removes the rating itself
export const DeleteOneRating: Story = {
  args: { ratings: twoRatings, reloadAfterSave: "never finishes" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /no finish date$/ }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Delete rating" }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Yes, delete it" }),
    );

    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(canvas.getAllByRole("listitem")).toHaveLength(1);
    await expect(canvas.getByRole("listitem")).toHaveTextContent("Even better");
    await expect(canvas.getByText("Sci-fi · read")).toBeVisible();
  },
};

export const DeleteOnlyRating: Story = {
  args: { ratings: twoRatings.slice(0, 1) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Edit rating/ }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Delete rating" }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Yes, delete it" }),
    );

    await expect(await canvas.findByText("No ratings yet")).toBeVisible();
    await expect(canvas.getByText("Sci-fi · read")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Add rating" }),
    ).toBeVisible();
  },
};

//Like when I deleted it in another tab. The reload never finishes, so the page has to remove it itself
export const DeleteAlreadyGone: Story = {
  args: {
    ratings: twoRatings,
    deleteResult: "already gone",
    reloadAfterSave: "never finishes",
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /no finish date$/ }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Delete rating" }),
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "Yes, delete it" }),
    );

    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(canvas.getByRole("listitem")).toHaveTextContent("Even better");
  },
};

export const FailedDeleteKeepsRating: Story = {
  args: { ratings: twoRatings, deleteResult: "fails" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /no finish date$/ }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit rating" }));
    await userEvent.click(
      dialog.getByRole("button", { name: "Delete rating" }),
    );
    await userEvent.click(
      dialog.getByRole("button", { name: "Yes, delete it" }),
    );

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
    await expect(canvas.getByText("Too much sand")).toBeInTheDocument();
  },
};

const twoQuotes: Quote[] = [
  { id: 1, text: "Fear is the mind-killer.", page: 8 },
  { id: 2, text: "The spice must flow.", page: null },
];

//In these four the reload never finishes, so they only pass if the page updates the quotes itself
export const AddFirstQuote: Story = {
  args: { reloadAfterSave: "never finishes" },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText("No quotes yet")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Add quote" }));
    const dialog = within(canvas.getByRole("dialog", { name: "Add quote" }));
    await userEvent.type(dialog.getByLabelText("Quote"), "Long live the fighters");
    await userEvent.type(dialog.getByLabelText("Page (optional)"), "412");
    await userEvent.click(dialog.getByRole("button", { name: "Save quote" }));

    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(canvas.getByRole("listitem")).toHaveTextContent(
      "Long live the fightersPage 412",
    );
  },
};

export const EditOneQuote: Story = {
  args: { quotes: twoQuotes, reloadAfterSave: "never finishes" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Edit quote: The spice/ }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit quote" }));
    await userEvent.type(dialog.getByLabelText("Page (optional)"), "90");
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    const [first, second] = canvas.getAllByRole("listitem");
    await expect(first).toHaveTextContent("Page 8");
    await expect(second).toHaveTextContent("The spice must flow.Page 90");
  },
};

export const DeleteOneQuote: Story = {
  args: { quotes: twoQuotes, reloadAfterSave: "never finishes" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Edit quote: Fear/ }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Delete quote" }));
    await userEvent.click(
      canvas.getByRole("button", { name: "Yes, delete it" }),
    );

    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(canvas.getByRole("listitem")).toHaveTextContent(
      "The spice must flow.",
    );
  },
};

export const DeleteQuoteAlreadyGone: Story = {
  args: {
    quotes: twoQuotes,
    deleteResult: "already gone",
    reloadAfterSave: "never finishes",
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Edit quote: Fear/ }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Delete quote" }));
    await userEvent.click(
      canvas.getByRole("button", { name: "Yes, delete it" }),
    );

    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(canvas.getByRole("listitem")).toHaveTextContent(
      "The spice must flow.",
    );
  },
};

export const ViewerHasNoEditButtons: Story = {
  args: { isAdmin: false, ratings: twoRatings, quotes: twoQuotes },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { name: "Dune" });
    await expect(
      canvas.queryByRole("button", { name: /^(Edit|Add)/ }),
    ).not.toBeInTheDocument();
  },
};

export const NotFoundThenAnotherBook: Story = {
  args: { path: "/books/2" },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Book not found",
    );

    await userEvent.click(canvas.getByRole("link", { name: "Go to book 1" }));

    await expect(
      await canvas.findByRole("heading", { name: "Dune" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};
