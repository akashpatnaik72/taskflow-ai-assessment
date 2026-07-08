import pytest
from app.storage import storage


# --- PR1 UNIT TESTS ---

@pytest.mark.pr1
def test_storage_crud_operations():
    """Unit test verifying the TaskStorage CRUD operations directly."""
    # Create task
    task = storage.create_task("Test Task", priority="low")
    assert task["id"] == 1
    assert task["title"] == "Test Task"
    assert task["completed"] is False
    assert task["priority"] == "low"

    # Get task
    retrieved = storage.get_task(1)
    assert retrieved == task

    # Update task
    updated = storage.update_task(1, title="Updated Title", completed=True, priority="high")
    assert updated is not None
    assert updated["title"] == "Updated Title"
    assert updated["completed"] is True
    assert updated["priority"] == "high"

    # Delete task
    assert storage.delete_task(1) is True
    assert storage.get_task(1) is None
    assert storage.delete_task(1) is False


@pytest.mark.pr1
def test_validation_missing_and_empty_title(client):
    """Unit/integration test verifying that empty or missing titles return 422."""
    # Empty title
    response = client.post("/tasks", json={"title": ""})
    assert response.status_code == 422

    # Whitespace title
    response = client.post("/tasks", json={"title": "   "})
    assert response.status_code == 422

    # Missing title
    response = client.post("/tasks", json={})
    assert response.status_code == 422


# --- PR2 REGRESSION / UNIT TESTS ---

@pytest.mark.pr2
def test_validation_invalid_priority(client):
    """Regression test verifying that invalid priority values return 422."""
    # Invalid priority
    response = client.post("/tasks", json={"title": "Task 1", "priority": "critical"})
    assert response.status_code == 422

    # Valid priorities
    for p in ["low", "medium", "high"]:
        res = client.post("/tasks", json={"title": "Task", "priority": p})
        assert res.status_code == 201
        assert res.json()["priority"] == p


# --- PR1 INTEGRATION TEST ---

@pytest.mark.pr1
def test_api_task_crud_lifecycle(client):
    """Integration test verifying full HTTP CRUD API lifecycle."""
    # 1. Create a task
    response = client.post("/tasks", json={"title": "Buy groceries"})
    assert response.status_code == 201
    task = response.json()
    assert task["id"] == 1
    assert task["title"] == "Buy groceries"
    assert task["completed"] is False
    assert task["priority"] == "medium"  # Default from PR2

    # 2. List tasks
    response = client.get("/tasks")
    assert response.status_code == 200
    tasks = response.json()
    assert len(tasks) == 1
    assert tasks[0]["id"] == 1

    # 3. Update task
    response = client.patch("/tasks/1", json={"completed": True})
    assert response.status_code == 200
    updated_task = response.json()
    assert updated_task["completed"] is True
    assert updated_task["title"] == "Buy groceries"

    # Try updating unknown task
    response = client.patch("/tasks/999", json={"title": "New Title"})
    assert response.status_code == 404

    # 4. Delete task
    response = client.delete("/tasks/1")
    assert response.status_code == 204
    assert response.text == ""

    # Try deleting unknown task
    response = client.delete("/tasks/1")
    assert response.status_code == 404


# --- PR2 INTEGRATION TEST ---

@pytest.mark.pr2
def test_api_priority_filtering_and_sorting(client):
    """Integration test verifying sorting and filtering by priority."""
    # Create high, medium, low tasks
    client.post("/tasks", json={"title": "Task Low", "priority": "low"})
    client.post("/tasks", json={"title": "Task High", "priority": "high"})
    client.post("/tasks", json={"title": "Task Medium", "priority": "medium"})

    # 1. Test filtering by priority
    response = client.get("/tasks", params={"priority": "high"})
    assert response.status_code == 200
    tasks = response.json()
    assert len(tasks) == 1
    assert tasks[0]["title"] == "Task High"

    # 2. Test sorting by priority (high -> medium -> low)
    response = client.get("/tasks", params={"sort": "priority"})
    assert response.status_code == 200
    tasks = response.json()
    assert len(tasks) == 3
    assert tasks[0]["title"] == "Task High"
    assert tasks[1]["title"] == "Task Medium"
    assert tasks[2]["title"] == "Task Low"
