// Sign-in records, the feedback form and the inquiry form for this site.
// Writes go to the shared Firestore database in the nexhub-github project,
// namespaced under projects/<slug>/ so each product's data stays separate.
// A failed write never blocks the page: sign-in keeps working and the forms
// report honestly that nothing was stored.
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  addDoc,
  collection,
  doc,
  getFirestore,
  serverTimestamp,
  setDoc,
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

const PROJECT = "nexora";

// Mirrors the maxlength attributes in index.html. The attributes can be
// removed in devtools, so the same limits are enforced here before writing.
const LIMITS = {
  feedback: 2000,
  inquiry: 4000,
  name: 120,
  email: 254,
};

// One submit at a time per form, and no repeat within a short window: a
// double click or a held Enter key must not write the same entry twice.
function createSubmitGuard(waitMs) {
  let busy = false;
  let lastSentAt = 0;
  return {
    begin() {
      const now = Date.now();
      if (busy || now - lastSentAt < waitMs) return false;
      busy = true;
      lastSentAt = now;
      return true;
    },
    end() {
      busy = false;
    },
  };
}

export function initNexData(app, auth) {
  const db = getFirestore(app);

  onAuthStateChanged(auth, async (user) => {
    if (!user) return;
    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          displayName: user.displayName || "",
          email: user.email || "",
          lastSeenAt: serverTimestamp(),
        },
        { merge: true },
      );
      await addDoc(collection(db, "projects", PROJECT, "signins"), {
        uid: user.uid,
        project: PROJECT,
        email: user.email || "",
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.warn(
        "[" + PROJECT + "] Sign-in record was not saved:",
        (error && (error.code || error.message)) || error,
      );
    }
  });

  function setFieldError(field, errorNode, text) {
    if (text) {
      errorNode.textContent = text;
      errorNode.hidden = false;
      field.setAttribute("aria-invalid", "true");
    } else {
      errorNode.textContent = "";
      errorNode.hidden = true;
      field.removeAttribute("aria-invalid");
    }
  }

  function setStatus(statusLine, text, kind) {
    statusLine.textContent = text;
    if (kind) statusLine.dataset.kind = kind;
    else delete statusLine.dataset.kind;
    statusLine.hidden = !text;
  }

  function writeErrorText(code) {
    if (
      code === "permission-denied" ||
      code === "unavailable" ||
      code === "not-found" ||
      code === "failed-precondition"
    ) {
      return "Could not send - the database is not configured yet";
    }
    if (code === "resource-exhausted") {
      return "Could not send - too many requests right now. Try again in a minute.";
    }
    return "Could not send - check your connection and try again";
  }

  // Feedback: a rating from 1 to 5 plus a bounded message, stored under
  // projects/<slug>/feedback. It works without sign-in, like inquiries.
  const feedbackForm = document.querySelector("#feedback-form");
  if (feedbackForm) {
    const ratingInputs = feedbackForm.querySelectorAll('input[name="rating"]');
    const ratingGroup = feedbackForm.querySelector(".rating-field");
    const ratingError = feedbackForm.querySelector("#feedback-rating-error");
    const feedbackMessage = feedbackForm.querySelector("#feedback-message");
    const feedbackMessageError = feedbackForm.querySelector("#feedback-message-error");
    const feedbackCount = feedbackForm.querySelector("#feedback-message-count");
    const feedbackSubmit = feedbackForm.querySelector("#feedback-submit");
    const feedbackStatus = feedbackForm.querySelector("#feedback-status");
    const feedbackSubmitText = feedbackSubmit.textContent;

    function selectedRating() {
      const checked = Array.from(ratingInputs).find((input) => input.checked);
      return checked ? Number(checked.value) : 0;
    }

    function validateRating() {
      if (!selectedRating()) {
        setFieldError(ratingGroup, ratingError, "Choose a rating from 1 to 5.");
        return false;
      }
      setFieldError(ratingGroup, ratingError, "");
      return true;
    }

    function validateFeedbackMessage() {
      const value = feedbackMessage.value.trim();
      if (!value) {
        setFieldError(feedbackMessage, feedbackMessageError, "Write a message.");
        return false;
      }
      if (value.length > LIMITS.feedback) {
        setFieldError(
          feedbackMessage,
          feedbackMessageError,
          "Keep it to " + LIMITS.feedback + " characters or fewer.",
        );
        return false;
      }
      setFieldError(feedbackMessage, feedbackMessageError, "");
      return true;
    }

    function updateFeedbackCount() {
      feedbackCount.textContent = feedbackMessage.value.length + " / " + LIMITS.feedback;
    }

    updateFeedbackCount();

    feedbackMessage.addEventListener("input", function () {
      updateFeedbackCount();
      if (!feedbackMessageError.hidden) validateFeedbackMessage();
    });

    ratingInputs.forEach(function (input) {
      input.addEventListener("change", function () {
        if (!ratingError.hidden) validateRating();
      });
    });

    const feedbackGuard = createSubmitGuard(1500);

    feedbackForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (!feedbackGuard.begin()) return;
      setStatus(feedbackStatus, "", "");

      const ratingOk = validateRating();
      const messageOk = validateFeedbackMessage();
      if (!ratingOk) {
        feedbackGuard.end();
        ratingInputs[0].focus();
        return;
      }
      if (!messageOk) {
        feedbackGuard.end();
        feedbackMessage.focus();
        return;
      }

      feedbackSubmit.disabled = true;
      feedbackSubmit.setAttribute("aria-busy", "true");
      feedbackSubmit.textContent = "Sending...";

      try {
        await addDoc(collection(db, "projects", PROJECT, "feedback"), {
          rating: selectedRating(),
          message: feedbackMessage.value.trim(),
          project: PROJECT,
          createdAt: serverTimestamp(),
        });
        setStatus(feedbackStatus, "Sent - thanks for the feedback", "success");
        feedbackForm.reset();
        updateFeedbackCount();
      } catch (error) {
        const code = (error && error.code) || "";
        setStatus(feedbackStatus, writeErrorText(code), "error");
        console.warn(
          "[" + PROJECT + "] Feedback was not saved:",
          code || (error && error.message) || error,
        );
      } finally {
        feedbackSubmit.disabled = false;
        feedbackSubmit.removeAttribute("aria-busy");
        feedbackSubmit.textContent = feedbackSubmitText;
        feedbackGuard.end();
      }
    });
  }

  const form = document.querySelector("#inquiry-form");
  if (!form) return;

  const nameField = form.querySelector("#inquiry-name");
  const emailField = form.querySelector("#inquiry-email");
  const messageField = form.querySelector("#inquiry-message");
  const submitButton = form.querySelector("#inquiry-submit");
  const statusLine = form.querySelector("#inquiry-status");
  const emailError = form.querySelector("#inquiry-email-error");
  const nameError = form.querySelector("#inquiry-name-error");
  const messageError = form.querySelector("#inquiry-message-error");
  const messageCount = form.querySelector("#inquiry-message-count");
  const submitText = submitButton.textContent;

  function validateEmail() {
    const value = emailField.value.trim();
    if (!value) {
      setFieldError(emailField, emailError, "Enter your email address.");
      return false;
    }
    if (value.length > LIMITS.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setFieldError(emailField, emailError, "Enter a valid email address, like name@example.com.");
      return false;
    }
    setFieldError(emailField, emailError, "");
    return true;
  }

  function validateName() {
    if (nameField.value.trim().length > LIMITS.name) {
      setFieldError(nameField, nameError, "Keep your name to " + LIMITS.name + " characters or fewer.");
      return false;
    }
    setFieldError(nameField, nameError, "");
    return true;
  }

  function validateMessage() {
    const value = messageField.value.trim();
    if (!value) {
      setFieldError(messageField, messageError, "Write a message.");
      return false;
    }
    if (value.length > LIMITS.inquiry) {
      setFieldError(
        messageField,
        messageError,
        "Keep it to " + LIMITS.inquiry + " characters or fewer.",
      );
      return false;
    }
    setFieldError(messageField, messageError, "");
    return true;
  }

  function updateCount() {
    messageCount.textContent = messageField.value.length + " / " + LIMITS.inquiry;
  }

  updateCount();

  messageField.addEventListener("input", function () {
    updateCount();
    if (!messageError.hidden) validateMessage();
  });

  emailField.addEventListener("input", function () {
    if (!emailError.hidden) validateEmail();
  });

  nameField.addEventListener("input", function () {
    if (!nameError.hidden) validateName();
  });

  const inquiryGuard = createSubmitGuard(1500);

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!inquiryGuard.begin()) return;
    setStatus(statusLine, "", "");

    const nameOk = validateName();
    const emailOk = validateEmail();
    const messageOk = validateMessage();
    if (!nameOk) {
      inquiryGuard.end();
      nameField.focus();
      return;
    }
    if (!emailOk) {
      inquiryGuard.end();
      emailField.focus();
      return;
    }
    if (!messageOk) {
      inquiryGuard.end();
      messageField.focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.setAttribute("aria-busy", "true");
    submitButton.textContent = "Sending...";

    try {
      const entry = {
        message: messageField.value.trim(),
        email: emailField.value.trim(),
        createdAt: serverTimestamp(),
        project: PROJECT,
      };
      const nameValue = nameField.value.trim();
      if (nameValue) entry.name = nameValue;

      await addDoc(collection(db, "projects", PROJECT, "inquiries"), entry);
      setStatus(statusLine, "Sent", "success");
      form.reset();
      updateCount();
    } catch (error) {
      const code = (error && error.code) || "";
      setStatus(statusLine, writeErrorText(code), "error");
      console.warn(
        "[" + PROJECT + "] Inquiry was not saved:",
        code || (error && error.message) || error,
      );
    } finally {
      submitButton.disabled = false;
      submitButton.removeAttribute("aria-busy");
      submitButton.textContent = submitText;
      inquiryGuard.end();
    }
  });
}
