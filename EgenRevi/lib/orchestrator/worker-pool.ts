export interface Task<T> {
  id: string
  execute: () => Promise<T>
}

export interface TaskResult<T> {
  taskId: string
  success: boolean
  result?: T
  error?: string
}

export class WorkerPool {
  private maxConcurrent: number
  private running = 0
  private queue: Array<{
    task: Task<unknown>
    resolve: (result: TaskResult<unknown>) => void
  }> = []

  constructor(maxConcurrent: number) {
    this.maxConcurrent = maxConcurrent
  }

  get activeCount(): number {
    return this.running
  }

  get queuedCount(): number {
    return this.queue.length
  }

  async run<T>(task: Task<T>): Promise<TaskResult<T>> {
    return new Promise<TaskResult<T>>((resolve) => {
      this.queue.push({
        task: task as Task<unknown>,
        resolve: resolve as (result: TaskResult<unknown>) => void,
      })
      this.processNext()
    })
  }

  async runAll<T>(tasks: Task<T>[]): Promise<TaskResult<T>[]> {
    return Promise.all(tasks.map((t) => this.run(t)))
  }

  private async processNext(): Promise<void> {
    if (this.running >= this.maxConcurrent || this.queue.length === 0) return

    const item = this.queue.shift()
    if (!item) return

    this.running++

    try {
      const result = await item.task.execute()
      item.resolve({ taskId: item.task.id, success: true, result })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      item.resolve({ taskId: item.task.id, success: false, error: message })
    } finally {
      this.running--
      this.processNext()
    }
  }
}
