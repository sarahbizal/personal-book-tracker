import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import { todayLocal } from "../../dates";
import AddRatingForm from "./AddRatingForm";

const meta: Meta<typeof AddRatingForm> = {
  component: AddRatingForm,
  args: {
    onSubmit: fn(async () => {}),
    onCancel: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof AddRatingForm>;

export const StartsWithToday: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "5 stars");
    await userEvent.click(canvas.getByRole("button", { name: "Save rating" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      rating: 5,
      dateFinished: todayLocal(),
    });
  },
};

export const BlocksEmptyRating: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.clear(canvas.getByLabelText("Date finished (optional)"));
    await userEvent.click(canvas.getByRole("button", { name: "Save rating" }));

    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "A rating needs stars, a finish date, or a review",
    );
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const FailedSaveKeepsReview: Story = {
  args: {
    onSubmit: fn(async () => {
      throw new Error("Something went wrong");
    }),
  },
  play: async ({ canvas, userEvent }) => {
    const review = canvas.getByLabelText("Overall Review (optional)");
    await userEvent.type(review, "Loved the worms");
    await userEvent.click(canvas.getByRole("button", { name: "Save rating" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Something went wrong",
    );
    await expect(review).toHaveValue("Loved the worms");
    await expect(
      canvas.getByRole("button", { name: "Save rating" }),
    ).toBeEnabled();
  },
};
