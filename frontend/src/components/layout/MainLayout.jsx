import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import "../../styles/layout.css";

export default function MainLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">
        Aller au contenu principal
      </a>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {sidebarOpen && (
        <button
          className="sidebar-overlay"
          aria-label="Fermer le menu latéral"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="main-wrapper">
        <Header
          onMenuClick={() => setSidebarOpen(true)}
        />

        <main id="main-content" className="main-content">
          {children}
        </main>

        <footer className="main-footer">
          MicroShift — Plateforme d'aide à la migration
          vers les microservices
        </footer>
      </div>
    </div>
  );
}