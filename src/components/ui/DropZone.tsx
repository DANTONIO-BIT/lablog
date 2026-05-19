import { useRef, useState } from 'react';
import { cn } from '@/lib/cn';

interface Props {
  onFile: (file: File) => void;
  label: string;
  sub: string;
}

export const DropZone = ({ onFile, label, sub }: Props) => {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f?.type.startsWith('image/')) onFile(f);
  };

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'border-2 border-dashed rounded-card p-7 text-center cursor-pointer transition-colors',
        dragging ? 'border-primary bg-primary-light' : 'border-border hover:border-primary hover:bg-primary-light'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }}
      />
      <div className="text-4xl mb-2">📷</div>
      <div className="text-sm font-medium text-tx2">{label}</div>
      <div className="text-xs text-tx3 mt-1">{sub}</div>
    </div>
  );
};
