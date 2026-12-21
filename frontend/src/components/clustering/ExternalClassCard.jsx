
import "../../styles/clustering.css";

import {
  Code,
  Share2,
  Shield,
  CircleHelp,
  LogIn,
  Info,
} from "lucide-react";

import {
  getCategoryInfo,
  getClusterColor,
  getClusterDisplayName,
} from "../../utils/clusteringUtils";

import {
  getClassTypeInfo,
  getSimpleName,
} from "../../utils/analysisUtils";

const CATEGORY_ICONS = {
  SHARED: Share2,
  TRANSVERSAL: Shield,
  ORPHAN: CircleHelp,
  ENTRY_POINT: LogIn,
};

export default function ExternalClassCard({
  placement,
  clusters = [],
}) {
  const categoryInfo = getCategoryInfo(
    placement.category
  );

  const typeInfo = getClassTypeInfo(
    placement.type
  );

  const CategoryIcon =
    CATEGORY_ICONS[placement.category] || Code;

  const className =
    placement.label || getSimpleName(placement.id);

  const isShared = placement.category === "SHARED";

  const sharedWith = placement.sharedWith || [];

  return (
    <article
      className="external-class-card"
      aria-label={placement.id}
      style={{
        "--external-class-color": categoryInfo.color,
        "--external-class-background":
          categoryInfo.background,
      }}
    >
      <div className="external-class-card-header">
        <div className="external-class-card-icon">
          <CategoryIcon
            size={21}
            aria-hidden="true"
          />
        </div>

        <div className="external-class-card-identity">
          <h4>{className}</h4>

          <p className="external-class-fqn">
            {placement.id}
          </p>
        </div>
      </div>

      <div className="external-class-badges">
        <span className="external-class-category">
          {categoryInfo.label}
        </span>

        <span className="external-class-type">
          {typeInfo.label}
        </span>
      </div>

      <div className="external-class-reason">
        <div className="external-class-reason-heading">
          <Info
            size={16}
            aria-hidden="true"
          />

          <span>Justification du placement</span>
        </div>

        <p>
          {placement.reason ||
            "Aucune justification disponible."}
        </p>
      </div>

      {isShared && (
        <div className="external-class-shared">
          <h5>
            <Share2
              size={16}
              aria-hidden="true"
            />

            Clusters associés
          </h5>

          {sharedWith.length > 0 ? (
            <ul
              className="external-class-cluster-list"
              aria-label="Clusters associés"
            >
              {sharedWith.map((clusterId) => {
                const clusterColor =
                  getClusterColor(clusterId);

                const clusterName =
                  getClusterDisplayName(
                    clusters,
                    clusterId
                  );

                return (
                  <li
                    key={clusterId}
                    className="external-class-cluster"
                    style={{
                      color: clusterColor.color,
                      backgroundColor:
                        clusterColor.background,
                    }}
                  >
                    <span className="external-class-cluster-id">
                      {clusterId}
                    </span>

                    {clusterName !== clusterId && (
                      <span className="external-class-cluster-name">
                        {clusterName}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="external-class-no-association">
              Aucun cluster associé.
            </p>
          )}
        </div>
      )}

      {placement.category === "TRANSVERSAL" && (
        <div className="external-class-note">
          <Shield
            size={16}
            aria-hidden="true"
          />

          <span>
            Classe technique non affectée à un
            cluster métier.
          </span>
        </div>
      )}

      {placement.category === "ORPHAN" && (
        <div className="external-class-note">
          <CircleHelp
            size={16}
            aria-hidden="true"
          />

          <span>
            Classe nécessitant une analyse
            complémentaire de son placement.
          </span>
        </div>
      )}

      {placement.category === "ENTRY_POINT" && (
        <div className="external-class-note">
          <LogIn
            size={16}
            aria-hidden="true"
          />

          <span>
            Point d'entrée de l'application
            monolithique.
          </span>
        </div>
      )}
    </article>
  );
}
