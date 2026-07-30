<script setup>
import { ref } from "vue";
import { useCounterStore } from "../stores/counter";
import Button from "primevue/button";
import Card from "primevue/card";

const counter = useCounterStore();

const apiStatus = ref("(not checked)");
async function pingNode() {
  try {
    const res = await fetch("/api/node/health");
    apiStatus.value = res.ok ? "Node API: up ✅" : "Node API: degraded";
  } catch {
    apiStatus.value = "Node API: unreachable ❌";
  }
}
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-3xl font-bold">Vue 3 Full-Stack</h1>
    <p class="text-slate-600">
      Vite + Vue Router + Pinia + Tailwind + PrimeVue, talking to a Fastify
      (Node) API and a Laravel (PHP) API over one shared network.
    </p>

    <Card>
      <template #title>Pinia counter</template>
      <template #content>
        <div class="flex items-center gap-4">
          <Button label="Increment" icon="pi pi-plus" @click="counter.increment" />
          <span class="text-lg">count: {{ counter.count }} (doubled: {{ counter.doubled }})</span>
        </div>
      </template>
    </Card>

    <Card>
      <template #title>Backend health</template>
      <template #content>
        <div class="flex items-center gap-4">
          <Button label="Ping Node API" icon="pi pi-server" severity="secondary" @click="pingNode" />
          <span>{{ apiStatus }}</span>
        </div>
      </template>
    </Card>
  </div>
</template>
