import { nextTick, ref, useId } from "vue";

// Ties each error message to its input, so a screen reader reads them together
export function useFieldErrors(errors: () => object) {
  const id = useId();
  const submitted = ref(false);
  const message = (name: string): string | undefined =>
    submitted.value ? (errors() as Record<string, string | undefined>)[name] : undefined;
  const errorId = (name: string) => `${id}-${name}-error`;
  // v-bind on the input
  const field = (name: string) => ({
    "aria-invalid": message(name) ? ("true" as const) : undefined,
    "aria-describedby": message(name) ? errorId(name) : undefined,
  });
  // Call on submit: shows the errors and moves to the first wrong field
  async function showErrors(form: EventTarget | null) {
    submitted.value = true;
    await nextTick();
    (form as HTMLFormElement | null)?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }
  return { submitted, message, errorId, field, showErrors };
}
