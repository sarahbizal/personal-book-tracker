import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import EditRatingForm from "./EditRatingForm";

const meta: Meta<typeof EditRatingForm> = {
  component: EditRatingForm,
  args: {
    rating: {
      id: 1,
      rating: 4,
      dateFinished: "2025-06-15",
      bookReviewText: "Loved the wurms",
    },
    onSubmit: fn(async () => {}),
    onDelete: fn(async () => {}),
    onCancel: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof EditRatingForm>;

export const FixTypo: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const review = canvas.getByLabelText("Review (optional)");
    await userEvent.clear(review);
    await userEvent.type(review, "Loved the worms");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      bookReviewText: "Loved the worms",
    });
  },
};

//Leaving the field out would keep the old review on the server
export const ErasedFieldSendsNull: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.clear(canvas.getByLabelText("Review (optional)"));
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      bookReviewText: null,
    });
  },
};

//A review hidden from a lapsed login looks like no review, so sending it would erase the real one
export const UntouchedReviewNotSent: Story = {
  args: {
    rating: {
      id: 1,
      rating: 4,
      dateFinished: "2025-06-15",
      bookReviewText: null,
    },
  },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "5 stars");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({ rating: 5 });
  },
};

export const NoChangesJustCloses: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onCancel).toHaveBeenCalled();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const BlocksErasingEverything: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText("Stars"), "No stars");
    await userEvent.clear(canvas.getByLabelText("Date finished (optional)"));
    await userEvent.clear(canvas.getByLabelText("Review (optional)"));
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "A rating needs stars, a finish date, or a review",
    );
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const KeepItKeepsEdits: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText("Review (optional)"), "!");
    await userEvent.click(
      canvas.getByRole("button", { name: "Delete rating" }),
    );
    await expect(canvas.getByText(/^Delete this rating\?/)).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Keep it" }));

    await expect(canvas.getByLabelText("Review (optional)")).toHaveValue(
      "Loved the wurms!",
    );
    await expect(
      canvas.getByRole("button", { name: "Delete rating" }),
    ).toHaveFocus();
    await expect(args.onDelete).not.toHaveBeenCalled();
  },
};
