const sample = {
  "projectId": "12345678-1234-4abc-8def-123456789abc",
  "resolution": 1.0,
  "clusterCount": 4,
  "coreClassCount": 29,
  "score": {
    "total": 43.783670770126356,
    "degenerate": false,
    "appliedWeights": {
      "cohesion": 30.0,
      "coupling": 30.0,
      "groupDependencies": 20.0,
      "functionalCoherence": 20.0
    },
    "criteria": [
      {
        "key": "cohesion",
        "label": "Cohésion",
        "value": 0.586122359004212,
        "applicable": true,
        "nominalWeight": 30.0,
        "appliedWeight": 30.0,
        "lowSample": false,
        "note": ""
      },
      {
        "key": "coupling",
        "label": "Couplage",
        "value": 0.64,
        "applicable": true,
        "nominalWeight": 30.0,
        "appliedWeight": 30.0,
        "lowSample": false,
        "note": ""
      },
      {
        "key": "groupDependencies",
        "label": "Dépendances entre groupes",
        "value": 0.25,
        "applicable": true,
        "nominalWeight": 20.0,
        "appliedWeight": 20.0,
        "lowSample": false,
        "note": ""
      },
      {
        "key": "functionalCoherence",
        "label": "Cohérence fonctionnelle",
        "value": 0.1,
        "applicable": true,
        "nominalWeight": 20.0,
        "appliedWeight": 20.0,
        "lowSample": true,
        "note": "Échantillon faible : à interpréter avec prudence (score non modifié)"
      }
    ],
    "warnings": []
  },
  "clusters": [
    {
      "clusterId": "C1",
      "name": "Utilisateur",
      "coreClassCount": 10,
      "satelliteCount": 0,
      "wInt": 59.0,
      "wExt": 47.0,
      "cohesion": 0.5566037735849056
    },
    {
      "clusterId": "C2",
      "name": "Disponibilite",
      "coreClassCount": 7,
      "satelliteCount": 1,
      "wInt": 52.0,
      "wExt": 43.0,
      "cohesion": 0.5473684210526316
    },
    {
      "clusterId": "C3",
      "name": "RendezVous",
      "coreClassCount": 8,
      "satelliteCount": 2,
      "wInt": 82.0,
      "wExt": 63.0,
      "cohesion": 0.5655172413793104
    },
    {
      "clusterId": "C4",
      "name": "Service",
      "coreClassCount": 4,
      "satelliteCount": 1,
      "wInt": 27.0,
      "wExt": 13.0,
      "cohesion": 0.675
    }
  ],
  "coupling": {
    "totalEdges": 75,
    "crossEdges": 27,
    "value": 0.64,
    "warnings": []
  },
  "clusterGraph": {
    "links": [
      {
        "from": "C1",
        "to": "C2",
        "edgeCount": 2,
        "weight": 7.0
      },
      {
        "from": "C1",
        "to": "C3",
        "edgeCount": 3,
        "weight": 18.0
      },
      {
        "from": "C1",
        "to": "C4",
        "edgeCount": 1,
        "weight": 3.0
      },
      {
        "from": "C2",
        "to": "C1",
        "edgeCount": 3,
        "weight": 7.0
      },
      {
        "from": "C2",
        "to": "C3",
        "edgeCount": 3,
        "weight": 11.0
      },
      {
        "from": "C2",
        "to": "C4",
        "edgeCount": 1,
        "weight": 3.0
      },
      {
        "from": "C3",
        "to": "C1",
        "edgeCount": 5,
        "weight": 12.0
      },
      {
        "from": "C3",
        "to": "C2",
        "edgeCount": 6,
        "weight": 15.0
      },
      {
        "from": "C3",
        "to": "C4",
        "edgeCount": 3,
        "weight": 7.0
      }
    ],
    "clusterCount": 4,
    "possibleLinks": 12,
    "density": 0.75,
    "clustersInCycle": 3,
    "cyclicGroups": [
      [
        "C1",
        "C2",
        "C3"
      ]
    ],
    "value": 0.25,
    "warnings": []
  },
  "coherence": {
    "chainCount": 8,
    "coupleCount": 5,
    "controllersInChains": 1,
    "controllerCount": 8,
    "entitiesInChains": 5,
    "entityCount": 8,
    "couples": [
      {
        "controller": "com.gestionrdv.backend.controller.RendezVousController",
        "entity": "com.gestionrdv.backend.entity.Client",
        "chainCount": 2,
        "consistentChains": 0,
        "score": 0.0
      },
      {
        "controller": "com.gestionrdv.backend.controller.RendezVousController",
        "entity": "com.gestionrdv.backend.entity.Disponibilite",
        "chainCount": 1,
        "consistentChains": 0,
        "score": 0.0
      },
      {
        "controller": "com.gestionrdv.backend.controller.RendezVousController",
        "entity": "com.gestionrdv.backend.entity.Employe",
        "chainCount": 1,
        "consistentChains": 0,
        "score": 0.0
      },
      {
        "controller": "com.gestionrdv.backend.controller.RendezVousController",
        "entity": "com.gestionrdv.backend.entity.RendezVous",
        "chainCount": 2,
        "consistentChains": 1,
        "score": 0.5
      },
      {
        "controller": "com.gestionrdv.backend.controller.RendezVousController",
        "entity": "com.gestionrdv.backend.entity.Service",
        "chainCount": 2,
        "consistentChains": 0,
        "score": 0.0
      }
    ],
    "value": 0.1,
    "lowSample": true,
    "warnings": [
      "Échantillon faible : 5 couple(s) issu(s) de 1 contrôleur(s) sur 8"
    ]
  },
  "edges": {
    "compartments": [
      {
        "compartment": "TRANSVERSAL",
        "edgeCount": 3,
        "weight": 9.0
      },
      {
        "compartment": "SHARED",
        "edgeCount": 13,
        "weight": 62.0
      },
      {
        "compartment": "SATELLITE",
        "edgeCount": 7,
        "weight": 34.0
      },
      {
        "compartment": "ORPHAN",
        "edgeCount": 0,
        "weight": 0.0
      },
      {
        "compartment": "ENTRY_POINT",
        "edgeCount": 0,
        "weight": 0.0
      },
      {
        "compartment": "CORE_CORE",
        "edgeCount": 75,
        "weight": 303.0
      }
    ],
    "totalEdges": 98,
    "totalWeight": 408.0,
    "crossEdgesByTypePair": {
      "CONTROLLER->ENTITY": 2,
      "CONTROLLER->REPOSITORY": 5,
      "CONTROLLER->SERVICE": 1,
      "ENTITY->ENTITY": 6,
      "SERVICE->ENTITY": 7,
      "SERVICE->REPOSITORY": 6
    }
  },
  "outside": {
    "shared": {
      "classCount": 3,
      "edgeCount": 13,
      "weight": 62.0,
      "perCluster": {
        "C1": {
          "edgeCount": 4,
          "weight": 13.0
        },
        "C2": {
          "edgeCount": 6,
          "weight": 30.0
        },
        "C3": {
          "edgeCount": 2,
          "weight": 13.0
        },
        "C4": {
          "edgeCount": 1,
          "weight": 6.0
        }
      },
      "unattributed": {
        "edgeCount": 0,
        "weight": 0.0
      }
    },
    "transversal": {
      "classCount": 4,
      "edgeCount": 3,
      "weight": 9.0,
      "perCluster": {
        "C1": {
          "edgeCount": 1,
          "weight": 3.0
        }
      },
      "unattributed": {
        "edgeCount": 2,
        "weight": 6.0
      }
    },
    "satelliteCrossCluster": {
      "edgeCount": 0,
      "weight": 0.0
    }
  },
  "bridges": {
    "bridges": [
      {
        "id": "com.gestionrdv.backend.controller.AdminController",
        "label": "AdminController",
        "type": "CONTROLLER",
        "clusterId": "C1",
        "externalEdgeCount": 6,
        "externalWeight": 28.0,
        "touchedClusters": 3,
        "crossEdgeShare": 0.2222222222222222
      },
      {
        "id": "com.gestionrdv.backend.service.AffectationAutomatiqueService",
        "label": "AffectationAutomatiqueService",
        "type": "SERVICE",
        "clusterId": "C2",
        "externalEdgeCount": 6,
        "externalWeight": 18.0,
        "touchedClusters": 3,
        "crossEdgeShare": 0.2222222222222222
      },
      {
        "id": "com.gestionrdv.backend.entity.Employe",
        "label": "Employe",
        "type": "ENTITY",
        "clusterId": "C2",
        "externalEdgeCount": 6,
        "externalWeight": 16.0,
        "touchedClusters": 2,
        "crossEdgeShare": 0.2222222222222222
      },
      {
        "id": "com.gestionrdv.backend.service.RendezVousService",
        "label": "RendezVousService",
        "type": "SERVICE",
        "clusterId": "C3",
        "externalEdgeCount": 6,
        "externalWeight": 12.0,
        "touchedClusters": 3,
        "crossEdgeShare": 0.2222222222222222
      },
      {
        "id": "com.gestionrdv.backend.entity.RendezVous",
        "label": "RendezVous",
        "type": "ENTITY",
        "clusterId": "C3",
        "externalEdgeCount": 5,
        "externalWeight": 26.0,
        "touchedClusters": 3,
        "crossEdgeShare": 0.18518518518518517
      }
    ],
    "candidateCount": 12,
    "totalCrossEdges": 27,
    "minTouchedClusters": 2
  },
  "baselines": [
    {
      "name": "MONOLITH",
      "clusterCount": 1,
      "degenerate": true,
      "comparableWeights": false,
      "score": null,
      "criteria": {
        "cohesion": 1.0,
        "coupling": 1.0,
        "functionalCoherence": 1.0
      },
      "drawsUsed": null,
      "drawsTotal": null,
      "mean": null,
      "min": null,
      "max": null,
      "shareBeaten": null
    },
    {
      "name": "TECHNICAL",
      "clusterCount": 4,
      "degenerate": false,
      "comparableWeights": true,
      "score": 23.318698529977677,
      "criteria": {
        "cohesion": 0.04840106211036712,
        "coupling": 0.17333333333333334,
        "groupDependencies": 0.8333333333333333,
        "functionalCoherence": 0.0
      },
      "drawsUsed": null,
      "drawsTotal": null,
      "mean": null,
      "min": null,
      "max": null,
      "shareBeaten": null
    },
    {
      "name": "RANDOM",
      "clusterCount": 4,
      "degenerate": false,
      "comparableWeights": true,
      "score": 11.902312084870484,
      "criteria": {
        "cohesion": 0.128062254680868,
        "coupling": 0.24986666666666668,
        "groupDependencies": 0.017222222222222222,
        "functionalCoherence": 0.011000000000000001
      },
      "drawsUsed": 100,
      "drawsTotal": 100,
      "mean": 11.902312084870484,
      "min": 5.9617715617715605,
      "max": 19.156299047714853,
      "shareBeaten": 1.0
    }
  ],
  "warnings": [
    "Cohérence : Échantillon faible : 5 couple(s) issu(s) de 1 contrôleur(s) sur 8",
    "Ponts : liste limitée à 5 sur 12 candidats"
  ],
  "assumptions": [
    "Le score est un indice structurel composite (cohésion, couplage, dépendances entre groupes, cohérence fonctionnelle) : ce n'est pas un pourcentage de justesse du découpage.",
    "Les poids nominaux 30/30/20/20 viennent du cahier des charges et ne sont pas calibrés.",
    "Seules les classes CLUSTER_CORE et leurs arêtes mutuelles sont notées ; SHARED, TRANSVERSAL, satellites, orphelines et point d'entrée sont décrits à part.",
    "Une dépendance entre deux clusters n'est pas un appel REST existant : c'est une dépendance à résoudre lors de la séparation (REST, événement, duplication ou bibliothèque).",
    "La cohérence fonctionnelle suppose une architecture Controller -> Service -> Repository -> Entity ; les chaînes incomplètes ne sont ni comptées ni pénalisées.",
    "Les baselines sont calculées avec les mêmes métriques ; aucune supériorité n'est supposée.",
    "L'analyse statique par nom ignore réflexion, JPQL et configuration."
  ]
};

export function createMetricsResult(overrides = {}) {
  return { ...structuredClone(sample), ...overrides };
}
