const dateInput = document.querySelector("#travel-date");
const returnDateInput = document.querySelector("#return-date");
const returnDateField = document.querySelector(".return-date-field");
const fromSelect = document.querySelector("#from");
const toSelect = document.querySelector("#to");
const bookingMessage = document.querySelector(".booking-message");
const bookingFlow = document.querySelector("#booking-flow");
const seatStep = document.querySelector("#seat-step");
const detailsStep = document.querySelector("#details-step");
const progressSteps = [...document.querySelectorAll(".booking-progress span")];
const passengerInput = document.querySelector("#passengers");
const WHATSAPP_NUMBER = "254752086744";
const COACH_ROWS = 9;
const COACH_ROW_SEATS = ["A", "B", "C", "D", "E"];
const COACH_REAR_ROW_SEATS = ["A", "B", "C", "D", "E", "F"];
const nairobiStops = [
  "Busia",
  "Sirare",
  "Sori",
  "Bondo Usenge",
  "Kehancha",
  "Mbita",
  "Port Victoria",
  "Maseno Nyadorera",
  "Nyamira Kendubay",
  "Bondo Siaya",
  "Maseno Busia",
  "Luanda Kotieno",
  "Oyugis Kendubay",
  "Nyadorera",
  "Kisumu",
  "Migori",
  "Homa Bay",
  "Kapsabet Mumias",
  "Nambale Busia"
];
const locations = [...new Set(["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", ...nairobiStops])];
const baseFares = {
  "Eldoret|Kisumu": 6500,
  "Eldoret|Mombasa": 11500,
  "Eldoret|Nairobi": 7500,
  "Eldoret|Nakuru": 5000,
  "Kisumu|Mombasa": 10500,
  "Kisumu|Nairobi": 7000,
  "Kisumu|Nakuru": 5500,
  "Mombasa|Nairobi": 8000,
  "Mombasa|Nakuru": 9500,
  "Nairobi|Nakuru": 4500
};
const officialFareRoutes = new Set();
nairobiStops.forEach((stop) => {
  const key = [stop, "Nairobi"].sort().join("|");
  baseFares[key] = 2000;
  officialFareRoutes.add(key);
});
const booking = {
  tripType: "one-way",
  from: "",
  to: "",
  departure: "",
  returnDate: "",
  passengers: 1,
  fare: 0,
  fareIsOfficial: false,
  legs: []
};

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function displayDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function tripType() {
  return document.querySelector('input[name="trip"]:checked').value;
}

function routeFare(from, to) {
  const key = routeKey(from, to);
  return baseFares[key];
}

function routeKey(from, to) {
  return [from, to].sort().join("|");
}

function setSelectOptions(select, options, placeholder) {
  select.replaceChildren(new Option(placeholder, ""));
  options.forEach((option) => select.add(new Option(option, option)));
}

function updateDestinationOptions() {
  const selectedDestination = toSelect.value;
  const origin = fromSelect.value;
  const destinations = origin
    ? locations.filter((destination) => destination !== origin && routeFare(origin, destination) !== undefined)
    : [];
  setSelectOptions(toSelect, destinations, "Select location");
  toSelect.disabled = !origin;
  if (destinations.includes(selectedDestination)) toSelect.value = selectedDestination;
}

function money(amount) {
  return `KES ${amount.toLocaleString("en-KE")}`;
}

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
  }
  return items;
}

function makeLeg(from, to, date) {
  const seats = [];
  for (let row = 1; row <= COACH_ROWS; row += 1) {
    for (const letter of COACH_ROW_SEATS) {
      seats.push({ id: `${row}${letter}`, reserved: false });
    }
  }
  const rearRow = COACH_ROWS + 1;
  for (const letter of COACH_REAR_ROW_SEATS) {
    seats.push({ id: `${rearRow}${letter}`, reserved: false });
  }
  shuffle(seats).slice(0, 9).forEach((seat) => {
    seat.reserved = true;
  });
  return { from, to, date, seats, selected: [] };
}

function setProgress(step) {
  progressSteps.forEach((item, index) => {
    item.classList.toggle("current", index === step - 1);
    item.classList.toggle("complete", index < step - 1);
  });
}

function updateReturnDate() {
  const isRoundTrip = tripType() === "round-trip";
  returnDateField.hidden = !isRoundTrip;
  returnDateInput.required = isRoundTrip;
  returnDateInput.min = dateInput.value || formatDate(new Date());
  if (isRoundTrip && (!returnDateInput.value || returnDateInput.value < returnDateInput.min)) {
    const minimumReturn = new Date(`${returnDateInput.min}T12:00:00`);
    minimumReturn.setDate(minimumReturn.getDate() + 1);
    returnDateInput.value = formatDate(minimumReturn);
  }
}

function getSeatCount() {
  return booking.legs.reduce((count, leg) => count + leg.selected.length, 0);
}

function renderSeats() {
  const availabilityNotice = booking.fareIsOfficial
    ? "Seat availability is randomized for this demo; this route's fare uses the supplied rate."
    : "Seat availability and fares are sample estimates until live bus data and official prices are connected.";
  const fareLabel = booking.fareIsOfficial ? "Fare" : "Sample fare";
  seatStep.innerHTML = `
    <div class="flow-heading">
      <p class="flow-eyebrow">Step 1 of 3</p>
      <h2>Choose your seats</h2>
      <p>Select ${booking.passengers} seat${booking.passengers === 1 ? "" : "s"} for each journey. ${availabilityNotice}</p>
    </div>
    <div class="seat-leg-tabs" role="tablist" aria-label="Journey">
      ${booking.legs.map((leg, index) => `
        <button type="button" class="seat-leg-tab${index === 0 ? " active" : ""}" role="tab"
          aria-selected="${index === 0}" data-leg="${index}">
          ${index === 0 ? "Departure" : "Return"} · ${leg.from} to ${leg.to}
        </button>`).join("")}
    </div>
    <div class="seat-layout"></div>
    <div class="seat-footer">
      <p class="seat-selection-status" role="status"></p>
      <p class="seat-fare">${fareLabel} per passenger: <strong>${money(booking.fare)}</strong></p>
      <button class="primary-action confirm-seats" type="button">Confirm seats</button>
    </div>`;
  const tabs = [...seatStep.querySelectorAll(".seat-leg-tab")];
  const layout = seatStep.querySelector(".seat-layout");
  const status = seatStep.querySelector(".seat-selection-status");
  const confirmButton = seatStep.querySelector(".confirm-seats");
  let activeLegIndex = 0;

  function drawActiveLeg() {
    const leg = booking.legs[activeLegIndex];
    tabs.forEach((tab, index) => {
      tab.classList.toggle("active", index === activeLegIndex);
      tab.setAttribute("aria-selected", String(index === activeLegIndex));
    });
    layout.innerHTML = `
      <div class="seat-route"><strong>${leg.from} <span>→</span> ${leg.to}</strong><span>${displayDate(leg.date)}</span></div>
      <div class="seat-legend" aria-label="Seat key">
        <span><i class="legend-seat available"></i>Available</span>
        <span><i class="legend-seat reserved"></i>Reserved</span>
        <span><i class="legend-seat selected"></i>Selected</span>
      </div>
      <div class="coach-cabin">
        <div class="coach-front"><span>FRONT</span><span class="driver-label">DRIVER</span><span class="door-label">ENTRY DOOR</span></div>
        <p class="coach-layout-note">3 + 2 seating · ${COACH_ROWS * COACH_ROW_SEATS.length + COACH_REAR_ROW_SEATS.length} seats</p>
        <div class="seat-rows">
          ${Array.from({ length: COACH_ROWS }, (_, index) => {
            const row = index + 1;
            return `<div class="seat-row"><span class="row-number">${row}</span>
              ${COACH_ROW_SEATS.slice(0, 3).map((letter) => seatButton(leg, `${row}${letter}`, letter)).join("")}
              <span class="aisle" aria-hidden="true"></span>
              ${COACH_ROW_SEATS.slice(3).map((letter) => seatButton(leg, `${row}${letter}`, letter)).join("")}
            </div>`;
          }).join("")}
          <div class="rear-bench">
            <span class="rear-bench-label">REAR BENCH</span>
            <div class="seat-row rear-bench-row"><span class="row-number">${COACH_ROWS + 1}</span>
              ${COACH_REAR_ROW_SEATS.map((letter) => seatButton(leg, `${COACH_ROWS + 1}${letter}`, letter)).join("")}
            </div>
          </div>
        </div>
      </div>`;
    layout.querySelectorAll(".seat-button:not(:disabled)").forEach((button) => {
      button.addEventListener("click", () => toggleSeat(leg, button.dataset.seat));
    });
    updateSeatStatus();
  }

  function seatButton(leg, id, letter) {
    const seat = leg.seats.find((item) => item.id === id);
    const selected = leg.selected.includes(id);
    const state = seat.reserved ? "reserved" : selected ? "selected" : "available";
    return `<button type="button" class="seat-button ${state}" data-seat="${id}"
      aria-label="Seat ${id}, ${state}" ${seat.reserved ? "disabled" : ""}>${letter}</button>`;
  }

  function toggleSeat(leg, seatId) {
    if (leg.selected.includes(seatId)) {
      leg.selected = leg.selected.filter((id) => id !== seatId);
    } else if (leg.selected.length < booking.passengers) {
      leg.selected.push(seatId);
    } else {
      status.textContent = `You can select only ${booking.passengers} seat${booking.passengers === 1 ? "" : "s"} for this journey.`;
      return;
    }
    drawActiveLeg();
  }

  function updateSeatStatus() {
    const selected = booking.legs[activeLegIndex].selected.length;
    status.textContent = `${selected} of ${booking.passengers} seats selected for this journey.`;
    confirmButton.disabled = booking.legs.some((leg) => leg.selected.length !== booking.passengers);
  }

  tabs.forEach((tab) => tab.addEventListener("click", () => {
    activeLegIndex = Number(tab.dataset.leg);
    drawActiveLeg();
  }));
  confirmButton.addEventListener("click", showPassengerDetails);
  drawActiveLeg();
}

function showPassengerDetails() {
  seatStep.hidden = true;
  detailsStep.hidden = false;
  setProgress(2);
  renderPassengerDetails();
  bookingFlow.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderPassengerDetails() {
  const tripFare = booking.fare * booking.passengers * booking.legs.length;
  detailsStep.innerHTML = `
    <div class="flow-heading">
      <p class="flow-eyebrow">Step 2 of 3</p>
      <h2>Complete your details</h2>
      <p>Enter the details for each passenger on this booking.</p>
    </div>
    <section class="trip-summary" aria-label="Trip summary">
      <div class="summary-title"><h3>Trip summary</h3><span>${booking.tripType === "round-trip" ? "Round trip" : "One way"}</span></div>
      ${booking.legs.map((leg, index) => `
        <div class="summary-leg">
          <div><span>${index === 0 ? "Departure" : "Return"}</span><strong>${leg.from} <b>→</b> ${leg.to}</strong></div>
          <div><span>Date</span><strong>${displayDate(leg.date)}</strong></div>
          <div><span>Seats</span><strong>${leg.selected.join(", ")}</strong></div>
        </div>`).join("")}
      <div class="summary-total"><span>${booking.fareIsOfficial ? "Route fare" : "Sample estimate"} · ${booking.passengers} passenger${booking.passengers === 1 ? "" : "s"} · ${money(booking.fare)} per passenger${booking.legs.length > 1 ? " per leg" : ""}</span><strong>${money(tripFare)}</strong></div>
    </section>
    <form class="passenger-form">
      <div class="passenger-forms">
        ${Array.from({ length: booking.passengers }, (_, index) => `
          <fieldset class="passenger-card">
            <legend>Passenger ${index + 1}${booking.passengers === 1 ? "" : ` · Seat ${booking.legs[0].selected[index]}`}</legend>
            <label>Full name<input name="name-${index}" autocomplete="name" required></label>
            <label>ID / Passport number<input name="id-${index}" autocomplete="off" required></label>
            <label>Email address<input name="email-${index}" type="email" autocomplete="email" required></label>
            <label>Phone number<input name="phone-${index}" type="tel" autocomplete="tel" required></label>
            <label>Passenger type<select name="type-${index}"><option>Adult</option></select></label>
            <label>Special request <span class="optional">(optional)</span><textarea name="request-${index}" rows="2" placeholder="Any assistance or requests?"></textarea></label>
          </fieldset>`).join("")}
      </div>
      <p class="booking-message-inline" role="status"></p>
      <div class="details-actions">
        <button class="secondary-action back-to-seats" type="button">Back to seats</button>
        <button class="primary-action confirm-booking" type="submit">Confirm booking</button>
      </div>
    </form>`;
  detailsStep.querySelector(".back-to-seats").addEventListener("click", () => {
    detailsStep.hidden = true;
    seatStep.hidden = false;
    setProgress(1);
    bookingFlow.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  detailsStep.querySelector(".passenger-form").addEventListener("submit", (event) => {
    event.preventDefault();
    confirmBooking(new FormData(event.currentTarget));
  });
}

function confirmBooking(formData) {
  const passengerDetails = Array.from({ length: booking.passengers }, (_, index) => ({
    name: formData.get(`name-${index}`).trim(),
    id: formData.get(`id-${index}`).trim(),
    email: formData.get(`email-${index}`).trim(),
    phone: formData.get(`phone-${index}`).trim(),
    type: formData.get(`type-${index}`),
    request: formData.get(`request-${index}`).trim(),
    departureSeat: booking.legs[0].selected[index],
    returnSeat: booking.legs[1] ? booking.legs[1].selected[index] : ""
  }));
  const message = [
    "Hello Ena Coach, I would like to confirm my bus booking.",
    "",
    `Journey: ${booking.tripType === "round-trip" ? "Round trip" : "One way"}`,
    ...booking.legs.map((leg, index) =>
      `${index === 0 ? "Departure" : "Return"}: ${leg.from} to ${leg.to} on ${displayDate(leg.date)}`
    ),
    `${booking.fareIsOfficial ? "Fare" : "Sample fare estimate"} per passenger, per leg: ${money(booking.fare)}`,
    `Passengers: ${booking.passengers}`,
    `Total: ${money(booking.fare * booking.passengers * booking.legs.length)}`,
    `Seats: ${booking.legs.map((leg, index) => `${index === 0 ? "Departure" : "Return"} (${leg.selected.join(", ")})`).join("; ")}`,
    "",
    "Passenger details:",
    ...passengerDetails.flatMap((passenger, index) => [
      `${index + 1}. ${passenger.name}`,
      `   ID / Passport: ${passenger.id}`,
      `   Type: ${passenger.type}`,
      `   Phone: ${passenger.phone}`,
      `   Email: ${passenger.email}`,
      `   Seats: Departure ${passenger.departureSeat}${passenger.returnSeat ? `, Return ${passenger.returnSeat}` : ""}`,
      `   Special request: ${passenger.request || "None"}`
    ]),
    "",
    booking.fareIsOfficial
      ? "Seat availability is randomized for this demo; please confirm the seats."
      : "Seat availability and fares are estimates; please confirm availability and final pricing.",
    "Please help me complete this booking."
  ].join("\n");

  if (!WHATSAPP_NUMBER) {
    detailsStep.querySelector(".booking-message-inline").textContent =
      "Booking details are ready, but the WhatsApp number has not been configured yet.";
    return;
  }
  setProgress(3);
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
}

setSelectOptions(fromSelect, locations, "Select location");
fromSelect.addEventListener("change", updateDestinationOptions);
updateDestinationOptions();

dateInput.min = formatDate(new Date());
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
dateInput.value = formatDate(tomorrow);
updateReturnDate();
dateInput.addEventListener("change", updateReturnDate);
document.querySelectorAll('input[name="trip"]').forEach((input) => {
  input.addEventListener("change", updateReturnDate);
});

document.querySelector(".swap-btn").addEventListener("click", () => {
  const oldFrom = fromSelect.value;
  const oldTo = toSelect.value;
  if (!oldFrom || !oldTo) return;
  fromSelect.value = oldTo;
  updateDestinationOptions();
  if ([...toSelect.options].some((option) => option.value === oldFrom)) toSelect.value = oldFrom;
});

document.querySelector(".search-btn").addEventListener("click", () => {
  const from = fromSelect.value;
  const to = toSelect.value;
  const departure = dateInput.value;
  const roundTrip = tripType() === "round-trip";

  if (!from || !to) {
    bookingMessage.textContent = "Please select both departure and destination.";
    return;
  }
  if (from === to) {
    bookingMessage.textContent = "Departure and destination must be different.";
    return;
  }
  if (!departure || departure < formatDate(new Date())) {
    bookingMessage.textContent = "Please select a valid departure date.";
    return;
  }
  if (roundTrip && (!returnDateInput.value || returnDateInput.value <= departure)) {
    bookingMessage.textContent = "Return date must be after the departure date.";
    return;
  }
  const fare = routeFare(from, to);
  if (fare === undefined) {
    bookingMessage.textContent = "That route is not currently listed. Please choose another route.";
    return;
  }

  booking.tripType = roundTrip ? "round-trip" : "one-way";
  booking.from = from;
  booking.to = to;
  booking.departure = departure;
  booking.returnDate = roundTrip ? returnDateInput.value : "";
  booking.passengers = Number(passengerInput.value);
  booking.fare = fare;
  booking.fareIsOfficial = officialFareRoutes.has(routeKey(from, to));
  booking.legs = [makeLeg(from, to, departure)];
  if (roundTrip) booking.legs.push(makeLeg(to, from, returnDateInput.value));
  bookingMessage.textContent = "";
  seatStep.hidden = false;
  detailsStep.hidden = true;
  bookingFlow.hidden = false;
  setProgress(1);
  renderSeats();
  bookingFlow.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelector(".menu-btn").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const nav = document.querySelector(".desktop-nav");
  const isOpen = button.getAttribute("aria-expanded") === "true";
  button.setAttribute("aria-expanded", String(!isOpen));
  nav.style.display = isOpen ? "none" : "flex";
  nav.style.position = "absolute";
  nav.style.top = "68px";
  nav.style.left = "0";
  nav.style.right = "0";
  nav.style.margin = "0";
  nav.style.padding = "12px 24px";
  nav.style.background = "#fff";
  nav.style.flexDirection = "column";
  nav.style.alignItems = "flex-start";
  nav.style.gap = "0";
  nav.style.boxShadow = "0 12px 24px rgba(23,25,79,.12)";
});

document.querySelector(".cookie-banner button:not(.cookie-chat)").addEventListener("click", () => {
  document.querySelector(".cookie-banner").remove();
});
