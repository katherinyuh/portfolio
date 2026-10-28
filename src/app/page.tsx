import { projects } from "@/lib/data";
import { HomeByDesign } from "@/components/designs/HomeByDesign";

export default function HomePage() {
  return <HomeByDesign projects={projects} />;
}
