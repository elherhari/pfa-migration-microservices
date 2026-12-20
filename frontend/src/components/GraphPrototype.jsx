
import { useEffect, useRef, useState } from 'react'
import cytoscape from 'cytoscape'
import fcose from 'cytoscape-fcose'
import './GraphPrototype.css'

cytoscape.use(fcose)

const clusters = [
  { id: 'C1', label: 'Utilisateur', color: '#2563eb' },
  { id: 'C2', label: 'Disponibilite', color: '#16a34a' },
  { id: 'C3', label: 'RendezVous', color: '#d97706' },
  { id: 'C4', label: 'Service', color: '#9333ea' },
]

const elements = [
  ...clusters.map(cluster => ({
    data: {
      id: cluster.id,
      label: cluster.label,
      color: cluster.color,
    },
    classes: 'cluster',
  })),

  ...clusters.flatMap(cluster =>
    ['Controller', 'Service', 'Repository', 'Entity'].map(type => ({
      data: {
        id: `${cluster.id}-${type}`,
        label: type === 'Entity'
          ? cluster.label
          : `${cluster.label}${type}`,
        parent: cluster.id,
        cluster: cluster.label,
        type,
        color: cluster.color,
      },
      classes: 'java-class',
    }))
  ),

  ...clusters.flatMap(cluster =>
    [
      ['Controller', 'Service'],
      ['Service', 'Repository'],
      ['Repository', 'Entity'],
    ].map(([source, target]) => ({
      data: {
        id: `${cluster.id}-${source}-${target}`,
        source: `${cluster.id}-${source}`,
        target: `${cluster.id}-${target}`,
      },
      classes: 'internal-edge',
    }))
  ),

  {
    data: {
      id: 'cross-1',
      source: 'C3-Service',
      target: 'C1-Repository',
    },
    classes: 'external-edge',
  },
  {
    data: {
      id: 'cross-2',
      source: 'C3-Service',
      target: 'C2-Repository',
    },
    classes: 'external-edge',
  },
  {
    data: {
      id: 'cross-3',
      source: 'C2-Service',
      target: 'C4-Repository',
    },
    classes: 'external-edge',
  },
]

const layoutOptions = {
  name: 'fcose',
  quality: 'default',
  randomize: true,
  animate: false,
  fit: true,
  padding: 40,
  nodeDimensionsIncludeLabels: true,
  nodeRepulsion: 9000,
  idealEdgeLength: 120,
}

export default function GraphPrototype() {
  const containerRef = useRef(null)
  const cyRef = useRef(null)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (!containerRef.current) return

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      minZoom: 0.15,
      maxZoom: 3,
      boxSelectionEnabled: false,

      style: [
        {
          selector: '.java-class',
          style: {
            label: 'data(label)',
            'background-color': 'data(color)',
            color: '#1e293b',
            'font-size': 11,
            'text-valign': 'bottom',
            'text-margin-y': 8,
            width: 32,
            height: 32,
            'border-width': 2,
            'border-color': '#ffffff',
          },
        },
        {
          selector: '.cluster',
          style: {
            label: 'data(label)',
            'background-color': 'data(color)',
            'background-opacity': 0.08,
            'border-color': 'data(color)',
            'border-width': 2,
            'border-style': 'dashed',
            'text-valign': 'top',
            'text-halign': 'center',
            'font-size': 15,
            'font-weight': 'bold',
            color: 'data(color)',
            padding: 30,
          },
        },
        {
          selector: 'edge',
          style: {
            width: 1.5,
            'line-color': '#94a3b8',
            'target-arrow-color': '#94a3b8',
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'arrow-scale': 0.8,
          },
        },
        {
          selector: '.external-edge',
          style: {
            'line-color': '#dc2626',
            'target-arrow-color': '#dc2626',
            'line-style': 'dashed',
            width: 2,
          },
        },
        {
          selector: '.java-class:selected',
          style: {
            'border-color': '#0f172a',
            'border-width': 4,
          },
        },
      ],

      layout: layoutOptions,
    })

    cyRef.current = cy

    cy.on('tap', '.java-class', event => {
      const node = event.target

      setSelected({
        label: node.data('label'),
        type: node.data('type'),
        cluster: node.data('cluster'),
        incoming: node.incomers('edge').length,
        outgoing: node.outgoers('edge').length,
      })
    })

    cy.on('tap', event => {
      if (event.target === cy) {
        setSelected(null)
      }
    })

    const observer = new ResizeObserver(() => {
      cy.resize()
    })

    observer.observe(containerRef.current)

    return () => {
      observer.disconnect()
      cy.destroy()
      cyRef.current = null
    }
  }, [])

  function fitGraph() {
    cyRef.current?.fit(undefined, 40)
  }

  function resetLayout() {
    cyRef.current?.layout(layoutOptions).run()
  }

  return (
    <section className="graph-prototype">
      <header className="graph-header">
        <div>
          <span className="prototype-label">
            PROTOTYPE TECHNIQUE - ETAPE 6.0
          </span>
          <h2>Graphe de dependances</h2>
          <p>Donnees fictives - 16 classes et 15 dependances</p>
        </div>

        <div className="graph-actions">
          <button type="button" onClick={fitGraph}>
            Recentrer
          </button>

          <button type="button" onClick={resetLayout}>
            Reorganiser
          </button>
        </div>
      </header>

      <div className="graph-legend">
        {clusters.map(cluster => (
          <span key={cluster.id}>
            <i style={{ backgroundColor: cluster.color }} />
            {cluster.label}
          </span>
        ))}

        <span>
          <i className="external-legend" />
          Dependance inter-clusters
        </span>
      </div>

      <div className="graph-content">
        <div
          ref={containerRef}
          className="graph-canvas"
          aria-label="Prototype du graphe de dependances"
        />

        <aside className="graph-details">
          <h3>Details de la classe</h3>

          {selected ? (
            <dl>
              <dt>Nom</dt>
              <dd>{selected.label}</dd>

              <dt>Type</dt>
              <dd>{selected.type}</dd>

              <dt>Cluster</dt>
              <dd>{selected.cluster}</dd>

              <dt>Dependances entrantes</dt>
              <dd>{selected.incoming}</dd>

              <dt>Dependances sortantes</dt>
              <dd>{selected.outgoing}</dd>
            </dl>
          ) : (
            <p>Selectionnez une classe dans le graphe.</p>
          )}
        </aside>
      </div>

      <footer className="graph-footer">
        Molette : zoom | Glisser : deplacement |
        Cliquer : details de la classe
      </footer>
    </section>
  )
}
