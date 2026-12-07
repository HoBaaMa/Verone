import { BannerSlider } from "@/components/ui/BannerSlider";
import { Skeleton } from "@/components/ui/Skeleton";
import { contentService } from "@/services";
import { useAsync } from "@/lib/useAsync";
import { useLang } from "@/i18n/useLang";
import { useContentStore } from "@/store/contentStore";

export function HomeHero() {
  const lang = useLang();
  // Refetch when banners are edited in the dashboard.
  const hero = useContentStore((s) => s.hero);
  const { data: slides } = useAsync(() => contentService.getHeroSlides(lang), [lang, hero]);

  if (!slides) {
    // Matches the banner aspect ratio so nothing shifts once slides arrive.
    return <Skeleton className="aspect-[3/1] w-full rounded-none" />;
  }

  if (slides.length === 0) return null;
  return <BannerSlider key={slides.map((s) => s.id).join()} slides={slides} interval={5000} />;
}
