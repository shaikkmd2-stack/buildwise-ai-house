import { Check } from "lucide-react";
import { PLANNER_STEPS, type PlannerStepId } from "@/lib/estimation/house-plan";

interface StepIndicatorProps {
  currentStep: PlannerStepId;
  onSelectStep: (step: PlannerStepId) => void;
  completedSteps: Set<PlannerStepId>;
}

export function StepIndicator({ currentStep, onSelectStep, completedSteps }: StepIndicatorProps) {
  const currentIndex = PLANNER_STEPS.findIndex((s) => s.id === currentStep);
  const progressPercent = Math.round(((currentIndex + 1) / PLANNER_STEPS.length) * 100);

  return (
    <div className="w-full">
      {/* Mobile compact stepper */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm md:hidden">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-[0.14em] text-primary">
            Step {currentIndex + 1} of {PLANNER_STEPS.length}
          </span>
          <span className="font-medium text-muted-foreground">{progressPercent}% Completed</span>
        </div>
        <div className="mt-2 text-base font-bold text-foreground">
          {PLANNER_STEPS[currentIndex]?.label}
        </div>
        <p className="text-xs text-muted-foreground">{PLANNER_STEPS[currentIndex]?.description}</p>
        {/* Progress bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        {/* Mobile Quick Pills */}
        <div className="mt-3.5 flex gap-1.5 overflow-x-auto pb-1 text-xs">
          {PLANNER_STEPS.map((step, idx) => {
            const isCurrent = step.id === currentStep;
            const isCompleted = completedSteps.has(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onSelectStep(step.id)}
                className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors ${
                  isCurrent
                    ? "bg-primary text-primary-foreground font-semibold"
                    : isCompleted
                      ? "bg-secondary text-foreground hover:bg-secondary/80"
                      : "bg-muted text-muted-foreground/80 hover:bg-muted/90"
                }`}
              >
                {isCompleted ? (
                  <Check className="size-3 text-accent" />
                ) : (
                  <span className="text-[10px] opacity-75">{idx + 1}</span>
                )}
                <span>{step.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop horizontal stepper */}
      <div className="hidden rounded-xl border border-border bg-card p-5 shadow-sm md:block">
        <ol className="grid grid-cols-6 gap-2">
          {PLANNER_STEPS.map((step, index) => {
            const isCurrent = step.id === currentStep;
            const isCompleted = completedSteps.has(step.id);
            const isPast = index < currentIndex;

            return (
              <li key={step.id} className="relative">
                <button
                  type="button"
                  onClick={() => onSelectStep(step.id)}
                  className={`group flex w-full flex-col items-start rounded-lg p-2.5 text-left transition-all ${
                    isCurrent
                      ? "bg-navy text-navy-foreground shadow-sm ring-1 ring-accent/30"
                      : isCompleted || isPast
                        ? "hover:bg-secondary/70 text-foreground"
                        : "opacity-70 hover:opacity-100 hover:bg-secondary/40 text-muted-foreground"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`inline-flex size-6 items-center justify-center rounded-full text-xs font-bold transition-all ${
                        isCurrent
                          ? "bg-accent text-navy font-extrabold"
                          : isCompleted
                            ? "bg-primary text-primary-foreground"
                            : "border border-border bg-secondary text-muted-foreground"
                      }`}
                    >
                      {isCompleted && !isCurrent ? (
                        <Check className="size-3.5 stroke-[2.5]" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    {index < PLANNER_STEPS.length - 1 && (
                      <div
                        className={`hidden h-[2px] flex-1 mx-2 lg:block ${
                          isPast ? "bg-primary/50" : "bg-border/60"
                        }`}
                      />
                    )}
                  </div>
                  <span
                    className={`mt-2 block text-xs font-bold tracking-tight ${
                      isCurrent ? "text-white" : "text-foreground"
                    }`}
                  >
                    {step.label}
                  </span>
                  <span
                    className={`hidden truncate text-[11px] xl:block ${
                      isCurrent ? "text-navy-foreground/75" : "text-muted-foreground"
                    }`}
                  >
                    {step.description}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
