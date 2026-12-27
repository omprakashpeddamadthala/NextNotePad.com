import { cn } from "@/lib/utils";

const FILE_ROWS = ["w-16", "w-20", "w-12", "w-[4.5rem]", "w-14"];
const TEXT_LINES = ["w-3/5", "w-11/12", "w-4/5", "w-2/3", "w-10/12", "w-1/2", "w-3/4"];

/**
 * Decorative picture of the editor as stacked layers in perspective, drawn with
 * plain HTML and CSS. It contains no text and is hidden from screen readers.
 */
export function AppPreview3D({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none select-none [perspective:1100px]", className)}
    >
      <div className="relative mx-auto aspect-[5/4] w-full max-w-md [transform:rotateX(16deg)_rotateY(-20deg)_rotateZ(4deg)] [transform-style:preserve-3d]">
        <div className="shadow-top absolute inset-0 rounded-2xl border border-slate-200 bg-slate-100">
          <div className="flex items-center gap-1.5 px-4 py-3">
            <span className="size-2 rounded-full bg-slate-300" />
            <span className="size-2 rounded-full bg-slate-300" />
            <span className="size-2 rounded-full bg-slate-300" />
            <span className="shadow-sunken ml-6 h-4 w-2/5 rounded-md bg-white" />
          </div>
        </div>

        <div className="shadow-floating absolute top-[14%] bottom-[5%] left-[4%] w-[27%] rounded-xl border border-slate-200 bg-slate-50 p-3 [transform:translateZ(28px)]">
          {FILE_ROWS.map((width, i) => (
            <div
              key={width}
              className={cn(
                "mb-1.5 flex items-center gap-1.5 rounded-md px-1.5 py-1.5",
                i === 1 && "bg-primary/12",
              )}
            >
              <span className={cn("size-2 shrink-0 rounded-sm", i === 1 ? "bg-primary" : "bg-slate-300")} />
              <span className={cn("h-1.5 max-w-full rounded-full", width, i === 1 ? "bg-primary/60" : "bg-slate-300")} />
            </div>
          ))}
        </div>

        <div className="shadow-top absolute top-[14%] right-[4%] bottom-[5%] left-[34%] rounded-xl border border-slate-200 bg-white [transform:translateZ(60px)]">
          <div className="flex h-7 items-end gap-1 rounded-t-xl bg-slate-100 px-2">
            <span className="h-5.5 w-20 rounded-t-md border-t-2 border-primary bg-white" />
            <span className="mb-2 ml-2 h-1.5 w-10 rounded-full bg-slate-300" />
          </div>
          <div className="space-y-3 p-4">
            {TEXT_LINES.map((width, i) => (
              <div key={width} className="flex items-center gap-3">
                <span className="h-1.5 w-2 rounded-full bg-slate-200" />
                <span className={cn("h-1.5 rounded-full", width, i === 0 ? "bg-slate-700" : "bg-slate-300")} />
              </div>
            ))}
          </div>
        </div>

        <div className="shadow-top absolute -right-[3%] bottom-[12%] flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 [transform:translateZ(110px)]">
          <span className="shadow-key size-5 rounded-md bg-primary" />
          <span className="space-y-1.5">
            <span className="block h-1.5 w-16 rounded-full bg-slate-700" />
            <span className="block h-1.5 w-11 rounded-full bg-slate-300" />
          </span>
        </div>
      </div>
    </div>
  );
}
