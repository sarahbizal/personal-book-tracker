import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router";
import { expect, fn, spyOn, waitFor, within } from "storybook/test";
import { AuthContext } from "../components/auth/AuthContext";
import BookDetailPage from "./BookDetailPage";
import SeriesPage from "./SeriesPage";

interface PageArgs {
  path: string;
  //The search the main page passes along, like "?genre=Fantasy"
  listSearch: string | null;
  serverResult: "works" | "missing" | "fails";
  isAdmin: boolean;
  //What a PATCH answers. "taken" is the 409 for a name another series has, and "logged out" is a 401
  patchResult: "works" | "taken" | "logged out";
  //"missing" is a 404, like when another tab already deleted it
  deleteResult: "works" | "missing" | "fails";
  markLoggedOut: () => void;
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
function fakeServer({
  serverResult,
  patchResult,
  deleteResult,
  isAdmin,
}: PageArgs) {
  let series = {
    id: 1,
    name: "The Locked Tomb",
    rating: 5 as number | null,
    review: "Funny and sad at once" as string | null,
  };

  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/series/1") && init?.method === "PATCH") {
      if (patchResult === "taken") {
        return json({ error: "A series with that name already exists" }, 409);
      }
      if (patchResult === "logged out") {
        return json({ error: "Log in to do that" }, 401);
      }
      series = { ...series, ...JSON.parse(String(init.body)) };
      return json(series);
    }
    if (url.endsWith("/series/1") && init?.method === "DELETE") {
      if (deleteResult === "missing") {
        return json({ error: "Series 1 not found" }, 404);
      }
      if (deleteResult === "fails") {
        return json({ error: "Something went wrong" }, 500);
      }
      return json(series);
    }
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
        quotes: [],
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
    //Like the real server, which only sends the review to me
    return json({
      ...series,
      review: isAdmin ? series.review : null,
      averageRating: 4.5,
      books: [{ ...gideon, seriesPosition: 1, latestRating: 5 }],
    });
  };
}

//Shows where delete sent me, without loading the real main page
function StandInMainPage() {
  const { search } = useLocation();
  return <output aria-label="Main page">{`Main page${search}`}</output>;
}

//Stands in for the browser's Back button
function BrowserBack() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Browser back
    </button>
  );
}

const meta: Meta<PageArgs> = {
  args: {
    path: "/series/1",
    listSearch: null,
    serverResult: "works",
    isAdmin: false,
    patchResult: "works",
    deleteResult: "works",
    markLoggedOut: fn(),
  },
  beforeEach: ({ args }) => {
    const fetchSpy = spyOn(globalThis, "fetch").mockImplementation(
      fakeServer(args),
    );
    return () => fetchSpy.mockRestore();
  },
  render: ({ path, listSearch, isAdmin, markLoggedOut }) => (
    <AuthContext value={{ isAdmin, login: fn(), logout: fn(), markLoggedOut }}>
      {/* Starts on the main page, so Browser back has somewhere to go */}
      <MemoryRouter
        initialEntries={[
          { pathname: "/", search: listSearch ?? "" },
          { pathname: path, state: listSearch === null ? null : { listSearch } },
        ]}
        initialIndex={1}
      >
        <BrowserBack />
        <Routes>
          <Route path="/series/:id" element={<SeriesPage />} />
          <Route path="/books/:id" element={<BookDetailPage />} />
          <Route path="/" element={<StandInMainPage />} />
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

export const ViewersCantEdit: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { name: "The Locked Tomb" });
    await expect(
      canvas.queryByRole("button", { name: "Edit series" }),
    ).not.toBeInTheDocument();
  },
};

export const EditScoreAndName: Story = {
  args: { isAdmin: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit series" }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit series" }));
    const name = dialog.getByLabelText("Series name");
    await userEvent.clear(name);
    await userEvent.type(name, "Locked Tomb");
    await userEvent.selectOptions(dialog.getByLabelText("My score"), "No stars");
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await expect(
      await canvas.findByRole("heading", { name: "Locked Tomb" }),
    ).toBeVisible();
    await expect(canvas.getByText("Not rated yet")).toBeVisible();
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();
  },
};

export const NameAlreadyTaken: Story = {
  args: { isAdmin: true, patchResult: "taken" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit series" }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit series" }));
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));
    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "A series with that name already exists",
    );
    await expect(canvas.getByRole("dialog")).toBeVisible();
  },
};

export const DeleteGoesBackToMySearch: Story = {
  args: { isAdmin: true, listSearch: "?genre=Fantasy" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit series" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Delete series" }));
    await userEvent.click(canvas.getByRole("button", { name: "Yes, delete it" }));
    await waitFor(() =>
      expect(canvas.getByRole("status", { name: "Main page" })).toHaveTextContent(
        "Main page?genre=Fantasy",
      ),
    );
  },
};

//Back after a delete skips the deleted series instead of showing "Series not found"
export const BackAfterDeleteSkipsSeries: Story = {
  args: { isAdmin: true, listSearch: "?genre=Fantasy" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit series" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Delete series" }));
    await userEvent.click(canvas.getByRole("button", { name: "Yes, delete it" }));
    await canvas.findByRole("status", { name: "Main page" });

    await userEvent.click(canvas.getByRole("button", { name: "Browser back" }));
    await expect(
      canvas.getByRole("status", { name: "Main page" }),
    ).toHaveTextContent("Main page?genre=Fantasy");
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const DeleteWhenAlreadyGone: Story = {
  args: { isAdmin: true, deleteResult: "missing" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit series" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Delete series" }));
    await userEvent.click(canvas.getByRole("button", { name: "Yes, delete it" }));
    await waitFor(() =>
      expect(canvas.getByRole("status", { name: "Main page" })).toHaveTextContent(
        "Main page",
      ),
    );
  },
};

export const DeleteFails: Story = {
  args: { isAdmin: true, deleteResult: "fails" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit series" }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit series" }));
    await userEvent.click(dialog.getByRole("button", { name: "Delete series" }));
    await userEvent.click(dialog.getByRole("button", { name: "Yes, delete it" }));
    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
    await expect(
      dialog.getByRole("button", { name: "Yes, delete it" }),
    ).toBeEnabled();
  },
};

//The real app then closes the pop-up, since isAdmin turns false. Here that only shows as markLoggedOut
export const LoggedOutWhileSaving: Story = {
  args: { isAdmin: true, patchResult: "logged out" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Edit series" }),
    );
    const dialog = within(canvas.getByRole("dialog", { name: "Edit series" }));
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(args.markLoggedOut).toHaveBeenCalledTimes(1));
    await expect(dialog.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const ViewersDontSeeReview: Story = {
  play: async ({ canvas }) => {
    await canvas.findByRole("heading", { name: "The Locked Tomb" });
    await expect(
      canvas.queryByRole("heading", { name: "Overall Review" }),
    ).not.toBeInTheDocument();
  },
};

export const EditReview: Story = {
  args: { isAdmin: true },
  play: async ({ canvas, userEvent }) => {
    await expect(
      await canvas.findByText("Funny and sad at once"),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Edit series" }));
    const dialog = within(canvas.getByRole("dialog", { name: "Edit series" }));
    const review = dialog.getByLabelText("Overall Review (optional)");
    await expect(review).toHaveValue("Funny and sad at once");
    await userEvent.clear(review);
    await userEvent.type(review, "Even better the second time");
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await expect(
      await canvas.findByText("Even better the second time"),
    ).toBeVisible();
    await expect(canvas.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Edit series" }));
    await userEvent.clear(canvas.getByLabelText("Overall Review (optional)"));
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(canvas.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await expect(
      canvas.queryByRole("heading", { name: "Overall Review" }),
    ).not.toBeInTheDocument();
  },
};
