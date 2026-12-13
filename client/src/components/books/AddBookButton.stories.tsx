import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import AddBookButton from "./AddBookButton";

const meta: Meta<typeof AddBookButton> = {
  component: AddBookButton,
  args: {
    onClick: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof AddBookButton>;

export const Primary: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Add a book" });

    //Tells screen readers the button opens a modal
    await expect(button).toHaveAttribute("aria-haspopup", "dialog");
  },
};

export const ClickCallsOnClick: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Add a book" }));

    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};
