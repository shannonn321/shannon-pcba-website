(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const body = document.body;

  /* Current year in the footer */
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- Header state ---------- */
  const header = $(".site-header");

  const updateHeader = () => {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  };

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* ---------- Mobile navigation ---------- */
  const menuToggle = $(".menu-toggle");
  const mobileNav = $("#mobile-nav");

  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileNav.hidden = !open;
    body.classList.toggle("menu-open", open);
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
    });

    mobileNav.addEventListener("click", (event) => {
      if (event.target.closest("a, button")) setMenu(false);
    });

    document.addEventListener("click", (event) => {
      const menuIsOpen = menuToggle.getAttribute("aria-expanded") === "true";
      if (!menuIsOpen) return;
      if (!mobileNav.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        menuToggle.focus();
      }
    });

    const desktopQuery = window.matchMedia("(min-width: 940px)");
    desktopQuery.addEventListener("change", (event) => {
      if (event.matches) setMenu(false);
    });
  }

  /* ---------- Dialogs ---------- */
  const dialogs = $$("dialog");

  function syncModalState() {
    body.classList.toggle("modal-open", dialogs.some((dialog) => dialog.open));
  }

  function openDialog(dialog) {
    if (!dialog) return;
    setMenu(false);
    dialogs.forEach((other) => {
      if (other !== dialog && other.open) other.close();
    });

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    syncModalState();
  }

  function closeDialog(dialog) {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
      dialog.dispatchEvent(new Event("close"));
    }
  }

  dialogs.forEach((dialog) => {
    dialog.addEventListener("close", syncModalState);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const openDialogElement = dialogs.find((dialog) => dialog.open);
    if (!openDialogElement) return;
    event.preventDefault();
    closeDialog(openDialogElement);
  });

  /* ---------- RFQ builder ---------- */
  const rfqDialog = $("#rfq-dialog");
  const rfqForm = $("#rfq-form");
  const rfqResult = $("#rfq-result");
  const rfqOutput = $("#rfq-output");
  const rfqContext = $("#rfq-context");
  const rfqContextLabel = $("#rfq-context-label");
  const rfqContextInput = $("#rfq-context-input");
  const rfqService = $("#rfq-service");
  const copyStatus = $("#copy-status");
  const copyBriefButton = $("#copy-brief");
  const downloadBriefButton = $("#download-brief");
  const editBriefButton = $("#edit-brief");

  let currentBrief = "";

  function resetRfqView() {
    rfqForm.reset();
    rfqForm.hidden = false;
    rfqResult.hidden = true;
    copyStatus.textContent = "";
    currentBrief = "";
  }

  function openRfq(context = "") {
    resetRfqView();

    if (context) {
      rfqContext.hidden = false;
      rfqContextLabel.textContent = context;
      rfqContextInput.value = context;
      if (rfqService) rfqService.value = "Turnkey PCBA";
    } else {
      rfqContext.hidden = true;
      rfqContextLabel.textContent = "";
      rfqContextInput.value = "";
    }

    openDialog(rfqDialog);
    window.setTimeout(() => {
      const firstField = rfqForm.querySelector('[name="name"]');
      if (firstField) firstField.focus({ preventScroll: true });
    }, 80);
  }

  function formatTargetDate(value) {
    if (!value) return "Not specified";
    const parts = value.split("-").map(Number);
    if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return value;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function buildBrief(formData) {
    const value = (key) => String(formData.get(key) || "").trim();
    const today = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const rule = "================================================";
    const lines = [
      "SHANNON PCBA — PROJECT BRIEF",
      `Prepared locally · ${today}`,
      rule,
      "",
      "CONTACT",
      `Name: ${value("name")}`,
      `Work email: ${value("email")}`,
      `Company: ${value("company") || "Not specified"}`,
      "",
      "PROJECT",
    ];

    if (value("context")) lines.push(`Style starting point: ${value("context")}`);

    lines.push(
      `Service needed: ${value("service")}`,
      `Project stage: ${value("stage")}`,
      `Layers: ${value("layers")}`,
      `Quantity: ${value("quantity")}`,
      `Target date: ${formatTargetDate(value("target"))}`,
      "",
      "PROJECT NOTES",
      value("notes"),
      "",
      rule,
      "Generated in the browser. This brief has not been sent or stored.",
    );

    return lines.join("\n");
  }

  if (rfqForm) {
    rfqForm.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!rfqForm.checkValidity()) {
        rfqForm.reportValidity();
        return;
      }

      currentBrief = buildBrief(new FormData(rfqForm));
      rfqOutput.textContent = currentBrief;
      rfqForm.hidden = true;
      rfqResult.hidden = false;
      copyStatus.textContent = "";

      window.setTimeout(() => {
        if (copyBriefButton) copyBriefButton.focus({ preventScroll: true });
      }, 40);
    });
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* Fall through to the selection-based fallback. */
      }
    }

    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.top = "0";
    helper.style.left = "-9999px";
    helper.style.opacity = "0";
    body.appendChild(helper);
    helper.focus();
    helper.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    helper.remove();
    return copied;
  }

  if (copyBriefButton) {
    copyBriefButton.addEventListener("click", async () => {
      if (!currentBrief) return;
      const copied = await copyText(currentBrief);
      copyStatus.textContent = copied
        ? "Copied to clipboard. Paste it into an email or your project file."
        : "Copy was blocked. Select the brief above and copy it manually.";
    });
  }

  if (downloadBriefButton) {
    downloadBriefButton.addEventListener("click", () => {
      if (!currentBrief) return;

      const blob = new Blob([`${currentBrief}\n`], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "shannon-pcba-project-brief.txt";
      body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      copyStatus.textContent = "Brief downloaded as shannon-pcba-project-brief.txt.";
    });
  }

  if (editBriefButton) {
    editBriefButton.addEventListener("click", () => {
      rfqResult.hidden = true;
      rfqForm.hidden = false;
      copyStatus.textContent = "";
      const firstField = rfqForm.querySelector('[name="name"]');
      if (firstField) firstField.focus({ preventScroll: true });
    });
  }

  /* ---------- Global dialog triggers ---------- */
  document.addEventListener("click", (event) => {
    const rfqTrigger = event.target.closest("[data-open-rfq]");
    if (rfqTrigger) {
      event.preventDefault();
      openRfq(rfqTrigger.dataset.context || "");
      return;
    }

    const dialogOpener = event.target.closest("[data-dialog-open]");
    if (dialogOpener) {
      const dialog = document.getElementById(dialogOpener.dataset.dialogOpen);
      openDialog(dialog);
      return;
    }

    const dialogCloser = event.target.closest("[data-dialog-close]");
    if (dialogCloser) {
      closeDialog(dialogCloser.closest("dialog"));
    }
  });

  /* ---------- Scroll-aware navigation ---------- */
  const navLinks = $$(".nav__link");
  const navSections = navLinks
    .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
    .filter(Boolean);

  if ("IntersectionObserver" in window && navSections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            const active = link.getAttribute("href") === `#${entry.target.id}`;
            link.classList.toggle("is-active", active);
            if (active) {
              link.setAttribute("aria-current", "location");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      { rootMargin: "-30% 0px -58% 0px", threshold: 0 },
    );

    navSections.forEach((section) => spy.observe(section));
  }

})();
