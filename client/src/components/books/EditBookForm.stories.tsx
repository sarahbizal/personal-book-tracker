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

const meta: Meta<typeof EditBookForm> = {
  component: EditBookForm,
  args: {
    book: { id: 1, ...unchanged },
    genres: ["Fantasy", "Sci-fi"],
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
      ...unchanged,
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
      ...unchanged,
      emblem: "skull",
    });

    await userEvent.click(canvas.getByRole("radio", { name: "Surprise me" }));
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith(unchanged);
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
      ...unchanged,
      synopsis: "A desert planet",
    });

    await userEvent.clear(synopsis);
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith(unchanged);
  },
};
