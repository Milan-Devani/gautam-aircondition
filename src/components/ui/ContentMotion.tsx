"use client";

import { useEffect } from "react";

const revealTarget = "[data-reveal]:not([data-motion-managed] *), .route-mast, :not(.route-mast) > .route-title";
const imageTarget = "img[data-skeleton-image]";
const targets = `${revealTarget}, ${imageTarget}`;

export default function ContentMotion() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-entered", "");
        observer?.unobserve(target);
      }
    });

    function syncImage(image: HTMLImageElement) {
      image.dataset.skeletonImage = !image.complete ? "loading" : image.naturalWidth ? "settled" : "failed";
    }

    function register(element: Element) {
      if (element instanceof HTMLImageElement && element.matches(imageTarget)) syncImage(element);
      if (motion.matches && element.matches(revealTarget) && !element.hasAttribute("data-entered")) {
        observer?.observe(element);
      }
    }

    function visit(node: Node, selector: string, update: (element: Element) => void) {
      if (!(node instanceof Element)) return;
      if (node.matches(selector)) update(node);
      node.querySelectorAll(selector).forEach(update);
    }

    function handleImageResult(event: Event) {
      if (event.target instanceof HTMLImageElement && event.target.matches(imageTarget)) {
        syncImage(event.target);
      }
    }

    function syncMotion() {
      if (motion.matches) document.querySelectorAll(revealTarget).forEach(register);
      else observer?.disconnect();
    }

    document.addEventListener("load", handleImageResult, true);
    document.addEventListener("error", handleImageResult, true);
    motion.addEventListener("change", syncMotion);
    document.querySelectorAll(targets).forEach(register);

    const changes = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "attributes" && record.target instanceof HTMLImageElement) {
          if (record.target.matches(imageTarget)) syncImage(record.target);
          continue;
        }
        record.removedNodes.forEach((node) => visit(node, revealTarget, (element) => observer?.unobserve(element)));
        record.addedNodes.forEach((node) => visit(node, targets, register));
      }
    });
    changes.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["src", "srcset"] });

    return () => {
      changes.disconnect();
      observer?.disconnect();
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("load", handleImageResult, true);
      document.removeEventListener("error", handleImageResult, true);
    };
  }, []);

  return null;
}
