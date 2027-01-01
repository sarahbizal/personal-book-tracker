import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router";
import { expect, fn, spyOn, waitFor } from "storybook/test";
import { AuthContext } from "../components/auth/AuthContext";
import type { Book } from "../types/book";
import BookDetailPage from "./BookDetailPage";
import BooksMainPage from "./BooksMainPage";
import SeriesPage from "./SeriesPage";

interface PageArgs {
  previousPath: string;
  path: string;
  booksFail: boolean;
  genresFail: boolean;
  tagsFail: boolean;
  withSeries: boolean;
  seriesFail: boolean;
}

const base = {
  readStatus: "read" as const,
  emblem: null,
  synopsis: null,
  seriesId: null,
  seriesPosition: null,
};
const BOOKS: (Book & { stars: number })[] = [
  {
    ...base,
    id: 1,
    title: "Dune",
    author: "Frank Herbert",
    genre: "Sci-fi",
    stars: 5,
  },
  {
    ...base,
    id: 2,
    title: "Network Effect",
    author: "Martha Wells",
    genre: "Sci-fi",
    stars: 4,
  },
  {
    ...base,
    id: 3,
    title: "Emma",
    author: "Jane Austen",
    genre: "Classic",
    stars: 5,
  },
];

//Dune and Dune Messiah in one series, for the stories that set withSeries
const SERIES_BOOKS: typeof BOOKS = [
  { ...BOOKS[0], seriesId: 1, seriesPosition: 1 },
  {
    ...base,
    id: 4,
    title: "Dune Messiah",
    author: "Frank Herbert",
    genre: "Sci-fi",
    stars: 4,
    seriesId: 1,
    seriesPosition: 2,
  },
  ...BOOKS.slice(1),
];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

//Stands in for the server. It only filters by title, genre, stars and tag, and only Emma has a tag
const fakeServer =
  ({
    booksFail,
    genresFail,
    tagsFail,
    withSeries = false,
    seriesFail = false,
  }: Pick<PageArgs, "booksFail" | "genresFail" | "tagsFail"> &
    Partial<Pick<PageArgs, "withSeries" | "seriesFail">>) =>
  async (input: RequestInfo | URL) => {
    const url = new URL(String(input), "http://localhost");
    if (url.pathname.endsWith("/genres") && genresFail) {
      return json({ error: "Genres went wrong" }, 500);
    }
    if (url.pathname.endsWith("/genres")) return json(["Classic", "Sci-fi"]);
    if (url.pathname.endsWith("/tags")) {
      if (tagsFail) return json({ error: "Tags went wrong" }, 500);
      return json([{ type: "mood", name: "Gothic" }]);
    }
    if (url.pathname.endsWith("/finished-years")) return json([2025]);
    if (url.pathname.endsWith("/series/1")) {
      return json({
        id: 1,
        name: "Dune Chronicles",
        rating: null,
        review: null,
        averageRating: null,
        books: [],
      });
    }
    if (url.pathname.endsWith("/series") && seriesFail) {
      return json({ error: "Series went wrong" }, 500);
    }
    if (url.pathname.endsWith("/series")) {
      return json(
        withSeries ? [{ id: 1, name: "Dune Chronicles", bookCount: 2 }] : [],
      );
    }
    if (url.pathname.endsWith("/books/1")) {
      return json({ ...BOOKS[0], ratings: [], quotes: [], tags: [], series: null });
    }
    if (booksFail) return json({ error: "Something went wrong" }, 500);
    const title = url.searchParams.get("title")?.toLowerCase() ?? "";
    const genre = url.searchParams.get("genre");
    const stars = url.searchParams.get("rating");
    const tag = url.searchParams.get("tag");
    return json(
      (withSeries ? SERIES_BOOKS : BOOKS).filter(
        (book) =>
          book.title.toLowerCase().includes(title) &&
          (!genre || book.genre === genre) &&
          (!stars || book.stars === Number(stars)) &&
          (!tag || (tag === "mood:Gothic" && book.title === "Emma")),
      ),
    );
  };

//Stands in for the browser's address bar and Back button
function FakeBrowser() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return (
    <div>
      <button type="button" onClick={() => navigate(-1)}>
        Browser back
      </button>
      <output aria-label="Address">{pathname + search}</output>
    </div>
  );
}

const meta: Meta<PageArgs> = {
  args: {
    previousPath: "/before",
    path: "/",
    booksFail: false,
    genresFail: false,
    tagsFail: false,
    withSeries: false,
    seriesFail: false,
  },
  beforeEach: ({ args }) => {
    const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(
      fakeServer(args),
    );
    return () => fetchSpy.mockRestore();
  },
  render: ({ previousPath, path }) => (
    <AuthContext
      value={{ isAdmin: false, login: fn(), logout: fn(), markLoggedOut: fn() }}
    >
      <MemoryRouter initialEntries={[previousPath, path]}>
        <FakeBrowser />
        <Routes>
          <Route path="/" element={<BooksMainPage />} />
          <Route path="/books/:id" element={<BookDetailPage />} />
          <Route path="/before" element={<p>The page before</p>} />
          <Route path="/series/:id" element={<SeriesPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext>
  ),
};
export default meta;

type Story = StoryObj<PageArgs>;
type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

const expectBooks = (canvas: Canvas, titles: string[]) =>
  waitFor(() =>
    expect(
      canvas
        .queryAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(titles),
  );

const expectAddress = (canvas: Canvas, address: string) =>
  waitFor(() =>
    expect(canvas.getByLabelText("Address")).toHaveTextContent(address, {
      normalizeWhitespace: false,
    }),
  );

export const LoadsFiltersFromAddress: Story = {
  args: {
    path: "/?title=du&genre=Sci-fi&readStatus=want+to+read&rating=5&finished=1999",
  },
  play: async ({ canvas }) => {
    await expectBooks(canvas, ["Dune"]);
    await expect(
      canvas.getByRole("textbox", { name: "Search books by title" }),
    ).toHaveValue("du");
    await expect(
      await canvas.findByRole("button", { name: "Sci-fi" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByLabelText("Read status")).toHaveValue(
      "want to read",
    );
    await expect(canvas.getByLabelText("Stars")).toHaveValue("5");
    //Nothing was finished that year, so the server doesn't list it
    await expect(canvas.getByLabelText("Finished")).toHaveDisplayValue("1999");
  },
};

export const IgnoresBadValues: Story = {
  args: {
    path: "/?rating=9&readStatus=burned&finished=someday&tag=moods&genre=Classic",
  },
  play: async ({ canvas }) => {
    await expectBooks(canvas, ["Emma"]);
    for (const label of ["Stars", "Read status", "Finished", "Type"]) {
      await expect(canvas.getByLabelText(label)).toHaveDisplayValue("Any");
    }
  },
};

export const ChangeClearThenBack: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Sci-fi" }),
    );
    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "5 stars");
    await expectAddress(canvas, "/?genre=Sci-fi&rating=5");
    await expectBooks(canvas, ["Dune"]);

    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "Any");
    await expectBooks(canvas, ["Dune", "Network Effect"]);
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Search books by title" }),
      "network{enter}",
    );
    await expectBooks(canvas, ["Network Effect"]);
    await expectAddress(canvas, "/?title=network&genre=Sci-fi");

    //One step, no matter how many filters changed
    await userEvent.click(canvas.getByRole("button", { name: "Browser back" }));
    await expect(await canvas.findByText("The page before")).toBeVisible();
  },
};

export const OpenBookAndComeBack: Story = {
  args: { path: "/?genre=Sci-fi&rating=5" },
  play: async ({ canvas, userEvent }) => {
    const openBook = async () => {
      await userEvent.click(await canvas.findByRole("link", { name: /Dune/ }));
      await canvas.findByRole("heading", { level: 1, name: "Dune" });
    };

    await openBook();
    await userEvent.click(canvas.getByRole("button", { name: "Browser back" }));
    await expectBooks(canvas, ["Dune"]);
    await expectAddress(canvas, "/?genre=Sci-fi&rating=5");

    await openBook();
    await userEvent.click(
      canvas.getByRole("link", { name: "Back to all books" }),
    );
    await expectBooks(canvas, ["Dune"]);
    await expectAddress(canvas, "/?genre=Sci-fi&rating=5");
  },
};

export const BookWithoutAList: Story = {
  args: { path: "/books/1" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("link", { name: "Back to all books" }),
    );
    await expectBooks(canvas, ["Dune", "Network Effect", "Emma"]);
  },
};

export const SearchAgainRetries: Story = {
  args: { path: "/?title=emma", booksFail: true },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
    await expect(
      canvas.queryByText("Loading books..."),
    ).not.toBeInTheDocument();
    await expect(canvas.queryByText("No books found")).not.toBeInTheDocument();

    const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(
      fakeServer({ booksFail: false, genresFail: false, tagsFail: false }),
    );
    fetchSpy.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Search" }));
    await expectBooks(canvas, ["Emma"]);
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();

    //A new title asks for the list once
    fetchSpy.mockClear();
    const search = canvas.getByRole("textbox", {
      name: "Search books by title",
    });
    await userEvent.clear(search);
    await userEvent.type(search, "dune{enter}");
    await expectBooks(canvas, ["Dune"]);
    await expect(fetchSpy).toHaveBeenCalledTimes(1);
  },
};

//Like after logging in, which goes from a search to the full list
export const BackUpdatesSearchBox: Story = {
  args: { previousPath: "/?title=emma" },
  play: async ({ canvas, userEvent }) => {
    const search = canvas.getByRole("textbox", {
      name: "Search books by title",
    });
    await expectBooks(canvas, ["Dune", "Network Effect", "Emma"]);
    await expect(search).toHaveValue("");

    await userEvent.click(canvas.getByRole("button", { name: "Browser back" }));
    await expectBooks(canvas, ["Emma"]);
    await expect(search).toHaveValue("emma");
  },
};

export const GenresFailThenRecover: Story = {
  args: { genresFail: true },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Genres went wrong",
    );
    await expectBooks(canvas, ["Dune", "Network Effect", "Emma"]);

    spyOn(globalThis, "fetch").mockImplementation(
      fakeServer({ booksFail: false, genresFail: false, tagsFail: false }),
    );
    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "5 stars");
    await expect(
      await canvas.findByRole("button", { name: "Sci-fi" }),
    ).toBeVisible();
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
    await expectBooks(canvas, ["Dune", "Emma"]);
  },
};

export const FilterByTag: Story = {
  play: async ({ canvas, userEvent }) => {
    await canvas.findByRole("option", { name: "Gothic" });
    await userEvent.selectOptions(canvas.getByLabelText("Type"), "Gothic");
    await expectBooks(canvas, ["Emma"]);
    await expectAddress(canvas, "/?tag=mood%3AGothic");

    await userEvent.selectOptions(canvas.getByLabelText("Type"), "Any");
    await expectBooks(canvas, ["Dune", "Network Effect", "Emma"]);
    await expectAddress(canvas, "/");
  },
};

export const LoadsTagFromAddress: Story = {
  args: { path: "/?tag=mood:Gothic" },
  play: async ({ canvas }) => {
    await expectBooks(canvas, ["Emma"]);
    await expect(canvas.getByLabelText("Type")).toHaveDisplayValue("Gothic");
  },
};

export const TagsFail: Story = {
  args: { tagsFail: true },
  play: async ({ canvas }) => {
    await expectBooks(canvas, ["Dune", "Network Effect", "Emma"]);
    await expect(canvas.getByLabelText("Type")).toHaveDisplayValue("Any");
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const GroupsSeries: Story = {
  args: { withSeries: true },
  play: async ({ canvas, userEvent }) => {
    await expectBooks(canvas, ["Dune Chronicles", "Network Effect", "Emma"]);
    await expect(canvas.getByText("Series · 2 books")).toBeVisible();

    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "4 stars");
    await expectBooks(canvas, ["Dune Chronicles", "Network Effect"]);
    await expect(canvas.getByText("Series · 1 matching book")).toBeVisible();

    await userEvent.click(
      canvas.getByRole("link", { name: /Dune Chronicles/ }),
    );
    await expectAddress(canvas, "/series/1");
  },
};

export const TitleSearchShowsSeriesBooks: Story = {
  args: { withSeries: true, path: "/?title=dune" },
  play: async ({ canvas }) => {
    await expectBooks(canvas, ["Dune", "Dune Messiah"]);
  },
};

export const SeriesFailStillShowsBooks: Story = {
  args: { withSeries: true, seriesFail: true },
  play: async ({ canvas }) => {
    await expectBooks(canvas, [
      "Dune",
      "Dune Messiah",
      "Network Effect",
      "Emma",
    ]);
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const BackFromSeriesKeepsFilters: Story = {
  args: { withSeries: true, path: "/?rating=4" },
  play: async ({ canvas, userEvent }) => {
    await expectBooks(canvas, ["Dune Chronicles", "Network Effect"]);
    await userEvent.click(
      canvas.getByRole("link", { name: /Dune Chronicles/ }),
    );
    await userEvent.click(
      await canvas.findByRole("link", { name: "Back to all books" }),
    );
    await expectAddress(canvas, "/?rating=4");
    await expectBooks(canvas, ["Dune Chronicles", "Network Effect"]);
  },
};
