const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

let activity = [{
		time: "Today, 10:42 AM",
		actor: "AI Copilot",
		action: "Screening suggestion generated",
		candidate: "CAND-1001",
		detail: "Evidence summary prepared",
		type: "AI"
	},
	{
		time: "Today, 10:31 AM",
		actor: "Sourav Pati",
		action: "Candidate suggestion accepted",
		candidate: "CAND-1003",
		detail: "Recruiter reviewed project evidence",
		type: "Human"
	},
	{
		time: "Today, 09:58 AM",
		actor: "AI Copilot",
		action: "Interview slot proposed",
		candidate: "CAND-1003",
		detail: "19 Dec · 10:30 AM · Awaiting approval",
		type: "AI"
	},
	{
		time: "Yesterday, 04:15 PM",
		actor: "Sourav Pati",
		action: "Suggestion removed",
		candidate: "CAND-1005",
		detail: "Insufficient regional channel ownership evidence",
		type: "Human"
	}
];
let feedback = [];
let currentCandidate = null;
const safe = s => String(s ?? "").replace(/[&<>"']/g, c => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;"
} [c]));

function toast(msg) {
	const t = $("#toast");
	t.textContent = msg;
	t.classList.add("show");
	setTimeout(() => t.classList.remove("show"), 2400)
}

function log(actor, action, candidate, detail, type = "Human") {
	activity.unshift({
		time: "Just now",
		actor,
		action,
		candidate,
		detail,
		type
	});
	renderActivity()
}

function statusClass(s) {
	return s === "Accepted" ? "accepted" : s === "Removed" ? "removed" : s === "Needs review" ? "review" : "suggested"
}

function candidateRows(list) {
	return `<table class="candidate-table"><thead><tr><th>CANDIDATE</th><th>ROLE</th><th>EXPERIENCE</th><th>AI STATUS</th><th>ACTION</th></tr></thead><tbody>${list.map(c=>`<tr><td><div class="candidate-cell"><div class="candidate-avatar">${safe(c.initials)}</div><div><b>${safe(c.name)}</b><small>${safe(c.id)}</small></div></div></td><td>${safe(c.role)}</td><td>${safe(c.experience)}</td><td><span class="status ${statusClass(c.status)}">${safe(c.status)}</span></td><td><button class="row-action" data-view="${safe(c.id)}">Review →</button></td></tr>`).join("")}</tbody></table>`
}

function renderOverview() {
	$("#overviewCandidates").innerHTML = candidateRows(candidates.filter(c => c.status === "Suggested" || c.status === "Needs review").slice(0, 4));
	bindView()
}

function years(c) {
	return parseFloat(c.experience) || 0
}

function renderApplications() {
	const q = ($("#searchInput")?.value || "").toLowerCase(),
		r = $("#roleFilter")?.value || "all",
		s = $("#statusFilter")?.value || "all",
		e = $("#experienceFilter")?.value || "all";
	let list = candidates.filter(c => (r === "all" || c.role === r) && (s === "all" || c.status === s) && (e === "all" || (e === "0-2" && years(c) <= 2) || (e === "2-5" && years(c) > 2 && years(c) <= 5) || (e === "5+" && years(c) > 5)) && [c.id, c.name, c.role, ...c.skills].join(" ").toLowerCase().includes(q));
	$("#resultCount").textContent = `${list.length} applications`;
	$("#applicationsTable").innerHTML = list.length ? candidateRows(list) : '<div class="empty-state">No applications match these filters. Try changing your search or filters.</div>';
	bindView()
}

function renderJobs() {
	$("#jobGrid").innerHTML = [
		["Backend Developer", "280", "40", "31", "Technology"],
		["Inside Sales Executive", "600", "90", "61", "Sales"],
		["Regional Sales Manager", "150", "25", "14", "Sales"]
	].map((j, i) => `<article class="job-card"><div class="job-top"><span class="job-icon">${i===0?"⌘":"↗"}</span><span class="status accepted">Active</span></div><h2>${j[0]}</h2><p>${j[4]} · Full-time · India</p><div class="job-count">${j[1]}</div><small>Applications received</small><div class="pipeline-stats" style="grid-template-columns:repeat(2,1fr);margin-top:15px"><div><b>${j[2]}</b><small>AI suggestions</small></div><div><b>${j[3]}</b><small>Recruiter accepted</small></div></div><button class="secondary-btn full-btn" data-goto="applications">View applications</button></article>`).join("")
}

function renderInsights() {
	let list = candidates.filter(c => c.status === "Suggested" || c.status === "Needs review");
	$("#insightCards").innerHTML = list.map(c => `<article class="insight-card"><div class="insight-card-head"><span class="status ${statusClass(c.status)}">${safe(c.status)}</span><span class="muted">${safe(c.id)}</span></div><h3>${safe(c.name)} · ${safe(c.role)}</h3><p>${safe(c.summary)}</p><div class="evidence"><b>SUPPORTING EVIDENCE</b><ul>${c.evidence.map(x=>`<li>${safe(x)}</li>`).join("")}</ul><b class="verify-label">NEEDS VERIFICATION</b><ul>${c.gaps.map(x=>`<li>${safe(x)}</li>`).join("")}</ul><p class="muted evidence-note">This is an evidence summary, not a probability of job performance or an automated ranking.</p></div><div class="insight-actions"><button class="primary-btn" data-accept="${safe(c.id)}">Accept suggestion</button><button class="secondary-btn" data-view="${safe(c.id)}">Review details</button><button class="row-action" data-remove="${safe(c.id)}">Remove</button></div></article>`).join("") || '<div class="panel empty-state">No pending suggestions. All current suggestions have been reviewed.</div>';
	bindView();
	bindActions()
}

function renderSchedules() {
	$("#scheduleList").innerHTML = schedules.map(s => `<div class="schedule-item"><div class="date-box"><b>${safe(s.day)}</b><small>${safe(s.month)}</small></div><div class="schedule-info"><b>${safe(s.name)} · ${safe(s.role)}</b><small>${safe(s.type)} · ${safe(s.time)}</small><span class="status ${s.status==="Approved by recruiter"?"accepted":"review"}">${safe(s.status)}</span></div><div class="schedule-actions">${s.status==="Awaiting approval"?`<button data-schedule="${safe(s.id)}">Approve slot</button>`:""}<button data-propose="${safe(s.id)}">Edit</button></div></div>`).join("") || '<div class="empty-state">No interviews are currently scheduled.</div>'
}

function renderFeedback() {
	const sel = $("#feedbackCandidate");
	if (sel) sel.innerHTML = candidates.map(c => `<option value="${safe(c.id)}">${safe(c.id)} · ${safe(c.role)}</option>`).join("");
	$("#feedbackHistory").innerHTML = feedback.length ? `<table class="candidate-table"><thead><tr><th>TIME</th><th>CANDIDATE</th><th>TYPE</th><th>FEEDBACK</th><th>STATUS</th></tr></thead><tbody>${feedback.map(f=>`<tr><td>${safe(f.time)}</td><td>${safe(f.id)}</td><td>${safe(f.type)}</td><td>${safe(f.text)}</td><td><span class="status review">Pending review</span></td></tr>`).join("")}</tbody></table>` : '<div class="empty-state">No feedback submitted yet. Your feedback will appear here.</div>'
}

function renderActivity() {
	$("#activityTable").innerHTML = `<table class="candidate-table"><thead><tr><th>TIME</th><th>ACTOR</th><th>ACTION</th><th>CANDIDATE</th><th>DETAIL</th></tr></thead><tbody>${activity.map(a=>`<tr><td>${safe(a.time)}</td><td><span class="status ${a.type==="AI"?"suggested":"accepted"}">${safe(a.actor)}</span></td><td>${safe(a.action)}</td><td>${safe(a.candidate)}</td><td>${safe(a.detail)}</td></tr>`).join("")}</tbody></table>`
}

function bindView() {
	$$("[data-view]").forEach(b => b.onclick = () => openCandidate(b.dataset.view))
}

function bindActions() {
	$$("[data-accept]").forEach(b => b.onclick = () => updateCandidate(b.dataset.accept, "Accepted"));
	$$("[data-remove]").forEach(b => b.onclick = () => {
		const c = candidates.find(x => x.id === b.dataset.remove);
		if (c) openRemove(c)
	})
}

function updateCandidate(id, status, reason = "Recruiter reviewed the suggestion") {
	let c = candidates.find(x => x.id === id);
	if (!c) return;
	c.status = status;
	log("Sourav Pati", status === "Accepted" ? "Candidate suggestion accepted" : "Suggestion removed", id, reason);
	renderAll();
	toast(`${id}: ${status.toLowerCase()}`)
}

function openCandidate(id) {
	let c = candidates.find(x => x.id === id);
	if (!c) return;
	currentCandidate = c;
	const matched = c.skills.map(skill => `<span class="skill-chip">${safe(skill)}</span>`).join("");
	$("#modalContent").innerHTML = `<span class="ai-tag">✧ AI-ASSISTED REVIEW</span><h2 class="review-title">${safe(c.name)}</h2><div class="modal-sub">${safe(c.id)} · ${safe(c.role)} · ${safe(c.experience)}</div>
 <div class="review-summary-grid"><div><small>AI signal</small><b>${safe(c.score)}</b></div><div><small>Application source</small><b>${safe(c.source)}</b></div><div><small>Applied</small><b>${safe(c.date)}</b></div></div>
 <div class="modal-section"><h3>Professional profile</h3><p>${safe(c.summary)}</p><div class="skill-list">${matched}</div></div>
 <div class="modal-section"><h3>Evidence relevant to the role</h3><ul>${c.evidence.map(x=>`<li>${safe(x)}</li>`).join("")}</ul></div>
 <div class="modal-section gap-section"><h3>Questions for recruiter verification</h3><ul>${c.gaps.map(x=>`<li>${safe(x)}</li>`).join("")}</ul></div>
 <div class="modal-section"><h3>Why this suggestion was generated</h3><p>${safe(c.reason)}</p><p class="muted">The system surfaces evidence for review. It does not estimate candidate success or make a hiring decision.</p></div>
 <div class="modal-section"><h3>Recruiter decision</h3><p class="muted">Accepting confirms that you have reviewed the suggestion. It does not automatically advance or reject the candidate.</p></div>
 <div class="modal-actions"><button class="primary-btn" id="modalAccept">Accept suggestion</button><button class="secondary-btn" id="modalRemove">Remove suggestion</button><button class="text-btn" id="modalFeedback">Add feedback</button></div>`;
	$("#candidateModal").classList.add("show");
	$("#modalAccept").onclick = () => {
		updateCandidate(id, "Accepted");
		closeModal()
	};
	$("#modalRemove").onclick = () => openRemove(c);
	$("#modalFeedback").onclick = () => {
		closeModal();
		showPage("feedback");
		$("#feedbackCandidate").value = id;
		$("#feedbackText").focus()
	}
}

function openRemove(c) {
	$("#modalContent").innerHTML = `<h2>Remove AI suggestion?</h2><p class="modal-sub">${safe(c.id)} · ${safe(c.role)}</p><div class="modal-section"><label for="removeReason">Reason for override</label><select id="removeReason" class="modal-select"><option>Insufficient practical experience</option><option>Keyword match without relevant experience</option><option>Experience was misinterpreted</option><option>College name over-weighted</option><option>Other recruiter judgement</option></select><textarea id="removeNote" class="modal-textarea" placeholder="Add optional context for future review..."></textarea></div><div class="modal-actions"><button class="primary-btn" id="confirmRemove">Confirm removal</button><button class="secondary-btn" id="cancelRemove">Cancel</button></div>`;
	$("#candidateModal").classList.add("show");
	$("#cancelRemove").onclick = () => currentCandidate ? openCandidate(currentCandidate.id) : closeModal();
	$("#confirmRemove").onclick = () => {
		let reason = $("#removeReason").value,
			note = $("#removeNote").value;
		updateCandidate(c.id, "Removed", reason + (note ? ": " + note : ""));
		closeModal()
	}
}

function closeModal() {
	$("#candidateModal").classList.remove("show");
	currentCandidate = null
}

function renderAll() {
	renderOverview();
	renderApplications();
	renderJobs();
	renderInsights();
	renderSchedules();
	renderFeedback();
	renderActivity();
	renderCommunications()
}

function showPage(name) {
	$$(".page").forEach(p => p.classList.remove("active-page"));
	const page = $(`#page-${name}`);
	if (page) page.classList.add("active-page");
	$$(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.page === name));
	$("#crumb").textContent = ({
		overview: "Overview",
		applications: "Applications",
		jobs: "Job openings",
		scheduling: "Interview scheduling",
		insights: "AI suggestions",
		feedback: "Recruiter feedback",
		communications: "Candidate updates",
		activity: "Activity log"
	})[name] || "Overview";
	$("#sidebar").classList.remove("open");
	window.scrollTo(0, 0)
}

function renderCommunications() {
	const sel = $("#messageCandidate");
	if (sel) sel.innerHTML = candidates.map(c => `<option value="${safe(c.id)}">${safe(c.id)} · ${safe(c.role)}</option>`).join("")
}

function makeMessage() {
	const c = candidates.find(x => x.id === $("#messageCandidate").value);
	if (!c) return "";
	const type = $("#messageType").value,
		lang = $("#messageLanguage").value;
	const english = {
		application: `Hi ${c.name},\n\nThank you for applying for the ${c.role} position. We have received your application and our recruitment team will review it. We will share an update as soon as possible.\n\nRegards,\nTalent Acquisition Team`,
		screen: `Hi ${c.name},\n\nWe would like to invite you for an initial conversation regarding the ${c.role} position. Please share a few time slots that work for you, and our team will coordinate the next step.\n\nRegards,\nTalent Acquisition Team`,
		reminder: `Hi ${c.name},\n\nA quick reminder about your upcoming ${c.type||"interview"} for the ${c.role} position. Please confirm whether the scheduled time still works for you.\n\nRegards,\nTalent Acquisition Team`,
		followup: `Hi ${c.name},\n\nThank you for taking the time to speak with us about the ${c.role} position. Our team is reviewing the discussion and we will share an update once the next steps are confirmed.\n\nRegards,\nTalent Acquisition Team`,
		status: `Hi ${c.name},\n\nThank you for your interest in the ${c.role} position. Your application is still under review. We appreciate your patience and will contact you when there is an update.\n\nRegards,\nTalent Acquisition Team`
	};
	const hinglish = {
		application: `Hi ${c.name},\n\n${c.role} role ke liye apply karne ke liye thank you. Humein aapki application mil gayi hai. Hamari recruitment team ise review karegi aur next update aapke saath share karegi.\n\nRegards,\nTalent Acquisition Team`,
		screen: `Hi ${c.name},\n\n${c.role} role ke liye hum aapse ek initial conversation schedule karna chahte hain. Please apni convenient date aur time share karein, taaki hum next step coordinate kar sakein.\n\nRegards,\nTalent Acquisition Team`,
		reminder: `Hi ${c.name},\n\n${c.role} role ke interview ke liye ek quick reminder. Please confirm kar dein ki scheduled time aapke liye convenient hai.\n\nRegards,\nTalent Acquisition Team`,
		followup: `Hi ${c.name},\n\n${c.role} role ke discussion ke liye time dene ke liye thank you. Hamari team discussion review kar rahi hai. Next steps confirm hote hi hum update share karenge.\n\nRegards,\nTalent Acquisition Team`,
		status: `Hi ${c.name},\n\n${c.role} role ke liye aapki application abhi review mein hai. Aapke patience ke liye thank you. Jaise hi update hoga, hum aapse contact karenge.\n\nRegards,\nTalent Acquisition Team`
	};
	return (lang === "hinglish" ? hinglish : english)[type]
}

function initEvents() {
	$$(".nav-item").forEach(b => b.onclick = () => showPage(b.dataset.page));
	$$("[data-goto]").forEach(b => b.onclick = () => showPage(b.dataset.goto));
	$("#mobileMenu").onclick = () => $("#sidebar").classList.toggle("open");
	$("#closeModal").onclick = closeModal;
	$("#candidateModal").onclick = e => {
		if (e.target.id === "candidateModal") closeModal()
	};
	["searchInput", "roleFilter", "statusFilter", "experienceFilter"].forEach(id => {
		const el = $("#" + id);
		if (el) {
			el.addEventListener(id === "searchInput" ? "input" : "change", renderApplications)
		}
	});
	$("#submitFeedback").onclick = () => {
		let txt = $("#feedbackText").value.trim();
		if (!txt) {
			toast("Please add feedback before submitting.");
			return
		}
		feedback.unshift({
			id: $("#feedbackCandidate").value,
			type: $("#feedbackType").value,
			text: txt,
			time: "Just now"
		});
		log("Sourav Pati", "Recruiter feedback submitted", $("#feedbackCandidate").value, "Feedback captured for review");
		$("#feedbackText").value = "";
		renderFeedback();
		renderActivity();
		toast("Feedback saved in this local prototype.")
	};
	$("#scheduleList").addEventListener("click", e => {
		const approve = e.target.closest("[data-schedule]"),
			edit = e.target.closest("[data-propose]");
		if (approve) {
			const s = schedules.find(x => x.id === approve.dataset.schedule);
			if (!s) return;
			s.status = "Approved by recruiter";
			log("Sourav Pati", "Interview slot approved", s.id, `${s.day} ${s.month} · ${s.time}`);
			renderSchedules();
			toast("Demo slot approved. No calendar invitation was sent.")
		}
		if (edit) toast("Slot editing will be connected to calendar APIs in the backend phase.")
	});
	$("#generateMessage").onclick = () => {
		$("#messagePreview").value = makeMessage();
		toast("Draft prepared. Please review before approval.")
	};
	$("#copyMessage").onclick = () => {
		const value = $("#messagePreview").value;
		if (!value.trim()) {
			toast("Generate a draft first.");
			return
		}
		if (navigator.clipboard?.writeText) {
			navigator.clipboard.writeText(value).then(() => toast("Draft copied.")).catch(() => toast("Clipboard access is unavailable in this browser."))
		} else {
			$("#messagePreview").select();
			document.execCommand("copy");
			toast("Draft copied.")
		}
	};
	$("#approveMessage").onclick = () => {
		if (!$("#messagePreview").value.trim()) {
			toast("Generate and review a draft first.");
			return
		}
		log("Sourav Pati", "Candidate message approved (demo only)", $("#messageCandidate").value, `${$("#messageChannel").value} · ${$("#messageType").value}`);
		toast("Demo approval recorded. No message was sent.")
	};
	$("#exportBtn").onclick = () => toast("Export is reserved for the backend-connected version.");
	$("#newJobBtn").onclick = () => toast("Job creation will be connected to Zorpa Board APIs.");
	$("#clearLog").onclick = () => {
		activity = [];
		renderActivity();
		toast("Demo activity log reset.")
	};
	$("#helpLink").onclick = e => {
		e.preventDefault();
		toast("AI suggestions are advisory. Review evidence and keep control of decisions.")
	};
}
initEvents();
renderAll();

// Appearance preference: light, dark, or follow the operating system.
(() => {
	const themeSelect = $("#themeSelect"),
		storageKey = "zorpa-appearance",
		media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
	const getPreference = () => {
		try {
			return localStorage.getItem(storageKey) || "system"
		} catch (_) {
			return "system"
		}
	};
	const applyTheme = p => {
		const resolved = p === "system" ? (media && media.matches ? "dark" : "light") : p;
		document.documentElement.dataset.theme = resolved;
		document.documentElement.style.colorScheme = resolved;
		if (themeSelect && themeSelect.value !== p) themeSelect.value = p
	};
	let preference = getPreference();
	if (!["light", "dark", "system"].includes(preference)) preference = "system";
	applyTheme(preference);
	if (themeSelect) {
		themeSelect.value = preference;
		themeSelect.addEventListener("change", () => {
			preference = themeSelect.value;
			try {
				localStorage.setItem(storageKey, preference)
			} catch (_) {}
			applyTheme(preference);
			toast(`${preference[0].toUpperCase()+preference.slice(1)} appearance enabled.`)
		})
	}
	if (media) {
		const onChange = () => {
			if (preference === "system") applyTheme("system")
		};
		if (media.addEventListener) media.addEventListener("change", onChange);
		else if (media.addListener) media.addListener(onChange)
	}
})();