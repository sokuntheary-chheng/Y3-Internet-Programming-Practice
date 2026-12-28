<script setup lang="ts">
import { computed, reactive } from "vue";
import type { BookingInput } from "../types";
import { hasErrors, validateBooking } from "../validation";
import { useFieldErrors } from "../useFieldErrors";

const props = defineProps<{ seatsLeft: number; pending?: boolean }>();
const emit = defineEmits<{ submit: [input: BookingInput] }>();

// No name or email any more: the API takes them from the logged-in user
const form = reactive<BookingInput>({ seats: 1 });

// Recomputed on every keystroke, but only shown after the first submit
const errors = computed(() => validateBooking(form, props.seatsLeft));
const { message, errorId, field, showErrors } = useFieldErrors(() => errors.value);

function onSubmit(e: Event) {
  void showErrors(e.target);
  if (hasErrors(errors.value)) return;
  emit("submit", { seats: form.seats });
}
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <label>
      Seats
      <input v-model.number="form.seats" name="seats" v-bind="field('seats')" type="number" min="1" max="4" />
    </label>
    <p v-if="message('seats')" :id="errorId('seats')" class="error">{{ message('seats') }}</p>

    <button type="submit" :disabled="pending">{{ pending ? "Booking..." : "Book" }}</button>
  </form>
</template>

<style scoped>
form { display: flex; flex-direction: column; gap: 8px; max-width: 360px; }
label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; }
.error { color: #b42318; margin: 0; font-size: 0.9rem; }
button { align-self: flex-start; margin-top: 8px; }
</style>
