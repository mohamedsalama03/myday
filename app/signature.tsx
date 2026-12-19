import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { Pencil } from "./icons";

// The drawing and PNG use one coordinate system, independent of screen size.
const width = 1200;
const height = 540;
type Point = { x: number; y: number };
type Stroke = { id: number; path: Path2D; start: Point; moved: boolean };
type Props = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  ink: Path2D | null;
  error?: string;
  disabled?: boolean;
  onChange?: (ink: Path2D | null) => void;
  onDrawing?: (active: boolean) => void;
};

function paint(canvas: HTMLCanvasElement, ink: Path2D | null) {
  const context = canvas.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, width, height);
  if (!ink) return;
  context.lineWidth = 6;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = "#302c29";
  context.stroke(ink);
}

function position(event: PointerEvent<HTMLCanvasElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(width, (event.clientX - rect.left) * width / rect.width)),
    y: Math.max(0, Math.min(height, (event.clientY - rect.top) * height / rect.height)),
  };
}

export default function SignaturePad({ canvasRef, ink, error, disabled, onChange, onDrawing }: Props) {
  const active = useRef<Stroke | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const readOnly = !onChange;
  const locked = readOnly || disabled;

  useLayoutEffect(() => {
    if (canvasRef.current) paint(canvasRef.current, ink);
  }, [canvasRef, ink, readOnly]);

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (locked || active.current || event.button !== 0 || !event.isPrimary) return;
    const canvas = event.currentTarget;
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
    const point = position(event);
    const path = new Path2D(ink ?? undefined);
    path.moveTo(point.x, point.y);
    active.current = { id: event.pointerId, path, start: point, moved: false };
    onDrawing?.(true);
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = active.current;
    if (!stroke || stroke.id !== event.pointerId) return;
    const { x, y } = position(event);
    // A tap or slight finger jitter alone must never authorize submission.
    if (Math.hypot(x - stroke.start.x, y - stroke.start.y) >= 30) stroke.moved = true;
    stroke.path.lineTo(x, y);
    paint(event.currentTarget, stroke.path);
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = active.current;
    if (!stroke || stroke.id !== event.pointerId) return;
    active.current = null;
    setCursor(null);
    onDrawing?.(false);
    if (event.type === "pointerup" && !locked && (stroke.moved || ink)) {
      // Once there is a real stroke, allow small marks and dots too.
      const { x, y } = position(event);
      stroke.path.lineTo(x, y);
      onChange?.(stroke.path);
    } else {
      paint(event.currentTarget, ink);
    }
  }

  function movePen(event: KeyboardEvent<HTMLCanvasElement>) {
    if (locked || active.current || event.altKey || event.ctrlKey || event.metaKey) return;
    const dx = event.key === "ArrowRight" ? 36 : event.key === "ArrowLeft" ? -36 : 0;
    const dy = event.key === "ArrowDown" ? 36 : event.key === "ArrowUp" ? -36 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    const from = cursor ?? { x: width / 2, y: height / 2 };
    const x = Math.max(6, Math.min(width - 6, from.x + dx));
    const y = Math.max(6, Math.min(height - 6, from.y + dy));
    if (event.shiftKey && (x !== from.x || y !== from.y)) {
      const path = new Path2D(ink ?? undefined);
      path.moveTo(from.x, from.y);
      path.lineTo(x, y);
      onChange?.(path);
    }
    setCursor({ x, y });
  }

  return (
    <section className="signature" aria-labelledby="signature-title">
      <div className="flex items-center justify-between gap-3">
        <h3 id="signature-title">
          توقيع العروس{!readOnly && <span className="required" aria-hidden="true"> *</span>}
        </h3>
        {onChange && (
          <button type="button" className="signature-clear" disabled={disabled || !ink}
            onClick={() => {
              if (active.current) return;
              setCursor(null);
              onChange(null);
              canvasRef.current?.focus({ preventScroll: true });
            }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 4v6h6M3.5 10a9 9 0 1 1 2 8" />
            </svg>
            مسح التوقيع
          </button>
        )}
      </div>
      <p id="declaration">أقرّ بصحة جميع البيانات والتفاصيل المذكورة أعلاه.</p>
      <div className="signature-paper" data-invalid={Boolean(error)}>
        <canvas
          id="signature" ref={canvasRef} width={width} height={height}
          tabIndex={locked ? undefined : 0}
          role={readOnly ? "img" : "application"}
          aria-label={readOnly ? "توقيع العروس" : "توقيع العروس، إلزامي"}
          aria-disabled={disabled}
          aria-describedby={readOnly ? "declaration" : "declaration pen-help" + (error ? " signature-error" : "")}
          onPointerDown={start} onPointerMove={move} onPointerUp={finish}
          onPointerCancel={finish} onLostPointerCapture={finish}
          onKeyDown={movePen}
        />
        {!ink && !cursor && (
          <span className="signature-prompt" aria-hidden="true">
            <Pencil /> وقّعي هنا بإصبعكِ أو بالماوس
          </span>
        )}
        {cursor && !locked && (
          <span className="pen-cursor" aria-hidden="true"
            style={{ left: cursor.x / width * 100 + "%", top: cursor.y / height * 100 + "%" }} />
        )}
      </div>
      {error && <p role="alert" className="error" id="signature-error">{error}</p>}
      {!readOnly && (
        <p id="pen-help" className={cursor ? "guidance" : "sr-only"}>
          حرّكي القلم بالأسهم، واضغطي على مفتاح Shift مع الأسهم للرسم.
        </p>
      )}
    </section>
  );
}
