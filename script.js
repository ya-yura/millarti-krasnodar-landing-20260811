(() => {
  "use strict";

  const wizard = document.querySelector("[data-wizard]");
  const steps = [...document.querySelectorAll("[data-step]")];
  const indicators = [...document.querySelectorAll("[data-step-indicator]")];
  const nextButton = document.querySelector("[data-next]");
  const backButton = document.querySelector("[data-back]");
  const progress = document.querySelector("[data-progress]");
  const status = document.querySelector("[data-wizard-status]");
  const whatsappLink = document.querySelector("[data-whatsapp-link]");
  const mobileWhatsapp = document.querySelector("[data-mobile-whatsapp]");
  const finalWhatsapp = document.querySelector("[data-final-whatsapp]");

  const state = {
    furniture: "",
    direction: "",
    materials: []
  };

  let currentStep = 1;

  const fallbackState = {
    furniture: "Нужна консультация",
    direction: "Нужна помощь с вариантом",
    materials: ["Пока ничего, нужна консультация"]
  };

  const buildMessage = (source = state) => {
    const furniture = source.furniture || fallbackState.furniture;
    const direction = source.direction || fallbackState.direction;
    const materials = source.materials.length ? source.materials.join(", ") : fallbackState.materials[0];

    return [
      "Здравствуйте! Хочу обсудить проект мебели в Millarti",
      "",
      `Тип мебели: ${furniture}`,
      `Визуальное направление: ${direction}`,
      `Доступные материалы: ${materials}`,
      "",
      "Фото, эскиз или размеры пришлю в этом чате."
    ].join("\n");
  };

  const buildWhatsappUrl = (source = state) =>
    `https://wa.me/79628790006?text=${encodeURIComponent(buildMessage(source))}`;

  const updatePersistentLinks = () => {
    const url = buildWhatsappUrl();
    if (mobileWhatsapp) mobileWhatsapp.href = url;
    if (finalWhatsapp) finalWhatsapp.href = url;
  };

  const updateSummary = () => {
    const summaryValues = {
      furniture: state.furniture || fallbackState.furniture,
      direction: state.direction || fallbackState.direction,
      materials: state.materials.length ? state.materials.join(", ") : fallbackState.materials[0]
    };

    Object.entries(summaryValues).forEach(([key, value]) => {
      const target = document.querySelector(`[data-summary="${key}"]`);
      if (target) target.textContent = value;
    });

    if (whatsappLink) whatsappLink.href = buildWhatsappUrl();
    updatePersistentLinks();
  };

  const stepIsValid = (step) => {
    if (step === 1) return Boolean(state.furniture);
    if (step === 2) return Boolean(state.direction);
    if (step === 3) return state.materials.length > 0;
    return true;
  };

  const updateControls = () => {
    nextButton.hidden = currentStep === 4;
    nextButton.disabled = !stepIsValid(currentStep);
    backButton.hidden = currentStep === 1;
  };

  const showStep = (step, shouldFocus = false) => {
    currentStep = Math.max(1, Math.min(4, step));

    steps.forEach((item) => {
      const isCurrent = Number(item.dataset.step) === currentStep;
      item.hidden = !isCurrent;
      item.classList.toggle("is-active", isCurrent);
    });

    indicators.forEach((indicator) => {
      const number = Number(indicator.dataset.stepIndicator);
      indicator.classList.toggle("is-active", number === currentStep);
      indicator.classList.toggle("is-complete", number < currentStep);
      if (number === currentStep) {
        indicator.setAttribute("aria-current", "step");
      } else {
        indicator.removeAttribute("aria-current");
      }
    });

    progress.style.width = `${currentStep * 25}%`;
    status.textContent = `Открыт шаг ${currentStep} из 4`;
    updateControls();

    if (currentStep === 4) updateSummary();

    if (shouldFocus) {
      const heading = document.querySelector(`[data-step="${currentStep}"] h3`);
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          block: "start"
        });
      }
    }
  };

  const setSingleSelection = (group, value) => {
    state[group] = value;
    document.querySelectorAll(`[data-group="${group}"] .option-card`).forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.value === value));
    });
  };

  const toggleMaterialsSelection = (button) => {
    const value = button.dataset.value;
    const consultation = "Пока ничего, нужна консультация";

    if (value === consultation) {
      state.materials = state.materials.includes(consultation) ? [] : [consultation];
    } else {
      state.materials = state.materials.filter((item) => item !== consultation);
      state.materials = state.materials.includes(value)
        ? state.materials.filter((item) => item !== value)
        : [...state.materials, value];
    }

    document.querySelectorAll('[data-group="materials"] .option-card').forEach((item) => {
      item.setAttribute("aria-pressed", String(state.materials.includes(item.dataset.value)));
    });
  };

  document.querySelectorAll(".option-card").forEach((button) => {
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      const group = button.closest("[data-group]").dataset.group;

      if (group === "materials") {
        toggleMaterialsSelection(button);
      } else {
        setSingleSelection(group, button.dataset.value);
      }

      updateControls();
      updatePersistentLinks();
    });
  });

  nextButton.addEventListener("click", () => {
    if (!stepIsValid(currentStep)) return;
    showStep(currentStep + 1, true);
  });

  backButton.addEventListener("click", () => {
    showStep(currentStep - 1, true);
  });

  document.querySelectorAll("[data-category]").forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.dataset.category;
      setSingleSelection("furniture", category);
      showStep(1);
      updatePersistentLinks();
      wizard.scrollIntoView({ behavior: "smooth", block: "center" });

      window.setTimeout(() => {
        const selected = document.querySelector(`[data-group="furniture"] [data-value="${CSS.escape(category)}"]`);
        if (selected) selected.focus({ preventScroll: true });
      }, 550);
    });
  });

  if (mobileWhatsapp && "IntersectionObserver" in window) {
    const visibleCtaBlockers = new Set();
    const ctaBlockerObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          visibleCtaBlockers.add(entry.target);
        } else {
          visibleCtaBlockers.delete(entry.target);
        }
      });
      mobileWhatsapp.classList.toggle("is-context-hidden", visibleCtaBlockers.size > 0);
    }, { threshold: 0.08 });

    document.querySelectorAll(".hero, .calculator-section, .directions-section, .final-cta, .site-footer")
      .forEach((section) => ctaBlockerObserver.observe(section));
  }

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        instance.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -7%", threshold: 0.08 });

    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  updatePersistentLinks();
  showStep(1);
})();
