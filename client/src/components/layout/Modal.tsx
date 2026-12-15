import { useEffect, useId, useRef, type ReactNode } from "react";

interface ModalProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

function Modal({ isOpen, title, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  //showModal() is what traps focus, adds the backdrop, and makes Esc close it. The open attribute alone doesn't
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    //onClose also fires after Esc, so the parent's state stays in sync
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className="border-gold m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl scroll-py-2 overflow-y-auto rounded-sm border p-6 backdrop:bg-black/70 md:p-8"
    >
      <h2 id={titleId} className="mb-5">
        {title}
      </h2>
      {/* Only rendered while open, so a form inside starts empty each time */}
      {isOpen && children}
    </dialog>
  );
}

export default Modal;
