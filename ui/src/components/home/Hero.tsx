import { useEffect, useState } from "react";
import { getHomepageBanners, type HomepageBanner } from "../../services/shopify/bannerService";
import ScrollReveal from "../ui/ScrollReveal";

type BannerDevice = "desktop" | "mobile";

function getBannerDevice(): BannerDevice {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches
    ? "mobile"
    : "desktop";
}

export default function Hero() {
  const [device, setDevice] = useState<BannerDevice>(getBannerDevice);
  const [banners, setBanners] = useState<HomepageBanner[]>([]);
  const [loadedImages, setLoadedImages] = useState<Set<string>>(() => new Set());
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const updateDevice = (event: MediaQueryListEvent) => setDevice(event.matches ? "mobile" : "desktop");
    mediaQuery.addEventListener("change", updateDevice);
    return () => mediaQuery.removeEventListener("change", updateDevice);
  }, []);

  useEffect(() => {
    let active = true;
    setBanners([]);
    setLoadedImages(new Set());
    setFailedImages(new Set());
    setActiveIndex(0);
    setLoading(true);
    setLoadError("");
    getHomepageBanners()
      .then((result) => {
        if (active) setBanners(result);
      })
      .catch((cause: unknown) => {
        console.error("Could not load home banner images:", cause);
        if (active) setLoadError(cause instanceof Error ? cause.message : "Promotional banners are temporarily unavailable.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (paused || banners.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % banners.length);
    }, 3000);
    return () => window.clearInterval(interval);
  }, [banners.length, paused]);

  useEffect(() => {
    setActiveIndex((index) => Math.max(0, Math.min(index, banners.length - 1)));
  }, [banners.length]);

  const activeBanner = banners[activeIndex];
  const activeImage = activeBanner
    ? device === "mobile" ? activeBanner.mobileImage : activeBanner.desktopImage
    : "";
  const bannerReady = Boolean(activeImage && (loadedImages.has(activeImage) || failedImages.has(activeImage)));
  const activeImageFailed = Boolean(activeImage && failedImages.has(activeImage));

  function renderBanner(banner: HomepageBanner, index: number) {
    const bannerImage = device === "mobile" ? banner.mobileImage : banner.desktopImage;
    const image = (
      <picture className="block h-full w-full">
        {banner.mobileImage && <source media="(max-width: 767px)" srcSet={banner.mobileImage} />}
        <img
          src={banner.desktopImage}
          alt={banner.title}
          fetchPriority={index === activeIndex ? "high" : "auto"}
          loading={index === activeIndex ? "eager" : "lazy"}
          onLoad={(event) => {
            const loadedUrl = event.currentTarget.currentSrc || event.currentTarget.src;
            setLoadedImages((loaded) => new Set(loaded).add(loadedUrl));
          }}
          onError={(event) => {
            const failedUrl = event.currentTarget.currentSrc || event.currentTarget.src;
            setFailedImages((failed) => new Set(failed).add(failedUrl));
            console.error(`Could not load home banner image: ${banner.title}`);
          }}
          className={`h-full w-full object-cover transition-opacity duration-200 ${loadedImages.has(bannerImage) && !failedImages.has(bannerImage) ? "opacity-100" : "opacity-0"}`}
        />
      </picture>
    );

    return (
      <div key={banner.id} className="h-full w-full flex-none">
        {banner.redirectUrl
          ? <a href={banner.redirectUrl} aria-label={`View ${banner.title}`} className="block h-full w-full">{image}</a>
          : image}
      </div>
    );
  }

  return (
    <ScrollReveal delay={0}>
      <section
        className="mx-5 mb-0 mt-4 overflow-hidden rounded-2xl sm:mb-1"
        aria-label="SM Foods promotional banners"
        aria-busy={loading || (banners.length > 0 && !bannerReady)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
        }}
      >
        <div className="relative overflow-hidden rounded-2xl bg-brand-soft">
          <div className="relative aspect-[16/9] overflow-hidden md:aspect-[4/1]">
            {banners.length > 0 && (
              <div
                className="absolute inset-0 flex transition-transform duration-700 ease-in-out motion-reduce:transition-none"
                style={{ transform: `translateX(-${activeIndex * 100}%)` }}
                aria-live="off"
              >
                {banners.map(renderBanner)}
              </div>
            )}
            {loading || (banners.length > 0 && !bannerReady) ? (
              <div role="status" aria-label="Loading banner" className="absolute inset-0 animate-pulse bg-brand-soft" />
            ) : banners.length === 0 ? (
              <div role="status" className="absolute inset-0 flex items-center justify-center bg-brand-soft px-6 text-center text-sm text-muted">
                {loadError || "No promotional banners are published in Shopify yet."}
              </div>
            ) : activeImageFailed ? (
              <div role="status" className="absolute inset-0 flex items-center justify-center bg-brand-soft px-6 text-center text-sm text-muted">
                Banner image unavailable.
              </div>
            ) : (
              null
            )}
          </div>

          {banners.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2" aria-label="Choose a banner">
              {banners.map((banner, index) => (
                <button
                  key={`${banner.id}-indicator`}
                  type="button"
                  aria-label={`Show banner ${index + 1}`}
                  aria-current={index === activeIndex ? "true" : undefined}
                  onClick={() => setActiveIndex(index)}
                  className={`size-2.5 rounded-full border border-white shadow-sm transition ${index === activeIndex ? "bg-white" : "bg-white/45 hover:bg-white/80"}`}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </ScrollReveal>
  );
}
