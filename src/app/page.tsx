import { projects } from "@/lib/data";
import { ProjectList } from "@/components/ui/ProjectList";
import { BendProvider } from "@/components/bend/BendProvider";
import { Hero } from "@/components/layout/Hero";

export default function HomePage() {
  return (
    <BendProvider>
      <Hero />
      <ProjectList projects={projects} />
    </BendProvider>
  );
}
