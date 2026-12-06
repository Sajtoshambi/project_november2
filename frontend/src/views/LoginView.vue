<script>
import { api } from '../api.js'
import { auth } from '../auth.js'
import { toast } from '../toast.js'

export default {
  data() {
    return { email: '', password: '', loading: false }
  },
  methods: {
    async submit() {
      this.loading = true
      try {
        const { token, user } = await api('/auth/login', { method: 'POST', body: { email: this.email, password: this.password } })
        toast.success(`Üdv újra, ${user.name}!`)
        auth.set(token, user) // az App automatikusan átirányít
      } catch (e) {
        toast.error(e.message)
        this.loading = false
      }
    },
  },
}
</script>

<template>
  <div class="mx-auto max-w-sm rounded-xl bg-white p-6 shadow">
    <h1 class="mb-4 text-2xl font-bold">Bejelentkezés</h1>
    <form class="space-y-4" @submit.prevent="submit">
      <div>
        <label class="mb-1 block text-sm font-medium">E-mail cím</label>
        <input v-model="email" type="email" required class="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium">Jelszó</label>
        <input v-model="password" type="password" required class="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none" />
      </div>
      <button :disabled="loading" class="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
        {{ loading ? 'Belépés…' : 'Belépés' }}
      </button>
    </form>
    <p class="mt-4 text-center text-sm">
      Nincs még fiókod? <a href="#/regisztracio" class="font-medium text-indigo-600 hover:underline">Regisztráció</a>
    </p>
  </div>
</template>
