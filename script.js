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

  /* ---------- Inquiry form ---------- */
  const rfqDialog = $("#rfq-dialog");
  const rfqForm = $("#inquiry-form");
  const rfqResult = $("#rfq-result");
  const rfqOutput = $("#rfq-output");
  const rfqContext = $("#rfq-context");
  const rfqContextLabel = $("#rfq-context-label");
  const rfqContextInput = $("#rfq-context-input");
  const rfqService = $("#rfq-service");
  const inqStatus = $("#inq-status");
  const copyStatus = $("#copy-status");
  const copyBriefButton = $("#copy-brief");
  const downloadBriefButton = $("#download-brief");
  const editBriefButton = $("#edit-brief");
  const rfqSubmitButton = rfqForm ? rfqForm.querySelector('button[type="submit"]') : null;
  const rfqSubmitHTML = rfqSubmitButton ? rfqSubmitButton.innerHTML : "";

  /* Change this address to route website inquiries somewhere else. */
  const INQUIRY_EMAIL = "3552437325@qq.com";
  const INQUIRY_ENDPOINT = "https://formsubmit.co/" + encodeURIComponent(INQUIRY_EMAIL);
  const SITE_ID = "黄倩怡";
  const CLASS_INQUIRY_ENDPOINT =
    "https://inquiry-proxy.cpu152650311.workers.dev/inquiry";

  let currentBrief = "";

  function resetRfqView() {
    rfqForm.reset();
    rfqForm.hidden = false;
    rfqResult.hidden = true;
    inqStatus.textContent = "";
    inqStatus.classList.remove("is-error");
    copyStatus.textContent = "";
    currentBrief = "";
    if (rfqSubmitButton) {
      rfqSubmitButton.disabled = false;
      rfqSubmitButton.innerHTML = rfqSubmitHTML;
    }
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
      `Inquiry copy · ${today}`,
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
      value("message"),
      "",
      rule,
      "Submitted through the Shannon PCBA website.",
    );

    return lines.join("\n");
  }

  function buildInquiryMessage(formData) {
    const value = (key) => String(formData.get(key) || "").trim();
    const lines = [];

    if (value("context")) lines.push(`Style starting point: ${value("context")}`, "");
    lines.push(
      "Project notes:",
      value("message"),
      "",
      `Service needed: ${value("service")}`,
      `Project stage: ${value("stage")}`,
      `Layers: ${value("layers")}`,
      `Quantity: ${value("quantity")}`,
      `Target date: ${formatTargetDate(value("target"))}`,
    );

    return lines.join("\n");
  }

  if (rfqForm) {
    rfqForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!rfqForm.checkValidity()) {
        rfqForm.reportValidity();
        return;
      }

      const formData = new FormData(rfqForm);

      /* Honeypot: quietly ignore bots that fill the hidden field. */
      if (String(formData.get("_honey") || "").trim()) return;

      currentBrief = buildBrief(formData);
      inqStatus.textContent = "Sending your inquiry…";
      inqStatus.classList.remove("is-error");
      if (rfqSubmitButton) {
        rfqSubmitButton.disabled = true;
        rfqSubmitButton.textContent = "Sending…";
      }

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 25000);

      try {
        const inquiryName = String(formData.get("name") || "").trim();
        const inquiryEmail = String(formData.get("email") || "").trim();
        const inquiryCompany = String(formData.get("company") || "").trim();
        const inquiryMessage = buildInquiryMessage(formData);
        const inquiryBody = new URLSearchParams({
          name: inquiryName,
          email: inquiryEmail,
          company: inquiryCompany,
          message: inquiryMessage,
          _replyto: inquiryEmail,
          _subject: `Shannon PCBA inquiry · ${inquiryName}`,
          _template: "table",
          _captcha: "false",
        });

        const emailRequest = fetch(INQUIRY_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "text/html",
          },
          signal: controller.signal,
          body: inquiryBody.toString(),
        }).then(async (response) => {
          const responseText = await response.text();
          if (!response.ok || !/submitted successfully/i.test(responseText)) {
            throw new Error("Email delivery failed.");
          }
        });

        const classRequest = fetch(CLASS_INQUIRY_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            source: SITE_ID,
            name: inquiryName,
            email: inquiryEmail,
            company: inquiryCompany,
            message: inquiryMessage,
            site_url: window.location.origin,
            page: window.location.pathname,
            _honey: String(formData.get("_honey") || ""),
          }),
        }).then(async (response) => {
          let result = null;
          try {
            result = await response.json();
          } catch (error) {
            result = null;
          }
          if (!response.ok || !result || String(result.success) !== "true") {
            throw new Error(
              (result && result.message) || "Class inquiry submission failed.",
            );
          }
        });

        const results = await Promise.allSettled([emailRequest, classRequest]);
        if (results.some((result) => result.status === "rejected")) {
          results.forEach((result) => {
            if (result.status === "rejected") console.error("Inquiry failed:", result.reason);
          });
          throw new Error("Inquiry could not be sent.");
        }

        rfqOutput.textContent = currentBrief;
        rfqForm.hidden = true;
        rfqResult.hidden = false;
        inqStatus.textContent = "";
        copyStatus.textContent = "";

        window.setTimeout(() => {
          if (copyBriefButton) copyBriefButton.focus({ preventScroll: true });
        }, 40);
      } catch (error) {
        inqStatus.textContent =
          "We couldn’t send your inquiry right now. Please try again in a moment.";
        inqStatus.classList.add("is-error");
        console.error("Inquiry submission failed:", error);
      } finally {
        window.clearTimeout(timeout);
        if (rfqSubmitButton) {
          rfqSubmitButton.disabled = false;
          rfqSubmitButton.innerHTML = rfqSubmitHTML;
        }
      }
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
