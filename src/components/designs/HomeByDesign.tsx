"use client";

import { Project } from "@/lib/data";
import { ProjectList } from "@/components/ui/ProjectList";
import { BendProvider } from "@/components/bend/BendProvider";
import { Hero } from "@/components/layout/Hero";
import { useDesign } from "./DesignContext";
import { ProjectList as LegacyProjectList } from "./sidebar/ProjectList";
import { Intro as IntroV3 } from "./sidebar-v3/Intro";
import { ProjectCarousel } from "./carousel/ProjectCarousel";
import { ProjectWheel } from "./wheel/ProjectWheel";
import { inOrder } from "./carousel/cover";

/** The homepage's content for whichever design is active. */
export function HomeByDesign({ projects }: { projects: Project[] }) {
  const { design } = useDesign();

  if (design === "sidebar") return <LegacyProjectList projects={projects} />;

  if (design === "carousel") return <ProjectCarousel projects={inOrder(projects)} />;

  if (design === "wheel") return <ProjectWheel projects={inOrder(projects)} />;

  if (design === "sidebar-v2") {
    return (
      <BendProvider spread="even">
        <ProjectList projects={projects} tightColumns className="px-8" />
      </BendProvider>
    );
  }

  if (design === "sidebar-v3") {
    return (
      <BendProvider>
        <div className="flex flex-col gap-16 px-6 pb-16 pt-12 lg:px-16 lg:pt-20">
          <IntroV3 />
          <ProjectList projects={projects} className="p-0" />
        </div>
      </BendProvider>
    );
  }

  return (
    <BendProvider>
      <Hero />
      <ProjectList projects={projects} />
    </BendProvider>
  );
}
