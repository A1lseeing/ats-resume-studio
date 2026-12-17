import React, { useEffect, useRef, useState } from 'react';
import { Check, Eraser, PenTool, Upload, X, ZoomIn } from 'lucide-react';

interface PhotoCropModalProps {
  imageSrc: string;
  onSave: (dataUrl: string) => void;
  onClose: () => void;
}

export const PhotoCropModal: React.FC<PhotoCropModalProps> = ({ imageSrc, onSave, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      draw();
    };
    img.src = imageSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  const draw = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const baseScale = Math.max(canvas.width / img.width, canvas.height / img.height);
    const scale = baseScale * zoom;
    const w = img.width * scale;
    const h = img.height * scale;
    const x = (canvas.width - w) / 2 + offset.x;
    const y = (canvas.height - h) / 2 + offset.y;

    ctx.drawImage(img, x, y, w, h);
  };

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, offset]);

  const handleApply = () => {
    const img = imgRef.current;
    const uiCanvas = canvasRef.current;
    if (!img || !uiCanvas) return;

    const out = document.createElement('canvas');
    out.width = 420;
    out.height = 490;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);

    const ratio = out.width / uiCanvas.width;
    const baseScale = Math.max(uiCanvas.width / img.width, uiCanvas.height / img.height);
    const scale = baseScale * zoom * ratio;
    const w = img.width * scale;
    const h = img.height * scale;
    const x = (out.width - w) / 2 + offset.x * ratio;
    const y = (out.height - h) / 2 + offset.y * ratio;
    ctx.drawImage(img, x, y, w, h);

    onSave(out.toDataURL('image/jpeg', 0.88));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="studio-card animate-modal-enter w-full max-w-md p-5">
        <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h3 className="text-sm font-bold text-slate-900">Passport Photo Cropper (Drag &amp; Zoom)</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3">
          <canvas
            ref={canvasRef}
            width={240}
            height={280}
            className="cursor-move rounded-xl border border-slate-300 bg-white shadow-inner touch-none"
            onPointerDown={(e) => {
              setDragging(true);
              dragStartRef.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              setOffset({ x: e.clientX - dragStartRef.current.x, y: e.clientY - dragStartRef.current.y });
            }}
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
          />

          <div className="flex w-full items-center gap-2">
            <ZoomIn className="h-4 w-4 shrink-0 text-slate-500" />
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
            <span className="font-mono-tech text-xs font-bold text-slate-700">{zoom.toFixed(1)}x</span>
          </div>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="studio-btn border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50">
            Cancel
          </button>
          <button type="button" onClick={handleApply} className="studio-btn bg-indigo-600 px-4 py-2 text-xs text-white hover:bg-indigo-700">
            <Check className="h-3.5 w-3.5" /> Apply Photo
          </button>
        </div>
      </div>
    </div>
  );
};

interface SignaturePadProps {
  value: string;
  onChange: (dataUrl: string) => void;
}

export const SignaturePadWidget: React.FC<SignaturePadProps> = ({ value, onChange }) => {
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const clearCanvas = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    onChange('');
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 420;
        const scale = Math.min(1, maxW / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, c.width, c.height);
        onChange(c.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="studio-panel p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex gap-1 rounded-lg bg-slate-200/70 p-0.5">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              mode === 'draw' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <PenTool className="mr-1 inline h-3 w-3" /> Draw
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              mode === 'upload' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Upload className="mr-1 inline h-3 w-3" /> Upload
          </button>
        </div>
        <button type="button" onClick={clearCanvas} className="text-xs font-semibold text-rose-600 hover:underline">
          <Eraser className="mr-1 inline h-3 w-3" /> Clear
        </button>
      </div>

      {mode === 'draw' ? (
        <canvas
          ref={canvasRef}
          width={320}
          height={96}
          className="w-full cursor-crosshair rounded-lg border border-slate-300 bg-white touch-none"
          onPointerDown={(e) => {
            const ctx = e.currentTarget.getContext('2d');
            if (!ctx) return;
            drawingRef.current = true;
            const { x, y } = getCoords(e);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#0f172a';
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            const ctx = e.currentTarget.getContext('2d');
            if (!ctx) return;
            const { x, y } = getCoords(e);
            ctx.lineTo(x, y);
            ctx.stroke();
          }}
          onPointerUp={(e) => {
            if (!drawingRef.current) return;
            drawingRef.current = false;
            onChange(e.currentTarget.toDataURL('image/png'));
          }}
        />
      ) : (
        <input type="file" accept="image/*" onChange={handleUpload} className="text-xs text-slate-600" />
      )}

      {value && (
        <div className="mt-2 flex items-center gap-2 border-t border-slate-200 pt-2">
          <span className="text-[11px] font-medium text-slate-500">Saved:</span>
          <img src={value} alt="Signature preview" className="h-8 rounded border border-slate-200 bg-white px-2" />
        </div>
      )}
    </div>
  );
};
