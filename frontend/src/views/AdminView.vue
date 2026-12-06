<script>
import { api, formatRange } from '../api.js'
import { toast } from '../toast.js'

const emptyForm = () => ({ teacherName: '', subject: '', room: '', startTime: '', endTime: '', capacity: 20 })

export default {
  data() {
    return { lessons: [], form: emptyForm(), loading: true, saving: false, rooms: ['A1', 'C1', 'D2', 'Gyakorló Terem'] }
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
    async create() {
      this.saving = true
      try {
        await api('/lessons', {
          method: 'POST',
          body: {
            ...this.form,
            capacity: Number(this.form.capacity),
            // a datetime-local helyi időt ad, ISO-ra (UTC) alakítjuk
            startTime: new Date(this.form.startTime).toISOString(),
            endTime: new Date(this.form.endTime).toISOString(),
          },
        })
        toast.success('Az óra sikeresen meghirdetve.')
        this.form = emptyForm()
        this.load()
      } catch (e) {
        toast.error(e.message) // pl. teremütközés
      } finally {
        this.saving = false
      }
    },
    async remove(l) {
      if (!confirm(`Biztosan törlöd: ${l.subject} (${l.room})? A hozzá tartozó jelentkezések is törlődnek.`)) return
      try {
        await api(`/lessons/${l.id}`, { method: 'DELETE' })
        toast.success('Az óra törölve.')
        this.load()
      } catch (e) {
        toast.error(e.message)
      }
    },
  },
}
</script>

<template>
  <div class="space-y-8">
    <section class="rounded-xl bg-white p-5 shadow">
      <h1 class="mb-4 text-xl font-bold">Új óra meghirdetése</h1>
      <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="create">
        <div>
          <label class="mb-1 block text-sm font-medium">Tanár neve</label>
          <input v-model="form.teacherName" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Tantárgy</label>
          <input v-model="form.subject" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Terem</label>
          <input v-model="form.room" list="rooms" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
          <datalist id="rooms"><option v-for="r in rooms" :key="r" :value="r" /></datalist>
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Max. létszám</label>
          <input v-model="form.capacity" type="number" min="1" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Kezdés</label>
          <input v-model="form.startTime" type="datetime-local" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium">Befejezés</label>
          <input v-model="form.endTime" type="datetime-local" required class="w-full rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div class="sm:col-span-2">
          <button :disabled="saving" class="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 sm:w-auto sm:px-6">
            {{ saving ? 'Mentés…' : 'Óra meghirdetése' }}
          </button>
        </div>
      </form>
    </section>

    <section>
      <h2 class="mb-3 text-xl font-bold">Meghirdetett órák</h2>
      <p v-if="loading" class="text-slate-500">Betöltés…</p>
      <p v-else-if="!lessons.length" class="text-slate-500">Még nincs meghirdetett óra.</p>
      <div v-if="lessons.length" class="overflow-x-auto rounded-xl bg-white shadow">
        <table class="w-full min-w-[640px] text-left text-sm">
          <thead class="bg-slate-100 text-slate-600">
            <tr><th class="p-3">Tantárgy</th><th class="p-3">Tanár</th><th class="p-3">Terem</th><th class="p-3">Időpont</th><th class="p-3">Jelentkezők</th><th class="p-3"></th></tr>
          </thead>
          <tbody>
            <tr v-for="l in lessons" :key="l.id" class="border-t border-slate-100">
              <td class="p-3 font-medium">{{ l.subject }}</td>
              <td class="p-3">{{ l.teacherName }}</td>
              <td class="p-3">{{ l.room }}</td>
              <td class="p-3">{{ formatRange(l.startTime, l.endTime) }}</td>
              <td class="p-3">{{ l.booked }}/{{ l.capacity }}</td>
              <td class="p-3 text-right"><button class="rounded border border-red-300 px-3 py-1 text-red-600 hover:bg-red-50" @click="remove(l)">Törlés</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
