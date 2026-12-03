import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import AddBookForm from "./AddBookForm";

const meta: Meta<typeof AddBookForm> = {
  component: AddBookForm,
  args: {
    genres: ["Fantasy", "Mystery"],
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

    await expect(args.onSubmit).toHaveBeenCalledWith({
      title: "The Hobbit",
      author: "J.R.R. Tolkien",
      genre: "Fantasy",
      readStatus: "read",
      coverImageUrl: null,
    });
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
