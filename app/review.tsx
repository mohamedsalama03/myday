import {
  choices, dateFormat, fieldsFor, followUp, labels, multiline, numberFormat, sections,
  type Details, type FieldName, type Section,
} from "./details";
import { Pencil } from "./icons";

type Props = {
  details: Details;
  onEdit?: (section: Section) => void;
};

function answer(name: FieldName, details: Details) {
  const value = details[name];
  if (typeof value === "boolean") return value ? "نعم" : "لا";
  if (typeof value === "number") return numberFormat.format(value);
  if (!value) return name.endsWith("Notes") ? "لا توجد ملاحظات" : "لم يُذكر";
  if (name === "weddingDate") return dateFormat.format(new Date(value));
  if (name === "dressType" && details.dressType) return choices.dressType[details.dressType];
  if (name === "chocolateService" && details.chocolateService) {
    return choices.chocolateService[details.chocolateService];
  }
  return value;
}

export default function Review({ details, onEdit }: Props) {
  return (
    <div className="review">
      {sections.map(({ id, summary: title }) => {
        const visible = fieldsFor(id).flatMap(name => {
          if (name === "childrenNames" && !details.childrenCount) return [];
          const extra = followUp(name);
          return extra && details[name] === true ? [name, extra] : [name];
        });
        return (
          <section key={id} aria-labelledby={"section-" + id}>
            <div className="flex items-center justify-between gap-3">
              <h3 id={"section-" + id} tabIndex={-1}>{title}</h3>
              {onEdit && (
                <button type="button" className="edit" onClick={() => onEdit(id)}
                  aria-label={"تعديل " + title}>
                  <Pencil /> تعديل
                </button>
              )}
            </div>
            <dl>
              {visible.map(name => (
                <div key={name} data-field={name} className={multiline.has(name) ? "note-row" : "answer-row"}>
                  <dt>{labels[name]}</dt>
                  <dd><bdi>{answer(name, details)}</bdi></dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </div>
  );
}
