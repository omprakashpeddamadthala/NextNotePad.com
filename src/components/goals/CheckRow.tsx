import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

export function CheckRow({
  done,
  text,
  detail,
  onToggle,
  onOpen,
}: {
  done: boolean;
  text: string;
  /** Where the task comes from, when it is not listed under its note. */
  detail?: string;
  onToggle: () => void;
  onOpen?: () => void;
}) {
  const label = cn("min-w-0 flex-1 text-left text-sm leading-snug", done && "text-muted-foreground line-through");
  return (
    <li className="flex items-start gap-1 rounded-lg px-1 transition-colors hover:bg-accent/50">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={text}
        onClick={onToggle}
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {done ? <CheckCircle2 className="size-4.5 text-emerald-500" /> : <Circle className="size-4.5" />}
      </button>
      {onOpen ? (
        <button type="button" onClick={onOpen} title="Open in note" className={cn(label, "cursor-pointer py-1.5 hover:underline")}>
          {text}
        </button>
      ) : (
        <span className={cn(label, "py-1.5")}>{text}</span>
      )}
      {detail && <span className="max-w-[35%] shrink-0 truncate py-2 text-[11px] text-muted-foreground">{detail}</span>}
    </li>
  );
}
