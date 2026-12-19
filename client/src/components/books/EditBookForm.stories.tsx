import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import EditBookForm from "./EditBookForm";

//What the form sends when nothing is changed
const unchanged = {
  title: "Dune",
  author: "Frank Herbert",
  genre: "Sci-fi",
  readStatus: "read" as const,
  emblem: null,
  synopsis: null,
};
const noTags = { ...unchanged, tags: [], series: null };
const savedBook = { id: 1, ...unchanged, seriesId: null, seriesPosition: null };

const meta: Meta<typeof EditBookForm> = {
  component: EditBookForm,
  args: {
    book: savedBook,
    tags: [],
    seriesName: null,
    genres: ["Fantasy", "Sci-fi"],
    seriesNames: ["Dune Chronicles"],
    tagSuggestions: [],
    onSubmit: fn(async () => {}),
    onCancel: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof EditBookForm>;

export const FixTypo: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const title = canvas.getByLabelText("Title");
    await expect(title).toHaveValue("Dune");
    await userEvent.clear(title);
    await userEvent.type(title, "Dune Messiah");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      ...noTags,
      title: "Dune Messiah",
    });
  },
};

export const KeepsThenClearsEmblem: Story = {
  args: { book: { ...savedBook, emblem: "skull" } },
  play: async ({ args, canvas, userEvent }) => {
    const save = canvas.getByRole("button", { name: "Save changes" });
    await expect(canvas.getByRole("radio", { name: "skull" })).toBeChecked();
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      ...noTags,
      emblem: "skull",
    });

    await userEvent.click(canvas.getByRole("radio", { name: "Surprise me" }));
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith(noTags);
  },
};

export const KeepsThenClearsSynopsis: Story = {
  args: { book: { ...savedBook, synopsis: "A desert planet" } },
  play: async ({ args, canvas, userEvent }) => {
    const save = canvas.getByRole("button", { name: "Save changes" });
    const synopsis = canvas.getByLabelText("Synopsis (optional)");
    await expect(synopsis).toHaveValue("A desert planet");
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      ...noTags,
      synopsis: "A desert planet",
    });

    await userEvent.clear(synopsis);
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith(noTags);
  },
};

export const KeepsThenRemovesTags: Story = {
  args: {
    tags: [
      { type: "season", name: "summer" },
      { type: "trope", name: "Chosen one" },
    ],
  },
  play: async ({ args, canvas, userEvent }) => {
    const save = canvas.getByRole("button", { name: "Save changes" });
    await expect(canvas.getByText("· 2 chosen")).toBeVisible();
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      ...unchanged,
      tags: args.tags,
      series: null,
    });

    await userEvent.click(canvas.getByText("Tags (optional)"));
    await expect(canvas.getByLabelText("summer")).toBeChecked();
    await userEvent.click(canvas.getByLabelText("summer"));
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove Chosen one" }),
    );
    await expect(
      canvas.getByRole("combobox", { name: "Tropes" }),
    ).toHaveFocus();
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith(noTags);
  },
};

export const KeepsChangesThenRemovesSeries: Story = {
  args: {
    book: { ...savedBook, seriesId: 1, seriesPosition: 1 },
    seriesName: "Dune Chronicles",
  },
  play: async ({ args, canvas, userEvent }) => {
    const save = canvas.getByRole("button", { name: "Save changes" });
    const series = canvas.getByLabelText("Series name (optional)");
    const number = canvas.getByLabelText("Number in series (optional)");
    await expect(series).toHaveValue("Dune Chronicles");
    await expect(number).toHaveValue(1);
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      ...noTags,
      series: { name: "Dune Chronicles", position: 1 },
    });

    await userEvent.clear(number);
    await userEvent.type(number, "2.5");
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      ...noTags,
      series: { name: "Dune Chronicles", position: 2.5 },
    });

    //A blank number clears it, since series replaces the name and number together
    await userEvent.clear(number);
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      ...noTags,
      series: { name: "Dune Chronicles" },
    });

    await userEvent.clear(series);
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith(noTags);
  },
};

export const NumberNeedsSeries: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const series = canvas.getByLabelText<HTMLInputElement>(
      "Series name (optional)",
    );
    const number = canvas.getByLabelText("Number in series (optional)");
    const save = canvas.getByRole("button", { name: "Save changes" });
    await userEvent.type(number, "3");
    await userEvent.type(series, "   ");
    await userEvent.click(save);
    await expect(series).toBeInvalid();
    await expect(series.validationMessage).toBe(
      "Add the series name for this number",
    );
    await expect(args.onSubmit).not.toHaveBeenCalled();

    //Without a number, a name of only spaces counts as blank
    await userEvent.clear(number);
    await expect(series).toBeValid();
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenCalledWith(noTags);
  },
};
