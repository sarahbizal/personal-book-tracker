import type { Meta, StoryObj } from "@storybook/react-vite";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { expect, fn, spyOn, waitFor, within } from "storybook/test";
import { AuthContext } from "../components/auth/AuthContext";
import type { BookWithRatings } from "../types/book";
import BookDetailPage from "./BookDetailPage";

interface PageArgs {
  path: string;
  isAdmin: boolean;
  patchFails: boolean;
  reloadAfterSave: "works" | "fails" | "never finishes";
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

//Stands in for the server. Only book 1 exists, and a PATCH changes what the next GET sends
function fakeServer({ patchFails, reloadAfterSave }: PageArgs) {
  let isSaved = false;
  let book: BookWithRatings = {
    id: 1,
    title: "Dune",
    author: "Frank Herbert",
    genre: "Sci-fi",
    readStatus: "read",
    coverImageUrl: null,
    ratings: [],
  };

  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/genres")) return json(["Sci-fi"]);
    if (!url.endsWith("/books/1")) return json({ error: "Not found" }, 404);
    if (init?.method === "PATCH") {
      if (patchFails) return json({ error: "Something went wrong" }, 500);
      const { rating, ...changes } = JSON.parse(String(init.body));
      book = {
        ...book,
        ...changes,
        ratings: rating
          ? [{ id: 1, bookReviewText: null, ...rating }]
          : book.ratings,
      };
      isSaved = true;
      //The real PATCH sends the book without its ratings. JSON drops undefined fields
      return json({ ...book, ratings: undefined });
    }
    if (isSaved && reloadAfterSave === "fails") throw new TypeError();
    if (isSaved && reloadAfterSave === "never finishes") {
      return new Promise<Response>(() => {});
    }
    return json(book);
  };
}

const meta: Meta<PageArgs> = {
  args: {
    path: "/books/1",
    isAdmin: true,
    patchFails: false,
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

export const EditAndRate: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit book" }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit book" }));
    const title = dialog.getByLabelText("Title");
    await userEvent.clear(title);
    await userEvent.type(title, "Dune Messiah");
    await userEvent.click(dialog.getByRole("button", { name: "Add a rating" }));
    await userEvent.selectOptions(dialog.getByLabelText("Stars"), "4 stars");
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await expect(
      await canvas.findByRole("heading", { name: "Dune Messiah" }),
    ).toBeVisible();
    await expect(canvas.getByText("4 out of 5")).toBeVisible();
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

export const ReloadFailsAfterSave: Story = {
  args: { reloadAfterSave: "fails" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit book" }),
    );
    await userEvent.type(canvas.getByLabelText("Title"), " Messiah");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Saved, but couldn't reload the book",
    );
    await expect(
      canvas.getByRole("heading", { name: "Dune Messiah" }),
    ).toBeVisible();
  },
};

export const ViewerHasNoEditButton: Story = {
  args: { isAdmin: false },
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { name: "Dune" });
    await expect(
      canvas.queryByRole("button", { name: "Edit book" }),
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
