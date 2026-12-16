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
const noTags = { ...unchanged, tags: [] };

const meta: Meta<typeof EditBookForm> = {
  component: EditBookForm,
  args: {
    book: { id: 1, ...unchanged },
    tags: [],
    genres: ["Fantasy", "Sci-fi"],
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
  args: { book: { id: 1, ...unchanged, emblem: "skull" } },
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
  args: { book: { id: 1, ...unchanged, synopsis: "A desert planet" } },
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
