const form = document.getElementById("subscription-form");
const statusDiv = document.getElementById("form-status");
const submitBtn = form?.querySelector('button[type="submit"]');
const emailInput = document.getElementById("email-input");
const turnstileContainer = document.getElementById("turnstile-widget");

if (form && statusDiv && submitBtn && emailInput && turnstileContainer) {
  let turnstileToken = "";
  let turnstileWidgetId = null;
  let pendingSubmit = false;
  let needsReset = false;

  function resetTurnstile() {
    turnstileToken = "";
    pendingSubmit = false;
    needsReset = false;
    submitBtn.disabled = false;
    turnstileContainer.style.marginTop = "";
    if (turnstileWidgetId !== null && window.turnstile) {
      window.turnstile.reset(turnstileWidgetId);
    }
  }

  async function submitSubscription() {
    if (!turnstileToken) {
      submitBtn.disabled = false;
      return;
    }

    submitBtn.disabled = true;
    statusDiv.textContent = "";
    statusDiv.className = "status-message";

    try {
      const response = await fetch("https://api.priyavr.at/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailInput.value,
          referrer: window.location.pathname,
          "cf-turnstile-response": turnstileToken,
        }),
      });

      if (response.ok) {
        statusDiv.textContent = "Thanks for subscribing!";
        form.querySelector(".form-group").style.display = "none";
      } else {
        statusDiv.textContent =
          response.status === 400
            ? "Please enter a valid email address."
            : "Something went wrong. Please try again.";
        // Turnstile tokens are single-use, so reset before allowing retry
        resetTurnstile();
      }
    } catch (error) {
      console.error("Error:", error);
      statusDiv.textContent = "Something went wrong. Please try again.";
      resetTurnstile();
    }
  }

  function startChallenge() {
    turnstileContainer.style.marginTop = "0.5rem";
    if (needsReset) {
      needsReset = false;
      window.turnstile.reset(turnstileWidgetId);
    }
    window.turnstile.execute(turnstileWidgetId);
  }

  function renderTurnstile() {
    if (turnstileWidgetId !== null || !window.turnstile) {
      return;
    }

    turnstileWidgetId = window.turnstile.render("#turnstile-widget", {
      sitekey: "0x4AAAAAAGzoPXfmlBZVJWns",
      action: "subscribe",
      size: "flexible",
      execution: "execute",
      appearance: "execute",
      callback: function (token) {
        turnstileToken = token;
        if (pendingSubmit) {
          pendingSubmit = false;
          void submitSubscription();
        }
      },
      "expired-callback": function () {
        turnstileToken = "";
        pendingSubmit = false;
        submitBtn.disabled = false;
      },
      "error-callback": function () {
        turnstileToken = "";
        pendingSubmit = false;
        needsReset = true;
        submitBtn.disabled = false;
        statusDiv.textContent = "Verification failed. Please retry.";
      },
    });

    if (pendingSubmit) {
      startChallenge();
    }
  }

  window.onTurnstileLoad = renderTurnstile;
  if (window.turnstile) {
    renderTurnstile();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    if (turnstileToken) {
      void submitSubscription();
      return;
    }

    pendingSubmit = true;
    submitBtn.disabled = true;
    statusDiv.textContent = "";
    statusDiv.className = "status-message";

    if (turnstileWidgetId !== null && window.turnstile) {
      startChallenge();
    } else {
      statusDiv.textContent = "Loading verification...";
    }
  });
}
