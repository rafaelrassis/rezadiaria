"use client";
export default function Switch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button className={`sw${on ? " on" : ""}`} onClick={onToggle} aria-pressed={on} aria-label="alternar">
      <i />
    </button>
  );
}
