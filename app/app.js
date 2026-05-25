// NoteNova AI — Main Application Logic (index.html only)
// Handles: Note Generation and Main Search Engine

const API_KEY = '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';
const API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'meta-llama/llama-3.1-8b-instruct';

// Global state for this page's search results
let currentNoteContext = null;
let mainThreadHistory = [];
let currentSessionNoteId = null; // Tracks the single note for the active chat session

function initApp() {
    const noteGeneratorInput = document.getElementById('note-generator-input');
    const notesGrid = document.getElementById('notes-grid');
    const searchSpinner = document.getElementById('search-spinner');
    const searchIcon = document.getElementById('search-icon');

    // Core AI Fetcher for Grid Notes
    async function fetchAIResponse(messages, customModel) {
        const activeModel = customModel || MODEL;
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_KEY}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': window.location.href,
                    'X-Title': 'NoteNova AI'
                },
                body: JSON.stringify({
                    model: activeModel,
                    messages: messages,
                    temperature: 0.7,
                    max_tokens: 2048
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || `API Error: ${response.status}`);
            }

            const data = await response.json();
            return data.choices[0].message.content;
        } catch (error) {
            console.error('AI Fetch Error:', error);
            return `Error: ${error.message}`;
        }
    }

    // Note Generation Logic (Central Search Bar)
    async function generateNote(query) {
        if (!query || query.trim().length < 2) return;

        // Explicitly re-grab every element to ensure fresh DOM pointers
        const inputField = document.getElementById('note-generator-input');
        const icon = document.getElementById('search-icon');
        const spinner = document.getElementById('search-spinner');
        const grid = document.getElementById('notes-grid');

        if (!inputField) return;

        if (icon) icon.classList.add('hidden');
        if (spinner) spinner.classList.remove('hidden');
        inputField.disabled = true;

        if (window.NoteNovaShared && window.NoteNovaShared.showToast) {
            window.NoteNovaShared.showToast("Distilling Intelligence: " + query, "info");
        }

        let systemPrompt = `You are NoteNova's master distiller of intelligence. 
        Transform the query into a comprehensive, academic-grade research document.
        Structure your output as a highly detailed JSON object:
        {
          "title": "A sophisticated academic title",
          "category": "Field of Study",
          "executive_summary": "Deep TL;DR.",
          "explanation": ["Paragraph 1", "Paragraph 2", "Paragraph 3"],
          "structural_breakdown": [{"concept": "A", "detail": "B"}],
          "quick_notes": ["Point 1"],
          "flashcards": [{"q": "Q", "a": "A"}],
          "tags": ["Tag1"],
          "further_reading": "Next steps."
        }
        Return ONLY valid JSON. No conversational text.`;

        // Inject staged file context & full extracted text if present
        let stagedText = "";
        try {
            stagedText = sessionStorage.getItem('staged-file-text') || window.currentUploadedFileText || "";
        } catch (e) { }

        if (window.currentUploadedFile) {
            systemPrompt += `\nCRITICAL CONTEXT: The user has uploaded a document titled "${window.currentUploadedFile.name}" (${window.currentUploadedFile.size} KB).`;
            if (stagedText && stagedText.trim().length > 0) {
                systemPrompt += `\nHere is the full text content extracted from this document:\n=== START DOCUMENT TEXT ===\n${stagedText.substring(0, 15000)}\n=== END DOCUMENT TEXT ===\n`;
            }
            systemPrompt += `\nINSTRUCTIONS FOR ANALYSIS:
            1. Frame your entire response (including title, summary, explanation, breakdown, and quick notes) specifically to answer the user's custom query: "${query}" using ONLY the facts, statistics, concepts, and details explicitly stated in the document text or the attached document image.
            2. Prioritize absolute factual correctness. DO NOT assume, extrapolate, or hallucinate any numbers, dates, or findings that are not directly present in the source text or visual image.
            3. If the user's query asks for details, stats, or answers that are not mentioned in the document or image, explicitly write "Not specified in uploaded context" or "This detail is not available in the document" within the explanation/summary and explain only what is verifiable.
            4. Keep the category strictly as "Uploaded Material".`;
        }

        // Resolve Multimodal Visual Context
        let stagedImage = null;
        try {
            stagedImage = sessionStorage.getItem('staged-file-image') || window.currentUploadedFileImage || null;
        } catch (e) { }

        let messages;
        let targetModel = MODEL;

        if (window.currentUploadedFile && stagedImage) {
            targetModel = 'openai/gpt-4o-mini';
            messages = [
                {
                    role: 'user',
                    content: [
                        {
                            type: 'text',
                            text: systemPrompt + `\n\nUser Query/Instructions: ${query}\n\nIMPORTANT: Direct vision capabilities are enabled. Use the attached image/rendering of the uploaded document (PDF page or picture) to answer the user query with 100% precision. Transcribe dates, days, paper codes, and titles from visual tables exactly as shown.`
                        },
                        {
                            type: 'image_url',
                            image_url: {
                                url: stagedImage
                            }
                        }
                    ]
                }
            ];
        } else {
            messages = [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: query }
            ];
        }

        try {
            const responseText = await fetchAIResponse(messages, targetModel);

            if (responseText.startsWith('Error:')) {
                throw new Error(responseText);
            }

            // Robust JSON extraction
            let jsonStr = responseText.trim();
            const firstBrace = jsonStr.indexOf('{');
            const lastBrace = jsonStr.lastIndexOf('}');

            if (firstBrace !== -1 && lastBrace !== -1) {
                jsonStr = jsonStr.substring(firstBrace, lastBrace + 1);
            }

            // Pre-parse cleaning: remove common AI hallucinations
            jsonStr = jsonStr.replace(/```json/g, '').replace(/```/g, '').trim();

            let noteData;
            try {
                noteData = JSON.parse(jsonStr);
            } catch (parseErr) {
                console.warn("Standard JSON parse failed, attempting aggressive clean...");
                // Attempt to fix common trailing commas or unescaped quotes
                const cleaned = jsonStr.replace(/,\s*([\]}])/g, '$1');
                noteData = JSON.parse(cleaned);
            }

            currentNoteContext = noteData;

            // Use the shared data system to persist the note and capture its ID
            if (window.NoteNovaShared && window.NoteNovaShared.addNote) {
                const savedNote = window.NoteNovaShared.addNote(noteData);
                currentSessionNoteId = savedNote ? savedNote.id : null;
            }

            // Clear any existing session before rendering the new one
            document.querySelectorAll('.ai-topic-session, .animate-in').forEach(el => el.remove());

            // RENDER FULL INTERACTIVE THREAD
            renderInteractiveNote(noteData);

            // Re-order search bar for follow-up experience
            const searchSection = document.getElementById('search-section-container');
            const targetGrid = document.getElementById('notes-grid');
            if (searchSection && targetGrid) {
                searchSection.classList.remove('py-10', 'mb-8');
                searchSection.classList.add('py-4', 'mt-4', 'sticky', 'bottom-4', 'z-[60]');
                targetGrid.after(searchSection);
                inputField.placeholder = "Ask a follow-up about this topic...";
            }

            if (window.NoteNovaShared) window.NoteNovaShared.showToast("Intelligence distilled.", "success");

            inputField.value = '';

            // Clean up file context upon successful exploration synthesis!
            if (window.currentUploadedFile) {
                window.currentUploadedFile = null;
                window.currentUploadedFileData = null;
                window.currentUploadedFileText = null;
                window.currentUploadedFileImage = null;
                sessionStorage.removeItem('staged-file');
                sessionStorage.removeItem('staged-file-data');
                sessionStorage.removeItem('staged-file-text');
                sessionStorage.removeItem('staged-file-image');
                const capsule = document.getElementById('uploaded-file-capsule');
                if (capsule) capsule.remove();
                const actions = document.getElementById('file-query-actions');
                if (actions) actions.remove();
            }

        } catch (err) {
            console.error("Distillation Critical Error:", err);
            if (window.NoteNovaShared) {
                window.NoteNovaShared.showToast("Distillation Failed: " + err.message, "error");
            }
        } finally {
            if (icon) icon.classList.remove('hidden');
            if (spinner) spinner.classList.add('hidden');
            inputField.disabled = false;
            inputField.focus();
        }
    }

    async function askNovaAbout(query, contextTitle) {
        if (!query) return;

        const icon = document.getElementById('search-icon');
        const spinner = document.getElementById('search-spinner');
        const inputField = document.getElementById('note-generator-input');

        if (icon) icon.classList.add('hidden');
        if (spinner) spinner.classList.remove('hidden');
        if (inputField) inputField.disabled = true;

        if (window.NoteNovaShared && window.NoteNovaShared.showToast) {
            window.NoteNovaShared.showToast("Synthesizing context: " + query, "info");
        }

        try {
            const messages = [
                { role: 'system', content: `You are Nova. The user is exploring a note titled "${contextTitle}". Provide a deep, academic follow-up explanation. Be concise but insightful.` },
                ...mainThreadHistory,
                { role: 'user', content: query }
            ];

            const response = await fetchAIResponse(messages);

            if (!response.startsWith('Error:')) {
                mainThreadHistory.push({ role: 'user', content: query });
                mainThreadHistory.push({ role: 'assistant', content: response });
                if (mainThreadHistory.length > 8) mainThreadHistory = mainThreadHistory.slice(-8);

                addFollowUpToMain(query, response);

                // Append this follow-up Q&A to the SAME session note (not a new entry)
                if (currentSessionNoteId && window.NoteNovaShared && window.NoteNovaShared.updateNote) {
                    const notes = window.NoteNovaShared.getNotes();
                    const sessionNote = notes.find(n => n.id === currentSessionNoteId);
                    if (sessionNote) {
                        const updatedExplanation = [...(sessionNote.explanation || []),
                        `[Follow-up] ${query}`,
                            response
                        ];
                        window.NoteNovaShared.updateNote(currentSessionNoteId, {
                            explanation: updatedExplanation,
                            timestamp: Date.now()
                        });
                    }
                }
            } else {
                alert(response);
            }
        } catch (err) {
            console.error("Follow-up Error:", err);
        } finally {
            if (icon) icon.classList.remove('hidden');
            if (spinner) spinner.classList.add('hidden');
            if (inputField) {
                inputField.disabled = false;
                inputField.focus();
            }
        }
    }

    function renderInteractiveNote(note) {
        const grid = document.getElementById('notes-grid');
        if (!grid) return;

        // Hide placeholders
        document.querySelectorAll('.initial-card').forEach(c => c.classList.add('hidden'));
        const hubHeader = document.getElementById('intelligence-hub-header');
        if (hubHeader) hubHeader.classList.add('hidden');

        let contentHTML = '';

        if (note.executive_summary) {
            contentHTML += `<div class="mb-10 p-5 rounded-2xl bg-primary/5 border-l-4 border-primary italic text-slate-200 text-lg shadow-lg shadow-primary/5 animate-in fade-in slide-in-from-left-4 duration-700">${note.executive_summary}</div>`;
        }

        if (note.explanation && Array.isArray(note.explanation)) {
            contentHTML += '<div class="space-y-6 mb-10 text-slate-100 leading-relaxed text-lg">';
            note.explanation.forEach((p, idx) => {
                contentHTML += `<p class="hover:bg-white/5 p-4 rounded-xl cursor-help transition-all group/p relative animate-in fade-in slide-in-from-bottom-4 duration-500" style="animation-delay: ${idx * 150}ms" onclick="window.askNovaAbout('${p.replace(/'/g, "\\'").replace(/"/g, '&quot;')}', '${note.title.replace(/'/g, "\\'")}')">
                    ${p}
                    <span class="absolute -right-4 top-4 opacity-0 group-hover/p:opacity-100 text-[10px] text-primary flex items-center gap-1 bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20 backdrop-blur-md">
                        <span class="material-symbols-outlined text-sm">chat</span> Explain Deeper
                    </span>
                </p>`;
            });
            contentHTML += '</div>';
        }

        if (note.structural_breakdown && note.structural_breakdown.length > 0) {
            contentHTML += '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">';
            note.structural_breakdown.forEach((item, idx) => {
                contentHTML += `<div class="p-6 rounded-2xl border border-white/10 bg-white/[0.02] lume-shadow animate-in zoom-in-95 duration-500" style="animation-delay: ${idx * 100}ms"><h4 class="text-white font-bold text-base mb-2 flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>${item.concept}</h4><p class="text-slate-400 text-sm leading-relaxed">${item.detail}</p></div>`;
            });
            contentHTML += '</div>';
        }

        if (note.flashcards && note.flashcards.length > 0) {
            contentHTML += `<div class="mb-10"><h3 class="text-xs font-black uppercase tracking-widest text-purple-400 mb-6 flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">style</span> Mastery Flashcards</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-6">${note.flashcards.map(f => `<div class="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-purple-500/30 transition-all group/fc cursor-pointer"><div class="text-sm font-bold text-slate-200 mb-4 group-hover/fc:text-white transition-colors flex gap-2"><span class="text-purple-400 font-black">Q:</span> <span>${f.q}</span></div><div class="text-sm text-slate-400 border-t border-white/5 pt-4 flex gap-2"><span class="text-emerald-400 font-bold uppercase text-[10px] mt-1">Answer:</span> <span>${f.a}</span></div></div>`).join('')}</div></div>`;
        }

        const threadHTML = `
            <article class="col-span-12 group relative glass-panel rounded-3xl p-10 md:p-16 lume-shadow transition-all border border-white/10 mb-12 overflow-hidden">
                <div class="absolute -right-32 -top-32 w-96 h-96 bg-primary/10 rounded-full blur-[100px] pointer-events-none"></div>
                <div class="absolute -left-32 bottom-0 w-64 h-64 bg-secondary/5 rounded-full blur-[100px] pointer-events-none"></div>
                
                <div class="relative z-10">
                    <div class="flex justify-between items-start mb-8">
                        <span class="text-[11px] font-bold text-cyan-400 px-4 py-1.5 bg-cyan-400/10 rounded-full border border-cyan-400/20 tracking-widest uppercase animate-pulse">Synthesis in Progress</span>
                        <div class="flex gap-4">
                            <span class="material-symbols-outlined text-slate-400 hover:text-white cursor-pointer" onclick="location.reload()">close</span>
                        </div>
                    </div>
                    
                    <h2 class="text-5xl font-black text-white mb-10 tracking-tight leading-none">${note.title}</h2>
                    
                    <div class="max-w-4xl">
                        ${contentHTML}
                    </div>
                </div>
            </article>
        `;

        const wrapper = document.createElement('div');
        wrapper.className = "col-span-12 ai-topic-session";
        wrapper.innerHTML = threadHTML;

        // Insert at the top of the grid
        grid.prepend(wrapper);

        // Scroll to the start of the new intelligence
        wrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function addFollowUpToMain(query, answer) {
        const grid = document.getElementById('notes-grid');
        if (!grid) return;

        const wrapper = document.createElement('div');
        wrapper.className = "col-span-12 mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500";

        wrapper.innerHTML = `
            <div class="glass-panel rounded-2xl p-6 border border-white/5 bg-white/[0.01] lume-shadow mb-4 max-w-4xl mx-auto">
                <div class="flex items-center gap-2 mb-4 opacity-70">
                    <span class="material-symbols-outlined text-sm text-primary">person</span>
                    <span class="text-[10px] font-bold uppercase tracking-widest text-slate-400">Deep Dive Query</span>
                </div>
                <p class="text-white font-medium text-xl leading-relaxed">${query}</p>
            </div>
            
            <div class="glass-panel rounded-3xl p-10 border border-white/10 bg-white/[0.03] lume-shadow relative overflow-hidden max-w-5xl mx-auto">
                <div class="absolute -right-20 -top-20 w-48 h-48 bg-primary/5 rounded-full blur-[60px] pointer-events-none"></div>
                <div class="flex items-center gap-2 mb-6">
                    <div class="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                        <span class="material-symbols-outlined text-[14px] text-primary">auto_awesome</span>
                    </div>
                    <span class="text-[10px] font-bold uppercase tracking-widest text-primary">Nova Expansion</span>
                </div>
                <div class="text-slate-100 leading-relaxed text-lg space-y-4">
                    ${answer.replace(/\n/g, '<br>')}
                </div>
            </div>
        `;

        const searchSection = document.getElementById('search-section-container');
        if (searchSection) {
            searchSection.before(wrapper);
        } else {
            grid.appendChild(wrapper);
        }

        wrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Expose globals
    window.generateNote = generateNote;
    window.askNovaAbout = askNovaAbout;

    // Handle URL parameters for global search redirect
    const urlParams = new URLSearchParams(window.location.search);
    const queryParam = urlParams.get('q');
    if (queryParam && noteGeneratorInput) {
        noteGeneratorInput.value = queryParam;
        generateNote(queryParam);
        // Clear param without reload
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    // Search Listeners
    if (noteGeneratorInput) {
        noteGeneratorInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault(); // Prevent any form submission side-effects
                const query = noteGeneratorInput.value.trim();
                if (query) {
                    if (currentNoteContext) askNovaAbout(query, currentNoteContext.title);
                    else generateNote(query);
                    noteGeneratorInput.value = '';
                }
            }
        });
    }

    const resetSession = () => {
        currentNoteContext = null;
        mainThreadHistory = [];
        currentSessionNoteId = null;
        window.currentUploadedFile = null;
        window.currentUploadedFileData = null;
        window.currentUploadedFileText = null;
        sessionStorage.removeItem('staged-file');
        sessionStorage.removeItem('staged-file-data');
        sessionStorage.removeItem('staged-file-text');
        renderFileStagingUI(null);
        document.querySelectorAll('.initial-card').forEach(card => card.classList.remove('hidden'));
        const hubHeader = document.getElementById('intelligence-hub-header');
        if (hubHeader) hubHeader.classList.remove('hidden');
        document.querySelectorAll('.ai-topic-session, .animate-in').forEach(el => el.remove());
        const searchSection = document.getElementById('search-section-container');
        const mainContent = document.getElementById('main-content');
        if (searchSection && mainContent) {
            mainContent.prepend(searchSection);
            searchSection.classList.add('py-10', 'mb-8');
            searchSection.classList.remove('py-2', 'mt-4');
        }
        if (noteGeneratorInput) {
            noteGeneratorInput.focus();
            noteGeneratorInput.placeholder = "Ask AI to generate a note...";
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const newExplorationCard = document.getElementById('new-exploration-card');
    if (newExplorationCard) newExplorationCard.addEventListener('click', resetSession);

    const sidebarNewNoteBtn = document.getElementById('new-note-sidebar-btn');
    if (sidebarNewNoteBtn) sidebarNewNoteBtn.addEventListener('click', resetSession);

    // Advanced Gooey Search Engine logic
    (function setupAdvancedSearch() {
        const parent = document.getElementById('gooey-search-parent');
        const input = document.getElementById('note-generator-input');
        const container = document.getElementById('particle-container');
        const distillBtn = document.getElementById('main-distill-btn');
        const suggestionsList = document.getElementById('nova-suggestions-list');

        const SUGGESTIONS = ["Quantum Computing", "Deep Learning", "Neuroplasticity", "Thermodynamics", "Cryptography"];
        if (!parent || !input || !container) return;

        let particleInterval = null;
        function createParticle(isBurst = false, xPos, yPos) {
            const p = document.createElement('div');
            p.className = isBurst ? 'click-burst-particle' : 'search-particle';
            const startX = xPos || (45 + Math.random() * 10);
            const startY = yPos || (45 + Math.random() * 10);
            const tx = (Math.random() - 0.5) * (isBurst ? 300 : 80);
            const ty = (Math.random() - 0.5) * (isBurst ? 150 : 40);
            p.style.left = isBurst ? (xPos + 'px') : (startX + '%');
            p.style.top = isBurst ? (yPos + 'px') : (startY + '%');
            p.style.setProperty('--x', tx + 'px');
            p.style.setProperty('--y', ty + 'px');
            p.style.animation = `particle-motion ${isBurst ? 0.8 : 2}s ease-out forwards`;
            container.appendChild(p);
            setTimeout(() => p.remove(), isBurst ? 800 : 2000);
        }

        input.addEventListener('input', (e) => {
            if (!suggestionsList) return;
            const val = e.target.value;
            const filtered = SUGGESTIONS.filter(s => s.toLowerCase().includes(val.toLowerCase()));
            if (filtered.length > 0 && val.trim().length > 0) {
                suggestionsList.innerHTML = filtered.map(s => `<div class="suggestion-item" onclick="window.applySuggestion('${s}')"><span class="icon material-symbols-outlined">circle_dot</span><span>${s}</span></div>`).join('');
                suggestionsList.classList.add('visible');
            } else suggestionsList.classList.remove('visible');
        });

        input.addEventListener('focus', () => {
            parent.classList.add('focused');
            if (!particleInterval) particleInterval = setInterval(() => createParticle(), 200);
        });

        input.addEventListener('blur', () => {
            setTimeout(() => {
                if (document.activeElement !== input) {
                    parent.classList.remove('focused');
                    if (suggestionsList) suggestionsList.classList.remove('visible');
                    clearInterval(particleInterval);
                    particleInterval = null;
                }
            }, 300);
        });

        window.applySuggestion = (val) => {
            input.value = val;
            generateNote(val);
            if (suggestionsList) suggestionsList.classList.remove('visible');
        };

        if (distillBtn) {
            distillBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const query = input.value.trim();
                if (query) {
                    if (currentNoteContext) askNovaAbout(query, currentNoteContext.title);
                    else generateNote(query);
                    input.value = '';
                }
            });
        }

        if (searchIcon) {
            searchIcon.style.cursor = 'pointer';
            searchIcon.addEventListener('click', (e) => {
                const query = input.value.trim();
                if (query) {
                    if (currentNoteContext) askNovaAbout(query, currentNoteContext.title);
                    else generateNote(query);
                    input.value = '';
                }
            });
        }
    })();

    // ===== FILE STAGING & CONTEXT QUERY ENGINE =====
    window.previewStagedFile = () => {
        let previewUrl = "#";
        if (window.currentUploadedFileData) {
            previewUrl = window.currentUploadedFileData;
        } else {
            const cachedData = sessionStorage.getItem('staged-file-data');
            if (cachedData) {
                previewUrl = cachedData;
            }
        }

        if (previewUrl && previewUrl !== "#") {
            // Bypass security restrictions by opening a secure window and loading document content inside an iframe!
            const newWindow = window.open();
            if (newWindow) {
                const docTitle = window.currentUploadedFile ? window.currentUploadedFile.name : "Document Preview";
                newWindow.document.title = docTitle;
                newWindow.document.body.style.margin = "0";
                newWindow.document.body.style.padding = "0";
                newWindow.document.body.style.overflow = "hidden";
                newWindow.document.body.style.backgroundColor = "#0b0f19";

                const iframe = newWindow.document.createElement('iframe');
                iframe.src = previewUrl;
                iframe.style.width = "100vw";
                iframe.style.height = "100vh";
                iframe.style.border = "none";
                newWindow.document.body.appendChild(iframe);
            } else {
                if (window.NoteNovaShared && window.NoteNovaShared.showToast) {
                    window.NoteNovaShared.showToast("Pop-up blocked. Please enable pop-ups for this tab.", "error");
                }
            }
        } else if (window.currentUploadedFileUrl) {
            window.open(window.currentUploadedFileUrl, '_blank');
        } else {
            if (window.NoteNovaShared && window.NoteNovaShared.showToast) {
                window.NoteNovaShared.showToast("File data has been garbage collected. Please re-upload.", "error");
            }
        }
    };

    function renderFileStagingUI(file) {
        const existingCapsule = document.getElementById('uploaded-file-capsule');
        if (existingCapsule) existingCapsule.remove();
        const existingActions = document.getElementById('file-query-actions');
        if (existingActions) existingActions.remove();

        if (!file) {
            if (noteGeneratorInput) {
                noteGeneratorInput.placeholder = "Ask Nova to generate a note or summarize a topic...";
            }
            return;
        }

        const searchContainer = document.getElementById('search-section-container');
        const parent = document.getElementById('gooey-search-parent');
        if (!searchContainer || !parent) return;

        // 1. Create and prepend capsule above the search bar
        const capsule = document.createElement('div');
        capsule.id = 'uploaded-file-capsule';
        capsule.className = "flex items-center gap-3 bg-cyan-500/10 border border-cyan-400/30 rounded-full px-4 py-1.5 mb-4 text-xs font-semibold text-cyan-400 animate-in fade-in slide-in-from-top-4 duration-300 shadow-[0_0_15px_rgba(34,211,238,0.1)]";

        capsule.innerHTML = `
            <span class="material-symbols-outlined text-sm text-cyan-400">description</span>
            <span class="truncate max-w-[200px] text-cyan-400">${file.name} (${file.size} KB)</span>
            <button id="preview-capsule-btn" class="hover:text-cyan-300 flex items-center gap-1 ml-2 border-l border-cyan-400/30 pl-2 select-none bg-transparent border-none outline-none cursor-pointer text-cyan-400 text-xs font-semibold">
                Preview <span class="material-symbols-outlined text-[14px] align-middle">open_in_new</span>
            </button>
            <button id="remove-staged-file" class="hover:text-red-400 text-cyan-400 transition-colors flex items-center justify-center p-0.5 ml-1 rounded-full hover:bg-cyan-500/20">
                <span class="material-symbols-outlined text-[14px]">close</span>
            </button>
        `;
        searchContainer.insertBefore(capsule, parent);

        // Bind capsule preview click
        capsule.querySelector('#preview-capsule-btn').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.previewStagedFile();
        });

        // Add delete handler
        const removeBtn = capsule.querySelector('#remove-staged-file');
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            window.currentUploadedFile = null;
            window.currentUploadedFileData = null;
            window.currentUploadedFileText = null;
            sessionStorage.removeItem('staged-file');
            sessionStorage.removeItem('staged-file-data');
            sessionStorage.removeItem('staged-file-text');
            renderFileStagingUI(null);
            if (window.NoteNovaShared && window.NoteNovaShared.showToast) {
                window.NoteNovaShared.showToast("File context removed", "info");
            }
        });

        // 2. Update the input placeholder to prompt for queries about the document
        if (noteGeneratorInput) {
            noteGeneratorInput.placeholder = `Ask a specific query about ${file.name}...`;
        }
    }

    // Register event listener for staged file updates
    window.addEventListener('fileStaged', (e) => {
        renderFileStagingUI(e.detail);
    });

    // Initial check for staged files on load
    try {
        const stored = sessionStorage.getItem('staged-file');
        if (stored) {
            window.currentUploadedFile = JSON.parse(stored);
            window.currentUploadedFileData = sessionStorage.getItem('staged-file-data');
            window.currentUploadedFileText = sessionStorage.getItem('staged-file-text');
            window.currentUploadedFileImage = sessionStorage.getItem('staged-file-image');
            renderFileStagingUI(window.currentUploadedFile);
        }
    } catch (err) {
        console.warn("sessionStorage read error:", err);
    }
}

if (document.readyState === "loading") {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
