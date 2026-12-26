import type { ReactNode } from "react";

export function Transcript({
  content,
  children,
}: {
  content?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <aside className="min-w-0 lg:h-full lg:min-h-0 lg:overflow-y-auto">
      <details
        open
        className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
      >
        <summary className="cursor-pointer text-sm font-semibold text-slate-800">
          Transcript
        </summary>
        {content ? (
          <div className="mt-3 text-sm leading-6 text-slate-600">{content}</div>
        ) : null}
      </details>
      {children ? <div className="mt-4">{children}</div> : null}
    </aside>
  );
}
