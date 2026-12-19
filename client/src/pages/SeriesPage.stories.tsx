import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, fn, spyOn } from "storybook/test";
import { AuthContext } from "../components/auth/AuthContext";
import BookDetailPage from "./BookDetailPage";
import SeriesPage from "./SeriesPage";

interface PageArgs {
  path: string;
  //The search the main page passes along, like "?genre=Fantasy"
  listSearch: string | null;
  serverResult: "works" | "missing" | "fails";
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const gideon = {
  id: 7,
  title: "Gideon the Ninth",
  author: "Tamsyn Muir",
  readStatus: "read",
  emblem: "skull",
};

//Stands in for the server. Only series 1 and its book 7 exist
const fakeServer =
  ({ serverResult }: PageArgs) =>
  async (input: RequestInfo | URL) => {
    const url = String(input);
    if (serverResult === "fails") {
      return json({ error: "Something went wrong" }, 500);
    }
    if (url.endsWith("/books/7")) {
      return json({
        ...gideon,
        genre: "Fantasy",
        synopsis: null,
        seriesId: 1,
        seriesPosition: 1,
        ratings: [],
        tags: [],
        series: { id: 1, name: "The Locked Tomb", rating: 5 },
      });
    }
    if (url.endsWith("/series/abc")) {
      return json({ error: "id must be a positive whole number" }, 400);
    }
    if (serverResult === "missing" || !url.endsWith("/series/1")) {
      return json({ error: "Series 1 not found" }, 404);
    }
    return json({
      id: 1,
      name: "The Locked Tomb",
      rating: 5,
      averageRating: 4.5,
      books: [
        { ...gideon, seriesPosition: 1, latestRating: 5 },
      ],
    });
  };

const meta: Meta<PageArgs> = {
  args: { path: "/series/1", listSearch: null, serverResult: "works" },
  beforeEach: ({ args }) => {
    const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(
      fakeServer(args),
    );
    return () => fetchSpy.mockRestore();
  },
  render: ({ path, listSearch }) => (
    <AuthContext
      value={{ isAdmin: false, login: fn(), logout: fn(), markLoggedOut: fn() }}
    >
      <MemoryRouter
        initialEntries={[
          { pathname: path, state: listSearch === null ? null : { listSearch } },
        ]}
      >
        <Routes>
          <Route path="/series/:id" element={<SeriesPage />} />
          <Route path="/books/:id" element={<BookDetailPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext>
  ),
};
export default meta;

type Story = StoryObj<PageArgs>;

export const Loads: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(
      "Loading series...",
    );
    await expect(
      await canvas.findByRole("heading", { name: "The Locked Tomb" }),
    ).toBeVisible();
    await expect(
      canvas.getByText("Average of the books: 4.5 out of 5"),
    ).toBeVisible();
    await expect(
      canvas.getByRole("link", { name: /Gideon the Ninth/ }),
    ).toHaveAttribute("href", "/books/7");
    await expect(
      canvas.getByRole("link", { name: "Back to all books" }),
    ).toHaveAttribute("href", "/");
  },
};

export const BackKeepsMySearch: Story = {
  args: { listSearch: "?genre=Fantasy" },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { name: "The Locked Tomb" });
    await expect(
      canvas.getByRole("link", { name: "Back to all books" }),
    ).toHaveAttribute("href", "/?genre=Fantasy");
  },
};

//The search goes list -> book -> series -> book, so Back still returns to it from the last book
export const BookKeepsMySearch: Story = {
  args: { listSearch: "?genre=Fantasy" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("link", { name: /Gideon the Ninth/ }),
    );
    await canvas.findByRole("heading", { name: "Gideon the Ninth" });
    await expect(
      canvas.getByRole("link", { name: "Back to all books" }),
    ).toHaveAttribute("href", "/?genre=Fantasy");

    await userEvent.click(
      canvas.getByRole("link", { name: "The Locked Tomb #1" }),
    );
    await canvas.findByRole("heading", { name: "The Locked Tomb" });
    await expect(
      canvas.getByRole("link", { name: "Back to all books" }),
    ).toHaveAttribute("href", "/?genre=Fantasy");
  },
};

//Like opening the series from a bookmark, with no search to go back to
export const BookWithoutSearch: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("link", { name: /Gideon the Ninth/ }),
    );
    await canvas.findByRole("heading", { name: "Gideon the Ninth" });
    await expect(
      canvas.getByRole("link", { name: "Back to all books" }),
    ).toHaveAttribute("href", "/");
  },
};

export const NotFound: Story = {
  args: { serverResult: "missing" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Series not found",
    );
  },
};

export const IdThatCantExist: Story = {
  args: { path: "/series/abc" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Series not found",
    );
  },
};

export const ServerError: Story = {
  args: { serverResult: "fails" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
  },
};
