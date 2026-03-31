import type { WorkflowStatus } from "@/lib/workflow/types";
import { WORKFLOW_STEPS } from "@/lib/workflow/types";

type Props = {
  status: WorkflowStatus;
};

export default function WorkflowProgress({ status }: Props) {
  const steps = Object.entries(WORKFLOW_STEPS);
  const currentIndex = steps.findIndex(([key]) => key === status.currentStep);

  return (
    <div className="workflow-container">
      <div className="workflow-steps">
        {steps.map(([key, label], index) => (
          <div key={key} className="workflow-step-wrapper">
            <div
              className={`workflow-step ${
                index < currentIndex
                  ? "completed"
                  : index === currentIndex
                  ? "active"
                  : "pending"
              }`}
            >
              <div className="step-circle">
                {index < currentIndex ? "✓" : index + 1}
              </div>
              <div className="step-label">{label}</div>
            </div>
            {index < steps.length - 1 && (
              <div
                className={`step-connector ${
                  index < currentIndex ? "completed" : ""
                }`}
              />
            )}
          </div>
        ))}
      </div>
      <div className="workflow-message">{status.message}</div>
    </div>
  );
}
