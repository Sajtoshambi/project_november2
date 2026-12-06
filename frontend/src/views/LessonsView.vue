<script>
import { api, formatRange } from '../api.js'
import { toast } from '../toast.js'

export default {
  data() {
    return { lessons: [], loading: true, busyId: null, filter: '' }
  },
  computed: {
    filtered() {
      const q = this.filter.trim().toLowerCase()
      if (!q) return this.lessons
      return this.lessons.filter((l) => [l.subject, l.teacherName, l.room].some((v) => v.toLowerCase().includes(q)))
    },
  },
  mounted() {
    this.load()
  },
  methods: {
    formatRange,
    async load() {
      try {
        this.lessons = await api('/lessons')
      } catch (e) {
        toast.error(e.message)
      } finally {
        this.loading = false
      }
    },
    async join(l) {
      this.busyId = l.id
      try {
        await api('/bookings', { method: 'POST', body: { lessonId: l.id } })
        toast.success(`Sikeres jelentkezés: ${l.subject}`)
      } catch (e) {
        toast.error(e.message)
      } finally {
        this.busyId = null
        this.load()
      }
    },
    async leave(l) {
      this.busyId = l.id
      try {
        await api(`/bookings/${l.id}`, { method: 'DELETE' })
        toast.success('A jelentkezést visszamondtad.')
      } catch (e) {
        toast.error(e.message)
      } finally {
        this.busyId = null
        this.load()
      }
    },
  },
}
</script>

<template>
  <div>
    <h1 class="mb-1 text-2xl font-bold">Meghirdetett nyílt órák</h1>
    <p class="mb-4 text-slate-600">Válaszd ki, melyik órákat szeretnéd megnézni.</p>
    <input v-model="filter" placeholder="Keresés tantárgy, tanár vagy terem szerint…" class="mb-4 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none" />

    <p v-if="loading" class="text-slate-500">Betöltés…</p>
    <p v-else-if="!filtered.length" class="rounded-lg bg-white p-6 text-center text-slate-500 shadow">Nincs megjeleníthető óra.</p>

    <div class="grid gap-4 sm:grid-cols-2">
      <div v-for="l in filtered" :key="l.id" class="flex flex-col rounded-xl bg-white p-4 shadow">
        <div class="flex items-start justify-between gap-2">
          <h2 class="text-lg font-semibold">{{ l.subject }}</h2>
          <span class="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">{{ l.room }}</span>
        </div>
        <p class="mt-1 text-sm text-slate-600">👤 {{ l.teacherName }}</p>
        <p class="text-sm text-slate-600">🕒 {{ formatRange(l.startTime, l.endTime) }}</p>
        <p :class="['mt-2 text-sm font-medium', l.free === 0 ? 'text-red-600' : 'text-emerald-600']">
          {{ l.free === 0 ? 'Betelt' : `${l.free} szabad hely` }}
          <span class="font-normal text-slate-500">({{ l.booked }}/{{ l.capacity }})</span>
        </p>
        <div class="mt-3">
          <button v-if="l.joined" :disabled="busyId === l.id" class="w-full rounded-lg border border-red-300 py-2 font-medium text-red-600 hover:bg-red-50 disabled:opacity-60" @click="leave(l)">
            Jelentkezés visszamondása
          </button>
          <button v-else :disabled="busyId === l.id || l.free === 0" class="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300" @click="join(l)">
            {{ l.free === 0 ? 'Betelt' : 'Jelentkezem' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
