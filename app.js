const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".nav");

/* ✔ YOUR REAL EMAILJS CONFIG */
const EMAILJS_PUBLIC_KEY = "_BKnAq0LGNrxWFWfL";
const EMAILJS_SERVICE_ID = "service_yo8t9lz";
const EMAILJS_ENQUIRY_TEMPLATE_ID = "template_82ls36a";
const EMAILJS_BOOKING_TEMPLATE_ID = "template_44yynvd";

/* NAV */
if (menuToggle && siteNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    siteNav.classList.toggle("open", !isOpen);
  });

  siteNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      if (window.innerWidth <= 960) {
        menuToggle.setAttribute("aria-expanded", "false");
        siteNav.classList.remove("open");
      }
    });
  });
}

/* ACCORDION */
document.querySelectorAll("[data-accordion]").forEach((accordion) => {
  const triggers = accordion.querySelectorAll(".accordion-trigger");

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const panel = trigger.parentElement.nextElementSibling;
      const isOpen = trigger.getAttribute("aria-expanded") === "true";

      triggers.forEach((item) => {
        item.setAttribute("aria-expanded", "false");
        item.parentElement.nextElementSibling.hidden = true;
      });

      trigger.setAttribute("aria-expanded", String(!isOpen));
      panel.hidden = isOpen;
    });
  });
});

/* FORM UI HELPERS */
const getFormMessage = (form) => {
  let message = form.querySelector(".form-message");

  if (!message) {
    message = document.createElement("p");
    message.className = "form-message";
    message.setAttribute("aria-live", "polite");
    form.appendChild(message);
  }

  return message;
};

const setFormMessage = (form, text, state) => {
  const message = getFormMessage(form);
  message.textContent = text;
  message.dataset.state = state;
};

const clearFormMessage = (form) => {
  const message = getFormMessage(form);
  message.textContent = "";
  delete message.dataset.state;
};

const setFormPendingState = (form, pending) => {
  form.querySelectorAll("button").forEach((btn) => (btn.disabled = pending));
  form.classList.toggle("is-submitting", pending);
};

/* ✔ EMAILJS INIT (FIXED FOR v4) */
if (typeof emailjs !== "undefined") {
  emailjs.init({
    publicKey: EMAILJS_PUBLIC_KEY
  });
}

/* SEND FUNCTION */
const sendWithEmailJs = (templateId, templateParams) => {
  console.log("SENDING EMAILJS REQUEST:", templateId, templateParams);

  return emailjs.send(EMAILJS_SERVICE_ID, templateId, templateParams);
};

/* FORMATTERS */
const formatBookingDate = (value) => {
  if (!value) return "";

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric"
      }).format(date);
};

const formatBookingTime = (value) => {
  if (!value) return "";

  const [h, m] = value.split(":");
  if (!h || !m) return value;

  const date = new Date();
  date.setHours(Number(h), Number(m), 0, 0);

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
};

/* PAYLOADS */
const buildEnquiryParams = (form) => ({
  user_name: form.elements.user_name.value.trim(),
  user_email: form.elements.user_email.value.trim(),
  user_message: `Hello ${form.elements.user_name.value.trim()}, your enquiry has been received. We will contact you soon.`
});

const buildBookingParams = (form) => ({
  user_name: form.elements.user_name.value.trim(),
  user_email: form.elements.user_email.value.trim(),
  booking_date: formatBookingDate(form.elements.booking_date.value),
  booking_time: formatBookingTime(form.elements.booking_time.value)
});

const resetMultiStepForm = (form) => {
  form.reset();

  if (typeof form.resetSteps === "function") {
    form.resetSteps();
  }
};

/* ENQUIRY */
const attachEnquiryHandler = (form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    clearFormMessage(form);
    setFormPendingState(form, true);

    try {
      await sendWithEmailJs(
        EMAILJS_ENQUIRY_TEMPLATE_ID,
        buildEnquiryParams(form)
      );

      setFormMessage(form, "Email sent successfully.", "success");
      form.reset();
    } catch (error) {
      console.error(error);
      setFormMessage(form, error.message, "error");
    } finally {
      setFormPendingState(form, false);
    }
  });
};

/* BOOKING */
const attachBookingHandler = (form) => {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (typeof form.validateCurrentStep === "function" && !form.validateCurrentStep()) {
      return;
    }

    clearFormMessage(form);
    setFormPendingState(form, true);

    try {
      await sendWithEmailJs(
        EMAILJS_BOOKING_TEMPLATE_ID,
        buildBookingParams(form)
      );

      setFormMessage(form, "Email sent successfully.", "success");
      resetMultiStepForm(form);
    } catch (error) {
      console.error(error);
      setFormMessage(form, error.message || "Failed to send the booking email. Please try again.", "error");
    } finally {
      setFormPendingState(form, false);
    }
  });
};

document.querySelectorAll("[data-multi-step]").forEach((form) => {
  const steps = Array.from(form.querySelectorAll("[data-step]"));
  const nextButton = form.querySelector("[data-next]");
  const prevButton = form.querySelector("[data-prev]");
  const submitButton = form.querySelector("[data-submit]");
  const dots = form.closest(".form-card")?.querySelectorAll(".step-dot") || [];
  let currentStep = 0;

  const updateSteps = () => {
    steps.forEach((step, index) => {
      step.hidden = index !== currentStep;
    });

    dots.forEach((dot, index) => {
      dot.classList.toggle("active", index === currentStep);
    });

    if (prevButton) {
      prevButton.hidden = currentStep === 0;
    }

    if (nextButton) {
      nextButton.hidden = currentStep === steps.length - 1;
    }

    if (submitButton) {
      submitButton.hidden = currentStep !== steps.length - 1;
    }
  };

  const validateCurrentStep = () => {
    const fields = steps[currentStep]?.querySelectorAll("input, select, textarea") || [];

    for (const field of fields) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }

    return true;
  };

  if (nextButton) {
    nextButton.addEventListener("click", () => {
      if (!validateCurrentStep()) {
        return;
      }

      currentStep += 1;
      updateSteps();
    });
  }

  if (prevButton) {
    prevButton.addEventListener("click", () => {
      currentStep -= 1;
      updateSteps();
    });
  }

  form.validateCurrentStep = validateCurrentStep;
  form.resetSteps = () => {
    currentStep = 0;
    updateSteps();
  };

  updateSteps();
});

/* INIT FORMS */
const enquiryForm = document.querySelector("#enquiry-form");
const bookingForm = document.querySelector("#booking-form");

if (enquiryForm) attachEnquiryHandler(enquiryForm);
if (bookingForm) attachBookingHandler(bookingForm);
