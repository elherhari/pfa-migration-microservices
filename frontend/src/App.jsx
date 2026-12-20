import { lazy, Suspense } from "react";
import ClusteringPage from "./pages/ClusteringPage";
import MetricsPage from "./pages/MetricsPage";
import DecisionPage from "./pages/DecisionPage";
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import ProjectProvider from "./context/ProjectProvider";
import { PROJECT_SECTIONS } from "./utils/projectRoutes";

import MainLayout from "./components/layout/MainLayout";
import HomePage from "./pages/HomePage";
import UploadPage from "./pages/UploadPage";
import AnalysisPage from "./pages/AnalysisPage";
import PlaceholderPage from "./pages/PlaceholderPage";
import NotFoundPage from "./pages/NotFoundPage";

const GraphPage = lazy(() => import("./pages/GraphPage"));

export default function App() {
  return (
    <BrowserRouter>
      <ProjectProvider>
        <MainLayout>
          <Routes>
            <Route
              path="/"
              element={<HomePage />}
            />

            <Route
              path="/upload"
              element={<UploadPage />}
            />

            <Route
              path="/projects/:projectId/analysis"
              element={<AnalysisPage />}
            />
            <Route
  path="/projects/:projectId/clustering"
  element={<ClusteringPage />}
/>
            <Route
              path="/projects/:projectId/graph"
              element={
                <Suspense fallback={<p>Chargement du graphe...</p>}>
                  <GraphPage />
                </Suspense>
              }
            />
            <Route path="/projects/:projectId/metrics" element={<MetricsPage />} />
            <Route path="/projects/:projectId/decision" element={<DecisionPage />} />

            {PROJECT_SECTIONS
              .filter(
                (section) =>
                  section.key !== "analysis" &&
section.key !== "clustering" &&
                  section.key !== "graph" &&
                  section.key !== "metrics" &&
                  section.key !== "decision"
              )
              .map((section) => (
                <Route
                  key={section.key}
                  path={`/projects/:projectId/${section.key}`}
                  element={
                    <PlaceholderPage
                      sectionKey={section.key}
                    />
                  }
                />
              ))}

            <Route
              path="*"
              element={<NotFoundPage />}
            />
          </Routes>
        </MainLayout>
      </ProjectProvider>
    </BrowserRouter>
  );
}