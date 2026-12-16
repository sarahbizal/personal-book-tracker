import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import FilterBar from "./FilterBar";

const meta: Meta<typeof FilterBar> = {
  component: FilterBar,
  args: {
    filters: { readStatus: null, rating: null, finished: null, tag: null },
    finishedYears: [2026, 2025],
    tags: [{ type: "season", name: "fall" }],
    onChangeFilters: fn(),
  },
  //Controlled, so the story holds the filters the way BooksMainPage does
  render: function Render(args) {
    const [filters, setFilters] = useState(args.filters);

    return (
      <FilterBar
        {...args}
        filters={filters}
        onChangeFilters={(newFilters) => {
          setFilters(newFilters);
          args.onChangeFilters(newFilters);
        }}
      />
    );
  },
};
export default meta;

type Story = StoryObj<typeof FilterBar>;

export const Primary: Story = {};

export const CombineFilters: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Read status" }),
      "Read",
    );
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Stars" }),
      "5 stars",
    );
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Finished" }),
      "2025",
    );
    await userEvent.selectOptions(
      canvas.getByRole("combobox", { name: "Type" }),
      "Fall",
    );

    await expect(args.onChangeFilters).toHaveBeenNthCalledWith(1, {
      readStatus: "read",
      rating: null,
      finished: null,
      tag: null,
    });
    await expect(args.onChangeFilters).toHaveBeenNthCalledWith(2, {
      readStatus: "read",
      rating: 5,
      finished: null,
      tag: null,
    });
    await expect(args.onChangeFilters).toHaveBeenNthCalledWith(3, {
      readStatus: "read",
      rating: 5,
      finished: "2025",
      tag: null,
    });
    await expect(args.onChangeFilters).toHaveBeenNthCalledWith(4, {
      readStatus: "read",
      rating: 5,
      finished: "2025",
      tag: "season:fall",
    });
  },
};
