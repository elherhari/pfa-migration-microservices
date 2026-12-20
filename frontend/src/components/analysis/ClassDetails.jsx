import {
  FileCode,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  Code,
  FileText,
  Tag,
  Folder,
} from "lucide-react";

import {
  getClassTypeInfo,
  getSimpleName,
  formatNumber,
} from "../../utils/analysisUtils";

function DependencyList({
  title,
  items,
  direction,
  icon: Icon,
}) {
  return (
    <div className="analysis-detail-dependencies">
      <h3>
        <Icon size={19} aria-hidden="true" />
        {title}
        {" ("}
        {items.length}
        {")"}
      </h3>

      {items.length === 0 ? (
        <p className="analysis-muted-text">
          Aucune dépendance détectée.
        </p>
      ) : (
        <ul className="analysis-dependency-list">
          {items.map((dependency) => {
            const target =
              direction === "incoming"
                ? dependency.from
                : dependency.to;

            return (
              <li
                key={
                  `${dependency.from}->${dependency.to}`
                }
              >
                <span title={target}>
                  {getSimpleName(target)}
                </span>

                <strong>
                  {formatNumber(dependency.weight)}
                  {" réf."}
                </strong>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function ClassDetails({
  classInfo,
  dependencies = [],
  onClose,
}) {
  if (!classInfo) {
    return null;
  }

  const typeInfo =
    getClassTypeInfo(classInfo.type);

  const incoming = dependencies
    .filter((item) => item.to === classInfo.fqn)
    .sort((a, b) =>
      b.weight - a.weight ||
      a.from.localeCompare(b.from)
    );

  const outgoing = dependencies
    .filter((item) => item.from === classInfo.fqn)
    .sort((a, b) =>
      b.weight - a.weight ||
      a.to.localeCompare(b.to)
    );

  return (
    <section
      className="analysis-panel analysis-class-details"
      aria-label="Détails de la classe sélectionnée"
    >
      <div className="analysis-panel-header">
        <div className="analysis-panel-title">
          <div className="analysis-panel-icon">
            <FileCode
              size={24}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2>{classInfo.simpleName}</h2>
            <p>Détails de la classe sélectionnée</p>
          </div>
        </div>

        <button
          type="button"
          className="analysis-detail-button"
          aria-label="Fermer les détails"
          onClick={onClose}
        >
          <X size={22} aria-hidden="true" />
        </button>
      </div>

      <div className="analysis-detail-type-row">
        <span
          className="analysis-type-badge"
          style={{
            color: typeInfo.color,
            backgroundColor: typeInfo.background,
          }}
        >
          {typeInfo.label}
        </span>

        <span className="analysis-kind-badge">
          {classInfo.kind}
        </span>
      </div>

      <dl className="analysis-detail-metadata">
        <div>
          <dt>
            <Code size={17} aria-hidden="true" />
            Nom pleinement qualifié
          </dt>
          <dd>{classInfo.fqn}</dd>
        </div>

        <div>
          <dt>
            <Folder size={17} aria-hidden="true" />
            Package
          </dt>
          <dd>
            {classInfo.packageName ||
              "Package par défaut"}
          </dd>
        </div>

        <div>
          <dt>
            <FileText size={17} aria-hidden="true" />
            Fichier source
          </dt>
          <dd>{classInfo.filePath}</dd>
        </div>
      </dl>

      <div className="analysis-detail-stats">
        <article>
          <strong>
            {formatNumber(classInfo.methodCount)}
          </strong>
          <span>Méthodes</span>
        </article>

        <article>
          <strong>
            {formatNumber(classInfo.lineCount)}
          </strong>
          <span>Lignes</span>
        </article>

        <article>
          <strong>
            {formatNumber(incoming.length)}
          </strong>
          <span>Dépendances entrantes</span>
        </article>

        <article>
          <strong>
            {formatNumber(outgoing.length)}
          </strong>
          <span>Dépendances sortantes</span>
        </article>
      </div>

      <div className="analysis-annotations">
        <h3>
          <Tag size={18} aria-hidden="true" />
          Annotations Java
        </h3>

        {classInfo.annotations?.length > 0 ? (
          <div className="analysis-annotation-list">
            {classInfo.annotations.map(
              (annotation, index) => (
                <span
                  key={`${annotation}-${index}`}
                  className="analysis-annotation"
                >
                  @{annotation}
                </span>
              )
            )}
          </div>
        ) : (
          <p className="analysis-muted-text">
            Aucune annotation détectée.
          </p>
        )}
      </div>

      <div className="analysis-detail-dependency-grid">
        <DependencyList
          title="Dépendances entrantes"
          items={incoming}
          direction="incoming"
          icon={ArrowDownLeft}
        />

        <DependencyList
          title="Dépendances sortantes"
          items={outgoing}
          direction="outgoing"
          icon={ArrowUpRight}
        />
      </div>

      <p className="analysis-detail-note">
        Le poids d'une dépendance correspond au
        nombre de références statiques détectées
        entre les deux classes.
      </p>
    </section>
  );
}