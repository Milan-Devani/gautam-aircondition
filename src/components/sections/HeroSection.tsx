import { existsSync } from "node:fs";
import { join } from "node:path";
import CinematicExperience from "@/components/cinematic/CinematicExperience";
import PhotographicShowroom, { type ShowroomVideoSource } from "@/components/cinematic/PhotographicShowroom";
import { SHOWROOM_POSTER, SHOWROOM_POSTER_MOBILE } from "@/components/cinematic/ShowroomPhotos";

const renditions = [
  { extension: "mp4", type: "video/mp4" },
  { extension: "webm", type: "video/webm" },
] as const;

export default function HeroSection() {
  const mediaDir = join(process.cwd(), "public", "media", "showroom");
  const sources: ShowroomVideoSource[] = [];
  for (const size of ["desktop", "mobile"] as const) {
    for (const { extension, type } of renditions) {
      const file = `walkthrough-${size}.${extension}`;
      if (existsSync(join(mediaDir, file))) {
        sources.push({ src: `/media/showroom/${file}`, type, size });
      }
    }
  }

  if (sources.length === 0) return <CinematicExperience />;

  if (existsSync(join(mediaDir, "walkthrough-poster.webp"))) {
    const mobilePoster = existsSync(join(mediaDir, "walkthrough-poster-mobile.webp"))
      ? "/media/showroom/walkthrough-poster-mobile.webp"
      : undefined;
    return <PhotographicShowroom sources={sources} poster="/media/showroom/walkthrough-poster.webp" mobilePoster={mobilePoster} />;
  }

  return <PhotographicShowroom sources={sources} poster={SHOWROOM_POSTER} mobilePoster={SHOWROOM_POSTER_MOBILE} />;
}
