from typing import Any


class TaskStorage:
    def __init__(self) -> None:
        self.reset()

    def reset(self) -> None:
        self._tasks: dict[int, dict[str, Any]] = {}
        self._next_id = 1

    def create_task(self, title: str, priority: str = "medium") -> dict[str, Any]:
        task = {
            "id": self._next_id,
            "title": title,
            "completed": False,
            "priority": priority,
        }
        self._tasks[self._next_id] = task
        self._next_id += 1
        return task

    def list_tasks(self, priority: str | None = None, sort: str | None = None) -> list[dict[str, Any]]:
        tasks = list(self._tasks.values())
        if priority is not None:
            tasks = [t for t in tasks if t.get("priority") == priority]
        if sort == "priority":
            priority_order = {"high": 0, "medium": 1, "low": 2}
            tasks.sort(key=lambda t: priority_order.get(t.get("priority", "medium"), 1))
        return tasks

    def get_task(self, task_id: int) -> dict[str, Any] | None:
        return self._tasks.get(task_id)

    def update_task(
        self,
        task_id: int,
        *,
        title: str | None = None,
        completed: bool | None = None,
        priority: str | None = None,
    ) -> dict[str, Any] | None:
        task = self._tasks.get(task_id)
        if not task:
            return None
        if title is not None:
            task["title"] = title
        if completed is not None:
            task["completed"] = completed
        if priority is not None:
            task["priority"] = priority
        return task

    def delete_task(self, task_id: int) -> bool:
        if task_id in self._tasks:
            del self._tasks[task_id]
            return True
        return False


storage = TaskStorage()

