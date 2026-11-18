export function initWorkflowBeam(): void {
  const workflow = document.querySelector<HTMLElement>(".workflow");
  const workflowTrack = workflow?.querySelector<HTMLElement>(".workflow-track");
  const workflowBeam = workflow?.querySelector<HTMLElement>(".workflow-beam");
  const workflowSteps = workflow
    ? [...workflow.querySelectorAll<HTMLElement>(".workflow-step")]
    : [];

  if (!workflow || !workflowTrack || !workflowBeam || !workflowSteps.length) return;

  const observer = new IntersectionObserver(
    (entries, obs) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      obs.disconnect();

      const trackRect = workflowTrack.getBoundingClientRect();
      const isVertical = window.matchMedia("(max-width: 700px)").matches;
      const lineStart = isVertical ? trackRect.top : trackRect.left;
      const lineSize = isVertical ? trackRect.height : trackRect.width;

      const triggerPoints = workflowSteps.map((step) => {
        const badge = step.querySelector<HTMLElement>(".workflow-number");
        if (!badge) return 0;
        const rect = badge.getBoundingClientRect();
        const center = isVertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
        return Math.max(0, Math.min(1, (center - lineStart) / Math.max(lineSize, 1)));
      });

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        workflowBeam.style.setProperty("--beam-progress", "100%");
        workflowSteps.forEach((step) => step.classList.add("workflow-step-active"));
        return;
      }

      const duration = 7600;
      const startedAt = performance.now();

      const advance = (now: number) => {
        const progress = Math.max(0, Math.min(1, (now - startedAt) / duration));
        workflowBeam.style.setProperty("--beam-progress", `${progress * 100}%`);
        workflowSteps.forEach((step, index) => {
          if (progress >= triggerPoints[index]) {
            step.classList.add("workflow-step-active");
          }
        });
        if (progress < 1) requestAnimationFrame(advance);
      };

      requestAnimationFrame(advance);
    },
    { threshold: 0.2 },
  );

  observer.observe(workflow);
}

