import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import Button from "./Button";

const meta: Meta<typeof Button> = {
  component: Button,
  args: { children: "Add a book", onClick: fn() },
};
export default meta;

type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: { variant: "primary" },
};

export const Outline: Story = {};

export const Disabled: Story = {
  args: { variant: "primary", isDisabled: true },
  play: async ({ args, canvas }) => {
    const button = canvas.getByRole("button", { name: "Add a book" });
    await expect(button).toBeDisabled();
    //Skips the pointer check because a real click on a disabled button does nothing either
    await userEvent.click(button, { pointerEventsCheck: 0 });
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};
