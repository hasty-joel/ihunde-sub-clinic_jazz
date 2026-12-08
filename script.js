// Prevent browser or embed-triggered autoscroll before first user interaction
let hasUserInteracted = false;
const markUserInteracted = () => {
  hasUserInteracted = true;
};

["wheel", "touchstart", "pointerdown", "keydown"].forEach((eventName) => {
  window.addEventListener(eventName, markUserInteracted, { once: true, passive: true });
});

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}
window.scrollTo(0, 0);

window.addEventListener("scroll", () => {
  if (!hasUserInteracted && window.scrollY > 0) {
    window.scrollTo(0, 0);
  }
});

window.addEventListener("load", () => {
  if (!hasUserInteracted) {
    window.scrollTo(0, 0);
  }
});

// Explicit smooth scrolling for in-page navigation links without mutating URL hash
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", (event) => {
    const targetId = anchor.getAttribute("href");
    if (!targetId || targetId === "#") {
      return;
    }
    const target = document.querySelector(targetId);
    if (!target) {
      return;
    }
    event.preventDefault();
    hasUserInteracted = true;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  });
});

// Mobile navigation drawer
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");

if (menuToggle && navigation) {
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    navigation.classList.remove("is-open");
  };

  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    navigation.classList.toggle("is-open", !isExpanded);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a, button")) {
      closeMenu();
    }
  });

  document.addEventListener("click", (event) => {
    if (
      navigation.classList.contains("is-open") &&
      event.target instanceof Element &&
      !event.target.closest(".site-header")
    ) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  });
}

// Service directory filtering
const serviceCards = Array.from(document.querySelectorAll(".service-card"));
const filterButtons = Array.from(document.querySelectorAll(".filter-chip[data-filter]"));
const directoryInput = document.querySelector("#directory-filter");
const resultCount = document.querySelector("#directory-count");
const noResults = document.querySelector("#no-results");
const resetDirectoryBtn = document.querySelector("#reset-directory-btn");
const searchStatus = document.querySelector("#search-status");
let activeCategory = "all";

function setActiveServiceChip(filterValue) {
  activeCategory = filterValue;
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filterValue;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function filterServices() {
  if (!directoryInput || !resultCount || !noResults) {
    return;
  }

  const query = directoryInput.value.trim().toLowerCase();
  const terms = query.split(/\s+/).filter(Boolean);
  let visibleCount = 0;

  serviceCards.forEach((service) => {
    const categoryMatches = activeCategory === "all" || service.dataset.category === activeCategory;
    const searchableText = `${service.textContent} ${service.dataset.search || ""}`.toLowerCase();
    const queryMatches = terms.length === 0 || terms.some((term) => searchableText.includes(term));
    const isVisible = categoryMatches && queryMatches;

    service.hidden = !isVisible;
    if (isVisible) {
      visibleCount += 1;
    }
  });

  resultCount.textContent = `${visibleCount} ${visibleCount === 1 ? "service" : "services"}`;
  noResults.hidden = visibleCount > 0;
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActiveServiceChip(button.dataset.filter || "all");
    filterServices();
  });
});

if (directoryInput) {
  directoryInput.addEventListener("input", filterServices);
}

if (resetDirectoryBtn && directoryInput) {
  resetDirectoryBtn.addEventListener("click", () => {
    directoryInput.value = "";
    setActiveServiceChip("all");
    filterServices();
  });
}

const careSearchForm = document.querySelector("#care-search-form");
const careSearchInput = document.querySelector("#care-search");

if (careSearchForm && careSearchInput && directoryInput) {
  careSearchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    directoryInput.value = careSearchInput.value;
    setActiveServiceChip("all");
    filterServices();
    document.querySelector("#service-directory")?.scrollIntoView({ behavior: "smooth" });
    if (searchStatus) {
      searchStatus.textContent = `${resultCount?.textContent || "Services"} shown in the directory below.`;
    }
  });
}

document.querySelectorAll("[data-service-link]").forEach((link) => {
  link.addEventListener("click", () => {
    if (directoryInput) {
      directoryInput.value = link.dataset.serviceLink || "";
      setActiveServiceChip("all");
      filterServices();
    }
  });
});

filterServices();

// Doctor specialty filter
const doctorFilterButtons = Array.from(document.querySelectorAll(".filter-chip[data-doctor-filter]"));
const doctorCards = Array.from(document.querySelectorAll(".doctor-card"));

doctorFilterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const group = button.dataset.doctorFilter || "all";
    doctorFilterButtons.forEach((btn) => {
      const isActive = btn === button;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
    doctorCards.forEach((card) => {
      card.hidden = group !== "all" && card.dataset.doctorGroup !== group;
    });
  });
});

// Appointment modal workflow
const appointmentModal = document.querySelector("#appointment-modal");
const closeAppointmentBtn = document.querySelector("#close-appointment-modal");
const appointmentForm = document.querySelector("#appointment-form");
const appointmentDepartment = document.querySelector("#appointment-department");
const appointmentError = document.querySelector("#appointment-form-error");
const appointmentSuccess = document.querySelector("#appointment-success");
const appointmentSuccessSummary = document.querySelector("#appointment-success-summary");
const appointmentMailtoLink = document.querySelector("#appointment-mailto-link");
const appointmentResetBtn = document.querySelector("#appointment-reset-btn");
const patientNameInput = document.querySelector("#patient-name");
const patientPhoneInput = document.querySelector("#patient-phone");
const preferredDateInput = document.querySelector("#preferred-date");
const appointmentNotesInput = document.querySelector("#appointment-notes");

let lastModalTrigger = null;

function openAppointmentModal(preselectedDepartment = "", triggerElement = null) {
  if (!appointmentModal) {
    return;
  }
  lastModalTrigger = triggerElement;
  if (appointmentForm && appointmentSuccess && appointmentError) {
    appointmentForm.hidden = false;
    appointmentSuccess.hidden = true;
    appointmentError.hidden = true;
    appointmentError.textContent = "";
  }
  if (appointmentDepartment && preselectedDepartment) {
    const matchingOption = Array.from(appointmentDepartment.options).find(
      (opt) => opt.value.toLowerCase() === preselectedDepartment.toLowerCase()
    );
    if (matchingOption) {
      appointmentDepartment.value = matchingOption.value;
    }
  }
  appointmentModal.hidden = false;
  patientNameInput?.focus();
}

function closeAppointmentModal() {
  if (!appointmentModal) {
    return;
  }
  appointmentModal.hidden = true;
  if (lastModalTrigger instanceof HTMLElement) {
    lastModalTrigger.focus();
  }
}

document.querySelectorAll("[data-open-appointment]").forEach((trigger) => {
  trigger.addEventListener("click", () => openAppointmentModal("", trigger));
});

document.querySelectorAll("[data-book-doctor]").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    const doctorName = trigger.getAttribute("data-book-doctor") || "";
    openAppointmentModal(doctorName, trigger);
  });
});

serviceCards.forEach((card) => {
  card.addEventListener("click", () => {
    const serviceName = card.getAttribute("data-service-name") || "";
    openAppointmentModal(serviceName, card);
  });
});

if (closeAppointmentBtn) {
  closeAppointmentBtn.addEventListener("click", closeAppointmentModal);
}

if (appointmentModal) {
  appointmentModal.addEventListener("click", (event) => {
    if (event.target === appointmentModal) {
      closeAppointmentModal();
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && appointmentModal && !appointmentModal.hidden) {
    closeAppointmentModal();
  }
});

if (appointmentForm && appointmentError && appointmentSuccess && appointmentSuccessSummary && appointmentMailtoLink) {
  appointmentForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = patientNameInput?.value.trim() || "";
    const phone = patientPhoneInput?.value.trim() || "";
    const department = appointmentDepartment?.value || "General Enquiry";
    const date = preferredDateInput?.value || "Flexible";
    const notes = appointmentNotesInput?.value.trim() || "None provided";

    if (name.length < 2) {
      appointmentError.textContent = "Please enter your full name.";
      appointmentError.hidden = false;
      patientNameInput?.focus();
      return;
    }

    if (!/^[+\d\s()-]{7,}$/.test(phone)) {
      appointmentError.textContent = "Please enter a valid phone number so our team can reach you.";
      appointmentError.hidden = false;
      patientPhoneInput?.focus();
      return;
    }

    appointmentError.hidden = true;
    const subject = encodeURIComponent(`Appointment Request: ${department} — ${name}`);
    const body = encodeURIComponent(
      `Patient Name: ${name}\nPhone: ${phone}\nService / Clinician: ${department}\nPreferred Date: ${date}\nNotes: ${notes}`
    );
    appointmentMailtoLink.href = `mailto:ntindahospitallim@gmail.com?subject=${subject}&body=${body}`;
    appointmentSuccessSummary.textContent = `Request prepared for ${name} (${phone}) regarding ${department}. Open your email app to send directly to Ntinda Hospital, or call +256 702 124 827 for immediate scheduling.`;

    appointmentForm.hidden = true;
    appointmentSuccess.hidden = false;
  });
}

if (appointmentResetBtn && appointmentForm && appointmentSuccess) {
  appointmentResetBtn.addEventListener("click", () => {
    appointmentForm.reset();
    appointmentSuccess.hidden = true;
    appointmentForm.hidden = false;
    patientNameInput?.focus();
  });
}

// Footer year
const year = document.querySelector("#current-year");
if (year) {
  year.textContent = String(new Date().getFullYear());
}

// Local Hospital Guide (Quick Ask)
const quickAskToggle = document.querySelector(".quick-ask-toggle");
const quickAskPanel = document.querySelector("#quick-ask-panel");
const quickAskClose = document.querySelector(".quick-ask-close");
const quickAskForm = document.querySelector("#quick-ask-form");
const quickAskInput = document.querySelector("#quick-ask-input");
const quickAskMessages = document.querySelector("#quick-ask-messages");

if (quickAskToggle && quickAskPanel && quickAskClose && quickAskForm && quickAskInput && quickAskMessages) {
  const doctorRecords = doctorCards.map((card) => ({
    name: card.querySelector("h3")?.textContent.trim() || "",
    specialty: card.querySelector(".doctor-specialty")?.textContent.trim() || ""
  }));
  const serviceRecords = serviceCards.map((service) => ({
    name: service.querySelector("strong")?.textContent.trim() || "",
    searchableText: `${service.textContent} ${service.dataset.search || ""}`.toLowerCase()
  }));
  const contactActions = [
    { href: "tel:+256702124827", label: "Call +256 702 124 827" },
    { href: "tel:+256777305433", label: "Call +256 777 305 433" },
    { href: "mailto:ntindahospitallim@gmail.com", label: "Email Hospital" }
  ];
  const directionsLink = document.querySelector('#locations a[href*="google.com/maps"]');

  const setQuickAskOpen = (isOpen, restoreFocus = false) => {
    quickAskPanel.hidden = !isOpen;
    quickAskToggle.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      quickAskInput.focus();
    } else if (restoreFocus) {
      quickAskToggle.focus();
    }
  };

  const appendQuickAskMessage = (text, sender, actions = []) => {
    const message = document.createElement("div");
    message.className = `quick-ask-message ${sender}`;

    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    message.append(paragraph);

    if (actions.length > 0) {
      const actionList = document.createElement("div");
      actionList.className = "quick-ask-actions";
      actions.forEach((action) => {
        const link = document.createElement("a");
        link.href = action.href;
        link.textContent = action.label;
        if (action.external) {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        }
        actionList.append(link);
      });
      message.append(actionList);
    }

    quickAskMessages.append(message);
    quickAskMessages.scrollTop = quickAskMessages.scrollHeight;
  };

  const getQuickAskAnswer = (question) => {
    const query = question.toLowerCase().replace(/\s+/g, " ");
    const contactReply = {
      text: "You can call Ntinda Hospital or email the reception desk using these direct options.",
      actions: contactActions
    };

    if (/medical emergency|emergency right now|can't breathe|cannot breathe|difficulty breathing|chest pain|stroke|uncontrolled bleeding|seizure|severe allergic reaction/.test(query)) {
      return {
        text: "This website guide is not monitored for emergencies and cannot provide medical advice. For immediate help, proceed to the nearest emergency department."
      };
    }

    if (/medical advice|diagnos|what should i do|treat my|symptoms?|my pain|my fever|should i take|i (?:have|feel|am experiencing).*(?:pain|fever|bleeding|unwell|sick)/.test(query)) {
      return {
        text: "I can only assist with hospital directory information, not symptoms, diagnoses, or treatment advice. Please consult a qualified clinician."
      };
    }

    if (/appointment|book a|booking|schedule/.test(query)) {
      return {
        text: "You can prepare an appointment request using any 'Book Appointment' button on this page, or call our team directly.",
        actions: [
          { href: "#doctors", label: "Browse doctors" },
          ...contactActions
        ]
      };
    }

    if (/contact|phone|telephone|call the|email/.test(query)) {
      return contactReply;
    }

    if (/24\s*[-]?\s*(hour|hours|hr|hrs)|around the clock|visiting hours|opening hours|open now/.test(query)) {
      return {
        text: "Ntinda Hospital operates 24 hours a day. Call reception directly to confirm specific clinic schedules or visiting guidance.",
        actions: contactActions
      };
    }

    if (/where|address|directions|google maps|map|kigowa|kampala|location/.test(query)) {
      const actions = [{ href: "#locations", label: "View location map" }];
      if (directionsLink instanceof HTMLAnchorElement) {
        actions.push({ href: directionsLink.href, label: "Google Maps directions", external: true });
      }
      return {
        text: "Ntinda Hospital Limited is located on Ntinda Kigowa Road in Kampala, Uganda.",
        actions
      };
    }

    const matchedDoctor = doctorRecords.find((doctor) => {
      const name = doctor.name.toLowerCase().replace(/^(dr|sr)\s+/, "");
      return name && query.includes(name);
    });
    if (matchedDoctor) {
      return {
        text: `${matchedDoctor.name} practices in ${matchedDoctor.specialty}. You can book directly from the Medical Team section.`,
        actions: [{ href: "#doctors", label: "View Medical Team" }]
      };
    }

    if (/doctor|doctors|clinician|specialist|nurse|surgeon/.test(query)) {
      const listing = doctorRecords.map((doctor) => `${doctor.name} (${doctor.specialty})`).join("; ");
      return {
        text: `Clinicians listed on this site: ${listing}. Contact reception to confirm current consultation hours.`,
        actions: [{ href: "#doctors", label: "View Medical Team" }]
      };
    }

    if (/portal|billing|bill|insurance|records|price|cost|parking|interpreter/.test(query)) {
      return {
        text: "For billing, accepted insurance, medical records, or visitor amenities, please contact our front desk directly.",
        actions: contactActions
      };
    }

    if (/service|services|specialt|maternity|pregnan|antenatal|postnatal|neonatal|pediatric|paediatric|surgery|physiotherapy|dental|immuni[sz]ation|emergency|eye|ent|internal/.test(query)) {
      const ignoredTerms = new Set(["what", "which", "does", "do", "are", "is", "and", "the", "for", "can", "you", "how", "find", "list", "listed", "available", "offer", "offers", "provide", "provided", "services", "service", "specialty", "specialties", "specialities", "hospital", "about", "include", "includes", "care", "medical", "health"]);
      const terms = query.split(/[^a-z0-9]+/).filter((term) => term.length > 2 && !ignoredTerms.has(term));
      const matches = serviceRecords.filter((service) => terms.some((term) => service.searchableText.includes(term)));
      const relevantServices = matches.length > 0 ? matches : serviceRecords.slice(0, 7);
      if (matches.length === 0 && terms.some((term) => !["care", "medical", "health"].includes(term))) {
        return {
          text: "I couldn't find that specific service in our directory. Contact the hospital directly to confirm availability.",
          actions: [
            { href: "#service-directory", label: "Browse all 18 services" },
            ...contactActions
          ]
        };
      }
      return {
        text: `Hospital services include: ${relevantServices.map((service) => service.name).join(", ")}. Click any service in the directory to request an appointment.`,
        actions: [{ href: "#service-directory", label: "Open Service Directory" }]
      };
    }

    if (/hello|hi\b|help|what can you do/.test(query)) {
      return {
        text: "I can help you find doctors, hospital services, contact details, and directions to Ntinda Hospital. Note that I cannot provide medical advice."
      };
    }

    return {
      text: "Try asking about our doctors, listed services, appointments, contact details, or directions to Ntinda Kigowa Road.",
      actions: contactActions
    };
  };

  const sendQuickAskQuestion = (question) => {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      return;
    }
    appendQuickAskMessage(trimmedQuestion, "user");
    quickAskInput.value = "";
    const answer = getQuickAskAnswer(trimmedQuestion);
    appendQuickAskMessage(answer.text, "assistant", answer.actions || []);
    quickAskInput.focus();
  };

  quickAskToggle.addEventListener("click", () => {
    setQuickAskOpen(quickAskPanel.hidden);
  });
  quickAskClose.addEventListener("click", () => setQuickAskOpen(false, true));
  quickAskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    sendQuickAskQuestion(quickAskInput.value);
  });
  quickAskPanel.querySelector(".quick-ask-suggestions")?.addEventListener("click", (event) => {
    if (event.target instanceof Element) {
      const suggestion = event.target.closest("[data-quick-ask]");
      if (suggestion instanceof HTMLButtonElement) {
        sendQuickAskQuestion(suggestion.dataset.quickAsk || suggestion.textContent || "");
      }
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !quickAskPanel.hidden) {
      setQuickAskOpen(false, true);
    }
  });
}
