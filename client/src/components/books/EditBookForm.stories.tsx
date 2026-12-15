import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import { todayLocal } from "../../dates";
import EditBookForm from "./EditBookForm";

//What the form sends when nothing is changed
const unchanged = {
  title: "Dune",
  author: "Frank Herbert",
  genre: "Sci-fi",
  readStatus: "read" as const,
  coverImageUrl: null,
};

const meta: Meta<typeof EditBookForm> = {
  component: EditBookForm,
  args: {
    book: { id: 1, ...unchanged },
    genres: ["Fantasy", "Sci-fi"],
    onSubmit: fn(async () => {}),
    onCancel: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof EditBookForm>;

//Fixing a typo must not add a rating dated today
export const EditWithoutRating: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const title = canvas.getByLabelText("Title");
    await expect(title).toHaveValue("Dune");
    await userEvent.clear(title);
    await userEvent.type(title, "Dune Messiah");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      ...unchanged,
      title: "Dune Messiah",
    });
  },
};

export const FinishAndRate: Story = {
  args: { book: { id: 1, ...unchanged, readStatus: "reading" } },
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.queryByRole("button", { name: "Add a rating" }),
    ).not.toBeInTheDocument();

    await userEvent.selectOptions(canvas.getByLabelText("Read status"), "read");
    await userEvent.click(canvas.getByRole("button", { name: "Add a rating" }));
    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "4 stars");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      ...unchanged,
      rating: { rating: 4, dateFinished: todayLocal() },
    });
  },
};

export const RemovedRatingNotSent: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add a rating" }));
    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "5 stars");
    await userEvent.click(
      canvas.getByRole("button", { name: "Remove rating" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith(unchanged);
  },
};

export const RatingNotSentWhenNotRead: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add a rating" }));
    await userEvent.selectOptions(
      canvas.getByLabelText("Read status"),
      "reading",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      ...unchanged,
      readStatus: "reading",
    });
  },
};
