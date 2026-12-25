/* ==========================================================================
   QuickAid — Ambulance Booking, User Dashboard & Map Logic
   Pure HTML, CSS, Vanilla JavaScript + OpenStreetMap (Leaflet.js)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  // ------------------------------------------------------------------------
  // 1. Hospitals, Ambulances & First-Aid Data
  // ------------------------------------------------------------------------
  const HOSPITALS = [
    {
      id: "h1",
      name: "City Heart & Trauma Institute",
      address: "Sector 14, Central Medical Ring Road",
      phone: "+1 (800) 555-2011",
      distanceKm: 1.8,
      bedsAvailable: 9,
      specialties: ["Trauma", "Cardiac", "24/7 Care"],
      lat: 28.6165,
      lng: 77.2115,
    },
    {
      id: "h2",
      name: "Apollo Care Multispecialty Hospital",
      address: "45 Health Plaza, North Avenue",
      phone: "+1 (800) 555-2044",
      distanceKm: 2.6,
      bedsAvailable: 14,
      specialties: ["Cardiac", "ICU", "24/7 Care"],
      lat: 28.6228,
      lng: 77.2242,
    },
    {
      id: "h3",
      name: "Metro LifeLine Emergency Center",
      address: "112 Express Highway, East Zone",
      phone: "+1 (800) 555-2088",
      distanceKm: 3.4,
      bedsAvailable: 6,
      specialties: ["Trauma", "Neurology", "24/7 Care"],
      lat: 28.6062,
      lng: 77.2268,
    },
    {
      id: "h4",
      name: "St. Jude Children & General Hospital",
      address: "18 Parkview Lane, South Block",
      phone: "+1 (800) 555-2099",
      distanceKm: 4.1,
      bedsAvailable: 11,
      specialties: ["Pediatric", "Baby Care", "24/7 Care"],
      lat: 28.6048,
      lng: 77.2012,
    },
  ];

  const AMBULANCE_FLEET = [
    { id: "QA-104", type: "ALS", driver: "Rajesh Verma", phone: "+91 98100 11223", eta: "8–10 mins", lat: 28.6182, lng: 77.2165 },
    { id: "QA-209", type: "BLS", driver: "Anil Kumar", phone: "+91 98100 33445", eta: "7–9 mins", lat: 28.6095, lng: 77.2058 },
    { id: "QA-312", type: "Neonatal", driver: "Priya Nair", phone: "+91 98100 55667", eta: "9–12 mins", lat: 28.6112, lng: 77.2219 },
    { id: "QA-418", type: "Transport", driver: "Suresh Patel", phone: "+91 98100 77889", eta: "10–12 mins", lat: 28.6211, lng: 77.2045 },
  ];

  const FIRST_AID_GUIDES = {
    cpr: {
      title: "If Someone Is Unresponsive (CPR)",
      steps: [
        "Check if the person responds or is breathing. Call 108 or tap Emergency Help right away.",
        "Lay the person flat on their back on a firm floor.",
        "Place one hand on the center of their chest and your other hand on top.",
        "Push down firmly and steadily about 2 times every second.",
        "Keep going until the ambulance team arrives and takes over.",
      ],
      warning: "Do not leave an unconscious person alone. Keep your phone on speaker while calling 108.",
    },
    bleeding: {
      title: "To Slow Heavy Bleeding",
      steps: [
        "Use a clean cloth, towel, or bandage.",
        "Press firmly directly over the bleeding area.",
        "If blood soaks through, place another clean cloth on top without lifting the first one.",
        "Raise the injured arm or leg gently if there is no broken bone.",
        "Keep the person calm and warm until the ambulance arrives.",
      ],
      warning: "If an object is stuck in the wound, do not pull it out—press gently around it.",
    },
    choking: {
      title: "If Someone Is Choking",
      steps: [
        "Ask if they can speak or cough. If they cannot breathe, help immediately.",
        "Stand behind them and give up to 5 firm pats between the shoulder blades.",
        "If still blocked, wrap your arms around their waist and press inward and upward 5 times.",
        "Repeat 5 back pats and 5 waist presses until the airway clears.",
        "If they faint, lay them down gently and begin chest presses.",
      ],
      warning: "For babies under 1 year old, use gentle back pats only—never press the stomach.",
    },
    burns: {
      title: "For Fire or Heat Burns",
      steps: [
        "Move the person safely away from the heat source.",
        "Run cool (not ice-cold) tap water gently over the burn for 15 to 20 minutes.",
        "Remove rings, watches, or loose items near the burn before swelling starts.",
        "Cover the area loosely with a clean, non-stick cloth.",
        "Keep the person comfortable until medical help arrives.",
      ],
      warning: "Never put ice, butter, oil, or toothpaste on a burn.",
    },
  };

  // ------------------------------------------------------------------------
  // 2. State & DOM Elements
  // ------------------------------------------------------------------------
  const STORAGE_KEY = "quickaid_bookings";
  const ACTIVE_BOOKING_KEY = "quickaid_active_booking_id";

  let userCoords = { lat: 28.6139, lng: 77.2090 };
  let selectedLocationLabel = "Default Demo Area (28.6139, 77.2090)";
  let activeHospitalFilter = "all";
  let selectedHospitalId = null;
  let currentViewedBookingId = null;

  // Leaflet Map references
  let map = null;
  let userMarker = null;
  let trackingLine = null;
  let hospitalMarkers = {};
  let ambulanceMarkers = {};

  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  const navLinks = document.querySelectorAll(".nav-link");

  const bookingFormWrapper = document.getElementById("bookingFormWrapper");
  const bookingForm = document.getElementById("bookingForm");
  const quickBookModal = document.getElementById("quickBookModal");
  const modalBookingForm = document.getElementById("modalBookingForm");
  const modalConfirmationView = document.getElementById("modalConfirmationView");
  const closeBookingModalBtn = document.getElementById("closeBookingModalBtn");
  const modalDetectGpsBtn = document.getElementById("modalDetectGpsBtn");
  const modalPatientNameInput = document.getElementById("modalPatientName");
  const modalPatientPhoneInput = document.getElementById("modalPatientPhone");
  const modalPickupLocationInput = document.getElementById("modalPickupLocation");
  const modalEmergencyTypeSelect = document.getElementById("modalEmergencyType");
  const modalDestinationHospitalSelect = document.getElementById("modalDestinationHospital");
  const modalConfirmBookingId = document.getElementById("modalConfirmBookingId");
  const modalConfirmStatus = document.getElementById("modalConfirmStatus");
  const modalConfirmPatient = document.getElementById("modalConfirmPatient");
  const modalConfirmPhone = document.getElementById("modalConfirmPhone");
  const modalConfirmPickup = document.getElementById("modalConfirmPickup");
  const modalConfirmEmergency = document.getElementById("modalConfirmEmergency");
  const modalConfirmHospital = document.getElementById("modalConfirmHospital");
  const modalGoDashboardBtn = document.getElementById("modalGoDashboardBtn");
  const modalBookAnotherBtn = document.getElementById("modalBookAnotherBtn");
  const modalDoneBtn = document.getElementById("modalDoneBtn");
  const openBookingModalBtns = document.querySelectorAll(".open-booking-modal-btn");
  const bookingConfirmationScreen = document.getElementById("bookingConfirmationScreen");
  const confirmScreenMessage = document.getElementById("confirmScreenMessage");
  const confirmScreenBookingId = document.getElementById("confirmScreenBookingId");
  const confirmScreenStatus = document.getElementById("confirmScreenStatus");
  const confirmScreenEta = document.getElementById("confirmScreenEta");
  const confirmScreenPatient = document.getElementById("confirmScreenPatient");
  const confirmScreenPickup = document.getElementById("confirmScreenPickup");
  const confirmScreenHospital = document.getElementById("confirmScreenHospital");
  const confirmTrackBtn = document.getElementById("confirmTrackBtn");
  const bookAnotherBtn = document.getElementById("bookAnotherBtn");

  const heroSosBtn = document.getElementById("heroSosBtn");
  const oneClickSosBtn = document.getElementById("oneClickSosBtn");
  const detectGpsBtn = document.getElementById("detectGpsBtn");
  const patientNameInput = document.getElementById("patientName");
  const patientPhoneInput = document.getElementById("patientPhone");
  const emergencyTypeSelect = document.getElementById("emergencyType");
  const patientCountInput = document.getElementById("patientCount");
  const pickupLocationInput = document.getElementById("pickupLocation");
  const gpsStatusText = document.getElementById("gpsStatusText");
  const destinationHospitalSelect = document.getElementById("destinationHospital");
  const emergencyNoteInput = document.getElementById("emergencyNote");

  const statusEmptyState = document.getElementById("statusEmptyState");
  const statusActiveState = document.getElementById("statusActiveState");
  const bookingStatusBadge = document.getElementById("bookingStatusBadge");
  const bookingRefId = document.getElementById("bookingRefId");
  const bookingConfirmationBanner = document.getElementById("bookingConfirmationBanner");
  const confirmationMessageText = document.getElementById("confirmationMessageText");
  const assignedUnitName = document.getElementById("assignedUnitName");
  const assignedDriverInfo = document.getElementById("assignedDriverInfo");
  const liveEtaValue = document.getElementById("liveEtaValue");
  const summaryBookingId = document.getElementById("summaryBookingId");
  const summaryStatus = document.getElementById("summaryStatus");
  const summaryPatient = document.getElementById("summaryPatient");
  const summaryPhone = document.getElementById("summaryPhone");
  const summaryEmergencyType = document.getElementById("summaryEmergencyType");
  const summaryType = document.getElementById("summaryType");
  const summaryPatientCount = document.getElementById("summaryPatientCount");
  const summaryPickup = document.getElementById("summaryPickup");
  const summaryHospital = document.getElementById("summaryHospital");
  const summaryMessage = document.getElementById("summaryMessage");
  const summaryCreatedAt = document.getElementById("summaryCreatedAt");
  const trackAmbulanceBtn = document.getElementById("trackAmbulanceBtn");
  const cancelBookingBtn = document.getElementById("cancelBookingBtn");
  const resetBookingBtn = document.getElementById("resetBookingBtn");

  const savedBookingsList = document.getElementById("savedBookingsList");
  const bookingLookupInput = document.getElementById("bookingLookupInput");
  const clearAllBookingsBtn = document.getElementById("clearAllBookingsBtn");

  const trackingStatusBanner = document.getElementById("trackingStatusBanner");
  const trackingBannerTitle = document.getElementById("trackingBannerTitle");
  const trackingBannerText = document.getElementById("trackingBannerText");
  const closeTrackingBannerBtn = document.getElementById("closeTrackingBannerBtn");

  const hospitalSearchInput = document.getElementById("hospitalSearchInput");
  const filterChips = document.querySelectorAll(".filter-chips .chip");
  const hospitalListEl = document.getElementById("hospitalList");
  const demoAmbulanceListEl = document.getElementById("demoAmbulanceList");
  const mapDetectLocationBtn = document.getElementById("mapDetectLocationBtn");
  const useSelectedLocationBtn = document.getElementById("useSelectedLocationBtn");
  const selectedLocationDisplay = document.getElementById("selectedLocationDisplay");
  const mapLocationStatus = document.getElementById("mapLocationStatus");

  const aidTabs = document.querySelectorAll(".aid-tab");
  const aidContentEl = document.getElementById("aidContent");
  const contactForm = document.getElementById("contactForm");
  const toastContainer = document.getElementById("toastContainer");
  const currentYearEl = document.getElementById("currentYear");

  if (currentYearEl) {
    currentYearEl.textContent = new Date().getFullYear();
  }

  // ------------------------------------------------------------------------
  // 3. Simple Toast Messages
  // ------------------------------------------------------------------------
  function showToast(message, variant = "info") {
    if (!toastContainer) return;
    const toast = document.createElement("div");
    toast.className = `toast ${variant}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 4200);
  }

  // ------------------------------------------------------------------------
  // 4. Mobile Menu & Active Navigation Links
  // ------------------------------------------------------------------------
  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const sections = document.querySelectorAll("main section[id]");
  window.addEventListener("scroll", () => {
    const scrollPos = window.scrollY + 130;
    sections.forEach((sec) => {
      const top = sec.offsetTop;
      const height = sec.offsetHeight;
      const id = sec.getAttribute("id");
      if (scrollPos >= top && scrollPos < top + height) {
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
        });
      }
    });
  });

  // ------------------------------------------------------------------------
  // 5. Ambulance Type Cards & Service Selection Buttons
  // ------------------------------------------------------------------------
  const typeOptions = document.querySelectorAll(".type-option");

  function selectAmbulanceType(typeValue) {
    typeOptions.forEach((option) => {
      const radio = option.querySelector('input[type="radio"]');
      const match = radio && radio.value === typeValue;
      option.classList.toggle("active", Boolean(match));
      if (match) radio.checked = true;
    });
  }

  typeOptions.forEach((option) => {
    option.addEventListener("click", () => {
      const radio = option.querySelector('input[type="radio"]');
      if (radio) selectAmbulanceType(radio.value);
    });
  });

  document.querySelectorAll(".select-service-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chosenType = btn.dataset.type || "BLS";
      showBookingFormView();
      selectAmbulanceType(chosenType);
      document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
      showToast("Ambulance type selected. Please enter your pickup details.", "success");
    });
  });

  // ------------------------------------------------------------------------
  // 6. Current Location Detection & Distance Calculation (Browser Geolocation)
  // ------------------------------------------------------------------------
  const DEMO_BASE_CENTER = { lat: 28.6139, lng: 77.2090 };

  function calculateDistanceKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371; // Earth radius in km
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
  }

  function repositionDemoMarkersAround(centerLat, centerLng) {
    HOSPITALS.forEach((h) => {
      if (typeof h.offsetLat !== "number") {
        h.offsetLat = h.lat - DEMO_BASE_CENTER.lat;
        h.offsetLng = h.lng - DEMO_BASE_CENTER.lng;
      }
      h.lat = Number((centerLat + h.offsetLat).toFixed(5));
      h.lng = Number((centerLng + h.offsetLng).toFixed(5));
      if (hospitalMarkers[h.id]) {
        hospitalMarkers[h.id].setLatLng([h.lat, h.lng]);
      }
    });

    AMBULANCE_FLEET.forEach((amb) => {
      if (typeof amb.offsetLat !== "number") {
        amb.offsetLat = amb.lat - DEMO_BASE_CENTER.lat;
        amb.offsetLng = amb.lng - DEMO_BASE_CENTER.lng;
      }
      amb.lat = Number((centerLat + amb.offsetLat).toFixed(5));
      amb.lng = Number((centerLng + amb.offsetLng).toFixed(5));
      if (ambulanceMarkers[amb.id]) {
        ambulanceMarkers[amb.id].setLatLng([amb.lat, amb.lng]);
      }
    });
  }

  function updateLocationReadout(label, statusMsg) {
    selectedLocationLabel = label;
    if (selectedLocationDisplay) selectedLocationDisplay.textContent = label;
    if (mapLocationStatus && statusMsg) mapLocationStatus.textContent = statusMsg;
  }

  function detectUserLocation(silent = false, recenterDemo = false) {
    if (!navigator.geolocation) {
      const msg = "Geolocation is not supported by this browser. Click on the map to pick a location.";
      if (gpsStatusText) gpsStatusText.textContent = msg;
      updateLocationReadout(selectedLocationLabel, msg);
      if (!silent) showToast(msg, "info");
      return Promise.resolve(false);
    }

    if (gpsStatusText) gpsStatusText.textContent = "Requesting GPS permission...";
    if (mapLocationStatus) mapLocationStatus.textContent = "Requesting your current GPS coordinates...";

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = Number(position.coords.latitude.toFixed(5));
          const lng = Number(position.coords.longitude.toFixed(5));
          userCoords = { lat, lng };

          if (recenterDemo) {
            repositionDemoMarkersAround(lat, lng);
          }

          const gpsLabel = `My GPS Location (${lat}, ${lng})`;
          updateLocationReadout(
            gpsLabel,
            "GPS coordinates detected. Click the map or drag the green pin to adjust your pickup point."
          );

          if (pickupLocationInput) {
            pickupLocationInput.value = gpsLabel;
            setFieldError(pickupLocationInput, "");
          }
          if (modalPickupLocationInput) {
            modalPickupLocationInput.value = gpsLabel;
            setFieldError(modalPickupLocationInput, "");
          }
          if (gpsStatusText) {
            gpsStatusText.textContent = `GPS coordinates locked: ${lat}, ${lng}`;
          }

          updateUserMarkerOnMap(lat, lng);
          refreshDemoDataDisplays();
          if (!silent) showToast("Current GPS location detected on the map.", "success");
          resolve(true);
        },
        (error) => {
          let errMsg = "Unable to detect location. Please click on the map or type your address.";
          if (error && error.code === error.PERMISSION_DENIED) {
            errMsg = "Location permission denied. Allow location access in your browser or click on the map.";
          } else if (error && error.code === error.POSITION_UNAVAILABLE) {
            errMsg = "GPS position is unavailable right now. Please click on the map to choose your pickup spot.";
          } else if (error && error.code === error.TIMEOUT) {
            errMsg = "Location request timed out. Try again or click on the map to select your pickup point.";
          }

          if (gpsStatusText) gpsStatusText.textContent = errMsg;
          updateLocationReadout(selectedLocationLabel, errMsg);
          if (!silent) showToast(errMsg, "info");
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
    });
  }

  if (detectGpsBtn) {
    detectGpsBtn.addEventListener("click", () => detectUserLocation(false, true));
  }

  if (mapDetectLocationBtn) {
    mapDetectLocationBtn.addEventListener("click", () => detectUserLocation(false, true));
  }

  if (useSelectedLocationBtn) {
    useSelectedLocationBtn.addEventListener("click", () => {
      const formattedLocation = selectedLocationLabel || `Selected Location (${userCoords.lat}, ${userCoords.lng})`;
      showBookingFormView();
      if (pickupLocationInput) {
        pickupLocationInput.value = formattedLocation;
        setFieldError(pickupLocationInput, "");
      }
      if (modalPickupLocationInput) {
        modalPickupLocationInput.value = formattedLocation;
        setFieldError(modalPickupLocationInput, "");
      }
      if (gpsStatusText) {
        gpsStatusText.textContent = `Using map selection: ${formattedLocation}`;
      }
      document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
      if (patientNameInput && !patientNameInput.value.trim()) {
        patientNameInput.focus();
      } else {
        pickupLocationInput?.focus();
      }
      showToast("Selected pickup location added to the booking form.", "success");
    });
  }

  // ------------------------------------------------------------------------
  // 7. Booking Form, Confirmation Screen & User Dashboard
  // ------------------------------------------------------------------------
  function escapeHtml(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getSavedBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveBookings(bookings) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  }

  function generateUniqueBookingId(existingBookings) {
    const existingIds = new Set(existingBookings.map((b) => b.bookingId));
    let newId = "";
    do {
      const randomDigits = Math.floor(100000 + Math.random() * 900000);
      newId = `QA-${randomDigits}`;
    } while (existingIds.has(newId));
    return newId;
  }

  function formatTimestamp(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "Just now";
    return date.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  function getFriendlyUnitLabel(type) {
    const labels = {
      BLS: "Standard Ambulance",
      ALS: "ICU Emergency Ambulance",
      Neonatal: "Baby & Child Care Ambulance",
      Transport: "Hospital Transfer Ambulance",
    };
    return labels[type] || "Standard Ambulance";
  }

  function setFieldError(inputEl, message) {
    if (!inputEl) return;
    const errorEl = document.getElementById(`error-${inputEl.id}`);
    if (message) {
      inputEl.classList.add("input-error");
      if (errorEl) errorEl.textContent = message;
    } else {
      inputEl.classList.remove("input-error");
      if (errorEl) errorEl.textContent = "";
    }
  }

  function clearFieldListErrors(elements) {
    elements.forEach((el) => setFieldError(el, ""));
  }

  function bindAutoClearErrors(elements) {
    elements.forEach((el) => {
      if (!el) return;
      const eventName = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(eventName, () => setFieldError(el, ""));
    });
  }

  const pageFormFields = [
    patientNameInput,
    patientPhoneInput,
    emergencyTypeSelect,
    patientCountInput,
    pickupLocationInput,
    destinationHospitalSelect,
    emergencyNoteInput,
  ];

  const modalFormFields = [
    modalPatientNameInput,
    modalPatientPhoneInput,
    modalPickupLocationInput,
    modalEmergencyTypeSelect,
    modalDestinationHospitalSelect,
  ];

  bindAutoClearErrors(pageFormFields);
  bindAutoClearErrors(modalFormFields);

  function clearAllFieldErrors() {
    clearFieldListErrors(pageFormFields);
  }

  function inferAmbulanceType(emergencyType) {
    if (["Cardiac Emergency", "Stroke / Neurological", "Respiratory Distress"].includes(emergencyType)) {
      return "ALS";
    }
    if (emergencyType === "Maternity / Neonatal") return "Neonatal";
    if (emergencyType === "Medical Transfer") return "Transport";
    return "BLS";
  }

  function validateBookingFields({
    nameEl,
    phoneEl,
    emergencyEl,
    pickupEl,
    hospitalEl,
    countEl = null,
    noteEl = null,
  }) {
    clearFieldListErrors([nameEl, phoneEl, emergencyEl, pickupEl, hospitalEl, countEl, noteEl]);

    const name = nameEl ? nameEl.value.trim() : "";
    const phone = phoneEl ? phoneEl.value.trim() : "";
    const emergencyType = emergencyEl ? emergencyEl.value.trim() : "";
    const pickup = pickupEl ? pickupEl.value.trim() : "";
    const hospital = hospitalEl ? hospitalEl.value.trim() : "";

    let firstInvalidField = null;

    if (name.length < 2 || !/^[a-zA-Z\s.'-]+$/.test(name)) {
      setFieldError(nameEl, "Please enter the patient's full name.");
      firstInvalidField = firstInvalidField || nameEl;
    }

    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      setFieldError(phoneEl, "Please enter a valid 10-digit mobile number.");
      firstInvalidField = firstInvalidField || phoneEl;
    }

    if (pickup.length < 3) {
      setFieldError(pickupEl, "Please enter a pickup address or tap Use My Location.");
      firstInvalidField = firstInvalidField || pickupEl;
    }

    if (!emergencyType) {
      setFieldError(emergencyEl, "Please choose the type of emergency.");
      firstInvalidField = firstInvalidField || emergencyEl;
    }

    if (!hospital) {
      setFieldError(hospitalEl, "Please choose a hospital.");
      firstInvalidField = firstInvalidField || hospitalEl;
    }

    let patientCount = 1;
    if (countEl) {
      patientCount = Number(countEl.value.trim());
      if (!Number.isInteger(patientCount) || patientCount < 1 || patientCount > 10) {
        setFieldError(countEl, "Please enter between 1 and 10 patients.");
        firstInvalidField = firstInvalidField || countEl;
      }
    }

    let message = "Booked using quick Book Ambulance form";
    if (noteEl) {
      message = noteEl.value.trim();
      if (message.length < 5) {
        setFieldError(noteEl, "Please add a short note for the driver (at least 5 characters).");
        firstInvalidField = firstInvalidField || noteEl;
      }
    }

    if (firstInvalidField) {
      firstInvalidField.focus();
      return null;
    }

    const selectedRadio = document.querySelector('input[name="ambulanceType"]:checked');
    const ambulanceType = countEl
      ? (selectedRadio ? selectedRadio.value : "BLS")
      : inferAmbulanceType(emergencyType);

    return {
      patientName: name,
      mobileNumber: phone,
      emergencyType,
      ambulanceType,
      patientCount,
      pickupLocation: pickup,
      destinationHospital: hospital,
      additionalMessage: message,
    };
  }

  function validateBookingForm() {
    return validateBookingFields({
      nameEl: patientNameInput,
      phoneEl: patientPhoneInput,
      emergencyEl: emergencyTypeSelect,
      pickupEl: pickupLocationInput,
      hospitalEl: destinationHospitalSelect,
      countEl: patientCountInput,
      noteEl: emergencyNoteInput,
    });
  }

  function showBookingFormView() {
    if (bookingFormWrapper) bookingFormWrapper.classList.remove("hidden");
    if (bookingConfirmationScreen) bookingConfirmationScreen.classList.add("hidden");
  }

  function showConfirmationScreen(booking, matchedUnit) {
    if (!bookingConfirmationScreen || !bookingFormWrapper) return;
    bookingFormWrapper.classList.add("hidden");
    bookingConfirmationScreen.classList.remove("hidden");

    if (confirmScreenMessage) {
      confirmScreenMessage.textContent =
        "Your ambulance request has been saved. You can view your status or track the ambulance below.";
    }
    if (confirmScreenBookingId) confirmScreenBookingId.textContent = booking.bookingId;
    if (confirmScreenStatus) confirmScreenStatus.textContent = booking.status;
    if (confirmScreenEta) confirmScreenEta.textContent = booking.eta || matchedUnit.eta;
    if (confirmScreenPatient) confirmScreenPatient.textContent = `${booking.patientName} (${booking.mobileNumber})`;
    if (confirmScreenPickup) confirmScreenPickup.textContent = booking.pickupLocation;
    if (confirmScreenHospital) confirmScreenHospital.textContent = booking.destinationHospital;
  }

  function displayBookingDetails(booking, showConfirmBanner = false) {
    if (!booking) return;

    currentViewedBookingId = booking.bookingId;
    localStorage.setItem(ACTIVE_BOOKING_KEY, booking.bookingId);

    const matchedUnit =
      AMBULANCE_FLEET.find((unit) => unit.type === booking.ambulanceType) || AMBULANCE_FLEET[0];
    const etaText = booking.eta || matchedUnit.eta;

    statusEmptyState.classList.add("hidden");
    statusActiveState.classList.remove("hidden");

    bookingStatusBadge.textContent = booking.status;
    bookingStatusBadge.className = "status-pill pending";
    bookingRefId.textContent = booking.bookingId;

    if (bookingConfirmationBanner && confirmationMessageText) {
      if (showConfirmBanner) {
        bookingConfirmationBanner.classList.remove("hidden");
        confirmationMessageText.textContent = `Booking ${booking.bookingId} is saved with status ${booking.status}.`;
      } else {
        bookingConfirmationBanner.classList.add("hidden");
      }
    }

    assignedUnitName.textContent = `QuickAid ${matchedUnit.id} • ${getFriendlyUnitLabel(booking.ambulanceType)}`;
    assignedDriverInfo.textContent = `Driver: ${matchedUnit.driver} • ${matchedUnit.phone}`;

    summaryBookingId.textContent = booking.bookingId;
    summaryStatus.textContent = booking.status;
    liveEtaValue.textContent = etaText;
    summaryPickup.textContent = booking.pickupLocation;

    summaryPatient.textContent = booking.patientName;
    summaryPhone.textContent = booking.mobileNumber;
    summaryEmergencyType.textContent = booking.emergencyType;
    summaryType.textContent = booking.isSos
      ? `${getFriendlyUnitLabel(booking.ambulanceType)} (Urgent Help)`
      : getFriendlyUnitLabel(booking.ambulanceType);
    summaryPatientCount.textContent = String(booking.patientCount);
    summaryHospital.textContent = booking.destinationHospital;
    summaryMessage.textContent = booking.additionalMessage;
    summaryCreatedAt.textContent = formatTimestamp(booking.createdAt);

    renderSavedBookings();
  }

  function resetBookingDisplay() {
    currentViewedBookingId = null;
    localStorage.removeItem(ACTIVE_BOOKING_KEY);
    statusActiveState.classList.add("hidden");
    statusEmptyState.classList.remove("hidden");
    bookingStatusBadge.textContent = "No Active Booking";
    bookingStatusBadge.className = "status-pill waiting";
    bookingRefId.textContent = "—";
    renderSavedBookings();
  }

  function createAndSaveBooking(bookingInput, isSos = false) {
    const bookings = getSavedBookings();
    const bookingId = generateUniqueBookingId(bookings);
    const matchedUnit =
      AMBULANCE_FLEET.find((unit) => unit.type === bookingInput.ambulanceType) || AMBULANCE_FLEET[0];

    const newBooking = {
      bookingId,
      patientName: bookingInput.patientName,
      mobileNumber: bookingInput.mobileNumber,
      emergencyType: bookingInput.emergencyType,
      ambulanceType: bookingInput.ambulanceType,
      pickupLocation: bookingInput.pickupLocation,
      destinationHospital: bookingInput.destinationHospital,
      patientCount: bookingInput.patientCount,
      additionalMessage: bookingInput.additionalMessage,
      status: "Pending",
      eta: matchedUnit.eta,
      isSos,
      createdAt: new Date().toISOString(),
    };

    bookings.unshift(newBooking);
    saveBookings(bookings);
    displayBookingDetails(newBooking, true);
    showConfirmationScreen(newBooking, matchedUnit);
    return newBooking;
  }

  function trackBookingOnMap(booking) {
    if (!booking) return;

    const matchedUnit =
      AMBULANCE_FLEET.find((unit) => unit.type === booking.ambulanceType) || AMBULANCE_FLEET[0];
    const approxDistanceKm = calculateDistanceKm(
      userCoords.lat,
      userCoords.lng,
      matchedUnit.lat,
      matchedUnit.lng
    );

    if (trackingStatusBanner && trackingBannerTitle && trackingBannerText) {
      trackingStatusBanner.classList.remove("hidden");
      trackingBannerTitle.textContent = `📍 Tracking Booking ${booking.bookingId} (${booking.status})`;
      trackingBannerText.textContent = `Demo Unit ${matchedUnit.id} (Simulated location, ~${approxDistanceKm} km away) • Pickup: ${booking.pickupLocation}`;
    }

    if (map && typeof L !== "undefined") {
      if (trackingLine) {
        map.removeLayer(trackingLine);
      }
      trackingLine = L.polyline(
        [
          [matchedUnit.lat, matchedUnit.lng],
          [userCoords.lat, userCoords.lng],
        ],
        {
          color: "#dc2626",
          weight: 4,
          dashArray: "8, 8",
        }
      ).addTo(map);

      map.fitBounds(
        [
          [matchedUnit.lat, matchedUnit.lng],
          [userCoords.lat, userCoords.lng],
        ],
        { padding: [50, 50] }
      );
    }

    document.getElementById("hospitals")?.scrollIntoView({ behavior: "smooth" });
    showToast(`Showing live route for booking ${booking.bookingId}.`, "success");
  }

  function renderSavedBookings() {
    if (!savedBookingsList) return;
    const bookings = getSavedBookings();
    const query = (bookingLookupInput?.value || "").trim().toLowerCase();

    const filtered = bookings.filter((b) => {
      if (!query) return true;
      return (
        b.bookingId.toLowerCase().includes(query) ||
        b.mobileNumber.toLowerCase().includes(query) ||
        b.patientName.toLowerCase().includes(query)
      );
    });

    if (bookings.length === 0) {
      savedBookingsList.innerHTML = `
        <div class="saved-booking-empty">
          You have no saved bookings yet. Fill in the booking form above and click <strong>Confirm Booking</strong>.
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      savedBookingsList.innerHTML = `
        <div class="saved-booking-empty">
          No booking found matching "<strong>${escapeHtml(query)}</strong>".
        </div>
      `;
      return;
    }

    savedBookingsList.innerHTML = filtered
      .map(
        (b) => `
      <article class="saved-booking-item ${currentViewedBookingId === b.bookingId ? "selected" : ""}">
        <div class="saved-booking-top">
          <span class="saved-booking-id">Booking ${escapeHtml(b.bookingId)}</span>
          <span class="status-pill pending">${escapeHtml(b.status)}</span>
        </div>
        <div class="saved-booking-meta">
          <span><strong>Patient:</strong> ${escapeHtml(b.patientName)} (${escapeHtml(b.mobileNumber)})</span>
          <span><strong>Pickup:</strong> ${escapeHtml(b.pickupLocation)}</span>
          <span><strong>Hospital:</strong> ${escapeHtml(b.destinationHospital)}</span>
          <span><strong>Est. Arrival:</strong> ${escapeHtml(b.eta || "8–10 mins")} • <strong>Booked:</strong> ${escapeHtml(formatTimestamp(b.createdAt))}</span>
        </div>
        <div class="saved-booking-actions">
          <button type="button" class="btn btn-primary btn-sm track-history-btn" data-id="${escapeHtml(b.bookingId)}">
            📍 Track Ambulance
          </button>
          <button type="button" class="btn btn-outline-red btn-sm view-booking-btn" data-id="${escapeHtml(b.bookingId)}">
            View Details
          </button>
          <button type="button" class="btn btn-soft-red btn-sm delete-booking-btn" data-id="${escapeHtml(b.bookingId)}">
            Remove
          </button>
        </div>
      </article>
    `
      )
      .join("");

    savedBookingsList.querySelectorAll(".track-history-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = getSavedBookings().find((item) => item.bookingId === btn.dataset.id);
        if (target) {
          displayBookingDetails(target, false);
          trackBookingOnMap(target);
        }
      });
    });

    savedBookingsList.querySelectorAll(".view-booking-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = getSavedBookings().find((item) => item.bookingId === btn.dataset.id);
        if (target) {
          displayBookingDetails(target, false);
          document.getElementById("dispatchStatusCard")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    });

    savedBookingsList.querySelectorAll(".delete-booking-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idToDelete = btn.dataset.id;
        const remaining = getSavedBookings().filter((item) => item.bookingId !== idToDelete);
        saveBookings(remaining);
        if (currentViewedBookingId === idToDelete) {
          if (remaining.length > 0) displayBookingDetails(remaining[0], false);
          else resetBookingDisplay();
        } else {
          renderSavedBookings();
        }
        showToast(`Booking ${idToDelete} removed.`, "info");
      });
    });
  }

  if (bookingLookupInput) {
    bookingLookupInput.addEventListener("input", renderSavedBookings);
  }

  if (clearAllBookingsBtn) {
    clearAllBookingsBtn.addEventListener("click", () => {
      const bookings = getSavedBookings();
      if (bookings.length === 0) {
        showToast("Your booking history is already empty.", "info");
        return;
      }
      localStorage.removeItem(STORAGE_KEY);
      resetBookingDisplay();
      showToast("Booking history cleared.", "info");
    });
  }

  // ------------------------------------------------------------------------
  // 7B. Quick Booking Modal (Opened by Existing "Book Ambulance" Buttons)
  // ------------------------------------------------------------------------
  function resetModalToForm() {
    if (modalBookingForm) {
      modalBookingForm.classList.remove("hidden");
    }
    if (modalConfirmationView) {
      modalConfirmationView.classList.add("hidden");
    }
    clearFieldListErrors(modalFormFields);
  }

  function openBookingModal() {
    if (!quickBookModal) return;
    if (mainNav && mainNav.classList.contains("open")) {
      mainNav.classList.remove("open");
      menuToggle?.setAttribute("aria-expanded", "false");
    }
    resetModalToForm();
    quickBookModal.classList.remove("hidden");
    document.body.classList.add("modal-open");
    setTimeout(() => modalPatientNameInput?.focus(), 40);
  }

  function closeBookingModal() {
    if (!quickBookModal) return;
    quickBookModal.classList.add("hidden");
    document.body.classList.remove("modal-open");
  }

  function showModalConfirmation(booking) {
    if (!modalConfirmationView || !modalBookingForm) return;
    modalBookingForm.classList.add("hidden");
    modalConfirmationView.classList.remove("hidden");

    if (modalConfirmBookingId) modalConfirmBookingId.textContent = booking.bookingId;
    if (modalConfirmStatus) modalConfirmStatus.textContent = booking.status;
    if (modalConfirmPatient) modalConfirmPatient.textContent = booking.patientName;
    if (modalConfirmPhone) modalConfirmPhone.textContent = booking.mobileNumber;
    if (modalConfirmPickup) modalConfirmPickup.textContent = booking.pickupLocation;
    if (modalConfirmEmergency) modalConfirmEmergency.textContent = booking.emergencyType;
    if (modalConfirmHospital) modalConfirmHospital.textContent = booking.destinationHospital;
  }

  openBookingModalBtns.forEach((btn) => {
    btn.addEventListener("click", openBookingModal);
  });

  if (closeBookingModalBtn) closeBookingModalBtn.addEventListener("click", closeBookingModal);
  if (modalDoneBtn) modalDoneBtn.addEventListener("click", closeBookingModal);

  if (quickBookModal) {
    quickBookModal.addEventListener("click", (event) => {
      if (event.target === quickBookModal) {
        closeBookingModal();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && quickBookModal && !quickBookModal.classList.contains("hidden")) {
      closeBookingModal();
    }
  });

  if (modalDetectGpsBtn) {
    modalDetectGpsBtn.addEventListener("click", () => detectUserLocation(false));
  }

  if (modalBookingForm) {
    modalBookingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const validated = validateBookingFields({
        nameEl: modalPatientNameInput,
        phoneEl: modalPatientPhoneInput,
        emergencyEl: modalEmergencyTypeSelect,
        pickupEl: modalPickupLocationInput,
        hospitalEl: modalDestinationHospitalSelect,
      });

      if (!validated) {
        showToast("Please check the highlighted fields before confirming.", "info");
        return;
      }

      const saved = createAndSaveBooking(validated, false);
      modalBookingForm.reset();
      showModalConfirmation(saved);
      showToast(`Booking confirmed! ID: ${saved.bookingId} (Status: Pending)`, "success");
    });
  }

  if (modalBookAnotherBtn) {
    modalBookAnotherBtn.addEventListener("click", () => {
      resetModalToForm();
      modalPatientNameInput?.focus();
    });
  }

  if (modalGoDashboardBtn) {
    modalGoDashboardBtn.addEventListener("click", () => {
      closeBookingModal();
      document.getElementById("dispatchStatusCard")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  if (bookingForm) {
    bookingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const validated = validateBookingForm();
      if (!validated) {
        showToast("Please check the red messages and fill in all required fields.", "info");
        return;
      }

      const saved = createAndSaveBooking(validated, false);
      bookingForm.reset();
      if (patientCountInput) patientCountInput.value = "1";
      selectAmbulanceType("BLS");

      showToast(`Booking confirmed! Your ID is ${saved.bookingId}.`, "success");
    });
  }

  async function triggerOneClickSos() {
    showBookingFormView();
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
    selectAmbulanceType("ALS");
    const locked = await detectUserLocation(true);
    const pickupText =
      pickupLocationInput.value.trim() ||
      (locked
        ? `My Location (${userCoords.lat}, ${userCoords.lng})`
        : `City Center (${userCoords.lat}, ${userCoords.lng})`);

    if (!pickupLocationInput.value.trim()) {
      pickupLocationInput.value = pickupText;
    }

    const saved = createAndSaveBooking(
      {
        patientName: patientNameInput?.value.trim() || "Emergency Caller",
        mobileNumber: patientPhoneInput?.value.trim() || "108 Urgent Help",
        emergencyType: emergencyTypeSelect?.value.trim() || "Urgent Emergency Help",
        ambulanceType: "ALS",
        patientCount: Number(patientCountInput?.value) || 1,
        pickupLocation: pickupText,
        destinationHospital: destinationHospitalSelect?.value.trim() || "Nearest Available Emergency ER",
        additionalMessage: emergencyNoteInput?.value.trim() || "Requested using Emergency Help button",
      },
      true
    );

    showToast(`Emergency booking created! ID: ${saved.bookingId}`, "success");
  }

  if (heroSosBtn) heroSosBtn.addEventListener("click", triggerOneClickSos);
  if (oneClickSosBtn) oneClickSosBtn.addEventListener("click", triggerOneClickSos);

  if (trackAmbulanceBtn) {
    trackAmbulanceBtn.addEventListener("click", () => {
      const target = getSavedBookings().find((b) => b.bookingId === currentViewedBookingId);
      if (target) trackBookingOnMap(target);
    });
  }

  if (confirmTrackBtn) {
    confirmTrackBtn.addEventListener("click", () => {
      const target = getSavedBookings().find((b) => b.bookingId === currentViewedBookingId);
      if (target) trackBookingOnMap(target);
    });
  }

  if (bookAnotherBtn) {
    bookAnotherBtn.addEventListener("click", () => {
      showBookingFormView();
      clearAllFieldErrors();
      patientNameInput?.focus();
    });
  }

  if (cancelBookingBtn) {
    cancelBookingBtn.addEventListener("click", () => {
      if (!currentViewedBookingId) return;
      const deletedId = currentViewedBookingId;
      const remaining = getSavedBookings().filter((b) => b.bookingId !== deletedId);
      saveBookings(remaining);
      if (remaining.length > 0) displayBookingDetails(remaining[0], false);
      else resetBookingDisplay();
      showToast(`Booking ${deletedId} cancelled and removed.`, "info");
    });
  }

  if (resetBookingBtn) {
    resetBookingBtn.addEventListener("click", () => {
      showBookingFormView();
      bookingForm?.reset();
      if (patientCountInput) patientCountInput.value = "1";
      clearAllFieldErrors();
      selectAmbulanceType("BLS");
      patientNameInput?.focus();
    });
  }

  if (closeTrackingBannerBtn && trackingStatusBanner) {
    closeTrackingBannerBtn.addEventListener("click", () => {
      trackingStatusBanner.classList.add("hidden");
    });
  }

  // Restore saved bookings on page load
  (function restoreSavedBookingsOnLoad() {
    const saved = getSavedBookings();
    const activeId = localStorage.getItem(ACTIVE_BOOKING_KEY);
    if (saved.length > 0) {
      const activeBooking = saved.find((b) => b.bookingId === activeId) || saved[0];
      displayBookingDetails(activeBooking, false);
    } else {
      renderSavedBookings();
    }
  })();

  // ------------------------------------------------------------------------
  // 8. Nearby Demo Hospitals, Demo Ambulances & OpenStreetMap (Leaflet.js)
  // ------------------------------------------------------------------------
  function renderHospitalList() {
    if (!hospitalListEl) return;
    const query = (hospitalSearchInput?.value || "").trim().toLowerCase();

    const withDistance = HOSPITALS.map((h) => ({
      ...h,
      distanceKm: calculateDistanceKm(userCoords.lat, userCoords.lng, h.lat, h.lng),
    })).sort((a, b) => a.distanceKm - b.distanceKm);

    const filtered = withDistance.filter((h) => {
      const matchesFilter =
        activeHospitalFilter === "all" ||
        h.specialties.some((s) => s.toLowerCase().includes(activeHospitalFilter.toLowerCase()));

      const matchesQuery =
        !query ||
        h.name.toLowerCase().includes(query) ||
        h.address.toLowerCase().includes(query) ||
        h.specialties.some((s) => s.toLowerCase().includes(query));

      return matchesFilter && matchesQuery;
    });

    if (filtered.length === 0) {
      hospitalListEl.innerHTML = `
        <div class="hospital-item">
          <h3>No demo hospitals match your search</h3>
          <p class="hospital-meta">Try clearing the search box or choosing "All Hospitals".</p>
        </div>
      `;
      return;
    }

    hospitalListEl.innerHTML = filtered
      .map(
        (h) => `
      <article class="hospital-item ${selectedHospitalId === h.id ? "selected" : ""}" data-id="${h.id}">
        <div class="hospital-item-top">
          <h3>${h.name}</h3>
          <span class="er-badge">Demo • ${h.bedsAvailable} Beds</span>
        </div>
        <p class="hospital-meta">${h.address} • <strong>~${h.distanceKm} km away</strong></p>
        <div class="hospital-tags">
          ${h.specialties.map((tag) => `<span>${tag}</span>`).join("")}
        </div>
        <div class="hospital-actions">
          <button type="button" class="btn btn-outline-red btn-sm focus-hospital-btn" data-id="${h.id}">
            Show on Map
          </button>
          <button type="button" class="btn btn-primary btn-sm choose-hospital-btn" data-name="${h.name}">
            Choose This Hospital
          </button>
        </div>
      </article>
    `
      )
      .join("");

    hospitalListEl.querySelectorAll(".focus-hospital-btn").forEach((btn) => {
      btn.addEventListener("click", () => focusHospitalOnMap(btn.dataset.id));
    });

    hospitalListEl.querySelectorAll(".choose-hospital-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const hospitalName = btn.dataset.name;
        showBookingFormView();
        if (destinationHospitalSelect) {
          destinationHospitalSelect.value = hospitalName;
          setFieldError(destinationHospitalSelect, "");
        }
        if (modalDestinationHospitalSelect) {
          modalDestinationHospitalSelect.value = hospitalName;
          setFieldError(modalDestinationHospitalSelect, "");
        }
        document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
        showToast(`Selected hospital: ${hospitalName}`, "success");
      });
    });
  }

  function renderDemoAmbulances() {
    if (!demoAmbulanceListEl) return;

    const withDistance = AMBULANCE_FLEET.map((amb) => ({
      ...amb,
      distanceKm: calculateDistanceKm(userCoords.lat, userCoords.lng, amb.lat, amb.lng),
    })).sort((a, b) => a.distanceKm - b.distanceKm);

    demoAmbulanceListEl.innerHTML = withDistance
      .map(
        (amb) => `
      <div class="demo-ambulance-item" data-amb-id="${amb.id}" role="button" tabindex="0">
        <div>
          <strong>Demo Unit ${amb.id} • ${getFriendlyUnitLabel(amb.type)}</strong>
          <span>Simulated location • Lead: ${amb.driver}</span>
        </div>
        <span class="demo-distance-badge">~${amb.distanceKm} km away</span>
      </div>
    `
      )
      .join("");

    demoAmbulanceListEl.querySelectorAll(".demo-ambulance-item").forEach((item) => {
      const focusHandler = () => focusAmbulanceOnMap(item.dataset.ambId);
      item.addEventListener("click", focusHandler);
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          focusHandler();
        }
      });
    });
  }

  function updateAllMapPopups() {
    HOSPITALS.forEach((h) => {
      const marker = hospitalMarkers[h.id];
      if (!marker) return;
      const dist = calculateDistanceKm(userCoords.lat, userCoords.lng, h.lat, h.lng);
      marker.setPopupContent(`
        <strong>${h.name}</strong><br/>
        <em>Demo Hospital (Simulated Location)</em><br/>
        ${h.address}<br/>
        Approx. distance: <strong>${dist} km</strong>
      `);
    });

    AMBULANCE_FLEET.forEach((amb) => {
      const marker = ambulanceMarkers[amb.id];
      if (!marker) return;
      const dist = calculateDistanceKm(userCoords.lat, userCoords.lng, amb.lat, amb.lng);
      marker.setPopupContent(`
        <strong>Demo Ambulance ${amb.id} (${getFriendlyUnitLabel(amb.type)})</strong><br/>
        <em>Simulated location — not a live unit</em><br/>
        Approx. distance from pickup: <strong>${dist} km</strong>
      `);
    });
  }

  function refreshDemoDataDisplays() {
    renderHospitalList();
    renderDemoAmbulances();
    updateAllMapPopups();
  }

  function createColoredPin(colorHex, label, shape = "circle") {
    const borderRadius = shape === "square" ? "8px" : shape === "pill" ? "10px" : "50%";
    const width = shape === "pill" ? "34px" : "30px";
    return L.divIcon({
      className: "custom-map-pin",
      html: `<div style="
        background:${colorHex};
        color:#fff;
        font-weight:700;
        font-size:11px;
        width:${width};
        height:30px;
        border-radius:${borderRadius};
        border:3px solid #fff;
        box-shadow:0 3px 10px rgba(0,0,0,0.3);
        display:flex;
        align-items:center;
        justify-content:center;">${label}</div>`,
      iconSize: [shape === "pill" ? 34 : 30, 30],
      iconAnchor: [shape === "pill" ? 17 : 15, 15],
    });
  }

  function applySelectedPickupCoords(lat, lng, sourceLabel = "Map Selection") {
    userCoords = { lat, lng };
    const formatted = `${sourceLabel} (${lat}, ${lng})`;
    updateLocationReadout(
      formatted,
      "Pickup location updated. Click 'Use Selected Location in Booking Form' when ready."
    );
    if (pickupLocationInput) {
      pickupLocationInput.value = formatted;
      setFieldError(pickupLocationInput, "");
    }
    if (modalPickupLocationInput) {
      modalPickupLocationInput.value = formatted;
      setFieldError(modalPickupLocationInput, "");
    }
    if (gpsStatusText) {
      gpsStatusText.textContent = `Selected pickup location: ${lat}, ${lng}`;
    }
    refreshDemoDataDisplays();
  }

  function updateUserMarkerOnMap(lat, lng) {
    if (!map || typeof L === "undefined") return;
    if (userMarker) {
      userMarker.setLatLng([lat, lng]);
    } else {
      userMarker = L.marker([lat, lng], {
        icon: createColoredPin("#16a34a", "YOU", "circle"),
        draggable: true,
      })
        .addTo(map)
        .bindPopup("<strong>Your Selected Pickup Location</strong><br/><em>Drag pin or click map to adjust</em>");

      userMarker.on("dragend", (event) => {
        const pos = event.target.getLatLng();
        const newLat = Number(pos.lat.toFixed(5));
        const newLng = Number(pos.lng.toFixed(5));
        applySelectedPickupCoords(newLat, newLng, "Map Pin");
        showToast("Pickup pin moved and distances recalculated.", "info");
      });
    }
    userMarker.setPopupContent(
      `<strong>Your Selected Pickup Location</strong><br/>Coords: ${lat}, ${lng}<br/><em>Drag pin or click map to adjust</em>`
    );
    map.setView([lat, lng], 14);
  }

  function focusHospitalOnMap(hospitalId) {
    selectedHospitalId = hospitalId;
    renderHospitalList();

    const hospital = HOSPITALS.find((h) => h.id === hospitalId);
    if (hospital && map && hospitalMarkers[hospitalId]) {
      map.setView([hospital.lat, hospital.lng], 15);
      hospitalMarkers[hospitalId].openPopup();
    }
  }

  function focusAmbulanceOnMap(ambulanceId) {
    const amb = AMBULANCE_FLEET.find((a) => a.id === ambulanceId);
    if (amb && map && ambulanceMarkers[ambulanceId]) {
      map.setView([amb.lat, amb.lng], 15);
      ambulanceMarkers[ambulanceId].openPopup();
    }
  }

  function initLeafletMap() {
    const mapEl = document.getElementById("quickaidMap");
    if (!mapEl) return;

    if (typeof L === "undefined") {
      mapEl.innerHTML =
        '<div style="padding:28px;text-align:center;color:#475569;">Please connect to the internet to load the interactive OpenStreetMap view.</div>';
      return;
    }

    map = L.map("quickaidMap").setView([userCoords.lat, userCoords.lng], 13);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    HOSPITALS.forEach((h) => {
      const marker = L.marker([h.lat, h.lng], {
        icon: createColoredPin("#dc2626", "H", "square"),
      }).addTo(map);

      marker.bindPopup("");
      hospitalMarkers[h.id] = marker;
    });

    AMBULANCE_FLEET.forEach((amb) => {
      const marker = L.marker([amb.lat, amb.lng], {
        icon: createColoredPin("#2563eb", "🚑", "pill"),
      }).addTo(map);

      marker.bindPopup("");
      ambulanceMarkers[amb.id] = marker;
    });

    updateUserMarkerOnMap(userCoords.lat, userCoords.lng);
    updateAllMapPopups();

    map.on("click", (e) => {
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));
      updateUserMarkerOnMap(lat, lng);
      applySelectedPickupCoords(lat, lng, "Map Pin");
      showToast("Pickup location selected on map.", "info");
    });
  }

  if (hospitalSearchInput) {
    hospitalSearchInput.addEventListener("input", renderHospitalList);
  }

  filterChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      filterChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      activeHospitalFilter = chip.dataset.filter || "all";
      renderHospitalList();
    });
  });

  renderHospitalList();
  renderDemoAmbulances();
  initLeafletMap();

  // ------------------------------------------------------------------------
  // 9. Simple First-Aid Guide Tabs
  // ------------------------------------------------------------------------
  function renderFirstAid(key) {
    if (!aidContentEl) return;
    const guide = FIRST_AID_GUIDES[key] || FIRST_AID_GUIDES.cpr;

    aidContentEl.innerHTML = `
      <h4>${guide.title}</h4>
      <ol>
        ${guide.steps.map((step) => `<li>${step}</li>`).join("")}
      </ol>
      <div class="aid-warning">⚠ ${guide.warning}</div>
    `;
  }

  aidTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      aidTabs.forEach((t) => {
        t.classList.remove("active");
        t.setAttribute("aria-selected", "false");
      });
      tab.classList.add("active");
      tab.setAttribute("aria-selected", "true");
      renderFirstAid(tab.dataset.aid);
    });
  });

  renderFirstAid("cpr");

  // ------------------------------------------------------------------------
  // 10. Support Callback Form
  // ------------------------------------------------------------------------
  if (contactForm) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = document.getElementById("contactName").value.trim();
      const phone = document.getElementById("contactPhone").value.trim();
      const message = document.getElementById("contactMessage").value.trim();

      if (!name || !phone || !message) {
        showToast("Please fill in your name, phone number, and message.", "info");
        return;
      }

      contactForm.reset();
      showToast(`Thank you, ${name}. Our support team will call ${phone} soon.`, "success");
    });
  }
});
