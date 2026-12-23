import { day, tomorrow9, type Priority, type Task, type Data } from './model.ts'

export const dueOptions = ['Overdue', 'Today', 'Tomorrow', 'This week', 'No due date'] as const
export const progressOptions = [
  'Has checklist',
  'Incomplete checklist',
  'Completed checklist',
] as const
export type Filters = {
  labels: string[]
  priorities: Priority[]
  due?: (typeof dueOptions)[number]
  progress?: (typeof progressOptions)[number]
  notes?: boolean
  reminders?: boolean
}
export const noFilters: Filters = { labels: [], priorities: [] }

export function linkedTasks({ notes, reminders }: Pick<Data, 'notes' | 'reminders'>) {
  return {
    notes: new Set(notes.filter((n) => !n.archived).map((n) => n.taskId)),
    reminders: new Set(reminders.filter((r) => !r.dismissed).map((r) => r.taskId)),
  }
}

export function filterTasks(
  tasks: Task[],
  filters: Filters,
  text: string,
  now: number,
  links: ReturnType<typeof linkedTasks>,
) {
  const query = text.trim().toLowerCase()
  const today = day(now)
  const tomorrow = day(tomorrow9(now))
  const date = new Date(now)
  const monday = day(date.setDate(date.getDate() - ((date.getDay() + 6) % 7)))
  const sunday = day(date.setDate(date.getDate() + 6))
  return tasks.filter((task) => {
    if (task.archived) return false
    if (query && !(task.title + ' ' + task.description).toLowerCase().includes(query)) return false
    if (filters.labels.length && !task.labelIds?.some((id) => filters.labels.includes(id)))
      return false
    if (filters.priorities.length && !filters.priorities.includes(task.priority)) return false
    if (filters.notes && !links.notes.has(task.id)) return false
    if (filters.reminders && !links.reminders.has(task.id)) return false
    if (filters.progress) {
      if (!task.checklist?.length) return false
      const complete = task.checklist.every((item) => item.done)
      if (filters.progress === 'Incomplete checklist' && complete) return false
      if (filters.progress === 'Completed checklist' && !complete) return false
    }
    switch (filters.due) {
      case 'Overdue':
        return task.lane !== 'Done' && !!task.due && task.due < today
      case 'Today':
        return task.due === today
      case 'Tomorrow':
        return task.due === tomorrow
      case 'This week':
        return task.due >= monday && task.due <= sunday
      case 'No due date':
        return !task.due
      default:
        return true
    }
  })
}
