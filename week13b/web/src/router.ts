import { nextTick } from "vue";
import { createRouter, createWebHistory, type RouterHistory } from "vue-router";
import BooksPage from "./pages/BooksPage.vue";
import BookPage from "./pages/BookPage.vue";
import ReservationsPage from "./pages/ReservationsPage.vue";
import { focusMainHeading } from "./focus";

export const SITE = "Campus Library";

export function makeRouter(history: RouterHistory = createWebHistory()) {
  const router = createRouter({
    history,
    routes: [
      { path: "/", name: "books", component: BooksPage, meta: { title: "Find a book" } },
      { path: "/books/:id", name: "book", component: BookPage, meta: { title: "Book" } },
      {
        path: "/reservations",
        name: "reservations",
        component: ReservationsPage,
        meta: { title: "My reservations" },
      },
      {
        path: "/help",
        name: "help",
        // Lazy: the help pages are only downloaded when someone opens them
        component: () => import("./pages/HelpPage.vue"),
        meta: { title: "Help" },
      },
    ],
  });

  router.afterEach((to, from) => {
    document.title = `${to.meta.title} · ${SITE}`;

    // First load: leave the focus where the browser puts it
    if (!from.matched.length || to.fullPath === from.fullPath) return;

    void nextTick(focusMainHeading);
  });

  return router;
}

declare module "vue-router" {
  interface RouteMeta {
    title: string;
  }
}
