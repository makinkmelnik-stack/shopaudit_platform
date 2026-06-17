"use client";

import { Modal } from "./Modal";
import { Button } from "./Button";

export function ConfirmModal({
  open,
  title = "Підтвердження",
  message,
  confirmLabel = "Підтвердити",
  dangerous = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  dangerous?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="mb-5 text-sm text-muted">{message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Скасувати
        </Button>
        <Button variant={dangerous ? "danger" : "primary"} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
