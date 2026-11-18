export function initProductMedia(): void {
  const carousel = document.querySelector<HTMLElement>(".product-carousel");
  const carouselImg = document.getElementById("carouselImage") as HTMLImageElement | null;
  const rawImages = carousel?.dataset.images;
  const productName = carousel?.dataset.name || "Product";
  const galleryImages: string[] = rawImages ? (JSON.parse(rawImages) as string[]) : [];

  // 1. Carousel controls
  if (carousel && carouselImg && galleryImages.length > 1) {
    let current = 0;
    const dots = [...carousel.querySelectorAll<HTMLButtonElement>("[data-slide]")];

    const showSlide = (index: number) => {
      current = (index + galleryImages.length) % galleryImages.length;
      carouselImg.src = galleryImages[current];
      carouselImg.alt = `${productName} image ${current + 1}`;
      dots.forEach((dot, i) => dot.classList.toggle("active", i === current));
    };

    carousel
      .querySelector<HTMLButtonElement>(".carousel-button.previous")
      ?.addEventListener("click", () => showSlide(current - 1));
    carousel
      .querySelector<HTMLButtonElement>(".carousel-button.next")
      ?.addEventListener("click", () => showSlide(current + 1));

    dots.forEach((dot) => {
      dot.addEventListener("click", () => showSlide(Number(dot.dataset.slide || 0)));
    });

    carousel.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") showSlide(current - 1);
      if (event.key === "ArrowRight") showSlide(current + 1);
    });
  }

  // 2. Native <dialog> lightbox (showModal + closedby="any" + Safari fallback)
  const lightbox = document.getElementById("imageLightbox") as HTMLDialogElement | null;
  const lightboxImage = document.getElementById("lightboxImage") as HTMLImageElement | null;
  const closeBtn = document.getElementById("lightboxClose") as HTMLButtonElement | null;
  const prevBtn = document.getElementById("lightboxPrevious") as HTMLButtonElement | null;
  const nextBtn = document.getElementById("lightboxNext") as HTMLButtonElement | null;

  if (!lightbox || !lightboxImage) return;

  let activeImages: string[] = [...galleryImages];
  let activeIndex = 0;

  const renderLightbox = (index: number) => {
    if (!activeImages.length) return;
    activeIndex = (index + activeImages.length) % activeImages.length;
    lightboxImage.src = activeImages[activeIndex];
    lightboxImage.alt = `${productName} full image ${activeIndex + 1}`;
    const hasMultiple = activeImages.length > 1;
    if (prevBtn) prevBtn.hidden = !hasMultiple;
    if (nextBtn) nextBtn.hidden = !hasMultiple;
    if (!lightbox.open) {
      lightbox.showModal();
    }
  };

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const img = target?.closest<HTMLImageElement>(
      ".product-carousel-viewport img, .blog-content img",
    );
    if (!img) return;
    event.preventDefault();

    if (img.closest(".product-carousel") && galleryImages.length) {
      activeImages = [...galleryImages];
      const currentHref = new URL(img.src, window.location.href).href;
      const idx = activeImages.findIndex(
        (src) => new URL(src, window.location.href).href === currentHref,
      );
      renderLightbox(Math.max(0, idx));
    } else {
      activeImages = [img.src];
      renderLightbox(0);
    }
  });

  closeBtn?.addEventListener("click", () => lightbox.close());
  prevBtn?.addEventListener("click", () => renderLightbox(activeIndex - 1));
  nextBtn?.addEventListener("click", () => renderLightbox(activeIndex + 1));

  // Arrow navigation while dialog is open (Esc is handled natively by <dialog>)
  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") renderLightbox(activeIndex - 1);
    if (event.key === "ArrowRight") renderLightbox(activeIndex + 1);
  });

  // Fallback for browsers without native <dialog closedby="any"> support (e.g. Safari)
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const isOutside = (e: PointerEvent) => {
      const rect = lightboxImage.getBoundingClientRect();
      const target = e.target as HTMLElement | null;
      if (target?.closest("button")) return false;
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };
    let pressedOutside = false;
    lightbox.addEventListener("pointerdown", (e) => {
      pressedOutside = isOutside(e);
    });
    lightbox.addEventListener("pointerup", (e) => {
      if (pressedOutside && isOutside(e)) lightbox.close();
    });
  }
}

