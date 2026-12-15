import type { ReactNode } from "react";

interface ErrorMessageProps {
  children: ReactNode;
}

//In a long form the error can appear below the part that's showing.
//Outside the component so it only runs when the message appears, not on every render
const scrollToError = (element: HTMLParagraphElement | null) => {
  element?.scrollIntoView({ block: "nearest" });
};

//role="alert" makes screen readers announce it as soon as it shows up
function ErrorMessage({ children }: ErrorMessageProps) {
  return (
    <p
      ref={scrollToError}
      role="alert"
      className="border-ember bg-ember/20 rounded-sm border px-4 py-3 wrap-break-word"
    >
      {children}
    </p>
  );
}

export default ErrorMessage;
