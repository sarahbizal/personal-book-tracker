import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";
import EditSeriesForm from "./EditSeriesForm";

const meta: Meta<typeof EditSeriesForm> = {
  component: EditSeriesForm,
  args: {
    name: "The Locked Tomb",
    rating: 4,
    review: null,
    onSubmit: fn(async () => {}),
    onDelete: fn(async () => {}),
    onCancel: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof EditSeriesForm>;

export const ChangeScoreAndName: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const name = canvas.getByLabelText("Series name");
    const score = canvas.getByLabelText("My score");
    await expect(name).toHaveValue("The Locked Tomb");
    await expect(score).toHaveDisplayValue("4 stars");

    await userEvent.selectOptions(score, "5 stars");
    await userEvent.clear(name);
    await userEvent.type(name, "  Locked Tomb Series ");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));

    await expect(args.onSubmit).toHaveBeenCalledWith({
      name: "Locked Tomb Series",
      rating: 5,
    });
  },
};

export const ClearScore: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText("My score"), "No stars");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await expect(args.onSubmit).toHaveBeenCalledWith({
      name: "The Locked Tomb",
      rating: null,
    });
  },
};

export const AddReview: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(
      canvas.getByLabelText("Overall Review (optional)"),
      "  Loved the whole thing  ",
    );
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await expect(args.onSubmit).toHaveBeenCalledWith({
      name: "The Locked Tomb",
      rating: 4,
      review: "Loved the whole thing",
    });
  },
};

export const ChangeThenClearReview: Story = {
  args: { review: "First thoughts" },
  play: async ({ args, canvas, userEvent }) => {
    const review = canvas.getByLabelText("Overall Review (optional)");
    const save = canvas.getByRole("button", { name: "Save changes" });
    await expect(review).toHaveValue("First thoughts");
    await userEvent.clear(review);
    await userEvent.type(review, "Second thoughts");
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      name: "The Locked Tomb",
      rating: 4,
      review: "Second thoughts",
    });

    //Spaces only counts as clearing it
    await userEvent.clear(review);
    await userEvent.type(review, "   ");
    await userEvent.click(save);
    await expect(args.onSubmit).toHaveBeenLastCalledWith({
      name: "The Locked Tomb",
      rating: 4,
      review: null,
    });
  },
};

//If my login lapsed, the review loaded as null. Sending that back would erase the real one
export const UnchangedReviewIsntSent: Story = {
  args: { review: "Keep me" },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText("My score"), "5 stars");
    //Spaces around it trim back to the same review, so it still counts as unchanged
    await userEvent.type(canvas.getByLabelText("Overall Review (optional)"), "  ");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await expect(args.onSubmit).toHaveBeenCalledWith({
      name: "The Locked Tomb",
      rating: 5,
    });
  },
};

export const BlankNameIsBlocked: Story = {
  play: async ({ args, canvas, userEvent }) => {
    const name = canvas.getByLabelText("Series name");
    await userEvent.clear(name);
    await userEvent.type(name, "   ");
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await expect(name).toBeInvalid();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const ShowsSaveError: Story = {
  args: {
    onSubmit: fn(async () => {
      throw new Error("A series with that name already exists");
    }),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Save changes" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "A series with that name already exists",
    );
    await expect(
      canvas.getByRole("button", { name: "Save changes" }),
    ).toBeEnabled();
  },
};

export const CancelDoesntSave: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.selectOptions(canvas.getByLabelText("My score"), "1 star");
    await userEvent.click(canvas.getByRole("button", { name: "Cancel" }));
    await expect(args.onCancel).toHaveBeenCalledTimes(1);
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const KeepThenDelete: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Delete series" }));
    await expect(canvas.getByText(/Its books stay in your tracker/)).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Keep it" }));
    await expect(args.onDelete).not.toHaveBeenCalled();
    await expect(
      canvas.getByRole("button", { name: "Delete series" }),
    ).toHaveFocus();

    await userEvent.click(canvas.getByRole("button", { name: "Delete series" }));
    await userEvent.click(canvas.getByRole("button", { name: "Yes, delete it" }));
    await expect(args.onDelete).toHaveBeenCalledTimes(1);
  },
};
