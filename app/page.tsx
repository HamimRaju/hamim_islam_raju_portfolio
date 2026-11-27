import PortfolioShell from "./portfolio-shell";
import { getPublicProjects } from "@/lib/projects/queries";

export default function HomePage() {
  const projectsPromise = getPublicProjects();

  return <PortfolioShell projectsPromise={projectsPromise} />;
}
