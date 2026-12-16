import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import TypeFilter from "./TypeFilter";

const meta: Meta<typeof TypeFilter> = {
  component: TypeFilter,
  args: {
    //In the order the server sends them
    tags: [
      { type: "author identity", name: "BIPOC" },
      { type: "mood", name: "Cozy" },
      { type: "season", name: "fall" },
      { type: "season", name: "spring" },
      { type: "season", name: "winter" },
      { type: "trope", name: "Cozy" },
      { type: "trope", name: "Part 2: The Return" },
    ],
    selectedTag: null,
    onSelectTag: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof TypeFilter>;

export const Primary: Story = {
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Type" });
    await expect(select).toHaveDisplayValue("Any");
    const groups = within(select)
      .getAllByRole<HTMLOptGroupElement>("group")
      .map((group) => [
        group.label,
        ...[...group.children].map((option) => option.textContent),
      ]);
    await expect(groups).toEqual([
      ["Season", "Spring", "Fall", "Winter"],
      ["Trope", "Cozy", "Part 2: The Return"],
      ["Mood", "Cozy"],
      ["Author identity", "BIPOC"],
    ]);
  },
};

//The trope has the same name, so the type has to come along
export const SelectMood: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const select = canvas.getByRole("combobox", { name: "Type" });
    const moods = within(select).getByRole("group", { name: "Mood" });
    await userEvent.selectOptions(
      select,
      within(moods).getByRole("option", { name: "Cozy" }),
    );
    await expect(args.onSelectTag).toHaveBeenCalledWith("mood:Cozy");
  },
};

export const SelectAny: Story = {
  args: { selectedTag: "season:fall" },
  play: async ({ args, canvas, userEvent }) => {
    const select = canvas.getByRole("combobox", { name: "Type" });
    await expect(select).toHaveDisplayValue("Fall");
    await userEvent.selectOptions(select, "Any");
    await expect(args.onSelectTag).toHaveBeenCalledWith(null);
  },
};

export const MatchesDifferentCapitalization: Story = {
  args: { selectedTag: "trope:part 2: the return" },
  play: async ({ canvas }) => {
    const select = canvas.getByRole("combobox", { name: "Type" });
    await expect(select).toHaveDisplayValue("Part 2: The Return");
    await expect(within(select).getAllByRole("option")).toHaveLength(8);
  },
};

//Also what shows while the tags load
export const SelectedTagNotInList: Story = {
  args: { tags: [], selectedTag: "trope:Rivals" },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("combobox", { name: "Type" }),
    ).toHaveDisplayValue("Rivals");
  },
};
