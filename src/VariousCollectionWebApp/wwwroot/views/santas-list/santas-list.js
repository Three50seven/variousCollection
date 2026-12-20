(function () {
    "use strict";

    var STORAGE_KEY = "various-collection-santas-list-v1";
    var DATA_VERSION = 2;
    var DEFAULT_NAMES = ["child 1", "child 2", "child 3"];
    var state = createDefaultState();
    var selectedChildId = null;
    var selectedDate = getToday();
    var chartRange = "max";
    var visibleChartChildIds = null;
    var elements = {
        childList: document.getElementById("child-list"),
        childrenNotice: document.getElementById("children-notice"),
        childSelect: document.getElementById("child-select"),
        settingsToggle: document.getElementById("settings-toggle"),
        settingsPanel: document.getElementById("settings-panel"),
        settingsContent: document.getElementById("settings-content"),
        adminVerdictCard: document.getElementById("admin-verdict-card"),
        adminVerdictPeriod: document.getElementById("admin-verdict-period"),
        adminChristmasReportTitle: document.getElementById("admin-christmas-report-title"),
        adminChristmasReportPeriod: document.getElementById("admin-christmas-report-period"),
        adminChristmasResults: document.getElementById("admin-christmas-results"),
        nameInput: document.getElementById("new-child-name"),
        itemNameInput: document.getElementById("new-item-name"),
        itemList: document.getElementById("item-list"),
        itemsChildName: document.getElementById("items-child-name"),
        dateInput: document.getElementById("record-date"),
        christmasCountdown: document.getElementById("christmas-countdown"),
        currentChild: document.getElementById("current-child-name"),
        greenCount: document.getElementById("green-count"),
        redCount: document.getElementById("red-count"),
        marksList: document.getElementById("marks-list"),
        savedData: document.getElementById("saved-data"),
        dataVersion: document.getElementById("data-version"),
        backupNotice: document.getElementById("backup-notice"),
        actionDate: document.getElementById("action-date-label"),
        notice: document.getElementById("notice"),
        recordCard: document.getElementById("record-card"),
        reportCard: document.getElementById("report-card"),
        reportEyebrow: document.getElementById("report-eyebrow"),
        reportTitle: document.getElementById("report-title"),
        reportDate: document.getElementById("report-date"),
        reportChart: document.getElementById("report-chart"),
        chartChildren: document.getElementById("chart-children"),
        dailyReportView: document.getElementById("daily-report-view"),
        christmasReport: document.getElementById("christmas-report"),
        christmasReportTitle: document.getElementById("christmas-report-title"),
        christmasReportPeriod: document.getElementById("christmas-report-period"),
        christmasResults: document.getElementById("christmas-results"),
        christmasReportButton: document.getElementById("christmas-report-button"),
        mailboxOverlay: document.getElementById("mailbox-overlay")
    };

    function createId() {
        return "child-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    }

    function createDefaultState() {
        return {
            version: DATA_VERSION,
            children: DEFAULT_NAMES.map(function (name) {
                return { id: createId(), name: name, marks: {}, items: [] };
            }),
            reports: {}
        };
    }

    function getToday() {
        var now = new Date();
        return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    }

    function isValidDateKey(value) {
        if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        var date = new Date(value + "T00:00:00Z");
        return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }

    function isValidState(value, allowLegacyItems) {
        if (!value || !Array.isArray(value.children) || !value.children.length
            || !value.reports || typeof value.reports !== "object" || Array.isArray(value.reports)
            || !Object.keys(value.reports).every(isValidDateKey)) {
            return false;
        }
        var childIds = new Set();
        return value.children.every(function (child) {
            if (!child || typeof child.id !== "string" || !child.id || childIds.has(child.id)
                || typeof child.name !== "string" || !child.name.trim() || child.name.length > 40
                || !child.marks || typeof child.marks !== "object" || Array.isArray(child.marks)
                || (!allowLegacyItems && !Array.isArray(child.items))
                || (Array.isArray(child.items) && !child.items.every(function (item) {
                    return item && typeof item.id === "string" && !!item.id
                        && typeof item.name === "string" && !!item.name.trim() && item.name.length <= 100
                        && isValidDateKey(item.addedDate);
                }))) {
                return false;
            }
            childIds.add(child.id);
            return Object.keys(child.marks).every(function (date) {
                return isValidDateKey(date) && Array.isArray(child.marks[date])
                    && child.marks[date].every(function (mark) {
                        return mark && typeof mark.id === "string"
                            && (mark.type === "green" || mark.type === "red");
                    });
            });
        });
    }

    function loadState() {
        var saved;
        try {
            saved = window.localStorage.getItem(STORAGE_KEY);
            if (saved === null) return;
            var parsed = JSON.parse(saved);
            if (parsed && (parsed.version === undefined || parsed.version === 1)
                && isValidState(parsed, true)) {
                parsed.version = DATA_VERSION;
                parsed.children.forEach(function (child) {
                    if (!Array.isArray(child.items)) child.items = [];
                });
                if (!saveState(parsed)) {
                    state = parsed;
                    showNotice("Your older list was upgraded, but the updated version could not be saved in this browser.");
                } else {
                    state = parsed;
                }
                return;
            }
            if (!parsed || parsed.version !== DATA_VERSION) {
                throw new Error("Saved list data version " + (parsed && parsed.version !== undefined ? parsed.version : "unknown")
                    + " is not supported. This version of Santa's List uses version " + DATA_VERSION + ".");
            }
            if (!isValidState(parsed, false)) throw new Error("Saved list data is not in the expected format.");
            state = parsed;
        } catch (error) {
            showNotice(error.message + " Use “Reset all data” to start fresh.");
            console.error("Could not load Santa's list data:", error);
        }
    }

    function saveState(data) {
        try {
            var dataToSave = data || state;
            dataToSave.version = DATA_VERSION;
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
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

    function showBackupNotice(message) {
        elements.backupNotice.textContent = message;
    }

    function exportData() {
        elements.savedData.value = JSON.stringify(state, null, 2);
        elements.savedData.focus();
        elements.savedData.select();
        showBackupNotice("Version " + DATA_VERSION + " backup ready. Copy the selected text and save it somewhere safe.");
    }

    function restoreData() {
        var parsed;
        try {
            if (!elements.savedData.value.trim()) {
                showBackupNotice("Paste a saved backup into the text box first.");
                return;
            }
            parsed = JSON.parse(elements.savedData.value);
        } catch (error) {
            showBackupNotice("This backup is not valid JSON. Check the text and try again.");
            return;
        }
        if (!parsed || typeof parsed.version !== "number" || parsed.version !== DATA_VERSION) {
            var version = parsed && parsed.version;
            if (version === undefined || (typeof version === "number" && version < DATA_VERSION)) {
                showBackupNotice("This backup is from an older or unversioned save (version "
                    + (version === undefined ? "unknown" : version) + "). This app requires version "
                    + DATA_VERSION + "; open it in a compatible older version and create a new backup.");
            } else if (typeof version === "number" && version > DATA_VERSION) {
                showBackupNotice("This backup is from a newer version (" + version + "). Update Santa's List to version "
                    + version + " before restoring it here.");
            } else {
                showBackupNotice("This backup does not have a valid version number. Nothing was changed.");
            }
            return;
        }
        if (!isValidState(parsed, false)) {
            showBackupNotice("This version " + DATA_VERSION + " backup has an invalid or incomplete data structure. Nothing was changed.");
            return;
        }
        if (!window.confirm("Restore this version " + DATA_VERSION + " backup? It will replace the list currently saved in this browser.")) {
            showBackupNotice("Restore cancelled. Your saved list was not changed.");
            return;
        }
        if (!saveState(parsed)) {
            showBackupNotice("The backup could not be saved in this browser, so your current list was not replaced.");
            return;
        }
        state = parsed;
        selectedChildId = state.children[0].id;
        visibleChartChildIds = null;
        elements.reportCard.hidden = true;
        elements.recordCard.hidden = false;
        renderRecord();
        showBackupNotice("Version " + DATA_VERSION + " backup restored successfully.");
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
            var rename = document.createElement("button");
            rename.type = "button";
            rename.className = "rename-child";
            rename.dataset.renameChild = child.id;
            rename.setAttribute("aria-label", "Rename " + child.name);
            rename.textContent = "Rename";
            item.appendChild(rename);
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
        elements.itemsChildName.textContent = child.name;
        elements.itemList.setAttribute("aria-label", child.name + "'s wish list");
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
        renderItems(child);
        renderChildren();
        updateChristmasReportAvailability();
    }

    function renderItems(child) {
        elements.itemList.replaceChildren();
        if (!child.items.length) {
            var empty = document.createElement("li");
            empty.className = "empty-marks";
            empty.textContent = "No gifts or items added yet.";
            elements.itemList.appendChild(empty);
            return;
        }
        child.items.forEach(function (item) {
            var row = document.createElement("li");
            row.className = "wish-item";
            var copy = document.createElement("div");
            copy.className = "wish-item-copy";
            var name = document.createElement("span");
            name.className = "wish-item-name";
            name.textContent = item.name;
            var date = document.createElement("span");
            date.className = "wish-item-date";
            date.textContent = "Added " + formatDate(item.addedDate);
            var remove = document.createElement("button");
            remove.type = "button";
            remove.className = "remove-item";
            remove.dataset.removeItem = item.id;
            remove.setAttribute("aria-label", "Remove " + item.name + " from " + child.name + "'s wish list");
            remove.textContent = "Remove";
            copy.append(name, date);
            row.append(copy, remove);
            elements.itemList.appendChild(row);
        });
    }

    function addMark(type) {
        marksFor(selectedChild()).push({ id: createId(), type: type });
        delete state.reports[selectedDate];
        saveState();
        renderRecord();
    }

    function netScore(child, date) {
        var marks = child.marks[date] || [];
        return marks.reduce(function (net, mark) { return net + (mark.type === "green" ? 1 : -1); }, 0);
    }

    function svgElement(name, attributes, text) {
        var element = document.createElementNS("http://www.w3.org/2000/svg", name);
        Object.keys(attributes || {}).forEach(function (key) {
            element.setAttribute(key, attributes[key]);
        });
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function childColor(index) {
        return "hsl(" + (index * 137.508 % 360) + " 48% 38%)";
    }

    function recordedDates() {
        var dates = new Set();
        state.children.forEach(function (child) {
            Object.keys(child.marks).forEach(function (date) { dates.add(date); });
        });
        Object.keys(state.reports).forEach(function (date) { dates.add(date); });
        if (!dates.size) dates.add(selectedDate);
        return Array.from(dates).sort();
    }

    function dateKey(date) {
        return date.toISOString().slice(0, 10);
    }

    function rangeStart(endDate) {
        var start = new Date(endDate + "T00:00:00Z");
        if (chartRange === "1") {
            return endDate;
        }
        if (chartRange === "5") {
            start.setUTCDate(start.getUTCDate() - 4);
        } else if (chartRange === "month") {
            var month = start.getUTCMonth() - 1;
            var year = start.getUTCFullYear() + Math.floor(month / 12);
            month = (month % 12 + 12) % 12;
            var day = start.getUTCDate();
            start.setUTCDate(1);
            start.setUTCFullYear(year, month, 1);
            start.setUTCDate(Math.min(day, new Date(Date.UTC(year, month + 1, 0)).getUTCDate()));
        } else if (chartRange === "year") {
            var originalDay = start.getUTCDate();
            var targetYear = start.getUTCFullYear() - 1;
            start.setUTCDate(1);
            start.setUTCFullYear(targetYear);
            start.setUTCDate(Math.min(originalDay, new Date(Date.UTC(targetYear, start.getUTCMonth() + 1, 0)).getUTCDate()));
        }
        return dateKey(start);
    }

    function chartDates(allDates) {
        var endDate = allDates[allDates.length - 1];
        var firstDate = chartRange === "max" ? allDates[0] : rangeStart(endDate);
        var start = new Date(firstDate + "T00:00:00Z");
        var end = new Date(endDate + "T00:00:00Z");
        var dates = [];
        for (var day = new Date(start); day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
            dates.push(dateKey(day));
        }
        return dates;
    }

    function renderReportChart() {
        var allDates = recordedDates();
        var dates = chartDates(allDates);
        var activeIds = visibleChartChildIds;
        if (activeIds && !activeIds.some(function (id) {
            return state.children.some(function (child) { return child.id === id; });
        })) {
            visibleChartChildIds = null;
            activeIds = null;
        }
        var children = state.children.filter(function (child) {
            return !activeIds || activeIds.indexOf(child.id) !== -1;
        });
        var left = 66;
        var right = 22;
        var top = 22;
        var bottom = 54;
        var width = Math.max(720, Math.min(1400, left + right + Math.max(0, dates.length - 1) * 4));
        var height = 340;
        var plotWidth = width - left - right;
        var plotHeight = height - top - bottom;
        var scores = [];

        children.forEach(function (child) {
            dates.forEach(function (date) { scores.push(netScore(child, date)); });
        });
        var maxScore = Math.max(1, ...scores.map(function (score) { return Math.abs(score); }));
        var tickStep = Math.max(1, Math.ceil(maxScore / 3));
        var yMaximum = Math.ceil(maxScore / tickStep) * tickStep;
        var x = function (index) {
            return left + (dates.length < 2 ? plotWidth / 2 : index * plotWidth / (dates.length - 1));
        };
        var y = function (score) { return top + (yMaximum - score) * plotHeight / (2 * yMaximum); };
        var svg = svgElement("svg", {
            class: "report-line-chart",
            viewBox: "0 0 " + width + " " + height,
            width: width,
            height: height,
            role: "img",
            "aria-label": "Daily net green checks from " + formatDate(dates[0]) + " to "
                + formatDate(dates[dates.length - 1]) + " for " + children.map(function (child) { return child.name; }).join(", ")
        });
        svg.appendChild(svgElement("title", {}, "Daily net green checks"));
        svg.appendChild(svgElement("desc", {}, "Green checks add one and red Xs subtract one. The vertical axis shows net checks and the horizontal axis shows dates."));

        for (var tick = -yMaximum; tick <= yMaximum; tick += tickStep) {
            var tickY = y(tick);
            svg.appendChild(svgElement("line", {
                class: tick === 0 ? "chart-zero-line" : "chart-grid-line",
                x1: left, y1: tickY, x2: width - right, y2: tickY
            }));
            svg.appendChild(svgElement("text", {
                class: "chart-axis-label",
                x: left - 12, y: tickY + 4, "text-anchor": "end"
            }, String(tick)));
        }

        svg.appendChild(svgElement("line", {
            class: "chart-axis-line", x1: left, y1: top, x2: left, y2: top + plotHeight
        }));
        svg.appendChild(svgElement("line", {
            class: "chart-axis-line", x1: left, y1: top + plotHeight, x2: width - right, y2: top + plotHeight
        }));
        svg.appendChild(svgElement("text", {
            class: "chart-axis-title",
            transform: "translate(17 " + (top + plotHeight / 2) + ") rotate(-90)",
            "text-anchor": "middle"
        }, "Net green checks"));
        svg.appendChild(svgElement("text", {
            class: "chart-axis-title",
            x: left + plotWidth / 2, y: height - 8, "text-anchor": "middle"
        }, "Date"));

        var labelCount = Math.min(6, dates.length);
        var labelIndices = [];
        for (var label = 0; label < labelCount; label += 1) {
            var index = labelCount === 1 ? 0 : Math.round(label * (dates.length - 1) / (labelCount - 1));
            if (labelIndices.indexOf(index) === -1) labelIndices.push(index);
        }
        labelIndices.forEach(function (index) {
            var date = new Date(dates[index] + "T12:00:00");
            var labelText = date.toLocaleDateString(undefined, {
                month: "short", day: "numeric",
                year: date.getFullYear() !== new Date(dates[dates.length - 1] + "T12:00:00").getFullYear() ? "2-digit" : undefined
            });
            svg.appendChild(svgElement("text", {
                class: "chart-axis-label chart-date-label",
                x: x(index), y: top + plotHeight + 20,
                "text-anchor": index === 0 ? "start" : (index === dates.length - 1 ? "end" : "middle")
            }, labelText));
        });

        children.forEach(function (child) {
            var childIndex = state.children.indexOf(child);
            var color = childColor(childIndex);
            var points = dates.map(function (date, index) {
                return { x: x(index), y: y(netScore(child, date)), date: date, score: netScore(child, date) };
            });
            svg.appendChild(svgElement("polyline", {
                class: "chart-series",
                points: points.map(function (point) { return point.x + "," + point.y; }).join(" "),
                stroke: color
            }));
            points.forEach(function (point) {
                var circle = svgElement("circle", {
                    class: "chart-point", cx: point.x, cy: point.y, r: 3.5, fill: color
                });
                circle.appendChild(svgElement("title", {}, child.name + " on " + formatDate(point.date) + ": "
                    + (point.score > 0 ? "+" : "") + point.score + " net green checks"));
                svg.appendChild(circle);
            });
        });

        elements.reportChart.replaceChildren(svg);
        elements.chartChildren.replaceChildren();
        state.children.forEach(function (child, index) {
            var button = document.createElement("button");
            var isVisible = !visibleChartChildIds || visibleChartChildIds.indexOf(child.id) !== -1;
            button.type = "button";
            button.className = "chart-child" + (isVisible ? "" : " is-hidden");
            button.dataset.chartChild = child.id;
            button.setAttribute("aria-pressed", String(isVisible));
            button.style.setProperty("--child-color", childColor(index));
            button.textContent = child.name;
            elements.chartChildren.appendChild(button);
        });

        document.querySelectorAll(".range-button").forEach(function (button) {
            button.setAttribute("aria-pressed", String(button.dataset.range === chartRange));
        });
    }

    function showReport(preview) {
        elements.reportCard.hidden = false;
        elements.recordCard.hidden = true;
        elements.dailyReportView.hidden = false;
        elements.christmasReport.hidden = true;
        elements.reportEyebrow.textContent = preview ? "REPORT PREVIEW" : "DELIVERY CONFIRMED";
        elements.reportTitle.textContent = preview ? "Santa's list report" : "Santa has the list!";
        elements.reportDate.textContent = preview
            ? "Preview only — this report has not been sent to Santa."
            : "Sent on " + formatDate(selectedDate) + ".";
        renderReportChart();
    }

    function sendToSanta() {
        if (state.reports[selectedDate]) {
            showReport(false);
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
        elements.mailboxOverlay.hidden = false;
        window.setTimeout(function () {
            elements.mailboxOverlay.hidden = true;
            showReport(false);
            elements.reportCard.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 1300);
    }

    function updateChristmasReportAvailability() {
        elements.christmasReportButton.hidden = getToday().slice(5) !== "12-24";
    }

    function updateChristmasCountdown() {
        var today = new Date();
        var year = today.getFullYear();
        if (today.getMonth() === 11 && today.getDate() > 25) year += 1;
        var todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
        var christmasUtc = Date.UTC(year, 11, 25);
        var daysRemaining = Math.round((christmasUtc - todayUtc) / 86400000);
        elements.christmasCountdown.textContent = daysRemaining + (daysRemaining === 1
            ? " day until Christmas"
            : " days until Christmas");
    }

    function christmasStatus(score) {
        if (score <= -6) return "Very naughty";
        if (score < 0) return "Naughty";
        if (score === 0) return "Try better next year";
        if (score <= 5) return "Nice";
        if (score <= 15) return "Very nice";
        if (score <= 30) return "Super nice";
        if (score <= 50) return "Amazingly nice";
        return "Saintly";
    }

    function runChristmasEveReport() {
        var today = getToday();
        if (today.slice(5) !== "12-24") return;
        var year = Number(today.slice(0, 4));
        var startDate = (year - 1) + "-12-25";
        var endDate = year + "-12-24";

        elements.recordCard.hidden = true;
        elements.reportCard.hidden = false;
        elements.dailyReportView.hidden = true;
        elements.christmasReport.hidden = false;
        elements.reportEyebrow.textContent = "CHRISTMAS EVE REPORT";
        elements.reportTitle.textContent = "Santa's verdict is in!";
        elements.reportDate.textContent = "A fresh report, ready to run again whenever you like.";
        renderChristmasResults(
            elements.christmasReportTitle,
            elements.christmasReportPeriod,
            elements.christmasResults,
            startDate,
            endDate
        );
        elements.reportCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function renderChristmasResults(titleElement, periodElement, resultsElement, startDate, endDate, scoreEndDate) {
        titleElement.textContent = "How did everyone do?";
        periodElement.textContent = formatDate(startDate) + " – " + formatDate(endDate);
        resultsElement.replaceChildren();
        scoreEndDate = scoreEndDate || endDate;
        state.children.forEach(function (child) {
            var net = Object.keys(child.marks).reduce(function (total, date) {
                return date >= startDate && date <= scoreEndDate ? total + netScore(child, date) : total;
            }, 0);
            var result = document.createElement("article");
            result.className = "christmas-result" + (net > 0 ? "" : " is-coal");

            var icon = document.createElement("span");
            icon.className = "verdict-icon " + (net > 0 ? "is-gift" : "is-coal");
            icon.setAttribute("aria-hidden", "true");
            icon.textContent = net > 0 ? "🎁" : "🪨";

            var name = document.createElement("h4");
            name.textContent = child.name;
            var status = document.createElement("span");
            status.className = "verdict-status";
            status.textContent = christmasStatus(net);
            var reward = document.createElement("span");
            reward.className = "verdict-reward";
            reward.textContent = net > 0 ? "Presents from Santa" : "Lumps of coal";
            var score = document.createElement("span");
            score.className = "verdict-score";
            score.textContent = (net > 0 ? "+" : "") + net + " net green checks";

            result.append(icon, name, status, reward, score);
            resultsElement.appendChild(result);
        });
    }

    function runVerdictSoFar() {
        var year = new Date().getFullYear();
        var startDate = (year - 1) + "-12-25";
        var endDate = year + "-12-24";
        elements.settingsContent.hidden = true;
        elements.adminVerdictCard.hidden = false;
        elements.adminVerdictPeriod.textContent = "Preview only · includes marks entered through " + formatDate(getToday()) + ".";
        renderChristmasResults(
            elements.adminChristmasReportTitle,
            elements.adminChristmasReportPeriod,
            elements.adminChristmasResults,
            startDate,
            endDate,
            getToday()
        );
        elements.adminVerdictCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function closeSettings() {
        elements.settingsPanel.hidden = true;
        elements.settingsToggle.setAttribute("aria-expanded", "false");
        elements.settingsToggle.setAttribute("aria-label", "Open settings");
        elements.settingsContent.hidden = false;
        elements.adminVerdictCard.hidden = true;
    }

    function toggleSettings() {
        if (!elements.settingsPanel.hidden) {
            closeSettings();
            return;
        }
        elements.settingsPanel.hidden = false;
        elements.settingsToggle.setAttribute("aria-expanded", "true");
        elements.settingsToggle.setAttribute("aria-label", "Close settings");
        document.getElementById("close-settings").focus();
    }

    function renameChild(childId) {
        var child = state.children.find(function (item) { return item.id === childId; });
        if (!child) return;
        var name = window.prompt("Enter a new name for " + child.name + ":", child.name);
        if (name === null) return;
        name = name.trim();
        if (!name || name.length > 40) {
            elements.childrenNotice.textContent = "A child's name must be between 1 and 40 characters.";
            return;
        }
        if (state.children.some(function (item) {
            return item.id !== child.id && item.name.toLocaleLowerCase() === name.toLocaleLowerCase();
        })) {
            elements.childrenNotice.textContent = "That name is already on the list.";
            return;
        }
        if (name === child.name) return;
        var previousName = child.name;
        child.name = name;
        if (!saveState()) {
            child.name = previousName;
            elements.childrenNotice.textContent = "The new name could not be saved in this browser.";
            return;
        }
        elements.childrenNotice.textContent = "";
        renderRecord();
    }

    function moveChild(direction) {
        var currentIndex = state.children.findIndex(function (child) { return child.id === selectedChildId; });
        selectedChildId = state.children[(currentIndex + direction + state.children.length) % state.children.length].id;
        renderRecord();
    }

    document.getElementById("add-child-form").addEventListener("submit", function (event) {
        event.preventDefault();
        var name = elements.nameInput.value.trim();
        if (!name) {
            elements.childrenNotice.textContent = "Enter a child's name first.";
            return;
        }
        if (state.children.some(function (child) { return child.name.toLocaleLowerCase() === name.toLocaleLowerCase(); })) {
            elements.childrenNotice.textContent = "That name is already on the list.";
            return;
        }
        var child = { id: createId(), name: name, marks: {}, items: [] };
        var previousChildId = selectedChildId;
        var previousReport = state.reports[selectedDate];
        state.children.push(child);
        selectedChildId = child.id;
        delete state.reports[selectedDate];
        if (!saveState()) {
            state.children.pop();
            selectedChildId = previousChildId;
            if (previousReport) state.reports[selectedDate] = previousReport;
            elements.childrenNotice.textContent = "The child could not be saved in this browser.";
            return;
        }
        elements.childrenNotice.textContent = "";
        elements.nameInput.value = "";
        renderRecord();
    });

    elements.childList.addEventListener("click", function (event) {
        var renameButton = event.target.closest("[data-rename-child]");
        if (renameButton) {
            renameChild(renameButton.dataset.renameChild);
            return;
        }
        var removeButton = event.target.closest("[data-remove-child]");
        if (!removeButton) return;
        var child = state.children.find(function (item) { return item.id === removeButton.dataset.removeChild; });
        if (!child || state.children.length <= 1) return;
        var childIndex = state.children.indexOf(child);
        var previousChildId = selectedChildId;
        var previousReport = state.reports[selectedDate];
        state.children = state.children.filter(function (item) { return item.id !== child.id; });
        if (selectedChildId === child.id) selectedChildId = state.children[0].id;
        delete state.reports[selectedDate];
        if (!saveState()) {
            state.children.splice(childIndex, 0, child);
            selectedChildId = previousChildId;
            if (previousReport) state.reports[selectedDate] = previousReport;
            elements.childrenNotice.textContent = "The child could not be removed because the change could not be saved.";
            renderRecord();
            return;
        }
        elements.childrenNotice.textContent = "";
        renderRecord();
    });

    document.getElementById("add-item-form").addEventListener("submit", function (event) {
        event.preventDefault();
        var name = elements.itemNameInput.value.trim();
        if (!name) return;
        var child = selectedChild();
        child.items.push({ id: createId(), name: name, addedDate: getToday() });
        if (!saveState()) {
            child.items.pop();
            return;
        }
        elements.itemNameInput.value = "";
        renderRecord();
    });

    elements.itemList.addEventListener("click", function (event) {
        var button = event.target.closest("[data-remove-item]");
        if (!button) return;
        var child = selectedChild();
        var itemIndex = child.items.findIndex(function (item) { return item.id === button.dataset.removeItem; });
        if (itemIndex === -1) return;
        var removedItem = child.items.splice(itemIndex, 1)[0];
        if (!saveState()) child.items.splice(itemIndex, 0, removedItem);
        renderRecord();
    });

    document.getElementById("export-data-button").addEventListener("click", exportData);
    document.getElementById("restore-data-button").addEventListener("click", restoreData);
    elements.settingsToggle.addEventListener("click", toggleSettings);
    document.getElementById("close-settings").addEventListener("click", function () {
        closeSettings();
        elements.settingsToggle.focus();
    });
    document.getElementById("verdict-preview-button").addEventListener("click", runVerdictSoFar);
    document.getElementById("back-to-settings").addEventListener("click", function () {
        elements.adminVerdictCard.hidden = true;
        elements.settingsContent.hidden = false;
        document.getElementById("verdict-preview-button").focus();
    });
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !elements.settingsPanel.hidden) {
            closeSettings();
            elements.settingsToggle.focus();
        }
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
    });

    document.getElementById("view-report-button").addEventListener("click", function () {
        showReport(true);
    });
    elements.christmasReportButton.addEventListener("click", runChristmasEveReport);
    document.querySelectorAll(".range-button").forEach(function (button) {
        button.addEventListener("click", function () {
            chartRange = button.dataset.range;
            renderReportChart();
        });
    });
    elements.chartChildren.addEventListener("click", function (event) {
        var button = event.target.closest("[data-chart-child]");
        if (!button) return;
        var childId = button.dataset.chartChild;
        if (!visibleChartChildIds) {
            visibleChartChildIds = [childId];
        } else if (visibleChartChildIds.indexOf(childId) !== -1) {
            visibleChartChildIds = visibleChartChildIds.length === 1
                ? null
                : visibleChartChildIds.filter(function (id) { return id !== childId; });
        } else {
            visibleChartChildIds.push(childId);
        }
        renderReportChart();
    });
    document.getElementById("send-button").addEventListener("click", sendToSanta);
    document.getElementById("edit-list-button").addEventListener("click", function () {
        elements.reportCard.hidden = true;
        elements.recordCard.hidden = false;
    });
    document.getElementById("reset-button").addEventListener("click", function () {
        if (!window.confirm("Reset Santa's list? This removes saved names, marks, wish list items, and sent reports from this browser.")) return;
        state = createDefaultState();
        selectedChildId = state.children[0].id;
        selectedDate = getToday();
        elements.dateInput.value = selectedDate;
        saveState();
        renderRecord();
    });

    loadState();
    elements.dataVersion.textContent = "Data version " + DATA_VERSION;
    selectedChildId = state.children[0].id;
    elements.dateInput.value = selectedDate;
    renderRecord();
    updateChristmasCountdown();
    window.setInterval(function () {
        updateChristmasReportAvailability();
        updateChristmasCountdown();
    }, 60000);
}());
