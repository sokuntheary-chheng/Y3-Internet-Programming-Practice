import { createRouter, createWebHistory, START_LOCATION, type RouterHistory } from "vue-router";
import { requestFocus } from "./focus";
import { useAuthStore } from "../stores/auth";
import EventsPage from "../pages/EventsPage.vue";

// Only the first page is in the main bundle; the others are downloaded when visited
const LoginPage = () => import("../pages/LoginPage.vue");
const NewEventPage = () => import("../pages/NewEventPage.vue");
const EventDetailPage = () => import("../pages/EventDetailPage.vue");
const MyBookingsPage = () => import("../pages/MyBookingsPage.vue");
const NotFoundPage = () => import("../pages/NotFoundPage.vue");

declare module "vue-router" {
  interface RouteMeta {
    requiresAuth?: boolean;
    organiserOnly?: boolean;
  }
}

export const routes = [
  { path: "/", name: "events", component: EventsPage },
  { path: "/login", name: "login", component: LoginPage },
  { path: "/events/new", name: "event-new", component: NewEventPage, meta: { requiresAuth: true, organiserOnly: true } },
  { path: "/events/:id(\\d+)", name: "event-detail", component: EventDetailPage, props: true },
  { path: "/my-bookings", name: "my-bookings", component: MyBookingsPage, meta: { requiresAuth: true } },
  { path: "/:pathMatch(.*)*", name: "not-found", component: NotFoundPage },
];

export function makeRouter(history: RouterHistory = createWebHistory()) {
  const router = createRouter({ history, routes });

  // This only decides what the browser shows. The API checks the token and the
  // role again on every request: a guard in the browser is not security.
  router.beforeEach(to => {
    const auth = useAuthStore();
    if (to.meta.requiresAuth && !auth.isLoggedIn) {
      return { name: "login", query: { redirect: to.fullPath } };
    }
    if (to.meta.organiserOnly && !auth.isOrganiser) {
      return { name: "events", query: { denied: "1" } };
    }
  });

  // Not on the first load, and not when only the query changes (typing in the search box)
  router.afterEach((to, from, failure) => {
    if (!failure) requestFocus(from !== START_LOCATION && to.path !== from.path);
  });

  return router;
}
