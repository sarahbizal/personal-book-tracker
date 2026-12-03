import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor, within } from "storybook/test";
import Modal from "./Modal";

const meta: Meta<typeof Modal> = {
  component: Modal,
  args: {
    isOpen: true,
    title: "Add a book",
    onClose: fn(),
    children: <p>Modal content</p>,
  },
};
export default meta;

type Story = StoryObj<typeof Modal>;

export const Open: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const dialog = canvas.getByRole("dialog", { name: "Add a book" });
    await expect(dialog).toHaveProperty("open", true);
    await expect(within(dialog).getByText("Modal content")).toBeVisible();
  },
};

export const Closed: Story = {
  args: { isOpen: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByRole("dialog")).toBeNull();
    await expect(canvas.queryByText("Modal content")).toBeNull();
  },
};

//Esc closes the dialog natively, which fires the same close event
export const ClosingCallsOnClose: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    const dialog = canvas.getByRole<HTMLDialogElement>("dialog");
    dialog.close();

    //The browser fires the close event on a later task, not right away
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
};
