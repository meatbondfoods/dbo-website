"use client";

export const OPEN_CHAT_EVENT = "meatbond:open-chat";

export function openCustomerChat() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
  }
}

export function ChatTriggerButton({
  label = "Chat with us",
  className = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#0084FF] px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition-colors hover:bg-[#0073E6]",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <button type="button" onClick={openCustomerChat} className={className}>
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
        <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.912 1.447 5.512 3.713 7.21V22l3.4-1.866c.896.248 1.844.382 2.887.382 5.523 0 10-4.145 10-9.273C22 6.145 17.523 2 12 2zm.993 12.487-2.548-2.717-4.97 2.717 5.468-5.805 2.61 2.717 4.908-2.717-5.468 5.805z" />
      </svg>
      <span>{label}</span>
    </button>
  );
}
