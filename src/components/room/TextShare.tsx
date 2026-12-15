import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/Button";
import { formatTime } from "@/lib/format";
import type { ChatMessage } from "@/lib/transfer";

type Props = {
  messages: ChatMessage[];
  disabled: boolean;
  onSend: (body: string) => boolean | void;
};

export function TextShare({ messages, disabled, onSend }: Props) {
  const [value, setValue] = useState("");
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length]);

  const submit = () => {
    if (disabled || !value.trim()) return;
    const sent = onSend(value);
    if (sent !== false) setValue("");
  };

  return (
    <section className="panel p-5" aria-labelledby="text-share-heading">
      <h2 id="text-share-heading" className="text-base font-semibold">
        Text
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Messages travel directly between the two devices and are never stored.
      </p>

      <ul ref={listRef} className="mt-4 flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <li className="text-sm text-muted-foreground">No messages yet.</li>
        )}
        {messages.map((message) => (
          <li
            key={message.id}
            className={`max-w-[85%] rounded-xl px-3 py-2 text-sm break-words ${
              message.mine
                ? "self-end bg-primary/15 text-foreground"
                : "self-start bg-surface text-surface-foreground"
            }`}
          >
            <p className="whitespace-pre-wrap">{message.body}</p>
            <time className="mt-1 block text-[11px] text-muted-foreground">{formatTime(message.at)}</time>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex gap-2">
        <label className="sr-only" htmlFor="text-share-input">
          Message to send
        </label>
        <input
          id="text-share-input"
          className="field"
          placeholder={disabled ? "Waiting for the other device…" : "Type a message or paste a link"}
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <Button onClick={submit} disabled={disabled || !value.trim()}>
          Send
        </Button>
      </div>
    </section>
  );
}
