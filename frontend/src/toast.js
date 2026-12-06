import { reactive } from 'vue'

export const toast = reactive({
  items: [],
  _id: 0,
  show(message, type = 'success') {
    const id = ++this._id
    this.items.push({ id, message, type })
    setTimeout(() => {
      this.items = this.items.filter((t) => t.id !== id)
    }, 4000)
  },
  success(m) {
    this.show(m, 'success')
  },
  error(m) {
    this.show(m, 'error')
  },
})
