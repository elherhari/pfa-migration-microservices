import { useState } from "react";
import { VALIDATION_STEPS } from "../../utils/decisionUtils";
import { Panel } from "../metrics/MetricsBreakdown";

export default function DecisionChecklist() {
  const [checked, setChecked] = useState([]);
  const complete = checked.length === VALIDATION_STEPS.length;
  function toggle(id, value) {
    setChecked((previous) => value ? [...previous, id] : previous.filter((item) => item !== id));
  }
  return <Panel title="Plan de validation avant migration">
    <div className="ms-decision-check-progress"><b aria-live="polite">{checked.length} / {VALIDATION_STEPS.length} étapes cochées</b>
      <button type="button" onClick={() => setChecked([])} disabled={checked.length === 0}>Réinitialiser</button></div>
    <progress max={VALIDATION_STEPS.length} value={checked.length} aria-label="Progression de la validation" />
    <div className="ms-decision-checklist">
      {VALIDATION_STEPS.map((step) => <label className="ms-decision-check" key={step.id}>
        <input type="checkbox" checked={checked.includes(step.id)} onChange={(event) => toggle(step.id, event.target.checked)} />
        <span><b>{step.title}</b><span>{step.detail}</span></span>
      </label>)}
    </div>
    <p aria-live="polite">{complete ? "Toutes les étapes sont cochées. La décision finale reste à confirmer par l'équipe." : "La liste sert à suivre les vérifications réalisées par l'équipe."} Le suivi est local à cette page et n'est pas enregistré.</p>
  </Panel>;
}
