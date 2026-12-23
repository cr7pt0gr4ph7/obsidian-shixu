// Choices of the fields that the task details and the details of several tasks share
import { tr } from "../../i18n";

const REPEATS = ["", "every day", "every weekday", "every week", "every month", "every year"];

/** The repeat rules offered ("" for none), and the rule the task has if it is another one */
export function repeatOptions(current: string | null | undefined): string[] {
  return current && !REPEATS.includes(current) ? [...REPEATS, current] : REPEATS;
}

/** The priority pills with the flags each stands for */
export function priorityOptions() {
  return [
    { label: tr("common.importantUrgent"), imp: true, urg: true, cls: "qx-pri-pill is-q1", dot: true },
    { label: tr("common.important"), imp: true, urg: false, cls: "qx-pri-pill is-q2", dot: true },
    { label: tr("common.urgent"), imp: false, urg: true, cls: "qx-pri-pill is-q3", dot: true },
    { label: tr("common.normal"), imp: false, urg: false, cls: "qx-pri-pill is-q4", dot: true },
  ];
}
