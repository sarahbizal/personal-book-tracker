import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import ReadStatusFilter from "./ReadStatusFilter";

const meta: Meta<typeof ReadStatusFilter> = {
  component: ReadStatusFilter,
  args: {
    selectedStatus: null,
    onSelectStatus: fn(),
  },
  //Controlled, so the story holds the selection like SideBar.stories.tsx does
  render: function Render(args) {
    const [selectedStatus, setSelectedStatus] = useState(args.selectedStatus);

    return (
      <ReadStatusFilter
        {...args}
        selectedStatus={selectedStatus}
        onSelectStatus={(status) => {
          setSelectedStatus(status);
          args.onSelectStatus(status);
        }}
      />
    );
  },
};
export default meta;

type Story = StoryObj<typeof ReadStatusFilter>;

export const Primary: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("combobox", { name: "Read status" }),
    ).toHaveDisplayValue("Any");
  },
};

export const SelectStatus: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Read status" });

    await userEvent.selectOptions(select, "Want to read");

    await expect(args.onSelectStatus).toHaveBeenCalledWith("want to read");
    await expect(select).toHaveDisplayValue("Want to read");
  },
};

export const SelectAny: Story = {
  args: {
    selectedStatus: "reading",
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Read status" });

    await userEvent.selectOptions(select, "Any");

    await expect(args.onSelectStatus).toHaveBeenCalledWith(null);
    await expect(select).toHaveDisplayValue("Any");
  },
};
