import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import FinishedFilter from "./FinishedFilter";

const meta: Meta<typeof FinishedFilter> = {
  component: FinishedFilter,
  args: {
    years: [2026, 2025, 2023],
    selectedFinished: null,
    onSelectFinished: fn(),
  },
  //Controlled, so the story holds the selection like SideBar.stories.tsx does
  render: function Render(args) {
    const [selectedFinished, setSelectedFinished] = useState(
      args.selectedFinished,
    );

    return (
      <FinishedFilter
        {...args}
        selectedFinished={selectedFinished}
        onSelectFinished={(finished) => {
          setSelectedFinished(finished);
          args.onSelectFinished(finished);
        }}
      />
    );
  },
};
export default meta;

type Story = StoryObj<typeof FinishedFilter>;

export const Primary: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Finished" });

    await expect(select).toHaveDisplayValue("Any");
    await expect(
      within(select)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "Any",
      "Last 3 months",
      "Last 6 months",
      "Last 12 months",
      "2026",
      "2025",
      "2023",
    ]);
    await expect(
      within(select).getByRole("group", { name: "Year" }),
    ).toBeInTheDocument();
  },
};

export const SelectRecentRange: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Finished" });

    await userEvent.selectOptions(select, "Last 6 months");

    await expect(args.onSelectFinished).toHaveBeenCalledWith("6m");
    await expect(select).toHaveDisplayValue("Last 6 months");
  },
};

export const SelectYear: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Finished" });

    await userEvent.selectOptions(select, "2025");

    await expect(args.onSelectFinished).toHaveBeenCalledWith("2025");
  },
};

export const SelectAny: Story = {
  args: {
    selectedFinished: "12m",
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Finished" }),
      "Any",
    );

    await expect(args.onSelectFinished).toHaveBeenCalledWith(null);
  },
};

//No finished dates yet, or /finished-years failed: the month options still work
export const NoYears: Story = {
  args: {
    years: [],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole("combobox", { name: "Finished" });

    await expect(within(select).getAllByRole("option")).toHaveLength(4);
    await expect(
      within(select).queryByRole("group", { name: "Year" }),
    ).not.toBeInTheDocument();
  },
};
