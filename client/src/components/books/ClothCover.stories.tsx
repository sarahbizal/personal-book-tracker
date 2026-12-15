import type { Meta, StoryObj } from "@storybook/react-vite";
import ClothCover from "./ClothCover";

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

//Every color and emblem at least once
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
  ),
};
