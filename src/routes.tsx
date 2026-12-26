import { createRoutesFromElements, matchRoutes, Route } from "react-router-dom";
import SiteLayout from "./layouts/SiteLayout";
import CategoryPage from "./pages/CategoryPage";
import NotFoundPage from "./pages/NotFoundPage";
import ProjectPage from "./pages/ProjectPage";
import { categories } from "./data/portfolio";
import { splitPage, type SplitPage } from "./utils/splitPage";

const HomePage = splitPage("src/pages/HomePage.tsx", () => import("./pages/HomePage"));
const ProfilingToolkitCaseStudyPage = splitPage("src/caseStudies/pages/ProfilingToolkitCaseStudyPage.tsx", () => import("./caseStudies/pages/ProfilingToolkitCaseStudyPage"));
const PublishedMobileProjectsCaseStudyPage = splitPage("src/caseStudies/pages/PublishedMobileProjectsCaseStudyPage.tsx", () => import("./caseStudies/pages/PublishedMobileProjectsCaseStudyPage"));
const SoftMaskProCaseStudyPage = splitPage("src/caseStudies/pages/SoftMaskProCaseStudyPage.tsx", () => import("./caseStudies/pages/SoftMaskProCaseStudyPage"));
const UpdateStrategiesCaseStudyPage = splitPage("src/caseStudies/pages/UpdateStrategiesCaseStudyPage.tsx", () => import("./caseStudies/pages/UpdateStrategiesCaseStudyPage"));
const UpdateStrategiesVariantAPage = splitPage("src/caseStudies/pages/UpdateStrategiesVariantAPage.tsx", () => import("./caseStudies/pages/UpdateStrategiesVariantAPage"));
const UpdateStrategiesVariantBPage = splitPage("src/caseStudies/pages/UpdateStrategiesVariantBPage.tsx", () => import("./caseStudies/pages/UpdateStrategiesVariantBPage"));
const UpdateStrategiesVariantCPage = splitPage("src/caseStudies/pages/UpdateStrategiesVariantCPage.tsx", () => import("./caseStudies/pages/UpdateStrategiesVariantCPage"));
const UpdateStrategiesVariantDPage = splitPage("src/caseStudies/pages/UpdateStrategiesVariantDPage.tsx", () => import("./caseStudies/pages/UpdateStrategiesVariantDPage"));
const XRStressLabCaseStudyPage = splitPage("src/caseStudies/pages/XRStressLabCaseStudyPage.tsx", () => import("./caseStudies/pages/XRStressLabCaseStudyPage"));
const FramePacingLabPage = splitPage("src/lab/pages/FramePacingLabPage.tsx", () => import("./lab/pages/FramePacingLabPage"));
const FramePacingVsFPSLabPage = splitPage("src/lab/pages/FramePacingVsFPSLabPage.tsx", () => import("./lab/pages/FramePacingVsFPSLabPage"));
const InstancingLabPage = splitPage("src/lab/pages/InstancingLabPage.tsx", () => import("./lab/pages/InstancingLabPage"));
const MSAALabPage = splitPage("src/lab/pages/MSAALabPage.tsx", () => import("./lab/pages/MSAALabPage"));
const MSAAOverdrawLabPage = splitPage("src/lab/pages/MSAAOverdrawLabPage.tsx", () => import("./lab/pages/MSAAOverdrawLabPage"));
const OverdrawLabPage = splitPage("src/lab/pages/OverdrawLabPage.tsx", () => import("./lab/pages/OverdrawLabPage"));
const OverdrawStereoLabPage = splitPage("src/lab/pages/OverdrawStereoLabPage.tsx", () => import("./lab/pages/OverdrawStereoLabPage"));
const XRFrameTimingLabPage = splitPage("src/lab/pages/XRFrameTimingLabPage.tsx", () => import("./lab/pages/XRFrameTimingLabPage"));
const RawDataPage = splitPage("src/pages/RawDataPage.tsx", () => import("./pages/RawDataPage"));
const LinksPage = splitPage("src/pages/LinksPage.tsx", () => import("./pages/LinksPage"));

/** Every address on the site. The sitemap is made from the paths written here. */
export const routes = createRoutesFromElements(
  <>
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
  </>,
);

/** The page at an address, when its code is a file of its own. */
export const splitPageAt = (pathname: string): SplitPage | undefined => {
  const element = matchRoutes(routes, pathname)?.pop()?.route.element;
  const type = element && typeof element === "object" && "type" in element ? (element.type as Partial<SplitPage>) : undefined;
  return type?.load ? (type as SplitPage) : undefined;
};
