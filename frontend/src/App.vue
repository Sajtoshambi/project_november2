<script>
import { auth } from './auth.js'
import { toast } from './toast.js'
import { router } from './router.js'
import LoginView from './views/LoginView.vue'
import RegisterView from './views/RegisterView.vue'
import LessonsView from './views/LessonsView.vue'
import ScheduleView from './views/ScheduleView.vue'
import AdminView from './views/AdminView.vue'

const routes = {
  '/belepes': { view: LoginView, guest: true },
  '/regisztracio': { view: RegisterView, guest: true },
  '/orak': { view: LessonsView, auth: true },
  '/menetrend': { view: ScheduleView, auth: true },
  '/admin': { view: AdminView, auth: true, admin: true },
}

export default {
  data() {
    return { auth, toast, router, menuOpen: false }
  },
  computed: {
    // Útvonalvédelem: belépés / szerepkör szerint átirányít
    effectivePath() {
      const home = !auth.token ? '/belepes' : auth.isAdmin ? '/admin' : '/orak'
      const r = routes[router.path]
      if (!r) return home
      if (r.auth && !auth.token) return '/belepes'
      if (r.guest && auth.token) return home
      if (r.admin && !auth.isAdmin) return home
      return router.path
    },
    view() {
      return routes[this.effectivePath].view
    },
  },
  watch: {
    effectivePath: {
      immediate: true,
      handler(p) {
        if (p !== router.path) router.replace(p)
        this.menuOpen = false
      },
    },
  },
  methods: {
    logout() {
      auth.clear()
      this.menuOpen = false
      toast.success('Sikeresen kijelentkeztél.')
    },
    linkClass(p) {
      return ['rounded px-2 py-1 hover:bg-indigo-600', this.effectivePath === p ? 'bg-indigo-800' : '']
    },
  },
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800">
    <header class="relative bg-indigo-700 text-white shadow">
      <div class="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <a href="#/" class="text-lg font-bold">🎓 Nyílt Nap</a>

        <button v-if="auth.token" class="rounded p-2 hover:bg-indigo-600 sm:hidden" @click="menuOpen = !menuOpen" aria-label="Menü">☰</button>

        <nav
          v-if="auth.token"
          :class="[
            menuOpen ? 'flex' : 'hidden',
            'absolute left-0 right-0 top-full z-10 flex-col gap-1 bg-indigo-700 px-4 pb-3 sm:static sm:flex sm:flex-row sm:items-center sm:gap-4 sm:p-0',
          ]"
        >
          <a v-if="!auth.isAdmin" href="#/orak" :class="linkClass('/orak')">Órák</a>
          <a v-if="!auth.isAdmin" href="#/menetrend" :class="linkClass('/menetrend')">Saját menetrend</a>
          <a v-if="auth.isAdmin" href="#/admin" :class="linkClass('/admin')">Adminisztráció</a>
          <span class="px-2 text-sm text-indigo-200">{{ auth.user?.name }}</span>
          <button class="rounded bg-white/15 px-3 py-1 hover:bg-white/25" @click="logout">Kilépés</button>
        </nav>
      </div>
    </header>

    <main class="mx-auto max-w-5xl px-4 py-6">
      <component :is="view" :key="effectivePath" />
    </main>

    <div class="pointer-events-none fixed bottom-4 left-4 right-4 z-50 flex flex-col items-end gap-2 sm:left-auto">
      <div
        v-for="t in toast.items"
        :key="t.id"
        :class="['w-full rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg sm:w-80', t.type === 'error' ? 'bg-red-600' : 'bg-emerald-600']"
      >
        {{ t.message }}
      </div>
    </div>
  </div>
</template>
