const labels = ['Cel zawodowy', 'Doświadczenie', 'Kontakt', 'Preferencje', 'Finanse'];

export default function StepProgress({
  currentStep,
  totalSteps,
}: {
  currentStep: number;
  totalSteps: number;
}) {
  return (
    <div className="font-poppins space-y-3 pb-3">
      <p role="status" aria-atomic="true" className="text-sm font-semibold">
        Krok {currentStep} z {totalSteps} · {labels[currentStep - 1]}
      </p>
      <div aria-hidden className="flex gap-2">
        {labels.slice(0, totalSteps).map((label, index) => (
          <span
            key={label}
            className={`h-1.5 flex-1 rounded-full ${index < currentStep ? 'bg-violet-700 dark:bg-violet-400' : 'bg-slate-300 dark:bg-slate-700'}`}
          />
        ))}
      </div>
    </div>
  );
}
