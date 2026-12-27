import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

/** Présentation uniquement : les données détaillées restent accessibles. */
export default function MetricsDisclosure({ label, children }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();

  return (
    <div className="ms-metrics-disclosure">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={id}
        className="ms-metrics-disclosure-button"
        onClick={() => setExpanded((previous) => !previous)}
      >
        <span>{label}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div className="ms-metrics-disclosure-content" id={id} hidden={!expanded}>
        {children}
      </div>
    </div>
  );
}
