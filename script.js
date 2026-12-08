
/* ==========================================
   WELLNEST COMMUNITY WELLBEING HUB
   Navigation, Services, Events and Booking
========================================== */

document.addEventListener("DOMContentLoaded", function () {

    // MOBILE NAVIGATION
    const menuToggle = document.querySelector(".menu-toggle");
    const mainNavigation = document.getElementById("main-navigation");

    if (menuToggle && mainNavigation) {
        menuToggle.addEventListener("click", function () {
            const open = mainNavigation.classList.toggle("is-open");
            menuToggle.setAttribute("aria-expanded", String(open));
        });

        mainNavigation.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                mainNavigation.classList.remove("is-open");
                menuToggle.setAttribute("aria-expanded", "false");
            });
        });
    }

    // MATCH FILTERS TO THE ACTUAL HTML
    function setupFilters(settings) {
        const searchInput = document.querySelector(settings.search);
        const buttons = document.querySelectorAll(settings.buttons);
        const cards = document.querySelectorAll(settings.cards);
        const results = document.querySelector(settings.results);
        const emptyMessage = document.querySelector(settings.empty);

        if (!cards.length) return;

        let activeCategory = "all";

        function applyFilters() {
            const query = searchInput
                ? searchInput.value.trim().toLowerCase()
                : "";

            let count = 0;

            cards.forEach(function (card) {
                const category = (
                    card.getAttribute(settings.categoryAttribute) || ""
                ).toLowerCase();

                const content = (
                    card.textContent + " " + (card.dataset.keywords || "")
                ).toLowerCase();

                const matchesCategory =
                    activeCategory === "all" ||
                    category === activeCategory;

                const matchesSearch = content.includes(query);

                card.hidden = !(matchesCategory && matchesSearch);

                if (!card.hidden) count++;
            });

            if (results) {
                results.textContent =
                    `Showing ${count} ${settings.noun}${count === 1 ? "" : "s"}`;
            }

            if (emptyMessage) {
                emptyMessage.hidden = count !== 0;
            }
        }

        if (searchInput) {
            searchInput.addEventListener("input", applyFilters);
        }

        buttons.forEach(function (button) {
            button.addEventListener("click", function () {
                activeCategory = (
                    button.dataset.filter ||
                    button.dataset.eventFilter ||
                    "all"
                ).toLowerCase();

                buttons.forEach(function (other) {
                    const selected = other === button;
                    other.classList.toggle("active", selected);
                    other.setAttribute("aria-pressed", String(selected));
                });

                applyFilters();
            });
        });

        applyFilters();
    }

    // SERVICES PAGE
    setupFilters({
        search: "#service-search",
        buttons: ".filter-btn[data-filter]",
        cards: ".directory-card[data-category]",
        categoryAttribute: "data-category",
        results: "#service-results",
        empty: "#no-services",
        noun: "service"
    });

    // EVENTS PAGE
    setupFilters({
        search: "#event-search",
        buttons: ".event-filter-btn[data-event-filter]",
        cards: ".event-page-card[data-event-category]",
        categoryAttribute: "data-event-category",
        results: "#event-results",
        empty: "#no-events",
        noun: "event"
    });
});

/* ==========================================
   SUPABASE BOOKING SYSTEM
========================================== */

document.addEventListener("DOMContentLoaded", function () {

    const BOOKING_API =
        "https://dprwxfvaawonwdaxjzyp.supabase.co/functions/v1/wellnest-booking";

    const bookingForm = document.getElementById("wellnest-booking-form");

    if (!bookingForm) return;

    const nameInput = document.getElementById("booking-name");
    const emailInput = document.getElementById("booking-email");
    const phoneInput = document.getElementById("booking-phone");
    const eventInput = document.getElementById("booking-event");
    const dateInput = document.getElementById("booking-date");
    const timeInput = document.getElementById("booking-time");
    const attendeesInput = document.getElementById("booking-attendees");
    const consentInput = document.getElementById("booking-consent");

    const availabilityMessage =
        document.getElementById("booking-availability");
    const errorMessage = document.getElementById("booking-error");
    const submitButton = document.getElementById("booking-submit");

    const confirmation = document.getElementById("booking-confirmation");
    const confirmationDetails =
        document.getElementById("booking-confirmation-details");
    const bookAnotherButton = document.getElementById("book-another");

    const summaryEvent = document.getElementById("summary-event");
    const summaryDate = document.getElementById("summary-date");
    const summaryTime = document.getElementById("summary-time");
    const summaryLocation = document.getElementById("summary-location");
    const summaryAttendees = document.getElementById("summary-attendees");

    const events = {
        "mindfulness-workshop": {
            name: "Mindfulness & Relaxation Workshop",
            location: "WellNest Community Hub"
        },
        "community-fitness": {
            name: "Morning Community Fitness",
            location: "WellNest Community Hub"
        },
        "family-fun": {
            name: "Family Fun & Wellbeing Day",
            location: "WellNest Community Hub"
        },
        "self-care": {
            name: "Self-Care & Wellbeing Session",
            location: "WellNest Community Hub"
        },
        "walking-group": {
            name: "Community Walking Group",
            location: "WellNest Community Hub"
        },
        "connection-day": {
            name: "Community Connection Day",
            location: "WellNest Community Hub"
        }
    };

    let checking = false;
    let submitting = false;
    let availabilityState = "unknown";
    let checkedSlot = "";
    let requestVersion = 0;

    function today() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function currentTime() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, "0");
        const minutes = String(now.getMinutes()).padStart(2, "0");
        return `${hours}:${minutes}`;
    }

    function formatDate(value) {
        if (!value) return "Not selected";

        const parts = value.split("-");
        if (parts.length !== 3) return value;

        const date = new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            Number(parts[2])
        );

        return date.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function formatTime(value) {
        if (!value) return "Not selected";

        const parts = value.split(":");
        const date = new Date();

        date.setHours(Number(parts[0]), Number(parts[1]), 0, 0);

        return date.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });
    }

    function updateLimits() {
        if (!dateInput || !timeInput) return;

        dateInput.min = today();

        if (dateInput.value === today()) {
            timeInput.min = currentTime();
        } else {
            timeInput.removeAttribute("min");
        }
    }

    function selectedSlot() {
        return {
            event_id: eventInput ? eventInput.value : "",
            booking_date: dateInput ? dateInput.value : "",
            booking_time: timeInput ? timeInput.value : ""
        };
    }

    function slotKey(slot) {
        return [
            slot.event_id,
            slot.booking_date,
            slot.booking_time
        ].join("|");
    }

    function slotComplete(slot) {
        return Boolean(
            slot.event_id &&
            slot.booking_date &&
            slot.booking_time
        );
    }

    function isFutureSlot(slot) {
        if (!slotComplete(slot)) return false;

        const chosenDateTime = new Date(
            `${slot.booking_date}T${slot.booking_time}:00`
        );

        return (
            !Number.isNaN(chosenDateTime.getTime()) &&
            chosenDateTime.getTime() > Date.now()
        );
    }

    function updateSummary() {
        const slot = selectedSlot();
        const selectedEvent = events[slot.event_id];

        if (summaryEvent) {
            summaryEvent.textContent = selectedEvent
                ? selectedEvent.name
                : "Select an event";
        }

        if (summaryDate) {
            summaryDate.textContent = formatDate(slot.booking_date);
        }

        if (summaryTime) {
            summaryTime.textContent = formatTime(slot.booking_time);
        }

        if (summaryLocation) {
            summaryLocation.textContent = selectedEvent
                ? selectedEvent.location
                : "To be confirmed";
        }

        if (summaryAttendees) {
            summaryAttendees.textContent = attendeesInput
                ? attendeesInput.value || "1"
                : "1";
        }
    }

    function showError(message) {
        if (!errorMessage) return;

        errorMessage.textContent = message;
        errorMessage.hidden = false;
    }

    function clearError() {
        if (!errorMessage) return;

        errorMessage.textContent = "";
        errorMessage.hidden = true;
    }

    function updateSubmitButton() {
        if (!submitButton) return;

        const canSubmit =
            !checking &&
            !submitting &&
            availabilityState === "available" &&
            checkedSlot === slotKey(selectedSlot());

        submitButton.disabled = !canSubmit;

        submitButton.textContent = submitting
            ? "Confirming Booking..."
            : "Confirm Booking →";
    }

    function setAvailability(message, state = "unknown") {
        availabilityState = state;

        if (availabilityMessage) {
            availabilityMessage.textContent = message;

            if (state === "available") {
                availabilityMessage.style.color = "#167347";
            } else if (
                state === "unavailable" ||
                state === "error"
            ) {
                availabilityMessage.style.color = "#b42318";
            } else {
                availabilityMessage.style.color = "#555555";
            }
        }

        updateSubmitButton();
    }

    async function apiRequest(payload) {
        let response;

        try {
            response = await fetch(BOOKING_API, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });
        } catch (error) {
            throw new Error(
                "Cannot connect to the booking server. " +
                "Please check your internet connection."
            );
        }

        let result = {};

        try {
            result = await response.json();
        } catch (error) {
            throw new Error(
                "The booking server returned an invalid response."
            );
        }

        if (!response.ok) {
            const error = new Error(
                result.error ||
                result.message ||
                "The booking request failed."
            );

            error.status = response.status;
            throw error;
        }

        return result;
    }

    async function checkAvailability() {
        const currentVersion = ++requestVersion;
        const slot = selectedSlot();

        checkedSlot = "";
        clearError();
        updateSummary();
        updateLimits();

        if (!slotComplete(slot)) {
            checking = false;

            setAvailability(
                "Select an event, date and time to check availability.",
                "unknown"
            );

            return;
        }

        if (!isFutureSlot(slot)) {
            checking = false;

            setAvailability(
                "Please select a future date and time.",
                "unavailable"
            );

            return;
        }

        checking = true;

        setAvailability(
            "Checking availability...",
            "checking"
        );

        try {
            const result = await apiRequest({
                action: "check",
                event_id: slot.event_id,
                booking_date: slot.booking_date,
                booking_time: slot.booking_time
            });

            if (currentVersion !== requestVersion) return;

            checkedSlot = slotKey(slot);

            if (result.available === true) {
                setAvailability(
                    "This time slot is available.",
                    "available"
                );
            } else {
                setAvailability(
                    "This time slot is already booked. " +
                    "Please choose another date or time.",
                    "unavailable"
                );
            }

        } catch (error) {
            if (currentVersion !== requestVersion) return;

            checkedSlot = "";

            setAvailability(
                "Unable to check availability. " +
                "Change your selection to try again.",
                "error"
            );

            showError(error.message);

            console.error("WellNest availability error:", error);

        } finally {
            if (currentVersion === requestVersion) {
                checking = false;
                updateSubmitButton();
            }

        }
    }

    // UPDATE AVAILABILITY WHEN SELECTIONS CHANGE
    if (eventInput) {
        eventInput.addEventListener("change", checkAvailability);
    }

    if (dateInput) {
        dateInput.addEventListener("change", function () {
            updateLimits();
            checkAvailability();
        });
    }

    if (timeInput) {
        timeInput.addEventListener("change", checkAvailability);
    }

    if (attendeesInput) {
        attendeesInput.addEventListener("change", updateSummary);
    }

    // PRESELECT EVENT FROM EVENTS PAGE URL
    const urlParams = new URLSearchParams(window.location.search);
    const requestedEvent = urlParams.get("event");

    if (
        requestedEvent &&
        events[requestedEvent] &&
        eventInput
    ) {
        eventInput.value = requestedEvent;
    }

    // SUBMIT BOOKING
    bookingForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        clearError();

        if (submitting || checking) return;

        if (!bookingForm.reportValidity()) return;

        const slot = selectedSlot();

        if (!slotComplete(slot) || !isFutureSlot(slot)) {
            showError("Please choose a valid future date and time.");
            return;
        }

        if (
            availabilityState !== "available" ||
            checkedSlot !== slotKey(slot)
        ) {
            showError("Please check availability before booking.");
            return;
        }

        if (consentInput && !consentInput.checked) {
            showError("Please agree to the booking terms.");
            return;
        }

        submitting = true;
        updateSubmitButton();

        try {
            const result = await apiRequest({
                action: "book",
                event_id: slot.event_id,
                booking_date: slot.booking_date,
                booking_time: slot.booking_time,
                full_name: nameInput
                    ? nameInput.value.trim()
                    : "",
                email: emailInput
                    ? emailInput.value.trim()
                    : "",
                phone: phoneInput
                    ? phoneInput.value.trim()
                    : "",
                attendees: attendeesInput
                    ? Number(attendeesInput.value)
                    : 1
            });

            if (!result.success) {
                throw new Error(
                    "The booking could not be confirmed."
                );
            }

            const selectedEvent = events[slot.event_id];

            if (confirmationDetails) {
                confirmationDetails.textContent = "";

                const details = [
                    [
                        "Event",
                        selectedEvent
                            ? selectedEvent.name
                            : slot.event_id
                    ],
                    ["Date", formatDate(slot.booking_date)],
                    ["Time", formatTime(slot.booking_time)],
                    [
                        "Attendees",
                        attendeesInput
                            ? attendeesInput.value
                            : "1"
                    ]
                ];

                if (result.booking_id) {
                    details.push([
                        "Booking Reference",
                        result.booking_id
                    ]);
                }

                details.forEach(function (item) {
                    const paragraph = document.createElement("p");
                    const label = document.createElement("strong");

                    label.textContent = item[0] + ": ";

                    paragraph.appendChild(label);

                    paragraph.appendChild(
                        document.createTextNode(item[1])
                    );

                    confirmationDetails.appendChild(paragraph);
                });
            }

            bookingForm.hidden = true;

            if (confirmation) {
                confirmation.hidden = false;

                confirmation.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

            availabilityState = "unavailable";
            checkedSlot = "";

        } catch (error) {
            if (error.status === 409) {
                checkedSlot = "";

                setAvailability(
                    "This time slot is already booked. " +
                    "Please choose another date or time.",
                    "unavailable"
                );
            }

            showError(error.message);

            console.error("WellNest booking error:", error);

        } finally {
            submitting = false;
            updateSubmitButton();
        }
    });

    // BOOK ANOTHER SESSION
    if (bookAnotherButton) {
        bookAnotherButton.addEventListener("click", function () {

            bookingForm.reset();

            if (confirmation) {
                confirmation.hidden = true;
            }

            bookingForm.hidden = false;

            if (confirmationDetails) {
                confirmationDetails.textContent = "";
            }

            clearError();

            checkedSlot = "";
            availabilityState = "unknown";
            checking = false;
            submitting = false;

            requestVersion++;

            updateLimits();
            updateSummary();

            setAvailability(
                "Select an event, date and time to check availability.",
                "unknown"
            );

            bookingForm.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });
    }

    // INITIALIZE BOOKING PAGE
    updateLimits();
    updateSummary();

    if (confirmation) {
        confirmation.hidden = true;
    }

    clearError();

    checkAvailability();

});
