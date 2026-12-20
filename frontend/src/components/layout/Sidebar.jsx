import {
  Network,
  House,
  Upload,
  FileCode,
  Boxes,
  ChartBar,
  SlidersHorizontal,
  FileText,
  X,
} from "lucide-react";

const navigationItems = [
  { label: "Accueil", icon: House, available: true },
  { label: "Importation", icon: Upload },
  { label: "Analyse", icon: FileCode },
  { label: "Décomposition", icon: Boxes },
  { label: "Graphe interactif", icon: Network },
  { label: "Évaluation", icon: ChartBar },
  { label: "Aide à la décision", icon: SlidersHorizontal },
  { label: "Rapport", icon: FileText },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Network size={26} />
        </div>

        <div>
          <h2>MicroShift</h2>
          <p>Migration intelligente</p>
        </div>

        <button
          className="sidebar-close"
          onClick={onClose}
          aria-label="Fermer le menu"
        >
          <X size={22} />
        </button>
      </div>

      <div className="sidebar-section-title">
        ESPACE DE TRAVAIL
      </div>

      <nav className="sidebar-navigation" aria-label="Navigation principale">
        {navigationItems.map(({ label, icon: Icon, available }) => (
          <button
            key={label}
            className={`navigation-item ${available ? "active" : ""}`}
            disabled={!available}
            aria-current={available ? "page" : undefined}
            onClick={onClose}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <strong>MicroShift — V1.0</strong>
        <span>Projet de fin d'année</span>
        <span>EMSI · 2026-2027</span>
      </div>
    </aside>
  );
}