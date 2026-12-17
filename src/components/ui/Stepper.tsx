import React from "react";

interface CheckoutStepperProps {
  steps: string[];
  currentStep: number; // 1-indexed
  className?: string;
}

export function CheckoutStepper({
  steps,
  currentStep,
  className = "",
}: CheckoutStepperProps) {
  return (
    <ol
      aria-label={`Langkah ${currentStep} dari ${steps.length}`}
      className={`list-none m-0 p-0 flex items-center gap-2 ${className}`}
    >
      {steps.map((label, idx) => {
        const stepNum = idx + 1;
        const isDoneOrActive = stepNum <= currentStep;
        return (
          <React.Fragment key={label}>
            {idx > 0 && (
              <li
                aria-hidden="true"
                className={`flex-1 h-[2px] ${
                  stepNum <= currentStep
                    ? "bg-[var(--bakery-primary)]"
                    : "bg-[var(--bakery-ink)]/25"
                }`}
              />
            )}
            <li className="flex items-center gap-1.5">
              <span
                className={`w-8 h-8 rounded-full grid place-items-center text-xs font-bold border-2 border-[var(--bakery-ink)] ${
                  isDoneOrActive
                    ? "bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)] shadow-[2px_2px_0px_var(--bakery-ink)]"
                    : "bg-[var(--bakery-surface)] text-[var(--bakery-ink)]"
                }`}
              >
                {stepNum < currentStep ? "✓" : stepNum}
              </span>
              <span className="hidden sm:inline text-xs font-semibold">
                {label}
              </span>
            </li>
          </React.Fragment>
        );
      })}
    </ol>
  );
}

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  itemName: string;
  onDecrement: () => void;
  onIncrement: () => void;
  disabled?: boolean;
}

export function QuantityStepper({
  value,
  min = 0,
  max = 999,
  itemName,
  onDecrement,
  onIncrement,
  disabled = false,
}: QuantityStepperProps) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        aria-label={`Kurangi ${itemName}`}
        disabled={disabled || value <= min}
        onClick={onDecrement}
        className="min-w-[44px] min-h-[44px] rounded-full border-2 border-[var(--bakery-ink)] bg-[var(--bakery-surface)] text-[var(--bakery-ink)] font-bold text-base cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bakery-pastel)]"
      >
        −
      </button>
      <span className="min-w-[26px] text-center font-bold text-sm tabular-nums">
        {value}
      </span>
      <button
        type="button"
        aria-label={`Tambah ${itemName}`}
        disabled={disabled || value >= max}
        onClick={onIncrement}
        className="min-w-[44px] min-h-[44px] rounded-full border-2 border-[var(--bakery-ink)] bg-[var(--bakery-primary)] text-[var(--bakery-primary-ink)] font-bold text-base cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--bakery-primary-hover)]"
      >
        +
      </button>
    </div>
  );
}
