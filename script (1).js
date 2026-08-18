/* ===========================================================
   Campus Planner
   Vanilla JS, no build step, no dependencies.
   Data lives in the browser's localStorage.
   =========================================================== */

const STORAGE_KEYS = {
  events: "cp_events",
  templates: "cp_templates",
};

const TYPE_LABELS = {
  assignment: "Assignment",
  project: "Project",
  exam: "Exam",
  personal: "Personal",
};

/* ---------- Default automation templates ---------- */
const DEFAULT_TEMPLATES = [
  {
    id: "t-essay",
    name: "Essay / Paper",
    type: "assignment",
    builtin: true,
    steps: [
      { label: "Pick a topic & outline", daysBefore: 10 },
      { label: "Write first draft", daysBefore: 5 },
      { label: "Revise & proofread", daysBefore: 1 },
      { label: "Submit", daysBefore: 0 },
    ],
  },
  {
    id: "t-problemset",
    name: "Problem Set",
    type: "assignment",
    builtin: true,
    steps: [
      { label: "Start problems", daysBefore: 3 },
      { label: "Check work / office hours", daysBefore: 1 },
      { label: "Submit", daysBefore: 0 },
    ],
  },
  {
    id: "t-groupproject",
    name: "Group Project",
    type: "project",
    builtin: true,
    steps: [
      { label: "Kickoff meeting & divide tasks", daysBefore: 14 },
      { label: "Check-in with group", daysBefore: 7 },
      { label: "Combine & review sections", daysBefore: 3 },
      { label: "Final polish", daysBefore: 1 },
      { label: "Submit", daysBefore: 0 },
    ],
  },
  {
    id: "t-exam",
    name: "Exam",
    type: "exam",
    builtin: true,
    steps: [
      { label: "Review notes & make study guide", daysBefore: 7 },
      { label: "Practice problems", daysBefore: 3 },
      { label: "Final review", daysBefore: 1 },
      { label: "Exam day", daysBefore: 0 },
    ],
  },
  {
    id: "t-reading",
    name: "Reading / Discussion Post",
    type: "assignment",
    builtin: true,
    steps: [
      { label: "Do the reading", daysBefore: 2 },
      { label: "Post response", daysBefore: 0 },
    ],
  },
];

/* ---------- State ---------- */
let state = {
  events: [],
  templates: [],
};

let calendarCursor = new Date(); // controls which month is shown
calendarCursor.setDate(1);

/* ---------- Persistence (falls back gracefully if storage is unavailable) ---------- */
function loadState() {
  try {
    const rawEvents = localStorage.getItem(STORAGE_KEYS.events);
    const rawTemplates = localStorage.getItem(STORAGE_KEYS.templates);
    state.events = rawEvents ? JSON.parse(rawEvents) : [];
    state.templates = rawTemplates ? JSON.parse(rawTemplates) : DEFAULT_TEMPLATES.slice();
    if (!rawTemplates) saveState();
  } catch (err) {
    console.warn("Storage unavailable, using in-memory state for this session.", err);
    state.events = [];
    state.templates = DEFAULT_TEMPLATES.slice();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(state.events));
    localStorage.setItem(STORAGE_KEYS.templates, JSON.stringify(state.templates));
  } catch (err) {
    console.warn("Could not save to storage.", err);
  }
}

/* ---------- Date helpers ---------- */
function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isoAddDays(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - days);
  return toISODate(dt);
}

function formatFriendly(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function todayISO() {
  return toISODate(new Date());
}

/* ===========================================================
   Tabs
   =========================================================== */
function initTabs() {
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
}

function switchTab(name) {
  document.querySelectorAll(".tab").forEach((btn) => {
    const active = btn.dataset.tab === name;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".panel").forEach((panel) => {
    const active = panel.id === `panel-${name}`;
    panel.classList.toggle("is-active", active);
    panel.hidden = !active;
  });
  if (name === "templates") renderTemplateGrid();
  if (name === "add") populateTemplateOptions();
}

/* ===========================================================
   Calendar rendering
   =========================================================== */
function renderCalendar() {
  const grid = document.getElementById("calendar-grid");
  const label = document.getElementById("month-label");
  grid.innerHTML = "";

  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  label.textContent = calendarCursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const firstOfMonth = new Date(year, month, 1);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  const today = todayISO();

  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - startWeekday + 1;
    let cellDate, muted = false;

    if (dayNum < 1) {
      cellDate = new Date(year, month - 1, daysInPrevMonth + dayNum);
      muted = true;
    } else if (dayNum > daysInMonth) {
      cellDate = new Date(year, month + 1, dayNum - daysInMonth);
      muted = true;
    } else {
      cellDate = new Date(year, month, dayNum);
    }

    const iso = toISODate(cellDate);
    const cell = document.createElement("div");
    cell.className = "day-cell" + (muted ? " is-muted" : "") + (iso === today ? " is-today" : "");
    cell.setAttribute("role", "gridcell");
    cell.tabIndex = 0;

    const numEl = document.createElement("div");
    numEl.className = "day-num";
    numEl.textContent = cellDate.getDate();
    cell.appendChild(numEl);

    const dayEvents = state.events.filter((e) => e.date === iso);
    if (dayEvents.length) {
      const pillWrap = document.createElement("div");
      pillWrap.className = "day-pills";
      dayEvents.slice(0, 3).forEach((ev) => {
        const pill = document.createElement("div");
        pill.className = `pill pill--${ev.type}` + (ev.done ? " is-done" : "");
        pill.textContent = ev.label ? `${ev.title} — ${ev.label}` : ev.title;
        pillWrap.appendChild(pill);
      });
      if (dayEvents.length > 3) {
        const more = document.createElement("div");
        more.className = "pill-more";
        more.textContent = `+${dayEvents.length - 3} more`;
        pillWrap.appendChild(more);
      }
      cell.appendChild(pillWrap);
    }

    cell.addEventListener("click", () => openDayDrawer(iso));
    cell.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDayDrawer(iso); }
    });

    grid.appendChild(cell);
  }

  renderUpcoming();
}

function changeMonth(delta) {
  calendarCursor.setMonth(calendarCursor.getMonth() + delta);
  renderCalendar();
}

/* ---------- Day drawer ---------- */
function openDayDrawer(iso) {
  const drawer = document.getElementById("day-drawer");
  const title = document.getElementById("day-drawer-title");
  const list = document.getElementById("day-item-list");

  title.textContent = formatFriendly(iso);
  list.innerHTML = "";

  const dayEvents = state.events.filter((e) => e.date === iso);

  if (!dayEvents.length) {
    const empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Nothing scheduled for this day.";
    list.appendChild(empty);
  } else {
    dayEvents.forEach((ev) => {
      list.appendChild(buildDayItemRow(ev, iso));
    });
  }

  drawer.hidden = false;
}

function closeDayDrawer() {
  document.getElementById("day-drawer").hidden = true;
}

/* Builds one row in the day drawer. Supports an inline, fillable edit
   mode so an assignment can be corrected without deleting and re-adding it. */
function buildDayItemRow(ev, iso) {
  const li = document.createElement("li");
  li.className = "day-item";
  renderDayItemDisplay(li, ev, iso);
  return li;
}

function renderDayItemDisplay(li, ev, iso) {
  li.innerHTML = "";
  li.classList.remove("is-editing");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = !!ev.done;
  checkbox.setAttribute("aria-label", "Mark done");
  checkbox.addEventListener("change", () => {
    ev.done = checkbox.checked;
    saveState();
    renderCalendar();
    titleEl.classList.toggle("is-done", ev.done);
  });

  const body = document.createElement("div");
  body.className = "day-item-body";

  const titleEl = document.createElement("div");
  titleEl.className = "d-title" + (ev.done ? " is-done" : "");
  titleEl.textContent = ev.label ? `${ev.title} — ${ev.label}` : ev.title;

  const meta = document.createElement("div");
  meta.className = "d-meta";
  meta.textContent = `${TYPE_LABELS[ev.type] || ev.type}${ev.course ? " · " + ev.course : ""}`;

  const actions = document.createElement("div");
  actions.className = "day-item-actions";

  const editBtn = document.createElement("button");
  editBtn.className = "text-btn";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => renderDayItemEdit(li, ev, iso));

  const delBtn = document.createElement("button");
  delBtn.className = "text-btn text-btn--danger";
  delBtn.textContent = "Remove";
  delBtn.addEventListener("click", () => {
    state.events = state.events.filter((e) => e.id !== ev.id);
    saveState();
    renderCalendar();
    openDayDrawer(iso);
  });

  actions.appendChild(editBtn);
  actions.appendChild(delBtn);

  body.appendChild(titleEl);
  body.appendChild(meta);
  body.appendChild(actions);
  li.appendChild(checkbox);
  li.appendChild(body);
}

function renderDayItemEdit(li, ev, iso) {
  li.innerHTML = "";
  li.classList.add("is-editing");

  const form = document.createElement("div");
  form.className = "day-item-edit-form";

  const titleInput = document.createElement("input");
  titleInput.type = "text";
  titleInput.value = ev.title;
  titleInput.placeholder = "Title";
  titleInput.setAttribute("aria-label", "Title");

  const labelInput = document.createElement("input");
  labelInput.type = "text";
  labelInput.value = ev.label || "";
  labelInput.placeholder = "Step label (optional)";
  labelInput.setAttribute("aria-label", "Step label");

  const courseInput = document.createElement("input");
  courseInput.type = "text";
  courseInput.value = ev.course || "";
  courseInput.placeholder = "Course (optional)";
  courseInput.setAttribute("aria-label", "Course");

  const row2 = document.createElement("div");
  row2.className = "edit-row-split";

  const typeSelect = document.createElement("select");
  Object.keys(TYPE_LABELS).forEach((key) => {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = TYPE_LABELS[key];
    if (key === ev.type) opt.selected = true;
    typeSelect.appendChild(opt);
  });
  typeSelect.setAttribute("aria-label", "Type");

  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.value = ev.date;
  dateInput.setAttribute("aria-label", "Date");

  row2.appendChild(typeSelect);
  row2.appendChild(dateInput);

  const actions = document.createElement("div");
  actions.className = "day-item-actions";

  const saveBtn = document.createElement("button");
  saveBtn.className = "text-btn text-btn--save";
  saveBtn.textContent = "Save";
  saveBtn.addEventListener("click", () => {
    const newTitle = titleInput.value.trim();
    const newDate = dateInput.value;
    if (!newTitle || !newDate) return;
    ev.title = newTitle;
    ev.label = labelInput.value.trim();
    ev.course = courseInput.value.trim();
    ev.type = typeSelect.value;
    const dateChanged = ev.date !== newDate;
    ev.date = newDate;
    saveState();
    renderCalendar();
    if (dateChanged) {
      openDayDrawer(newDate);
    } else {
      renderDayItemDisplay(li, ev, iso);
    }
  });

  const cancelBtn = document.createElement("button");
  cancelBtn.className = "text-btn";
  cancelBtn.textContent = "Cancel";
  cancelBtn.addEventListener("click", () => renderDayItemDisplay(li, ev, iso));

  actions.appendChild(saveBtn);
  actions.appendChild(cancelBtn);

  form.appendChild(titleInput);
  form.appendChild(labelInput);
  form.appendChild(courseInput);
  form.appendChild(row2);
  form.appendChild(actions);
  li.appendChild(form);
}

/* ---------- Upcoming widget ---------- */
function renderUpcoming() {
  const list = document.getElementById("upcoming-list");
  list.innerHTML = "";

  const today = todayISO();
  const upcoming = state.events
    .filter((e) => !e.done && e.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);

  if (!upcoming.length) {
    const empty = document.createElement("p");
    empty.className = "empty-note";
    empty.textContent = "Nothing on the horizon — add your first item to get started.";
    list.appendChild(empty);
    return;
  }

  upcoming.forEach((ev) => {
    const li = document.createElement("li");
    li.className = `upcoming-item type-${ev.type}`;
    li.style.cursor = "pointer";

    const titleSpan = document.createElement("span");
    titleSpan.className = "u-title";
    titleSpan.textContent = ev.label ? `${ev.title} — ${ev.label}` : ev.title;

    const metaSpan = document.createElement("span");
    metaSpan.className = "u-meta";
    metaSpan.textContent = formatFriendly(ev.date);

    li.appendChild(titleSpan);
    li.appendChild(metaSpan);
    
    // Click to navigate to that date
    li.addEventListener("click", () => {
      const [year, month, day] = ev.date.split('-').map(Number);
      calendarCursor = new Date(year, month - 1, 1);
      renderCalendar();
      openDayDrawer(ev.date);
    });

    list.appendChild(li);
  });
}

/* ===========================================================
   Add Item form + automation engine
   =========================================================== */
function populateTemplateOptions() {
  const typeSelect = document.getElementById("item-type");
  const templateSelect = document.getElementById("item-template");
  const currentType = typeSelect.value;

  templateSelect.innerHTML = '<option value="">No template — just the due date</option>';
  state.templates
    .filter((t) => t.type === currentType)
    .forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t.id;
      opt.textContent = t.name;
      templateSelect.appendChild(opt);
    });

  document.getElementById("preview-box").hidden = true;
}

function computeSchedule(title, dueISO, template) {
  if (!template) return [{ title, label: "", date: dueISO }];
  return template.steps
    .map((s) => ({ title, label: s.label, date: isoAddDays(dueISO, s.daysBefore) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function initAddForm() {
  const form = document.getElementById("add-item-form");
  const typeSelect = document.getElementById("item-type");
  const previewBtn = document.getElementById("preview-btn");
  const previewBox = document.getElementById("preview-box");
  const previewList = document.getElementById("preview-list");

  typeSelect.addEventListener("change", populateTemplateOptions);

  previewBtn.addEventListener("click", () => {
    const title = document.getElementById("item-title").value.trim();
    const due = document.getElementById("item-due").value;
    if (!title || !due) {
      previewBox.hidden = false;
      previewList.innerHTML = "<li>Add a title and due date first.</li>";
      return;
    }
    const templateId = document.getElementById("item-template").value;
    const template = state.templates.find((t) => t.id === templateId);
    const schedule = computeSchedule(title, due, template);

    previewList.innerHTML = "";
    schedule.forEach((s) => {
      const li = document.createElement("li");
      li.textContent = `${formatFriendly(s.date)}${s.label ? " — " + s.label : ""}`;
      previewList.appendChild(li);
    });
    previewBox.hidden = false;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = document.getElementById("item-title").value.trim();
    const course = document.getElementById("item-course").value.trim();
    const type = document.getElementById("item-type").value;
    const due = document.getElementById("item-due").value;
    const templateId = document.getElementById("item-template").value;
    const template = state.templates.find((t) => t.id === templateId);

    if (!title || !due) return;

    const schedule = computeSchedule(title, due, template);
    const groupId = "g-" + Date.now();

    schedule.forEach((s, idx) => {
      state.events.push({
        id: `e-${Date.now()}-${idx}`,
        groupId,
        title: s.title,
        label: s.label,
        course,
        type,
        date: s.date,
        done: false,
      });
    });

    saveState();
    renderCalendar();
    form.reset();
    previewBox.hidden = true;
    populateTemplateOptions();
    switchTab("calendar");
  });
}

/* ===========================================================
   Templates management
   =========================================================== */
let editingTemplateId = null;

function renderTemplateGrid() {
  const grid = document.getElementById("template-grid");
  grid.innerHTML = "";

  state.templates.forEach((t) => {
    const card = document.createElement("div");
    card.className = `template-card type-${t.type}`;

    const h4 = document.createElement("h4");
    h4.textContent = t.name;

    const typeTag = document.createElement("div");
    typeTag.className = "t-type";
    typeTag.textContent = TYPE_LABELS[t.type] || t.type;

    const ol = document.createElement("ol");
    t.steps
      .slice()
      .sort((a, b) => b.daysBefore - a.daysBefore)
      .forEach((s) => {
        const li = document.createElement("li");
        li.textContent = s.daysBefore === 0 ? `${s.label} (due date)` : `${s.label} — ${s.daysBefore} day${s.daysBefore === 1 ? "" : "s"} before`;
        ol.appendChild(li);
      });

    const actions = document.createElement("div");
    actions.className = "template-card-actions";

    if (!t.builtin) {
      const editBtn = document.createElement("button");
      editBtn.className = "text-btn";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => openTemplateForm(t));

      const delBtn = document.createElement("button");
      delBtn.className = "text-btn";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        state.templates = state.templates.filter((x) => x.id !== t.id);
        saveState();
        renderTemplateGrid();
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
    } else {
      const tag = document.createElement("span");
      tag.className = "empty-note";
      tag.textContent = "Built-in";
      actions.appendChild(tag);
    }

    card.appendChild(h4);
    card.appendChild(typeTag);
    card.appendChild(ol);
    card.appendChild(actions);
    grid.appendChild(card);
  });
}

function openTemplateForm(template) {
  editingTemplateId = template ? template.id : null;
  document.getElementById("template-form-card").hidden = false;
  document.getElementById("template-form-title").textContent = template ? "Edit template" : "New template";
  document.getElementById("template-name").value = template ? template.name : "";
  document.getElementById("template-type").value = template ? template.type : "assignment";

  const rows = document.getElementById("steps-rows");
  rows.innerHTML = "";
  const steps = template ? template.steps : [{ label: "", daysBefore: 0 }];
  steps.forEach((s) => addStepRow(s.label, s.daysBefore));

  document.getElementById("template-form-card").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function closeTemplateForm() {
  document.getElementById("template-form-card").hidden = true;
  document.getElementById("template-form").reset();
  editingTemplateId = null;
}

function addStepRow(label = "", daysBefore = 0) {
  const rows = document.getElementById("steps-rows");
  const row = document.createElement("div");
  row.className = "step-row";

  const labelInput = document.createElement("input");
  labelInput.type = "text";
  labelInput.placeholder = "e.g., Draft outline";
  labelInput.value = label;
  labelInput.required = true;

  const daysInput = document.createElement("input");
  daysInput.type = "number";
  daysInput.min = "0";
  daysInput.value = daysBefore;
  daysInput.required = true;

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "remove-step";
  removeBtn.setAttribute("aria-label", "Remove step");
  removeBtn.textContent = "\u00d7";
  removeBtn.addEventListener("click", () => row.remove());

  row.appendChild(labelInput);
  row.appendChild(daysInput);
  row.appendChild(removeBtn);
  rows.appendChild(row);
}

function initTemplateForm() {
  document.getElementById("new-template-btn").addEventListener("click", () => openTemplateForm(null));
  document.getElementById("cancel-template-btn").addEventListener("click", closeTemplateForm);
  document.getElementById("add-step-row").addEventListener("click", () => addStepRow());

  document.getElementById("template-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("template-name").value.trim();
    const type = document.getElementById("template-type").value;
    const rows = document.querySelectorAll("#steps-rows .step-row");
    const steps = Array.from(rows)
      .map((row) => {
        const inputs = row.querySelectorAll("input");
        return { label: inputs[0].value.trim(), daysBefore: Number(inputs[1].value) || 0 };
      })
      .filter((s) => s.label);

    if (!name || !steps.length) return;

    if (editingTemplateId) {
      const t = state.templates.find((x) => x.id === editingTemplateId);
      t.name = name;
      t.type = type;
      t.steps = steps;
    } else {
      state.templates.push({
        id: "t-" + Date.now(),
        name,
        type,
        steps,
        builtin: false,
      });
    }

    saveState();
    closeTemplateForm();
    renderTemplateGrid();
  });
}

/* ===========================================================
   Bulk Import from CSV
   =========================================================== */
function parseBulkCSV(text) {
  const lines = text.trim().split('\n').filter(line => line.trim());
  const results = [];
  const errors = [];

  lines.forEach((line, idx) => {
    const parts = line.split(',').map(p => p.trim());
    if (parts.length < 3) {
      errors.push(`Line ${idx + 1}: missing fields (need at least 3: name, date, type). Got: ${parts.length}`);
      return;
    }

    const [title, dueDateStr, typeStr, ...rest] = parts;
    const templateName = rest.join(',').trim() || null; // handle template names with commas
    
    if (!title || !dueDateStr || !typeStr) {
      errors.push(`Line ${idx + 1}: empty required field. Title: "${title}", Date: "${dueDateStr}", Type: "${typeStr}"`);
      return;
    }

    // validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dueDateStr)) {
      errors.push(`Line ${idx + 1}: date "${dueDateStr}" must be YYYY-MM-DD format`);
      return;
    }

    // validate type
    const type = typeStr.toLowerCase().trim();
    if (!TYPE_LABELS[type]) {
      errors.push(`Line ${idx + 1}: type "${typeStr}" not recognized. Use: assignment, project, exam, or personal`);
      return;
    }

    // find template if specified
    let template = null;
    if (templateName) {
      template = state.templates.find(t => t.name.toLowerCase() === templateName.toLowerCase());
      if (!template) {
        const availableTemplates = state.templates.map(t => t.name).join(', ');
        errors.push(`Line ${idx + 1}: template "${templateName}" not found. Available: ${availableTemplates}`);
        return;
      }
    }

    results.push({ title, date: dueDateStr, type, template, templateName: templateName || "(no template)" });
  });

  return { results, errors };
}

function initBulkImport() {
  const previewBtn = document.getElementById("bulk-preview-btn");
  const importBtn = document.getElementById("bulk-import-btn");
  const csvInput = document.getElementById("bulk-csv");
  const previewBox = document.getElementById("bulk-preview-box");
  const previewCount = document.getElementById("bulk-preview-count");
  const previewList = document.getElementById("bulk-preview-list");
  const statusDiv = document.getElementById("bulk-status");
  const statusMsg = document.getElementById("bulk-status-msg");

  previewBtn.addEventListener("click", () => {
    const text = csvInput.value.trim();
    console.log("Preview clicked. Text length:", text.length);
    if (!text) {
      console.log("No text in textarea");
      previewBox.hidden = true;
      return;
    }

    const { results, errors } = parseBulkCSV(text);
    console.log("Parse results:", results.length, "assignments,", errors.length, "errors");
    console.log("Errors:", errors);

    previewList.innerHTML = "";
    if (errors.length) {
      const errEl = document.createElement("li");
      errEl.style.color = "var(--text-muted)";
      errEl.innerHTML = `<strong>Errors found:</strong><ul>${errors.map(e => `<li>${e}</li>`).join('')}</ul>`;
      previewList.appendChild(errEl);
    }

    results.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.title} (${formatFriendly(item.date)}) — ${TYPE_LABELS[item.type]} [${item.templateName}]`;
      previewList.appendChild(li);
    });

    previewCount.textContent = results.length;
    previewBox.hidden = false;
    console.log("Preview box displayed");
  });

  importBtn.addEventListener("click", () => {
    const text = csvInput.value.trim();
    if (!text) {
      statusMsg.textContent = "No data to import.";
      statusDiv.hidden = false;
      return;
    }

    const { results, errors } = parseBulkCSV(text);

    if (errors.length && results.length === 0) {
      statusMsg.textContent = `Errors found. Fix and try again. ${errors[0]}`;
      statusDiv.hidden = false;
      statusDiv.style.backgroundColor = "var(--exam-soft)";
      return;
    }

    // Add all valid results
    const bulkCourse = document.getElementById("bulk-course").value.trim();
    let addedCount = 0;

    results.forEach((item) => {
      const schedule = computeSchedule(item.title, item.date, item.template);
      const groupId = "g-" + Date.now() + "-" + Math.random();

      schedule.forEach((s, idx) => {
        state.events.push({
          id: `e-${Date.now()}-${idx}-${Math.random()}`,
          groupId,
          title: s.title,
          label: s.label,
          course: bulkCourse,
          type: item.type,
          date: s.date,
          done: false,
        });
        addedCount++;
      });
    });

    saveState();
    renderCalendar();
    csvInput.value = "";
    previewBox.hidden = true;
    document.getElementById("bulk-course").value = "";
    statusMsg.textContent = `✓ Imported ${results.length} assignment${results.length !== 1 ? 's' : ''} (${addedCount} total steps).`;
    statusDiv.style.backgroundColor = "var(--assignment-soft)";
    statusDiv.hidden = false;
    switchTab("calendar");
  });
}

/* ===========================================================
   Init
   =========================================================== */
function init() {
  loadState();
  initTabs();
  initAddForm();
  initTemplateForm();
  initBulkImport();
  populateTemplateOptions();

  document.getElementById("prev-month").addEventListener("click", () => changeMonth(-1));
  document.getElementById("next-month").addEventListener("click", () => changeMonth(1));
  document.getElementById("today-btn").addEventListener("click", () => {
    calendarCursor = new Date();
    calendarCursor.setDate(1);
    renderCalendar();
  });
  document.getElementById("close-drawer").addEventListener("click", closeDayDrawer);
  document.getElementById("day-drawer").addEventListener("click", (e) => {
    if (e.target.id === "day-drawer") closeDayDrawer();
  });

  // default due-date field to today for convenience
  document.getElementById("item-due").value = todayISO();

  renderCalendar();
}

document.addEventListener("DOMContentLoaded", init);
