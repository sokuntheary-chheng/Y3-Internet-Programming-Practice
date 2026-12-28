<script setup lang="ts">
import { computed, reactive } from "vue";
import type { EventInput } from "../types";
import { hasErrors, validateEvent } from "../validation";
import { useFieldErrors } from "../useFieldErrors";

defineProps<{ pending?: boolean }>();
const emit = defineEmits<{ submit: [input: EventInput] }>();

// <input type="datetime-local"> gives "2026-11-02T09:00" (local time, no zone)
const form = reactive({ title: "", category: "talk" as EventInput["category"], startsAt: "", location: "", capacity: 30, description: "" });

const input = computed<EventInput>(() => ({
  ...form,
  title: form.title.trim(),
  location: form.location.trim(),
  startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : "",
}));
const errors = computed(() => validateEvent(input.value));
const { message, errorId, field, showErrors } = useFieldErrors(() => errors.value);

function onSubmit(e: Event) {
  void showErrors(e.target);
  if (!hasErrors(errors.value)) emit("submit", input.value);
}
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <label>Title <input v-model="form.title" name="title" v-bind="field('title')" /></label>
    <p v-if="message('title')" :id="errorId('title')" class="error">{{ message('title') }}</p>

    <label>
      Category
      <select v-model="form.category" name="category">
        <option value="talk">Talk</option>
        <option value="workshop">Workshop</option>
        <option value="social">Social</option>
        <option value="sport">Sport</option>
      </select>
    </label>

    <label>Starts at <input v-model="form.startsAt" name="startsAt" v-bind="field('startsAt')" type="datetime-local" /></label>
    <p v-if="message('startsAt')" :id="errorId('startsAt')" class="error">{{ message('startsAt') }}</p>

    <label>Location <input v-model="form.location" name="location" v-bind="field('location')" /></label>
    <p v-if="message('location')" :id="errorId('location')" class="error">{{ message('location') }}</p>

    <label>Capacity <input v-model.number="form.capacity" name="capacity" v-bind="field('capacity')" type="number" min="1" /></label>
    <p v-if="message('capacity')" :id="errorId('capacity')" class="error">{{ message('capacity') }}</p>

    <label>Description <textarea v-model="form.description" name="description" v-bind="field('description')" rows="4" /></label>
    <p v-if="message('description')" :id="errorId('description')" class="error">{{ message('description') }}</p>

    <button type="submit" :disabled="pending">{{ pending ? "Saving..." : "Create event" }}</button>
  </form>
</template>

<style scoped>
form { display: flex; flex-direction: column; gap: 8px; max-width: 480px; }
label { display: flex; flex-direction: column; gap: 4px; font-weight: 600; }
.error { color: #b42318; margin: 0; font-size: 0.9rem; }
button { align-self: flex-start; margin-top: 8px; }
</style>
