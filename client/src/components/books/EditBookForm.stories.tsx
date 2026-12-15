import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import EditBookForm from "./EditBookForm";

//What the form sends when nothing is changed
const unchanged = {
  title: "Dune",
  author: "Frank Herbert",
  genre: "Sci-fi",
  readStatus: "read" as const,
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
