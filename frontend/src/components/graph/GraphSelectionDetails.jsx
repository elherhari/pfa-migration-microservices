import {
  GRAPH_CATEGORIES,
  EDGE_LABELS,
} from "../../utils/graphFilters";

function Detail({ label, children }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

export default function GraphSelectionDetails({
  element,
  onClose,
}) {
  if (!element) {
    return (
      <aside className="ms-graph-details">
        <h2>Détails de la sélection</h2>

        <p className="ms-graph-muted">
          Sélectionnez une classe, un cluster ou une
          dépendance pour consulter ses informations.
        </p>
      </aside>
    );
  }

  const data = element.data;

  const category =
    GRAPH_CATEGORIES.find(
      (item) => item.value === data.category
    )?.label ?? data.category;

  return (
    <aside className="ms-graph-details">
      <div className="ms-graph-details-heading">
        <h2>Détails de la sélection</h2>

        <button
          type="button"
          aria-label="Fermer les détails"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {element.group === "edges" ? (
        <>
          <h3>Dépendance orientée</h3>

          <dl>
            <Detail label="Source">
              {data.sourceClassId}
            </Detail>

            <Detail label="Cible">
              {data.targetClassId}
            </Detail>

            <Detail label="Catégorie">
              {EDGE_LABELS[data.edgeType]}
            </Detail>

            <Detail label="Poids">
              {data.weight}
            </Detail>
          </dl>

          <h3>Natures des dépendances</h3>

          <ul className="ms-graph-kind-list">
            {Object.entries(data.kinds).map(
              ([kind, count]) => (
                <li key={kind}>
                  <span>{kind}</span>
                  <strong>{count}</strong>
                </li>
              )
            )}
          </ul>
        </>
      ) : element.classes === "cluster" ? (
        <>
          <h3>{data.label}</h3>

          <dl>
            <Detail label="Identifiant">
              {data.clusterId}
            </Detail>

            <Detail label="Classes affectées">
              {data.classCount}
            </Detail>

            <Detail label="Classes métier">
              {data.coreCount}
            </Detail>

            <Detail label="Classes satellites">
              {data.satelliteCount}
            </Detail>

            <Detail label="Groupes cycliques">
              {data.cyclicGroupCount}
            </Detail>
          </dl>
        </>
      ) : (
        <>
          <h3>{data.label}</h3>

          <dl>
            <Detail label="Nom qualifié">
              {data.classId}
            </Detail>

            <Detail label="Package">
              {data.packageName || "Package par défaut"}
            </Detail>

            <Detail label="Type">
              {data.type}
            </Detail>

            <Detail label="Catégorie">
              {category}
            </Detail>

            <Detail label="Cluster">
              {data.clusterName || "Non affectée exclusivement"}
            </Detail>

            <Detail label="Dépendances entrantes">
              {data.inDegree}
            </Detail>

            <Detail label="Dépendances sortantes">
              {data.outDegree}
            </Detail>

            <Detail label="Poids entrant">
              {data.weightedIn}
            </Detail>

            <Detail label="Poids sortant">
              {data.weightedOut}
            </Detail>

            <Detail label="Classe isolée">
              {data.isIsolated ? "Oui" : "Non"}
            </Detail>

            <Detail label="Classe cyclique">
              {data.isCyclic
                ? `Oui — groupe ${data.cyclicGroup}`
                : "Non"}
            </Detail>

            {data.sharedWith.length > 0 && (
              <Detail label="Clusters associés">
                {data.sharedWith.join(", ")}
              </Detail>
            )}

            <Detail label="Justification">
              {data.reason}
            </Detail>
          </dl>
        </>
      )}
    </aside>
  );
}