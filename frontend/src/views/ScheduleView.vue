<script>
import { api, formatRange } from '../api.js'
import { toast } from '../toast.js'

export default {
  data() {
    return { items: [], loading: true }
  },
  mounted() {
    this.load()
  },
  methods: {
    formatRange,
    async load() {
      try {
        this.items = await api('/bookings/mine')
      } catch (e) {
        toast.error(e.message)
      } finally {
        this.loading = false
      }
    },
    async cancel(i) {
      if (!confirm(`Biztosan visszamondod ezt: ${i.subject}?`)) return
      try {
        await api(`/bookings/${i.lessonId}`, { method: 'DELETE' })
        toast.success('A jelentkezést visszamondtad.')
        this.load()
      } catch (e) {
        toast.error(e.message)
      }
    },
  },
}
</script>

<template>
  <div>
    <h1 class="mb-4 text-2xl font-bold">Saját menetrendem</h1>
    <p v-if="loading" class="text-slate-500">Betöltés…</p>
    <div v-else-if="!items.length" class="rounded-lg bg-white p-6 text-center shadow">
      <p class="text-slate-500">Még nem jelentkeztél egy órára sem.</p>
      <a href="#/orak" class="mt-2 inline-block font-medium text-indigo-600 hover:underline">Órák böngészése</a>
    </div>
    <ul class="space-y-3">
      <li v-for="i in items" :key="i.bookingId" class="flex flex-col gap-3 rounded-xl bg-white p-4 shadow sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="text-lg font-semibold">{{ i.subject }}</h2>
          <p class="text-sm text-slate-600">🕒 {{ formatRange(i.startTime, i.endTime) }}</p>
          <p class="text-sm text-slate-600">📍 {{ i.room }} · 👤 {{ i.teacherName }}</p>
        </div>
        <button class="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50" @click="cancel(i)">Visszamondás</button>
      </li>
    </ul>
  </div>
</template>
