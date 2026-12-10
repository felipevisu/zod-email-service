import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" }) {
  const styles = {
    primary: "bg-neutral-800 text-neutral-50 shadow-sm hover:bg-neutral-700",
    ghost: "border bg-white text-neutral-700 shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:bg-black/[0.04]",
    danger: "border border-red-500/20 bg-white text-red-600 hover:bg-red-50",
  }[variant];
  return (
    <button
      className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-[13px] font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400/40 ${styles} ${className}`}
      {...props}
    />
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full h-8 border border-black/10 bg-white rounded-md px-2.5 text-[13px] placeholder:text-neutral-400 transition-shadow focus:outline-none focus:border-neutral-400 focus:ring-2 focus:ring-neutral-400/20 ${props.className ?? ""}`}
    />
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-neutral-600 mb-1.5">{label}</span>
      {children}
    </label>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white border rounded-lg shadow-[0_1px_2px_rgb(0_0_0/0.04)] ${className}`}>{children}</div>;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/20 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border rounded-xl shadow-[0_10px_28px_rgb(0_0_0/0.18),0_1px_2px_rgb(0_0_0/0.1)] w-full max-w-lg p-5"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base">{title}</h2>
          <button className="text-neutral-400 hover:text-neutral-600 text-xl leading-none" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Badge({ children, color = "slate" }: { children: ReactNode; color?: "slate" | "green" | "amber" | "red" | "blue" | "purple" }) {
  const c = {
    slate: "bg-neutral-400",
    green: "bg-emerald-500",
    amber: "bg-amber-500",
    red: "bg-red-500",
    blue: "bg-blue-500",
    purple: "bg-violet-500",
  }[color];
  // Kaneo-style chip: hairline border, neutral text, colored status dot.
  return (
    <span className="inline-flex items-center gap-1.5 h-5 px-1.5 rounded-[0.45rem] border border-black/10 text-[11px] font-medium text-neutral-700 whitespace-nowrap">
      {color !== "slate" && <span className={`size-1.5 rounded-full ${c}`} />}
      {children}
    </span>
  );
}
