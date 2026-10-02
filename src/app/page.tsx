import { projects } from "@/lib/data";
import { ProjectList } from "@/components/ui/ProjectList";
import { BendProvider } from "@/components/bend/BendProvider";

export default function HomePage() {
  return (
    <BendProvider>
      <ProjectList projects={projects} />
    </BendProvider>
  );
}
