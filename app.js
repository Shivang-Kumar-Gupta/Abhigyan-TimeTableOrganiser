const express = require("express");
const multer = require("multer");
const path = require("path");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use("/uploads", express.static("uploads"));

/* =========================
   FILE UPLOAD CONFIG
========================= */

const fs = require("fs");

if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({ storage: storage });

/* =========================
   DATA STORAGE
========================= */

let subjects = [];
let tasks = [];

/* =========================
   BACKEND ROUTES
========================= */

// Add Subject
app.post("/add-subject", (req, res) => {
  subjects.push(req.body);
  res.json({ message: "Subject Added" });
});

// Add Task with File Upload
app.post("/add-task", upload.single("assignmentFile"), (req, res) => {
  const { subjectName, deadline } = req.body;

  tasks.push({
    subjectName,
    deadline,
    file: req.file ? req.file.filename : null,
  });

  res.redirect("/");
});

// Get Data
app.get("/get-data", (req, res) => {
  res.json({ subjects, tasks });
});

// Delete Subject
app.delete("/delete-subject/:index", (req, res) => {
  subjects.splice(req.params.index, 1);
  res.json({ message: "Deleted" });
});

// Delete Task
app.delete("/delete-task/:index", (req, res) => {
  tasks.splice(req.params.index, 1);
  res.json({ message: "Deleted" });
});

/* =========================
   FRONTEND
========================= */

app.get("/", (req, res) => {
  res.send(`
<!DOCTYPE html>
<html>
<head>
<title>Smart Timetable Optimizer</title>
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400&display=swap" rel="stylesheet">
<style>
body {
  font-family: "Nunito", sans-serif;
  font-weight: 400;
  height: 100vh;
  color: #333;
  background-image: linear-gradient(to top left, #753682 0%, #bf2e34 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.container {
  background: white;
  padding: 30px;
  border-radius: 15px;
  width: 500px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.2);
}

input, button {
  margin: 8px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid #ccc;
}

button {
  background: #753682;
  color: white;
  cursor: pointer;
}

button:hover {
  background: #bf2e34;
}

.list-item {
  background: #f2f2f2;
  margin: 6px;
  padding: 8px;
  border-radius: 8px;
}

.delete-btn {
  background: red;
}
</style>
</head>
<body>

<div class="container">
<h2>Smart Timetable Optimizer</h2>

<h3>Add Subject</h3>
<input id="subjectName" placeholder="Subject Name">
<input id="difficulty" placeholder="Difficulty">
<br>
<button onclick="addSubject()">Add Subject</button>

<h3>Add Assignment</h3>
<form action="/add-task" method="POST" enctype="multipart/form-data">
  <input name="subjectName" placeholder="Subject Name" required>
  <input type="date" name="deadline" required>
  <input type="file" name="assignmentFile">
  <br>
  <button type="submit">Add Assignment</button>
</form>

<h3>All Subjects</h3>
<div id="subjectList"></div>

<h3>All Assignments</h3>
<div id="taskList"></div>

</div>

<script>
async function addSubject() {
  const name = document.getElementById("subjectName").value;
  const difficulty = document.getElementById("difficulty").value;

  await fetch("/add-subject", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, difficulty })
  });

  location.reload();
}

async function loadData() {
  const res = await fetch("/get-data");
  const data = await res.json();

  let subjectHTML = "";
  data.subjects.forEach((sub, index) => {
    subjectHTML += \`
      <div class="list-item">
        \${sub.name} (Difficulty: \${sub.difficulty})
        <button class="delete-btn" onclick="deleteSubject(\${index})">Delete</button>
      </div>
    \`;
  });

  let taskHTML = "";
  data.tasks.forEach((task, index) => {
    taskHTML += \`
      <div class="list-item">
        \${task.subjectName} (Deadline: \${task.deadline})
        \${task.file ? '<br><a href="/uploads/' + task.file + '" target="_blank">Download File</a>' : ''}
        <br>
        <button class="delete-btn" onclick="deleteTask(\${index})">Delete</button>
      </div>
    \`;
  });

  document.getElementById("subjectList").innerHTML = subjectHTML;
  document.getElementById("taskList").innerHTML = taskHTML;
}

async function deleteSubject(index) {
  await fetch("/delete-subject/" + index, { method: "DELETE" });
  location.reload();
}

async function deleteTask(index) {
  await fetch("/delete-task/" + index, { method: "DELETE" });
  location.reload();
}

loadData();
</script>

</body>
</html>
`);
});

app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
