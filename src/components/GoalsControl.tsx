import { useEffect, useRef, useState, type FormEvent } from "react";
import type { MonthlyGoal } from "../types";
import { Icon } from "./Icon";

export type GoalAction = (command: string, args: Record<string, unknown>) => Promise<void>;

export function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function nextMonthKey(month: string) {
  const [year, index] = month.split("-").map(Number);
  return monthKey(new Date(year, index, 1));
}

function monthName(month: string) {
  const [year, index] = month.split("-").map(Number);
  return new Date(year, index - 1, 1).toLocaleDateString("id-ID", { month: "long" });
}

// Monthly goals behind a pill beside the month title; the pill names the first open goal so it reads at a glance.
export function GoalsControl({ goals, month, onAction, compact = false }: {
  goals: MonthlyGoal[];
  month: string;
  onAction: GoalAction;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const monthGoals = goals.filter(goal => goal.month === month);
  const doneCount = monthGoals.filter(goal => goal.done).length;
  const pending = monthGoals.filter(goal => !goal.done);
  const lead = pending[0];

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  async function run(command: string, args: Record<string, unknown>) {
    setBusy(true);
    try {
      await onAction(command, args);
    } finally {
      setBusy(false);
    }
  }

  async function addGoal(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || busy) return;
    const count = Number(target);
    await run("create_goal", { month, title: title.trim(), target: target && count >= 1 ? Math.min(999, Math.round(count)) : null });
    setTitle("");
    setTarget("");
  }

  const pillLabel = lead && !compact ? `${lead.title}${lead.target ? ` · ${lead.progress}/${lead.target}` : ""}` : "Goals";

  return (
    <div className={`goals-control${compact ? " compact" : ""}`} ref={rootRef}>
      <button className={`goals-pill${monthGoals.length && !pending.length ? " complete" : ""}`} onClick={() => setOpen(value => !value)} aria-expanded={open} aria-haspopup="dialog" title={`Goals ${monthName(month)}: ${doneCount} dari ${monthGoals.length} tercapai`}>
        <Icon name="target" size={13} />
        <span className="goals-pill-label">{monthGoals.length ? pillLabel : "Tambah goal"}</span>
        {monthGoals.length > 0 && <span className="goals-pill-count">{doneCount}/{monthGoals.length}</span>}
        <span className={`goals-pill-caret${open ? " open" : ""}`}><Icon name="chevron" size={12} /></span>
      </button>
      {open && <div className="goals-popover" role="dialog" aria-label={`Goals ${monthName(month)}`}>
        <header><strong>Goals {monthName(month)}</strong><span>{doneCount}/{monthGoals.length} tercapai</span></header>
        {monthGoals.length === 0 ? <p className="goals-empty">Belum ada goal bulan ini. Tulis 1–3 hal yang paling penting.</p> : <ul className="goals-list">
          {monthGoals.map(goal => (
            <li key={goal.id} className={goal.done ? "done" : ""}>
              <button className={`task-check${goal.done ? " checked" : ""}`} onClick={() => void run("set_goal_done", { id: goal.id, done: !goal.done })} disabled={busy} aria-pressed={goal.done} aria-label={`${goal.done ? "Tandai belum tercapai" : "Tandai tercapai"}: ${goal.title}`}>
                {goal.done && <Icon name="check" size={11} />}
              </button>
              <span className="goals-title">{goal.title}</span>
              {goal.target !== null && <span className="goals-progress">
                <button onClick={() => void run("set_goal_progress", { id: goal.id, progress: Math.max(0, goal.progress - 1) })} disabled={busy || goal.progress === 0} aria-label={`Kurangi progres ${goal.title}`}>−</button>
                <output>{goal.progress}/{goal.target}</output>
                <button onClick={() => void run("set_goal_progress", { id: goal.id, progress: goal.progress + 1 })} disabled={busy || goal.progress >= goal.target} aria-label={`Tambah progres ${goal.title}`}>+</button>
              </span>}
              <button className="goals-delete" onClick={() => void run("delete_goal", { id: goal.id })} disabled={busy} aria-label={`Hapus goal ${goal.title}`} title="Hapus goal"><Icon name="close" size={12} /></button>
            </li>
          ))}
        </ul>}
        <form className="goals-add" onSubmit={event => void addGoal(event)}>
          <input value={title} onChange={event => setTitle(event.target.value)} placeholder="Goal baru…" maxLength={120} aria-label="Judul goal baru" />
          <input type="number" min={1} max={999} value={target} onChange={event => setTarget(event.target.value)} placeholder="Target" aria-label="Target angka (opsional)" title="Opsional, mis. 4 untuk 'Baca 4 buku'" />
          <button className="primary-button" disabled={!title.trim() || busy}>Tambah</button>
        </form>
        {pending.length > 0 && <button className="goals-carry" onClick={() => void run("carry_goals", { from: month, to: nextMonthKey(month) })} disabled={busy}>
          Bawa {pending.length} goal belum tercapai ke {monthName(nextMonthKey(month))} <Icon name="arrow" size={12} />
        </button>}
      </div>}
    </div>
  );
}
