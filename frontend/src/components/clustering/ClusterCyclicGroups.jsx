
import "../../styles/clustering.css";

import {
  Repeat,
  ShieldCheck,
  Info,
  Code,
} from "lucide-react";

import {
  getPlacementById,
  getClusterColor,
} from "../../utils/clusteringUtils";

import {
  getSimpleName,
  getClassTypeInfo,
  formatNumber,
} from "../../utils/analysisUtils";

export default function ClusterCyclicGroups({
  cluster,
  placements,
}) {
  const cyclicGroups = cluster.cyclicGroups;

  const color = getClusterColor(cluster.id);

  const groupCount = cyclicGroups.length;

  const cyclicClassCount = new Set(
    cyclicGroups.flat()
  ).size;

  return (
    <section
      className="cluster-cyclic-panel"
      aria-label="Groupes cycliques du cluster"
      style={{
        "--cluster-color": color.color,
        "--cluster-background": color.background,
      }}
    >
      <div className="cluster-cyclic-header">
        <div className="cluster-cyclic-heading">
          <div className="cluster-cyclic-header-icon">
            <Repeat
              size={22}
              aria-hidden="true"
            />
          </div>

          <div>
            <h3>Groupes cycliques</h3>

            <p>
              Classes interdépendantes conservées
              dans le même cluster.
            </p>
          </div>
        </div>

        <span className="cluster-cyclic-count">
          {formatNumber(groupCount)}{" "}
          {groupCount === 1 ? "groupe" : "groupes"}
        </span>
      </div>

      {groupCount === 0 ? (
        <div
          className="cluster-cyclic-empty"
          role="status"
        >
          <ShieldCheck
            size={32}
            aria-hidden="true"
          />

          <div>
            <h4>Aucun groupe cyclique</h4>

            <p>
              Aucun groupe cyclique conservé
              n'est signalé dans ce cluster.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="cluster-cyclic-summary">
            <div className="cluster-cyclic-stat">
              <span>Groupes conservés</span>

              <strong>
                {formatNumber(groupCount)}
              </strong>
            </div>

            <div className="cluster-cyclic-stat">
              <span>Classes concernées</span>

              <strong>
                {formatNumber(cyclicClassCount)}
              </strong>
            </div>
          </div>

          <div className="cluster-cyclic-groups">
            {cyclicGroups.map((group, index) => (
              <article
                key={JSON.stringify(group)}
                className="cluster-cyclic-group"
                aria-label={`Groupe cyclique ${index + 1}`}
              >
                <div className="cluster-cyclic-group-header">
                  <div className="cluster-cyclic-group-title">
                    <Repeat
                      size={18}
                      aria-hidden="true"
                    />

                    <h4>
                      Groupe cyclique {index + 1}
                    </h4>
                  </div>

                  <span className="cluster-cyclic-group-count">
                    {formatNumber(group.length)}{" "}
                    {group.length === 1
                      ? "classe"
                      : "classes"}
                  </span>
                </div>

                <ul className="cluster-cyclic-members">
                  {group.map((classId) => {
                    const placement =
                      getPlacementById(
                        placements,
                        classId
                      );

                    const label =
                      placement?.label ||
                      getSimpleName(classId);

                    const typeLabel = placement
                      ? getClassTypeInfo(
                          placement.type
                        ).label
                      : "Type inconnu";

                    return (
                      <li
                        key={classId}
                        className="cluster-cyclic-member"
                      >
                        <div className="cluster-cyclic-member-icon">
                          <Code
                            size={18}
                            aria-hidden="true"
                          />
                        </div>

                        <div className="cluster-cyclic-member-identity">
                          <strong>{label}</strong>

                          <small>{classId}</small>
                        </div>

                        <span className="cluster-cyclic-member-type">
                          {typeLabel}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="cluster-cyclic-preserved">
                  <ShieldCheck
                    size={16}
                    aria-hidden="true"
                  />

                  <span>
                    Groupe conservé dans {cluster.id}
                  </span>
                </div>
              </article>
            ))}
          </div>

          <div className="cluster-cyclic-information">
            <Info
              size={20}
              aria-hidden="true"
            />

            <div>
              <h4>Conservation des cycles</h4>

              <p>
                Les classes de ces groupes sont
                conservées ensemble afin de limiter
                la séparation de classes fortement
                interdépendantes.
              </p>

              <p>
                Leur conservation ne signifie pas
                que les dépendances cycliques ont
                été supprimées.
              </p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
