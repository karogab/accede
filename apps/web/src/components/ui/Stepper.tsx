import { cn } from "@/lib/utils/cn";

interface Step {
  title: string;
  description: string;
}

interface StepperProps {
  steps: Step[];
  currentStep?: number;
}

export function Stepper({ steps, currentStep = steps.length }: StepperProps) {
  return (
    <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isComplete = stepNumber < currentStep;
        const isCurrent = stepNumber === currentStep;

        return (
          <li
            key={step.title}
            className={cn(
              "rounded-card border p-5 transition-colors",
              isCurrent
                ? "border-accede/40 bg-accede/5"
                : "border-border-subtle bg-surface-elevated",
            )}
          >
            <div className="mb-3 flex items-center gap-3">
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-sm font-mono text-sm",
                  isComplete || isCurrent
                    ? "bg-accede text-[#05070A]"
                    : "bg-surface-elevated-2 text-content-tertiary",
                )}
              >
                {stepNumber}
              </span>
              <h3 className="font-display text-base">{step.title}</h3>
            </div>
            <p className="text-sm leading-relaxed text-content-secondary">
              {step.description}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
