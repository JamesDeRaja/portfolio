import { Suspense } from "react";
import { useRoutes } from "react-router-dom";
import { routes } from "./routes";

export default function App() {
  const page = useRoutes(routes);
  return (
    <Suspense
      fallback={
        <p className="portfolio-container py-20" role="status" data-page-loading>
          Loading page…
        </p>
      }
    >
      {page}
    </Suspense>
  );
}
