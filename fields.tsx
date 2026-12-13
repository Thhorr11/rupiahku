export function MoneyField({
  name,
  value,
  hidden,
}: {
  name: string;
  value?: number;
  hidden: boolean;
}) {
  return (
    <input
      type={hidden ? "password" : "text"}
      maxLength={20}
      inputMode="numeric"
      required
      name={name}
      pattern="[0-9]+([.][0-9]{3})*"
      title="Masukkan rupiah bulat tanpa desimal"
      defaultValue={value?.toLocaleString("id-ID")}
      onChange={(e) => {
        const input = e.nativeEvent as InputEvent;
        if (
          input.data?.includes(".") &&
          !/^\d{1,3}(\.\d{3})+$/.test(e.target.value)
        )
          return;
        const x = e.target.value.replaceAll(".", "");
        if (/^\d+$/.test(x) && Number.isSafeInteger(Number(x)))
          e.target.value = Number(x).toLocaleString("id-ID");
      }}
    />
  );
}

import { useLayoutEffect, useRef, type ReactNode } from "react";
export function Modal({
  children,
  close,
  title,
}: {
  children: ReactNode;
  close: () => void;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!,
      origin = document.activeElement as HTMLElement;
    dialog.showModal();
    return () => {
      dialog.close();
      origin?.focus();
    };
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      {children}
    </dialog>
  );
}
