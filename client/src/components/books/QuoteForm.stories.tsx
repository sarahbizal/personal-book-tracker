import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import QuoteForm from "./QuoteForm";

const meta: Meta<typeof QuoteForm> = {
  component: QuoteForm,
  args: {
    onSubmit: fn(async () => {}),
    onCancel: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof QuoteForm>;

const editArgs = {
  quote: { id: 1, text: "Fear is the mind-killer.", page: 8 },
  onDelete: fn(async () => {}),
};

export const AddWithoutPage: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.queryByRole("button", { name: "Delete quote" }),
    ).not.toBeInTheDocument();
    await userEvent.type(canvas.getByLabelText("Quote"), " The spice. ");
    await userEvent.click(canvas.getByRole("button", { name: "Save quote" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      text: "The spice.",
      page: null,
    });
  },
};

export const BlocksOnlySpaces: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Quote"), "   ");
    await userEvent.click(canvas.getByRole("button", { name: "Save quote" }));

    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "A quote needs some text",
    );
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const FailedSaveKeepsText: Story = {
  args: {
    onSubmit: fn(async () => {
      throw new Error("Something went wrong");
    }),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Quote"), "The spice.");
    await userEvent.click(canvas.getByRole("button", { name: "Save quote" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
    await expect(canvas.getByLabelText("Quote")).toHaveValue("The spice.");
  },
};

//Leaving the page out would keep the old one on the server
export const ErasedPageSendsNull: Story = {
  args: editArgs,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.clear(canvas.getByLabelText("Page (optional)"));
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      text: "Fear is the mind-killer.",
      page: null,
    });
  },
};

export const KeepItKeepsEdits: Story = {
  args: editArgs,
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Quote"), "!");
    await userEvent.click(canvas.getByRole("button", { name: "Delete quote" }));
    await expect(canvas.getByText(/^Delete this quote\?/)).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Keep it" }));

    await expect(canvas.getByLabelText("Quote")).toHaveValue(
      "Fear is the mind-killer.!",
    );
    await expect(
      canvas.getByRole("button", { name: "Delete quote" }),
    ).toHaveFocus();
    await expect(args.onDelete).not.toHaveBeenCalled();
  },
};
