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

import { NavLink } from "react-router-dom";

import useProject from "../../hooks/useProject";

import {
  PROJECT_SECTIONS,
  buildProjectPath,
} from "../../utils/projectRoutes";

const sectionIcons = {
  analysis: FileCode,
  clustering: Boxes,
  graph: Network,
  metrics: ChartBar,
  decision: SlidersHorizontal,
  report: FileText,
};

export default function Sidebar({ isOpen, onClose }) {
  const { projectId, hasProject } = useProject();

  const navigationItems = [
    {
      label: "Accueil",
      icon: House,
      to: "/",
    },
    {
      label: "Importation",
      icon: Upload,
      to: "/upload",
    },
    ...PROJECT_SECTIONS.map((section) => ({
      label: section.label,
      icon: sectionIcons[section.key],
      to: hasProject
        ? buildProjectPath(projectId, section.key)
        : null,
    })),
  ];

  return (
    <aside
      className={`sidebar ${isOpen ? "sidebar-open" : ""}`}
    >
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

      <nav
        className="sidebar-navigation"
        aria-label="Navigation principale"
      >
        {navigationItems.map(
          ({ label, icon: Icon, to }) =>
            to ? (
              <NavLink
                key={label}
                to={to}
                end
                onClick={onClose}
                className={({ isActive }) =>
                  `navigation-item ${
                    isActive ? "active" : ""
                  }`
                }
              >
                <Icon size={20} />
                <span>{label}</span>
              </NavLink>
            ) : (
              <button
                key={label}
                className="navigation-item"
                disabled
                title="Importez ou ouvrez un projet pour accéder à cette section"
              >
                <Icon size={20} />
                <span>{label}</span>
              </button>
            )
        )}
      </nav>

      {!hasProject && (
        <div className="sidebar-project-note">
          Aucun projet sélectionné
        </div>
      )}

      <div className="sidebar-footer">
        <strong>MicroShift — V1.0</strong>
        <span>Projet de fin d'année</span>
        <span>EMSI · 2026-2027</span>
      </div>
    </aside>
  );
}