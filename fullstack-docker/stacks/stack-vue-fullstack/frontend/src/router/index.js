import { createRouter, createWebHistory } from "vue-router";

// Lazy-loaded routes = smaller initial bundle (code-splitting).
const routes = [
  { path: "/", name: "home", component: () => import("../views/HomeView.vue") },
  { path: "/about", name: "about", component: () => import("../views/AboutView.vue") },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
