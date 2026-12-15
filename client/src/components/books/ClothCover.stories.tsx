import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { EMBLEMS } from "../../types/book";
import ClothCover from "./ClothCover";
import { EMBLEM_PATHS } from "./clothCovers";

const meta: Meta<typeof ClothCover> = {
  component: ClothCover,
  decorators: [
    (Story) => (
      <div className="w-48">
        <Story />
      </div>
    ),
  ],
  args: {
    id: 1,
    title: "In the Forests of Serre",
    author: "Patricia A. McKillip",
    emblem: null,
  },
};
export default meta;

type Story = StoryObj<typeof ClothCover>;

export const Primary: Story = {};

export const LongTitle: Story = {
  args: {
    title:
      "The Girl Who Circumnavigated Fairyland in a Ship of Her Own Making and Came Home Again",
    author: "Catherynne M. Valente with a Very Long List of Other Authors",
  },
};

export const OneLongWord: Story = {
  args: { title: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch" },
};

//Every color, with the emblems the covers pick by themselves
export const Variety: Story = {
  decorators: [
    (Story) => (
      <div className="w-[48rem]">
        <Story />
      </div>
    ),
  ],
  render: (args) => (
    <div className="grid grid-cols-4 gap-6">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((id) => (
        <ClothCover key={id} {...args} id={id} />
      ))}
    </div>
  ), //If this fails, books without a chosen emblem just got different covers
  play: async ({ canvasElement }) => {
    const drawings = [...canvasElement.querySelectorAll("svg path")].map(
      (path) => path.getAttribute("d"),
    );
    await expect(drawings).toEqual([
      EMBLEM_PATHS.flame,
      EMBLEM_PATHS.moon,
      EMBLEM_PATHS.tower,
      EMBLEM_PATHS.sun,
      EMBLEM_PATHS.slipper,
      EMBLEM_PATHS.coil,
      EMBLEM_PATHS.leaf,
      EMBLEM_PATHS.flame,
    ]);
  },
};

export const ChosenEmblems: Story = {
  decorators: Variety.decorators,
  render: (args) => (
    <div className="grid grid-cols-4 gap-6">
      {EMBLEMS.map((emblem, index) => (
        <ClothCover
          key={emblem}
          {...args}
          id={index + 1}
          title={emblem}
          emblem={emblem}
        />
      ))}
    </div>
  ),
};
