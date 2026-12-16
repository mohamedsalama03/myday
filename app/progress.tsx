import { numberFormat, reviewStep, stepCounter, steps, type Section, type Step } from "./details";
import { Check } from "./icons";

type Props = {
  current: Step;
  completed: Step;
  onRevisit?: (step: Section) => void;
};

export function Progress({ current, completed, onRevisit }: Props) {
  return (
    <nav className="progress" aria-label="خطوات تفاصيل الحفل">
      <span className="counter" aria-hidden="true">{stepCounter(current)}</span>
      <ol className="grid grow grid-cols-7">
        {steps.map(({ id, short }) => {
          const complete = id !== current && id < completed;
          const content = (
            <>
              <span className="number" aria-hidden="true">
                {complete ? <Check /> : numberFormat.format(id + 1)}
              </span>
              <span className="step-title">{short}</span>
            </>
          );

          return (
            <li
              key={id}
              aria-current={id === current ? "step" : undefined}
              className={complete ? "complete" : undefined}
            >
              {complete && id !== reviewStep && onRevisit ? (
                <button type="button" className="stage" onClick={() => onRevisit(id)}>
                  {content}
                </button>
              ) : (
                <span className="stage">{content}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
