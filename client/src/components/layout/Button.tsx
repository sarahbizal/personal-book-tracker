import type { ReactNode } from "react";

interface ButtonProps {
  children: ReactNode;
  variant?: "primary" | "outline";
  type?: "button" | "submit";
  isDisabled?: boolean;
  //Tells screen readers that the button opens a modal
  opensDialog?: boolean;
  //Only for when the visible text isn't enough by itself
  ariaLabel?: string;
  //For a button that replaces whatever had focus
  isFocusedOnMount?: boolean;
  //Left out for submit buttons, since the form's onSubmit handles those
  onClick?: () => void;
}

//Primary gets darker on hover, because a lighter red makes the text too hard to read
const VARIANTS = {
  primary:
    "bg-ember text-on-ember border-ember not-disabled:hover:bg-ember/85",
  outline:
    "bg-panel text-ink border-muted not-disabled:hover:brightness-115",
};

function Button({
  children,
  variant = "outline",
  type = "button",
  isDisabled = false,
  opensDialog = false,
  ariaLabel,
  isFocusedOnMount = false,
  onClick,
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-haspopup={opensDialog ? "dialog" : undefined}
      aria-label={ariaLabel}
      autoFocus={isFocusedOnMount}
      onClick={onClick}
      className={`${VARIANTS[variant]} min-h-11 cursor-pointer rounded-sm border px-5 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {children}
    </button>
  );
}

export default Button;
