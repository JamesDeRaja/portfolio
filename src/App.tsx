import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
const ProfilingToolkitCaseStudyPage = lazy(
  () => import("./caseStudies/pages/ProfilingToolkitCaseStudyPage"),
);
const PublishedMobileProjectsCaseStudyPage = lazy(
  () => import("./caseStudies/pages/PublishedMobileProjectsCaseStudyPage"),
);
const SoftMaskProCaseStudyPage = lazy(
  () => import("./caseStudies/pages/SoftMaskProCaseStudyPage"),
);
const UpdateStrategiesCaseStudyPage = lazy(
  () => import("./caseStudies/pages/UpdateStrategiesCaseStudyPage"),
);
const UpdateStrategiesVariantAPage = lazy(
  () => import("./caseStudies/pages/UpdateStrategiesVariantAPage"),
);
const UpdateStrategiesVariantBPage = lazy(
  () => import("./caseStudies/pages/UpdateStrategiesVariantBPage"),
);
const UpdateStrategiesVariantCPage = lazy(
  () => import("./caseStudies/pages/UpdateStrategiesVariantCPage"),
);
const UpdateStrategiesVariantDPage = lazy(
  () => import("./caseStudies/pages/UpdateStrategiesVariantDPage"),
);
const XRStressLabCaseStudyPage = lazy(
  () => import("./caseStudies/pages/XRStressLabCaseStudyPage"),
);
const FramePacingLabPage = lazy(() => import("./lab/pages/FramePacingLabPage"));
const FramePacingVsFPSLabPage = lazy(
  () => import("./lab/pages/FramePacingVsFPSLabPage"),
);
const InstancingLabPage = lazy(() => import("./lab/pages/InstancingLabPage"));
const MSAALabPage = lazy(() => import("./lab/pages/MSAALabPage"));
const MSAAOverdrawLabPage = lazy(
  () => import("./lab/pages/MSAAOverdrawLabPage"),
);
const OverdrawLabPage = lazy(() => import("./lab/pages/OverdrawLabPage"));
const OverdrawStereoLabPage = lazy(
  () => import("./lab/pages/OverdrawStereoLabPage"),
);
const XRFrameTimingLabPage = lazy(
  () => import("./lab/pages/XRFrameTimingLabPage"),
);
import SiteLayout from "./layouts/SiteLayout";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";
const RawDataPage = lazy(() => import("./pages/RawDataPage"));
const LinksPage = lazy(() => import("./pages/LinksPage"));
import CategoryPage from "./pages/CategoryPage";
import ProjectPage from "./pages/ProjectPage";
import { categories } from "./data/portfolio";

function App() {
  return (
    <Suspense
      fallback={
        <p className="portfolio-container py-20" role="status">
          Loading page…
        </p>
      }
    >
      <Routes>
        <Route path="/links" element={<LinksPage />} />
        <Route element={<SiteLayout />}>
          <Route path="/" element={<HomePage />} />
          {categories.map((category) => (
            <Route
              key={category.slug}
              path={`/${category.slug}`}
              element={<CategoryPage category={category} />}
            />
          ))}
          <Route path="/projects/:slug" element={<ProjectPage />} />
          <Route path="/raw-data" element={<RawDataPage />} />
          <Route
            path="/case-studies/xr-stress-lab"
            element={<XRStressLabCaseStudyPage />}
          />
          <Route
            path="/case-studies/softmaskpro"
            element={<SoftMaskProCaseStudyPage />}
          />
          <Route
            path="/case-studies/profiling-toolkit"
            element={<ProfilingToolkitCaseStudyPage />}
          />
          <Route
            path="/case-studies/update-strategies-scale"
            element={<UpdateStrategiesCaseStudyPage />}
          />
          <Route
            path="/case-studies/update-strategies-scale/variant-a"
            element={<UpdateStrategiesVariantAPage />}
          />
          <Route
            path="/case-studies/update-strategies-scale/variant-b"
            element={<UpdateStrategiesVariantBPage />}
          />
          <Route
            path="/case-studies/update-strategies-scale/variant-c"
            element={<UpdateStrategiesVariantCPage />}
          />
          <Route
            path="/case-studies/update-strategies-scale/variant-d"
            element={<UpdateStrategiesVariantDPage />}
          />
          <Route
            path="/case-studies/sneaky-warrior-3d"
            element={<PublishedMobileProjectsCaseStudyPage />}
          />
          <Route
            path="/case-studies/published-mobile-projects"
            element={<PublishedMobileProjectsCaseStudyPage />}
          />
          <Route path="/lab/overdraw" element={<OverdrawLabPage />} />
          <Route path="/lab/msaa" element={<MSAALabPage />} />
          <Route path="/lab/msaa-overdraw" element={<MSAAOverdrawLabPage />} />
          <Route path="/lab/instancing" element={<InstancingLabPage />} />
          <Route path="/lab/frame-pacing" element={<FramePacingLabPage />} />
          <Route
            path="/lab/frame-pacing-vs-fps"
            element={<FramePacingVsFPSLabPage />}
          />
          <Route
            path="/lab/xr-frame-timing"
            element={<XRFrameTimingLabPage />}
          />
          <Route
            path="/lab/overdraw-stereo"
            element={<OverdrawStereoLabPage />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
