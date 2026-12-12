import { FileUp, FolderOpen, LockKeyhole } from 'lucide-react';
import { useRef, useState, type DragEvent, type ChangeEvent } from 'react';

interface UploadDropzoneProps {
  onFiles: (files: File[]) => void;
  compact?: boolean;
  multiple?: boolean;
}

export default function UploadDropzone({ onFiles, compact = false, multiple = true }: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function submit(files: FileList | File[]): void {
    if (files.length) onFiles(Array.from(files));
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>): void {
    submit(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
  }

  function onDragOver(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setDragging(true);
  }

  function onDragLeave(event: DragEvent<HTMLDivElement>): void {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
  }

  function onDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setDragging(false);
    submit(event.dataTransfer.files);
  }

  return (
    <div
      className={`upload-zone ${dragging ? 'upload-zone-active' : ''} ${compact ? 'upload-zone-compact' : ''}`}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        accept="application/pdf,.pdf"
        aria-label="Choose PDF files"
        className="sr-only"
        multiple={multiple}
        onChange={onInputChange}
        type="file"
      />
      <div className="mx-auto grid size-11 place-items-center rounded-xl border border-forest/10 bg-white text-forest shadow-sm">
        <FileUp size={19} />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-ink">{multiple ? 'Drop your PDFs here' : 'Drop your PDF here'}</h3>
      <p className="mt-1 text-xs text-muted">
        or{' '}
        <button className="font-semibold text-forest underline decoration-forest/40 underline-offset-2 hover:decoration-forest" onClick={() => inputRef.current?.click()} type="button">
          browse files
        </button>{' '}
        from your device
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[10px] text-muted">
        <span className="inline-flex items-center gap-1.5"><FolderOpen size={12} /> PDF files only</span>
        <span className="inline-flex items-center gap-1.5"><LockKeyhole size={12} /> Files stay on this device</span>
      </div>
    </div>
  );
}
