"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FormProvider, useForm } from "react-hook-form";
import {
  detailsSchema, emptyDraft, fieldsFor, reviewStep, stepCounter, steps, validateField,
  type Details, type Draft, type Section, type Step,
} from "./details";
import { StepFields } from "./fields";
import { Arrow } from "./icons";
import { Progress } from "./progress";
import Review from "./review";
import SignaturePad from "./signature";
import { submitDetails } from "./submission";
import { usePageReady } from "./entrance";
import { LoadingRule } from "./brand";

type Status = "idle" | "sending" | "error" | "preview" | "received";

function submitLabel(status: Status, preview: boolean) {
  if (preview) return "معاينة الإرسال";
  if (status === "sending") return "جارٍ الإرسال…";
  if (status === "error") return "إعادة المحاولة";
  return "إرسال التفاصيل";
}

export default function Wizard({ submissionPath }: { submissionPath: string | null }) {
  usePageReady();
  const methods = useForm<Draft>({ defaultValues: emptyDraft });
  const [step, setStep] = useState<Step>(0);
  const [completed, setCompleted] = useState<Step>(0);
  const [backward, setBackward] = useState(false);
  // Rollback uses the unfiltered draft, including temporarily hidden details.
  const edit = useRef<{ section: Section; draft: Draft } | null>(null);
  const [review, setReview] = useState<Details | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [signature, setSignature] = useState<{ ink: Path2D; answers: Details } | null>(null);
  const [signatureError, setSignatureError] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const pendingFocus = useRef<string | null>(null);
  const submitting = useRef(false);
  const editing = step !== reviewStep && review !== null;
  const sending = status === "sending";
  const { title: heading, guidance } = steps[step];

  const warnOnLeave = methods.formState.isDirty && status !== "received";
  useEffect(() => {
    if (!warnOnLeave) return;
    function protectDraft(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", protectDraft);
    return () => window.removeEventListener("beforeunload", protectDraft);
  }, [warnOnLeave]);

  useEffect(() => {
    // Mobile keyboards can shrink only the visual viewport, leaving the page height unchanged.
    const viewport = window.visualViewport;
    function revealControl() {
      const control = document.activeElement;
      if (!viewport || !control?.matches(".text-field")) return;
      const bounds = control.getBoundingClientRect();
      const footer = document.querySelector(".actions")?.getBoundingClientRect();
      const bottom = Math.min(footer?.top ?? Infinity, viewport.offsetTop + viewport.height);
      if (bounds.height < bottom - viewport.offsetTop &&
          (bounds.bottom > bottom - 8 || bounds.top < viewport.offsetTop)) {
        control.scrollIntoView({ block: "center" });
      }
    }
    viewport?.addEventListener("resize", revealControl);
    document.addEventListener("focusin", revealControl);
    return () => {
      viewport?.removeEventListener("resize", revealControl);
      document.removeEventListener("focusin", revealControl);
    };
  }, []);

  useEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    pendingFocus.current = null;
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    if (id.startsWith("section-")) {
      target?.scrollIntoView({ block: "start" });
    }
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [step, status]);

  function navigate(next: Step, focus = "step-title") {
    methods.clearErrors();
    setDrawing(false);
    pendingFocus.current = focus;
    setBackward(next < step);
    setStep(next);
    setStatus("idle");
  }

  function startEdit(section: Section) {
    edit.current = { section, draft: methods.getValues() };
    navigate(section);
  }

  function validate(section: Section) {
    return methods.trigger(fieldsFor(section), { shouldFocus: true });
  }

  async function revisit(target: Section) {
    if (step === reviewStep) startEdit(target);
    else if (target < step || await validate(step)) navigate(target);
  }

  function back() {
    if (step === 0) return;
    setReview(null);
    navigate(steps[step - 1].id);
  }

  function returnToSummary() {
    const section = edit.current?.section;
    edit.current = null;
    navigate(reviewStep, section !== undefined ? "section-" + section : "step-title");
  }

  function cancel() {
    if (!edit.current) return;
    methods.reset(edit.current.draft, { keepDefaultValues: true });
    returnToSummary();
  }

  async function continueToReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === reviewStep || submitting.current) return;
    if (!await validate(step)) return;
    const next = steps[step + 1].id;
    if (next > completed) setCompleted(next);
    if (!editing && step < reviewStep - 1) {
      navigate(next);
      return;
    }

    const result = detailsSchema.safeParse(methods.getValues());
    if (!result.success) {
      // A previous step can contain invalid data after revisiting a completed step.
      for (const { id } of steps) {
        if (id === reviewStep) continue;
        const invalid = fieldsFor(id)
          .find(name => validateField(name, methods.getValues(name)) !== true);
        if (!invalid) continue;
        navigate(id);
        requestAnimationFrame(() => void methods.trigger(invalid, { shouldFocus: true }));
        return;
      }
      return;
    }
    // Compare the actual reviewed answers, excluding hidden and trimmed draft values.
    if (signature && JSON.stringify(signature.answers) !== JSON.stringify(result.data)) {
      setSignature(null);
      setSignatureError("تغيّرت بعض الإجابات. راجعيها ووقّعي من جديد.");
    }
    setReview(result.data);
    returnToSummary();
  }

  async function send() {
    if (!review || step !== reviewStep || submitting.current || drawing) return;
    const canvas = canvasRef.current;
    if (!signature || !canvas) {
      setSignatureError(current => current || "وقّعي داخل المربّع للمتابعة.");
      canvas?.focus({ preventScroll: true });
      canvas?.scrollIntoView({ block: "center" });
      return;
    }
    if (!submissionPath) {
      pendingFocus.current = "preview-title";
      setStatus("preview");
      return;
    }
    submitting.current = true;
    setStatus("sending");
    try {
      const received = await submitDetails(submissionPath, { ...review, signature: canvas.toDataURL("image/png") });
      if (received) {
        setSignature(null);
        pendingFocus.current = "receipt-title";
        setStatus("received");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    } finally {
      submitting.current = false;
    }
  }

  if (status === "received") {
    return (
      <div className="message transition-in text-center">
        <h1 id="receipt-title" tabIndex={-1}>وصلتنا تفاصيل حفل زفافكِ</h1>
        <p>شكرًا لكِ، نتمنّى لكِ يومًا جميلًا.</p>
      </div>
    );
  }

  if (status === "preview" && review && signature) {
    return (
      <>
        <header className="masthead text-center">
          <h1 id="preview-title" tabIndex={-1}>معاينة الإرسال</h1>
          <p className="guidance">هذه معاينة فقط. لم تُرسل التفاصيل إلى القاعة.</p>
        </header>
        <div className="transition-in grow">
          <Review details={review} />
          <SignaturePad canvasRef={canvasRef} ink={signature.ink} />
        </div>
        <footer className="actions">
          <button type="button" className="primary w-full" onClick={() => navigate(reviewStep)}>
            <Arrow back /> العودة للمراجعة
          </button>
        </footer>
      </>
    );
  }

  return (
    <FormProvider {...methods}>
      <header className="masthead text-center">
        <h1 className="sr-only">تفاصيل حفل زفافكِ</h1>
        <div className="rule" aria-hidden="true"><span /></div>
      </header>
      <Progress current={step} completed={completed} onRevisit={editing || sending ? undefined : revisit} />
      <div className="sr-only" role="status" aria-atomic="true">
        {sending ? "جارٍ الإرسال…" : stepCounter(step) + "، " + heading}
      </div>
      <form
        method="post"
        className="flex grow flex-col"
        noValidate
        onSubmit={continueToReview}
        aria-labelledby="step-title"
        aria-busy={sending}
      >
        <div key={step} className="transition-in grow" data-backward={backward}>
          <h2 id="step-title" tabIndex={-1}>{heading}</h2>
          <p className="guidance">{guidance}</p>
          {step !== reviewStep ? (
            <StepFields step={step} />
          ) : (
            review && (
              <>
                <Review details={review} onEdit={sending ? undefined : startEdit} />
                <SignaturePad
                  canvasRef={canvasRef}
                  ink={signature?.ink ?? null}
                  error={signatureError}
                  disabled={sending}
                  onDrawing={setDrawing}
                  onChange={ink => {
                    setSignature(ink ? { ink, answers: review } : null);
                    setSignatureError("");
                    setStatus("idle");
                  }}
                />
              </>
            )
          )}
        </div>

        <footer className="actions">
          {status === "error" && (
            <p className="error" role="alert">تعذّر إرسال التفاصيل. حاولي مرة أخرى.</p>
          )}
          {step === reviewStep && !submissionPath && (
            <p className="preview-note">المعاينة لا تُرسل تفاصيلكِ إلى القاعة.</p>
          )}
          <div className="action-row">
            {editing ? (
              <button type="button" className="secondary" onClick={cancel}>إلغاء التعديل</button>
            ) : step > 0 && (
              <button type="button" className="secondary" onClick={back} disabled={sending}>
                <Arrow back /> السابق
              </button>
            )}
            {step === reviewStep ? (
              <button key="send" type="button" className="primary" onClick={send} disabled={sending || drawing}>
                {submitLabel(status, !submissionPath)}
                {sending && <LoadingRule />}
              </button>
            ) : (
              <button key="continue" type="submit" className="primary">
                {editing ? "حفظ التعديل والعودة للمراجعة" : step === reviewStep - 1 ? "مراجعة التفاصيل" : "التالي"}
                {!editing && <Arrow />}
              </button>
            )}
          </div>
        </footer>
      </form>
    </FormProvider>
  );
}
