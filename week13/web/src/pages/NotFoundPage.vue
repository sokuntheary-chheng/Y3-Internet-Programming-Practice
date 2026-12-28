<script setup lang="ts">
import { usePageHeading } from "../usePageHeading";

const heading = usePageHeading(() => "Page not found");
</script>

<template>
  <h1 ref="heading" tabindex="-1">Page not found</h1>
  <p>That page does not exist. <RouterLink to="/">Back to events</RouterLink></p>
</template>
