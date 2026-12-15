import { useRef, useState } from "react";

import { Button } from "@/components/Button";

type Props = {
  disabled: boolean;
  onFiles: (files: File[]) => void;
};

export function FileDropZone({ disabled, onFiles }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFiles(Array.from(list));
  };

  return (
    <section className="panel p-5" aria-labelledby="files-heading">
      <h2 id="files-heading" className="text-base font-semibold">
        Files
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Photos, video, PDFs, documents, ZIP, APK, audio — anything your browser can read.
      </p>

      <div
        className={`mt-4 rounded-2xl border border-dashed p-6 text-center transition-colors ${
          dragging ? "border-primary bg-primary/10" : "border-input"
        } ${disabled ? "opacity-60" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (disabled) return;
          handleFiles(event.dataTransfer.files);
        }}
      >
        <p className="text-sm text-muted-foreground">
          {disabled ? "Connect the second device to start sending." : "Drag & drop files here"}
        </p>
        <Button
          className="mt-4"
          variant="secondary"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          Choose files
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          aria-label="Choose files to send"
          onChange={(event) => {
            handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>
    </section>
  );
}
