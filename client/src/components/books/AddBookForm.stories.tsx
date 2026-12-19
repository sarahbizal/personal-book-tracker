import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import AddBookForm from "./AddBookForm";
import { todayLocal } from "../../dates";

const meta: Meta<typeof AddBookForm> = {
  component: AddBookForm,
  args: {
    genres: ["Fantasy", "Mystery"],
    seriesNames: ["Discworld", "The Locked Tomb"],
    tagSuggestions: [
      { type: "trope", name: "Found family" },
      { type: "mood", name: "Cozy" },
    ],
    onSubmit: fn(async () => {}),
    onCancel: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof AddBookForm>;

export const Primary: Story = {};

export const SubmitBook: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("Title"), "  The Hobbit ");
    await userEvent.type(canvas.getByLabelText("Author"), "J.R.R. Tolkien");
    await userEvent.type(canvas.getByLabelText("Genre"), "Fantasy");
    await userEvent.selectOptions(canvas.getByLabelText("Read status"), "read");
    await userEvent.click(canvas.getByRole("button", { name: "Add book" }));

    //Date finished starts as today, so a read book gets a rating with just that
    await expect(args.onSubmit).toHaveBeenCalledWith({
      title: "The Hobbit",
      author: "J.R.R. Tolkien",
      genre: "Fantasy",
      readStatus: "read",
      emblem: null,
      synopsis: null,
      rating: { dateFinished: todayLocal() },
    });
  },
};

export const SubmitWithSeries: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("Title"), "Harrow the Ninth");
    await userEvent.type(canvas.getByLabelText("Author"), "Tamsyn Muir");
    await userEvent.type(canvas.getByLabelText("Genre"), "Fantasy");
    await userEvent.type(
      canvas.getByLabelText("Series name (optional)"),
      " The Locked Tomb ",
    );
    await userEvent.type(canvas.getByLabelText("Number in series (optional)"), "2");
    await userEvent.click(canvas.getByRole("button", { name: "Add book" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      title: "Harrow the Ninth",
      author: "Tamsyn Muir",
      genre: "Fantasy",
      readStatus: "want to read",
      emblem: null,
      synopsis: null,
      series: { name: "The Locked Tomb", position: 2 },
    });
  },
};

export const RatingDetailsOnlyWhenRead: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("group", { name: "Book details" }),
    ).toBeInTheDocument();
    await expect(
      canvas.queryByRole("group", { name: "Rating details" }),
    ).not.toBeInTheDocument();

    await userEvent.selectOptions(canvas.getByLabelText("Read status"), "read");

    await expect(
      canvas.getByRole("group", { name: "Rating details" }),
    ).toBeInTheDocument();
    await expect(canvas.getByLabelText("Stars")).toHaveDisplayValue("No stars");
    await expect(canvas.getByLabelText("Date finished (optional)")).toHaveValue(
      todayLocal(),
    );
  },
};

export const SubmitWithRating: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("Title"), "Dune");
    await userEvent.type(canvas.getByLabelText("Author"), "Frank Herbert");
    await userEvent.type(canvas.getByLabelText("Genre"), "Sci-fi");
    await userEvent.selectOptions(canvas.getByLabelText("Read status"), "read");
    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "4 stars");
    const date = canvas.getByLabelText("Date finished (optional)");
    await userEvent.clear(date);
    await userEvent.type(date, "2026-11-30");
    await userEvent.click(canvas.getByRole("radio", { name: "spaceship" }));
    await userEvent.type(
      canvas.getByLabelText("Synopsis (optional)"),
      "  A desert planet{enter}and its spice ",
    );
    await userEvent.type(
      canvas.getByLabelText("Overall Review (optional)"),
      "  Loved the worms ",
    );
    await userEvent.type(canvas.getByLabelText("Liked (optional)"), " Spice ");
    await userEvent.click(canvas.getByRole("button", { name: "Add book" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      title: "Dune",
      author: "Frank Herbert",
      genre: "Sci-fi",
      readStatus: "read",
      emblem: "spaceship",
      synopsis: "A desert planet\nand its spice",
      rating: {
        rating: 4,
        dateFinished: "2026-11-30",
        bookReviewText: "Loved the worms",
        liked: "Spice",
      },
    });
  },
};

//An old read where I don't remember the date or want to rate it
export const ReadWithEmptyRating: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("Title"), "Emma");
    await userEvent.type(canvas.getByLabelText("Author"), "Jane Austen");
    await userEvent.type(canvas.getByLabelText("Genre"), "Classic");
    await userEvent.selectOptions(canvas.getByLabelText("Read status"), "read");
    await userEvent.clear(canvas.getByLabelText("Date finished (optional)"));
    await userEvent.click(canvas.getByRole("button", { name: "Add book" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      title: "Emma",
      author: "Jane Austen",
      genre: "Classic",
      readStatus: "read",
      emblem: null,
      synopsis: null,
    });
  },
};

export const BlocksFutureDateFinished: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowText = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;

    await userEvent.type(canvas.getByLabelText("Title"), "Dune");
    await userEvent.type(canvas.getByLabelText("Author"), "Frank Herbert");
    await userEvent.type(canvas.getByLabelText("Genre"), "Sci-fi");
    await userEvent.selectOptions(canvas.getByLabelText("Read status"), "read");
    const date = canvas.getByLabelText("Date finished (optional)");
    await userEvent.clear(date);
    await userEvent.type(date, tomorrowText);
    await userEvent.click(canvas.getByRole("button", { name: "Add book" }));

    await expect(date).toBeInvalid();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const RatingNotSentWhenNotRead: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("Title"), "Dracula");
    await userEvent.type(canvas.getByLabelText("Author"), "Bram Stoker");
    await userEvent.type(canvas.getByLabelText("Genre"), "Horror");
    await userEvent.selectOptions(canvas.getByLabelText("Read status"), "read");
    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "5 stars");
    await userEvent.selectOptions(
      canvas.getByLabelText("Read status"),
      "reading",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Add book" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      title: "Dracula",
      author: "Bram Stoker",
      genre: "Horror",
      readStatus: "reading",
      emblem: null,
      synopsis: null,
    });
  },
};

export const SubmitWithTags: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Title"), "Dune");
    await userEvent.type(canvas.getByLabelText("Author"), "Frank Herbert");
    await userEvent.type(canvas.getByLabelText("Genre"), "Sci-fi");

    await expect(canvas.getByLabelText("fall")).not.toBeVisible();
    await userEvent.click(canvas.getByText("Tags (optional)"));
    await userEvent.click(canvas.getByLabelText("fall"));
    await userEvent.click(canvas.getByLabelText("winter"));
    await userEvent.click(canvas.getByLabelText("LGBTQ+"));
    await userEvent.click(canvas.getByLabelText("fall"));

    //Enter adds the trope without submitting the form. The repeat is ignored
    const tropes = canvas.getByRole("combobox", { name: "Tropes" });
    await userEvent.type(tropes, " Chosen one {enter}chosen ONE{enter}");
    await expect(tropes).toHaveValue("");
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(canvas.getByText("· 3 chosen")).toBeVisible();

    await userEvent.type(tropes, "Rivals");
    await userEvent.click(canvas.getByRole("button", { name: "Add trope" }));
    await expect(tropes).toHaveValue("");
    await expect(tropes).toHaveFocus();

    //Never added with Enter or the button
    await userEvent.type(
      canvas.getByRole("combobox", { name: "Moods" }),
      "Tense",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Add book" }));

    await expect(args.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        tags: [
          { type: "season", name: "winter" },
          { type: "author identity", name: "LGBTQ+" },
          { type: "trope", name: "Chosen one" },
          { type: "trope", name: "Rivals" },
          { type: "mood", name: "Tense" },
        ],
      }),
    );
  },
};

export const ShowsServerError: Story = {
  args: {
    onSubmit: fn(async () => {
      throw new Error("Couldn't reach the server. Is it running?");
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("Title"), "Dune");
    await userEvent.type(canvas.getByLabelText("Author"), "Frank Herbert");
    await userEvent.type(canvas.getByLabelText("Genre"), "Sci-fi");
    await userEvent.click(canvas.getByRole("button", { name: "Add book" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Couldn't reach the server. Is it running?",
    );
    await expect(
      canvas.getByRole("button", { name: "Add book" }),
    ).toBeEnabled();
  },
};

export const BlocksBlankTitle: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(canvas.getByLabelText("Title"), "   ");
    await userEvent.type(canvas.getByLabelText("Author"), "Frank Herbert");
    await userEvent.type(canvas.getByLabelText("Genre"), "Sci-fi");
    await userEvent.click(canvas.getByRole("button", { name: "Add book" }));

    await expect(canvas.getByLabelText("Title")).toBeInvalid();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const Cancel: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));

    await expect(args.onCancel).toHaveBeenCalled();
  },
};
