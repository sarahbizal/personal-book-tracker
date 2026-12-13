import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import RatingFilter from "./RatingFilter";

const meta: Meta<typeof RatingFilter> = {
  component: RatingFilter,
  args: {
    selectedRating: null,
    onSelectRating: fn(),
  },
  //Controlled, so the story holds the selection like SideBar.stories.tsx does
  render: function Render(args) {
    const [selectedRating, setSelectedRating] = useState(args.selectedRating);

    return (
      <RatingFilter
        {...args}
        selectedRating={selectedRating}
        onSelectRating={(rating) => {
          setSelectedRating(rating);
          args.onSelectRating(rating);
        }}
      />
    );
  },
};
export default meta;

type Story = StoryObj<typeof RatingFilter>;

export const Primary: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Stars" });

    await expect(select).toHaveDisplayValue("Any");
    //Any plus 1 to 5 stars
    await expect(within(select).getAllByRole("option")).toHaveLength(6);
  },
};

//The rating comes back as a number, not the select's string value
export const SelectRating: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Stars" });

    await userEvent.selectOptions(select, "4 stars");

    await expect(args.onSelectRating).toHaveBeenCalledWith(4);
    await expect(select).toHaveDisplayValue("4 stars");
  },
};

export const SelectAny: Story = {
  args: {
    selectedRating: 3,
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Stars" });

    await userEvent.selectOptions(select, "Any");

    await expect(args.onSelectRating).toHaveBeenCalledWith(null);
  },
};
