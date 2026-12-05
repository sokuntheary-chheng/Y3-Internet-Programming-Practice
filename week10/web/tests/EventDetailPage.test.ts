import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory } from "vue-router";
import { makeRouter } from "../src/router";
import App from "../src/App.vue";
import { setAuthToken } from "../src/api/http";
import { useAuthStore } from "../src/stores/auth";
import { apiError, dara, mockFetch, sampleEvents } from "./helpers";

// Week 10: component tests through the whole app (router + Pinia), with a fake API.
// They check what the user sees and what the app sends, not how the component is written.
const gitWorkshop = sampleEvents[1]!; // id 2, 30 seats, 27 booked

beforeEach(() => {
  localStorage.clear();
  setAuthToken(null);
});

async function openEvent(routes: Record<string, unknown>, { loggedIn = false } = {}) {
  const calls = mockFetch({ "POST /auth/login": { accessToken: "t0k3n", user: dara }, ...routes });
  const pinia = createPinia();
  setActivePinia(pinia);
  if (loggedIn) await useAuthStore().login({ email: dara.email, password: "student-pass" });
  const router = makeRouter(createMemoryHistory());
  router.push(`/events/${gitWorkshop.id}`);
  await router.isReady();
  const w = mount(App, { global: { plugins: [pinia, router] } });
  await flushPromises();
  return { w, router, calls };
}

describe("EventDetailPage", () => {
  it("logged out: shows the seats left and a login link that comes back here", async () => {
    const { w } = await openEvent({ "GET /events/2": gitWorkshop });
    expect(w.find("h1").text()).toBe("Git Workshop");
    expect(w.text()).toContain("3 seats left.");
    const link = w.find("article a");
    expect(link.text()).toBe("Log in to book");
    expect(link.attributes("href")).toBe("/login?redirect=/events/2");
    expect(w.find("form").exists()).toBe(false);
  });

  // B1
  it("a full event shows no form, even when logged in", async () => {
    const { w } = await openEvent(
      { "GET /events/2": { ...gitWorkshop, booked: gitWorkshop.capacity } },
      { loggedIn: true },
    );
    expect(w.find("h1").text()).toBe("Git Workshop");
    expect(w.text()).toContain("This event is full.");
    // Nothing to book: no form, no field, no button, and no login link either
    expect(w.find("form").exists()).toBe(false);
    expect(w.find("input[name=seats]").exists()).toBe(false);
    expect(w.findAll("article button")).toHaveLength(0);
    expect(w.text()).not.toContain("Log in to book");
  });

  it("booking sends only the seats, then shows My bookings", async () => {
    const booking = { id: 10, eventId: 2, userId: dara.id, seats: 2, createdAt: "2026-11-01T10:00:00.000Z" };
    const { w, calls } = await openEvent(
      {
        "GET /events/2": gitWorkshop,
        "POST /events/2/bookings": booking,
        "GET /bookings": [booking],
      },
      { loggedIn: true },
    );
    expect(w.text()).toContain("3 seats left.");

    await w.find("input[name=seats]").setValue("2");
    await w.find("form").trigger("submit");

    // The page is lazy-loaded, so wait until the user can see it
    await vi.waitFor(() => expect(w.find("h1").text()).toBe("My bookings"));

    // What the app sent: only { seats }, with the token. No name, email or user id.
    const post = calls.find(c => c.method === "POST" && c.path === "/events/2/bookings");
    expect(post?.body).toEqual({ seats: 2 });
    expect(post?.headers.Authorization).toBe("Bearer t0k3n");
    // What the user sees
    await vi.waitFor(() => expect(w.text()).toContain("2 seats in 1 booking."));
    expect(w.text()).toContain("Git Workshop");
  });

  it("shows the API's message when the booking is refused (409), and stays on the page", async () => {
    const { w, router, calls } = await openEvent(
      {
        "GET /events/2": gitWorkshop,
        "POST /events/2/bookings": apiError(409, "You already booked this event"),
      },
      { loggedIn: true },
    );

    await w.find("input[name=seats]").setValue("1");
    await w.find("form").trigger("submit");
    await flushPromises();

    expect(w.find("[role=alert]").text()).toBe("You already booked this event");
    // Still on the event page, and the form is there for another try
    expect(w.find("h1").text()).toBe("Git Workshop");
    expect(router.currentRoute.value.fullPath).toBe("/events/2");
    expect(w.find("form").exists()).toBe(true);
    expect(calls.filter(c => c.method === "POST" && c.path === "/events/2/bookings")).toHaveLength(1);
  });

  it("a missing event shows the error with a retry button", async () => {
    const { w, calls } = await openEvent({ "GET /events/2": apiError(404, "Event 2 not found") });

    expect(w.find("[role=alert]").text()).toContain("Event 2 not found");
    const retry = w.findAll("button").find(b => b.text() === "Try again");
    expect(retry).toBeDefined();
    expect(w.find("form").exists()).toBe(false);

    // "Try again" asks the API again
    const before = calls.filter(c => c.path === "/events/2").length;
    await retry!.trigger("click");
    await flushPromises();
    expect(calls.filter(c => c.path === "/events/2")).toHaveLength(before + 1);
  });
});
