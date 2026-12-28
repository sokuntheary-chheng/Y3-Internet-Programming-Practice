import { useTemplateRef, watch } from "vue";
import { useRoute } from "vue-router";
import { takeFocusRequest } from "./router/focus";

// For each page: <h1 ref="heading" tabindex="-1">. Sets the tab title, and after a
// navigation moves the focus to the heading (also when it appears after loading).
export function usePageHeading(title: () => string) {
  const heading = useTemplateRef<HTMLElement>("heading");
  const route = useRoute();
  watch(
    [heading, title, () => route.path],
    ([el]) => {
      document.title = `${title()} · Campus Events`;
      if (el && takeFocusRequest()) el.focus();
    },
    { immediate: true, flush: "post" },
  );
  return heading;
}
