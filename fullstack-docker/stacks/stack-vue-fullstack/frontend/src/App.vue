<script setup>
import { RouterLink, RouterView } from "vue-router";
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <nav class="flex gap-4 border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
      <RouterLink to="/" class="font-semibold text-indigo-600">Vue Full-Stack</RouterLink>
      <RouterLink to="/about" class="text-slate-600 hover:text-indigo-600">About</RouterLink>
    </nav>
    <main class="mx-auto max-w-3xl px-6 py-10">
      <RouterView />
    </main>
  </div>
</template>
