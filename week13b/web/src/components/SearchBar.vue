<script setup lang="ts">
import type { Genre } from "../types";

defineProps<{ genres: Genre[] }>();
const q = defineModel<string>("q", { required: true });
const genre = defineModel<string>("genre", { required: true });
const emit = defineEmits<{ search: [] }>();
</script>

<template>
  <form class="search" role="search" @submit.prevent="emit('search')">
    <div class="field">
      <label for="search-q">Title</label>
      <input id="search-q" v-model="q" type="search" placeholder="Search by title" />
    </div>
    <div class="field">
      <label for="search-genre">Genre</label>
      <select id="search-genre" v-model="genre">
        <option value="">All genres</option>
        <option v-for="g in genres" :key="g.name" :value="g.name">{{ g.name }}</option>
      </select>
    </div>
    <button type="submit">Search</button>
  </form>
</template>
