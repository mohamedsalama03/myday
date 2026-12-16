import { useLayoutEffect, useRef } from "react";
import { useController, useFormContext, useWatch } from "react-hook-form";
import {
  choices, dateFormat, displayLocale, followUp, groupsFor, labels, latinDigits, multiline,
  placeholders, questions, requiredBasics, validateField,
  type Draft, type FieldName, type OptionalChoice, type Question, type Section, type TextName,
} from "./details";
import { Check } from "./icons";

const yesNo = [[true, "نعم"], [false, "لا"]] as const;

function Requirement({ required }: { required: boolean }) {
  return required ? <span className="required" aria-hidden="true"> *</span> :
    <span className="optional"> (اختياري)</span>;
}

function Options({ name }: { name: Question | OptionalChoice }) {
  const { control, clearErrors, setFocus } = useFormContext<Draft>();
  const { field, fieldState: { error } } = useController({
    control, name, rules: { validate: value => validateField(name, value) },
  });
  const required = name in questions;
  const title = required ? questions[name as Question] :
    name === "dressType" ? "هل الفيلو تفصيل أم إيجار؟" : labels[name];
  const options = required ? yesNo : Object.entries(choices[name as OptionalChoice]);
  const detail = followUp(name);
  const expanded = field.value === true;
  const privacy = name === "preventPhotography";

  return (
    <div className="field-block">
      <fieldset className="question">
        <legend className="field-title">
          {title}
          <Requirement required={required} />
        </legend>
        {privacy && (
          <p className="field-hint" id="privacy-hint">
            اختاري «نعم» إذا أردتِ منع التصوير. يمكنكِ إدخال اسم شركة التصوير في الخطوة الرابعة.
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          {options.map(([value, label], index) => (
            <label className="option" key={String(value)}>
              <input
                className="sr-only"
                type="radio"
                name={field.name}
                value={String(value)}
                checked={field.value === value}
                required={required}
                ref={index === 0 ? field.ref : undefined}
                onBlur={field.onBlur}
                onChange={() => {
                  field.onChange(value);
                  if (error) clearErrors(name);
                }}
                aria-controls={detail ? detail + "-panel" : undefined}
                aria-describedby={error ? name + "-error" : privacy ? "privacy-hint" : undefined}
              />
              <span aria-hidden="true" className="radio-mark">
                {field.value === value && <Check />}
              </span>
              <span>{label}</span>
            </label>
          ))}
        </div>
        {error && <p className="error" role="alert" id={name + "-error"}>{error.message}</p>}
        {!required && field.value && (
          <button type="button" className="clear-choice" onClick={() => {
            field.onChange("");
            setFocus(name);
          }}>مسح الاختيار</button>
        )}
      </fieldset>
      {detail && (
        <div
          id={detail + "-panel"}
          className="follow-up"
          data-open={expanded}
          aria-hidden={!expanded}
          inert={!expanded}
        >
          <div className="follow-up-inner">
            <TextField name={detail} inactive={!expanded} />
          </div>
        </div>
      )}
    </div>
  );
}

function GeneralNotes() {
  const { control } = useFormContext<Draft>();
  const [hospitality, decor] = useWatch({
    control, name: ["wantsHospitality", "wantsCustomDecor"],
  });
  const services = hospitality && decor ? "الضيافة والديكور" : hospitality ? "الضيافة" : "الديكور";
  const hint = hospitality || decor ? "يمكنكِ إضافة أي ملاحظات أخرى عن " + services + "." : undefined;
  return <TextField name="generalNotes" hint={hint} />;
}

function TextField({ name, inactive = false, hint }: { name: TextName; inactive?: boolean; hint?: string }) {
  const { control, trigger } = useFormContext<Draft>();
  const dateRef = useRef<HTMLInputElement>(null);
  const { field: { ref: inputRef, value, onChange, onBlur }, fieldState: { error } } = useController({
    control, name,
    rules: {
      validate: value => dateRef.current?.validity.badInput
        ? "أدخلي تاريخًا صحيحًا."
        : inactive || validateField(name, value),
    },
  });
  const ref = useRef<HTMLTextAreaElement>(null);
  const isCount = name === "guestCount" || name === "childrenCount";
  const isPhone = name === "phoneNumber";
  const isNote = name === "brideNotes" || name === "generalNotes";
  const isDate = name === "weddingDate";
  const required = name in requiredBasics;

  // Grow with the text in browsers that lack field-sizing.
  useLayoutEffect(() => {
    const area = ref.current;
    if (!area || inactive || CSS.supports("field-sizing", "content")) return;
    function resize() {
      if (!area) return;
      area.style.height = "auto";
      area.style.height = (area.scrollHeight + 2) + "px";
    }
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [value, inactive]);

  const props = {
    id: name,
    name,
    value,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const input = event.currentTarget;
      if (isCount || isPhone) {
        const normalized = latinDigits(input.value);
        if (normalized !== input.value) {
          // Each digit is replaced in place. Keep the caret when editing mid-number.
          const { selectionStart, selectionEnd } = input;
          input.value = normalized;
          input.setSelectionRange(selectionStart, selectionEnd);
        }
      }
      onChange(event);
      if (error) void trigger(name);
    },
    onBlur,
    className: "text-field",
    autoComplete: isPhone ? "tel" : "off",
    dir: isPhone ? "ltr" : isDate ? "rtl" : "auto",
    lang: isDate || isCount || isPhone ? displayLocale : undefined,
    disabled: inactive,
    required,
    placeholder: placeholders[name],
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? name + "-error" : hint ? name + "-hint" : undefined,
  };

  return (
    <div className="field-block">
      <label htmlFor={name} className="field-title">
        {labels[name]}<Requirement required={required} />
      </label>
      {hint && <p className="field-hint" id={name + "-hint"}>{hint}</p>}
      {isDate ? (
        <div className="date-control">
          <input
            {...props}
            ref={node => {
              dateRef.current = node;
              inputRef(node);
            }}
            type="date"
            onClick={event => {
              // Use the device calendar across the whole field. Some browsers
              // only provide their own date editor or block a programmatic picker.
              try { event.currentTarget.showPicker?.(); } catch { /* Native editor stays usable. */ }
            }}
          />
          <span className="date-display" aria-hidden="true">
            {value ? dateFormat.format(new Date(value)) : "اختاري تاريخ الحفل"}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.5" strokeLinecap="round">
              <rect x="3" y="5" width="18" height="16" rx="3" />
              <path d="M7.5 3v4m9-4v4M3 10h18M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1" />
            </svg>
          </span>
        </div>
      ) : multiline.has(name) ? (
        <textarea
          {...props}
          rows={isNote ? 5 : 3}
          ref={node => {
            ref.current = node;
            inputRef(node);
          }}
        />
      ) : (
        <input
          {...props}
          ref={inputRef}
          type={isPhone ? "tel" : "text"}
          inputMode={isPhone ? "tel" : isCount ? "numeric" : undefined}
        />
      )}
      {error && <p className="error" role="alert" id={name + "-error"}>{error.message}</p>}
    </div>
  );
}

function Control({ name }: { name: FieldName }) {
  if (name === "generalNotes") return <GeneralNotes />;
  return name in questions || name in choices
    ? <Options name={name as Question | OptionalChoice} />
    : <TextField name={name as TextName} />;
}

export function StepFields({ step }: { step: Section }) {
  return (
    <div className="fields" data-step={step + 1}>
      {groupsFor(step).map(({ title, fields }) => (
        <div className="field-group" key={fields[0]}>
          {title && <h3>{title}</h3>}
          <div className="field-grid">
            {fields.map(name => <Control key={name} name={name} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
