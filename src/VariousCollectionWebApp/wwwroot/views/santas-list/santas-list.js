(function () {
    "use strict";

    var STORAGE_KEY = "various-collection-santas-list-v1";
    var DEFAULT_NAMES = ["child 1", "child 2", "child 3"];
    var state = {
        children: DEFAULT_NAMES.map(function (name) {
            return { id: createId(), name: name, marks: {} };
        }),
        reports: {}
    };
    var selectedChildId = null;
    var selectedDate = getToday();
    var elements = {
        childList: document.getElementById("child-list"),
        childSelect: document.getElementById("child-select"),
        nameInput: document.getElementById("new-child-name"),
        dateInput: document.getElementById("record-date"),
        currentChild: document.getElementById("current-child-name"),
        greenCount: document.getElementById("green-count"),
        redCount: document.getElementById("red-count"),
        marksList: document.getElementById("marks-list"),
        actionDate: document.getElementById("action-date-label"),
        notice: document.getElementById("notice"),
        recordCard: document.getElementById("record-card"),
        reportCard: document.getElementById("report-card"),
        reportDate: document.getElementById("report-date"),
        reportChart: document.getElementById("report-chart"),
        parcelOverlay: document.getElementById("parcel-overlay")
    };

    function createId() {
        return "child-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    }

    function getToday() {
        var now = new Date();
        return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    }

    function isValidState(value) {
        return value && Array.isArray(value.children) && value.children.length > 0
            && value.children.every(function (child) {
                return child && typeof child.id === "string" && typeof child.name === "string"
                    && child.marks && typeof child.marks === "object" && !Array.isArray(child.marks);
            })
            && value.reports && typeof value.reports === "object" && !Array.isArray(value.reports);
    }

    function loadState() {
        var saved;
        try {
            saved = window.localStorage.getItem(STORAGE_KEY);
            if (saved === null) return;
            var parsed = JSON.parse(saved);
            if (!isValidState(parsed)) throw new Error("Saved list data is not in the expected format.");
            state = parsed;
        } catch (error) {
            showNotice("Saved list data could not be loaded. Use “Reset all data” to start fresh.");
            console.error("Could not load Santa's list data:", error);
        }
    }

    function saveState() {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            elements.notice.textContent = "";
            return true;
        } catch (error) {
            showNotice("Your changes could not be saved in this browser. Check its storage settings.");
            console.error("Could not save Santa's list data:", error);
            return false;
        }
    }

    function showNotice(message) {
        elements.notice.textContent = message;
    }

    function selectedChild() {
        return state.children.find(function (child) { return child.id === selectedChildId; }) || state.children[0];
    }

    function marksFor(child) {
        if (!child.marks[selectedDate]) child.marks[selectedDate] = [];
        return child.marks[selectedDate];
    }

    function formatDate(dateString) {
        var date = new Date(dateString + "T12:00:00");
        return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    }

    function renderChildren() {
        elements.childSelect.replaceChildren();
        elements.childList.replaceChildren();
        state.children.forEach(function (child) {
            var option = document.createElement("option");
            option.value = child.id;
            option.textContent = child.name;
            option.selected = child.id === selectedChildId;
            elements.childSelect.appendChild(option);

            var item = document.createElement("li");
            item.className = "child-chip";
            var name = document.createElement("span");
            name.textContent = child.name;
            item.appendChild(name);
            if (state.children.length > 1) {
                var remove = document.createElement("button");
                remove.type = "button";
                remove.className = "remove-child";
                remove.dataset.removeChild = child.id;
                remove.setAttribute("aria-label", "Remove " + child.name);
                remove.textContent = "×";
                item.appendChild(remove);
            }
            elements.childList.appendChild(item);
        });
        selectedChildId = selectedChild().id;
        elements.childSelect.value = selectedChildId;
        document.getElementById("previous-child").disabled = state.children.length < 2;
        document.getElementById("next-child").disabled = state.children.length < 2;
    }

    function renderRecord() {
        var child = selectedChild();
        var marks = marksFor(child);
        var greens = marks.filter(function (mark) { return mark.type === "green"; }).length;
        var reds = marks.filter(function (mark) { return mark.type === "red"; }).length;
        elements.currentChild.textContent = child.name;
        elements.greenCount.textContent = greens;
        elements.redCount.textContent = reds;
        elements.actionDate.textContent = formatDate(selectedDate);
        elements.marksList.replaceChildren();

        if (!marks.length) {
            var empty = document.createElement("span");
            empty.className = "empty-marks";
            empty.textContent = "No marks yet. Add one above to get started.";
            elements.marksList.appendChild(empty);
        } else {
            marks.forEach(function (mark, index) {
                var button = document.createElement("button");
                button.type = "button";
                button.className = "mark-token" + (mark.type === "red" ? " is-red" : "");
                button.dataset.markIndex = index;
                button.setAttribute("aria-label", "Remove " + (mark.type === "red" ? "red X" : "green check"));
                button.title = "Tap to remove";
                button.textContent = mark.type === "red" ? "×" : "✓";
                elements.marksList.appendChild(button);
            });
        }
        renderChildren();
    }

    function addMark(type) {
        marksFor(selectedChild()).push({ id: createId(), type: type });
        delete state.reports[selectedDate];
        saveState();
        renderRecord();
        renderReport();
    }

    function netScore(child, date) {
        var marks = child.marks[date] || [];
        return marks.reduce(function (net, mark) { return net + (mark.type === "green" ? 1 : -1); }, 0);
    }

    function renderReport() {
        var report = state.reports[selectedDate];
        elements.reportCard.hidden = !report;
        elements.recordCard.hidden = Boolean(report);
        if (!report) return;
        elements.reportDate.textContent = "Sent on " + formatDate(selectedDate);
        elements.reportChart.replaceChildren();
        var maximum = Math.max(1, ...report.children.map(function (child) { return Math.abs(child.net); }));
        report.children.forEach(function (child) {
            var row = document.createElement("div");
            row.className = "chart-row";
            row.setAttribute("role", "listitem");
            var name = document.createElement("span");
            name.className = "chart-name";
            name.textContent = child.name;
            var track = document.createElement("span");
            track.className = "chart-track";
            track.setAttribute("aria-hidden", "true");
            var bar = document.createElement("span");
            bar.className = "chart-bar" + (child.net < 0 ? " negative" : "");
            var width = Math.abs(child.net) / maximum * 48;
            bar.style.width = width + "%";
            bar.style.left = child.net < 0 ? (50 - width) + "%" : "50%";
            track.appendChild(bar);
            var value = document.createElement("span");
            value.className = "chart-value " + (child.net < 0 ? "negative" : "positive");
            value.textContent = child.net > 0 ? "+" + child.net : String(child.net);
            value.setAttribute("aria-label", child.net + " net green checks");
            row.append(name, track, value);
            elements.reportChart.appendChild(row);
        });
    }

    function sendToSanta() {
        if (state.reports[selectedDate]) {
            renderReport();
            return;
        }
        state.reports[selectedDate] = {
            sentAt: new Date().toISOString(),
            children: state.children.map(function (child) {
                return { id: child.id, name: child.name, net: netScore(child, selectedDate) };
            })
        };
        if (!saveState()) {
            delete state.reports[selectedDate];
            return;
        }
        elements.parcelOverlay.hidden = false;
        window.setTimeout(function () {
            elements.parcelOverlay.hidden = true;
            renderReport();
            elements.reportCard.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 1300);
    }

    function moveChild(direction) {
        var currentIndex = state.children.findIndex(function (child) { return child.id === selectedChildId; });
        selectedChildId = state.children[(currentIndex + direction + state.children.length) % state.children.length].id;
        renderRecord();
    }

    document.getElementById("add-child-form").addEventListener("submit", function (event) {
        event.preventDefault();
        var name = elements.nameInput.value.trim();
        if (!name) return;
        if (state.children.some(function (child) { return child.name.toLocaleLowerCase() === name.toLocaleLowerCase(); })) {
            showNotice("That name is already on the list.");
            return;
        }
        var child = { id: createId(), name: name, marks: {} };
        state.children.push(child);
        selectedChildId = child.id;
        delete state.reports[selectedDate];
        elements.nameInput.value = "";
        saveState();
        renderRecord();
        renderReport();
    });

    elements.childList.addEventListener("click", function (event) {
        var removeButton = event.target.closest("[data-remove-child]");
        if (!removeButton) return;
        var child = state.children.find(function (item) { return item.id === removeButton.dataset.removeChild; });
        if (!child || state.children.length <= 1) return;
        state.children = state.children.filter(function (item) { return item.id !== child.id; });
        if (selectedChildId === child.id) selectedChildId = state.children[0].id;
        delete state.reports[selectedDate];
        saveState();
        renderRecord();
        renderReport();
    });

    elements.childSelect.addEventListener("change", function () {
        selectedChildId = elements.childSelect.value;
        renderRecord();
    });
    document.getElementById("previous-child").addEventListener("click", function () { moveChild(-1); });
    document.getElementById("next-child").addEventListener("click", function () { moveChild(1); });
    elements.dateInput.addEventListener("change", function () {
        if (!elements.dateInput.value) return;
        selectedDate = elements.dateInput.value;
        renderRecord();
        renderReport();
    });
    document.getElementById("add-red").addEventListener("click", function () { addMark("red"); });
    document.getElementById("add-green").addEventListener("click", function () { addMark("green"); });

    elements.marksList.addEventListener("click", function (event) {
        var button = event.target.closest("[data-mark-index]");
        if (!button) return;
        marksFor(selectedChild()).splice(Number(button.dataset.markIndex), 1);
        delete state.reports[selectedDate];
        saveState();
        renderRecord();
        renderReport();
    });

    document.getElementById("send-button").addEventListener("click", sendToSanta);
    document.getElementById("edit-list-button").addEventListener("click", function () {
        elements.reportCard.hidden = true;
        elements.recordCard.hidden = false;
    });
    document.getElementById("reset-button").addEventListener("click", function () {
        if (!window.confirm("Reset Santa's list? This removes saved names, marks, and sent reports from this browser.")) return;
        state.children = DEFAULT_NAMES.map(function (name) {
            return { id: createId(), name: name, marks: {} };
        });
        state.reports = {};
        selectedChildId = state.children[0].id;
        selectedDate = getToday();
        elements.dateInput.value = selectedDate;
        saveState();
        renderRecord();
        renderReport();
    });

    loadState();
    selectedChildId = state.children[0].id;
    elements.dateInput.value = selectedDate;
    renderRecord();
    renderReport();
}());
