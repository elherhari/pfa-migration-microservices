import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

/** Repli visuel uniquement : conserve les composants et leur état. */
export default function ClusteringDisclosure({ label, children }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();

  return (
    <div className="clustering-disclosure">
      <button
        type="button"
        className="clustering-disclosure-button"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setExpanded((previous) => !previous)}
      >
        <span>{label}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id={id} className="clustering-disclosure-content" hidden={!expanded}>
        {children}
      </div>
    </div>
  );
}
