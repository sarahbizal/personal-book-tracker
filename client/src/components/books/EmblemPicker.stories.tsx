import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import EmblemPicker from "./EmblemPicker";

const meta: Meta<typeof EmblemPicker> = {
  component: EmblemPicker,
  args: { value: null, onChange: fn() },
  //Holds the choice like the real forms do
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return (
      <div className="bg-panel max-w-lg p-6">
        <EmblemPicker
          value={value}
          onChange={(emblem) => {
            setValue(emblem);
            args.onChange(emblem);
          }}
        />
      </div>
    );
  },
};
export default meta;

type Story = StoryObj<typeof EmblemPicker>;

export const ChooseThenSurpriseMe: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const surprise = canvas.getByRole("radio", { name: "Surprise me" });
    await expect(surprise).toBeChecked();

    await userEvent.click(canvas.getByRole("radio", { name: "skull" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("skull");
    await expect(canvas.getByRole("radio", { name: "skull" })).toBeChecked();

    await userEvent.click(surprise);
    await expect(args.onChange).toHaveBeenLastCalledWith(null);
    await expect(surprise).toBeChecked();
  },
};

export const ArrowKeys: Story = {
  args: { value: "slipper" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole("radio", { name: "slipper" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onChange).toHaveBeenLastCalledWith("coil");
    await expect(canvas.getByRole("radio", { name: "serpent" })).toBeChecked();
  },
};
