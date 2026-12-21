import { lazy, Suspense } from "react";
import ClusteringPage from "./pages/ClusteringPage";
import MetricsPage from "./pages/MetricsPage";
import DecisionPage from "./pages/DecisionPage";
import ReportPage from "./pages/ReportPage";
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import ProjectProvider from "./context/ProjectProvider";

import MainLayout from "./components/layout/MainLayout";
import HomePage from "./pages/HomePage";
import UploadPage from "./pages/UploadPage";
import AnalysisPage from "./pages/AnalysisPage";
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

            <Route path="/projects/:projectId/report" element={<ReportPage />} />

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