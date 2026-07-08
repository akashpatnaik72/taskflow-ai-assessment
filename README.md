# TaskFlow AI Assessment

A full-stack Task Tracker application built for the Saiva Space Junior Full Stack AI Assessment.

The project focuses on building a simple, reliable, and user-friendly task management system using FastAPI and React. AI tools were used as a development assistant while manually reviewing, testing, and improving the implementation.

## Tech Stack

Frontend:

* React
* CSS

Backend:

* Python
* FastAPI
* Pydantic

Storage:

* In-memory storage

Testing:

* Pytest

## Features

### Task Management

* Create new tasks
* View all tasks
* Update task title
* Mark tasks as completed or active
* Delete tasks

### Priority Management

Supported priorities:

* High
* Medium
* Low

Features:

* Default priority selection
* Priority validation
* Filter tasks by priority
* Sort tasks based on priority

Priority order:

High → Medium → Low

## Productivity Improvements

Additional improvements:

* Task status dashboard
* Total, completed, and remaining task count
* Focus section for important tasks
* Active and completed task separation
* Search functionality
* Priority-based organization
* Better empty and loading states
* Light and dark mode support

## Backend API Endpoints

Create Task

POST /tasks

Request:

{
"title": "Complete FastAPI project"
}

Response:

{
"id": 1,
"title": "Complete FastAPI project",
"completed": false
}

Get Tasks

GET /tasks

Update Task

PATCH /tasks/{id}

Delete Task

DELETE /tasks/{id}

Priority Filtering:

GET /tasks?priority=high

Priority Sorting:

GET /tasks?sort=priority

## Running Backend

Navigate to backend:

cd backend

Create virtual environment:

python -m venv .venv

Activate environment:

Windows:

.venv\Scripts\activate

Linux/Mac:

source .venv/bin/activate

Install dependencies:

pip install -r requirements.txt

Run application:

uvicorn main:app --reload

## Running Tests

From backend folder:

pytest

## Running Frontend

Navigate to frontend:

cd frontend

Install dependencies:

npm install

Start development server:

npm run dev

## AI Usage

AI was used as a development assistant for:

* Understanding requirements
* Generating initial implementation ideas
* Improving frontend structure
* Reviewing possible edge cases

The generated output was reviewed and adjusted to match the required API behavior, validation rules, status codes, and testing requirements.

## Development Focus

The goal was to build a clean and maintainable application by focusing on:

* Correct API behavior
* Simple architecture
* Requirement completion
* Testing
* User experience improvements

