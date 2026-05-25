// ============================================================
// NoteNova AI — Shared UI Controller
// This file runs on EVERY page and unifies the entire experience.
// ============================================================
(function () {
  "use strict";

  // ===== AUTH GUARD =====
  (function() {
    var pg = location.pathname.split('/').pop() || 'index.html';
    if (['login.html','signup.html'].indexOf(pg) === -1) {
      var u = null;
      try { u = JSON.parse(localStorage.getItem('nn-current-user')); } catch(e) {}
      if (!u || !u.email) window.location.href = 'login.html';
    }
  })();

  // ===== CONSTANTS =====
  const PAGES = [
    { href: "index.html", label: "All Notes", icon: "description" },
    { href: "high_priority.html", label: "High Priority", icon: "star" },
    { href: "study_hub.html", label: "Study Hub", icon: "auto_stories" },
    { href: "archive.html", label: "Archive", icon: "archive" },
  ];
  const BOTTOM_PAGES = [
    { href: "settings.html", label: "Settings", icon: "settings" },
  ];

  // ===== UTILITY =====
  function currentPage() {
    var p = location.pathname.split("/").pop();
    return !p || p === "" ? "index.html" : p;
  }

  function timeAgo(ts) {
    var d = Date.now() - ts, m = Math.floor(d / 60000);
    if (m < 1) return "Just now";
    if (m < 60) return m + "m ago";
    var h = Math.floor(m / 60);
    if (h < 24) return h + "h ago";
    return Math.floor(h / 24) + "d ago";
  }

  // ===== SEARCH HISTORY =====
  // Saves search queries the user has made (called from app.js)
  function saveSearch(query) {
    var hist = getSearchHistory();
    // Don't add duplicates at the top
    hist = hist.filter(function (h) { return h.query !== query; });
    hist.unshift({ query: query, ts: Date.now() });
    if (hist.length > 10) hist = hist.slice(0, 10);
    localStorage.setItem("nn-searches", JSON.stringify(hist));
    // Refresh sidebar to show the new search
    replaceSidebar();
  }

  function getSearchHistory() {
    try { return JSON.parse(localStorage.getItem("nn-searches") || "[]"); } catch (e) { return []; }
  }

  // ===== BUILD SIDEBAR HTML =====
  function buildSidebarHTML() {
    var page = currentPage();
    var searches = getSearchHistory().slice(0, 6);
    var currentUser = null;
    try { currentUser = JSON.parse(localStorage.getItem('nn-current-user')); } catch(e) {}

    var navHtml = "";
    for (var i = 0; i < PAGES.length; i++) {
      var p = PAGES[i];
      var active = p.href === page;
      var cls = active
        ? "flex items-center gap-3 px-4 py-3 rounded-xl text-white bg-cyan-500/15 border-r-[3px] border-cyan-400 font-semibold"
        : "flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-300";
      navHtml += '<a class="' + cls + '" href="' + p.href + '"><span class="material-symbols-outlined text-lg">' + p.icon + "</span>" + p.label + "</a>";
    }

    var notes = getNotes().slice(0, 8);
    var histHtml = "";
    if (notes.length) {
      for (var j = 0; j < notes.length; j++) {
        var n = notes[j];
        // Truncate long titles for display
        var displayText = n.title.length > 24 ? n.title.substring(0, 24) + '...' : n.title;
        histHtml += `
          <div class="group flex items-center gap-2 px-3 py-1.5 text-slate-500 hover:text-slate-200 text-[11px] transition-colors rounded-lg hover:bg-white/5 cursor-pointer relative" onclick="NoteNovaShared.openNote('${n.id}')">
            <span class="material-symbols-outlined text-[14px] opacity-50">description</span>
            <span class="flex-1 truncate font-medium">${displayText}</span>
            <button onclick="event.stopPropagation(); NoteNovaShared.showHistoryOptions('${n.id}', this)" class="p-1 opacity-0 group-hover:opacity-100 hover:bg-white/10 rounded transition-all flex items-center justify-center">
              <span class="material-symbols-outlined text-[16px]">more_vert</span>
            </button>
          </div>
        `;
      }
    } else {
      histHtml = '<p class="px-4 text-[10px] text-slate-600 italic">Distill a topic to see history</p>';
    }

    var bottomHtml = "";
    for (var k = 0; k < BOTTOM_PAGES.length; k++) {
      var bp = BOTTOM_PAGES[k];
      var bActive = bp.href === page;
      var bCls = bActive
        ? "flex items-center gap-3 px-4 py-3 rounded-xl text-cyan-400 bg-cyan-500/10 font-semibold"
        : "flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-300";
      bottomHtml += '<a class="' + bCls + '" href="' + bp.href + '"><span class="material-symbols-outlined text-lg">' + bp.icon + "</span>" + bp.label + "</a>";
    }

    return (
      '<div class="px-4 pt-6 mb-8">' +
        '<div class="flex items-center gap-3">' +
          '<div class="relative">' +
            '<div class="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">' +
              '<span class="material-symbols-outlined text-white text-xl" style="font-variation-settings:\'FILL\' 1">bolt</span>' +
            "</div>" +
            '<span class="absolute -top-0.5 -right-0.5 w-3 h-3 bg-cyan-400 rounded-full animate-ping opacity-75"></span>' +
            '<span class="absolute -top-0.5 -right-0.5 w-3 h-3 bg-cyan-400 rounded-full"></span>' +
          "</div>" +
          "<div>" +
            '<h1 class="text-xl font-black text-white tracking-tighter uppercase leading-tight">NoteNova AI</h1>' +
            '<p class="text-[10px] uppercase tracking-widest font-bold text-slate-400">Ethereal Intelligence</p>' +
          "</div>" +
        "</div>" +
      "</div>" +
      '<div class="px-4 mb-6">' +
        '<a id="sidebar-new-note-link" href="index.html" class="w-full bg-white/10 hover:bg-white/15 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 border border-white/5 text-sm">' +
          '<span class="material-symbols-outlined">add</span> + New Note' +
        "</a>" +
      "</div>" +
      '<nav class="flex-1 space-y-1 px-2">' + navHtml + "</nav>" +
      '<div class="mt-6 px-4 pt-4 border-t border-white/5">' +
        '<p class="text-[10px] uppercase tracking-widest font-black mb-3 text-slate-500">History &amp; Activity</p>' +
        histHtml +
      "</div>" +
      '<div class="mt-4 px-2 pt-4 border-t border-white/5 space-y-1 pb-6">' + bottomHtml + "</div>" +
      (currentUser ? (
        '<div class="mx-2 mt-3 mb-2 p-3 rounded-xl" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07)">' +
          '<div class="flex items-center gap-3">' +
            '<div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#69daff,#ac89ff);display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
              '<span style="font-size:13px;font-weight:800;color:#002a35">' + (currentUser.name ? currentUser.name.charAt(0).toUpperCase() : '?') + '</span>' +
            '</div>' +
            '<div style="flex:1;min-width:0">' +
              '<p style="font-size:12px;font-weight:700;color:white;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (currentUser.name || 'User') + '</p>' +
              '<p style="font-size:10px;color:#a9abb3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (currentUser.email || '') + '</p>' +
            '</div>' +
            '<button onclick="NoteNovaShared.logout()" title="Sign out" style="background:none;border:none;cursor:pointer;padding:4px;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#a9abb3;transition:color 0.2s" onmouseover="this.style.color=\'#ff716c\'" onmouseout="this.style.color=\'#a9abb3\'">' +
              '<span class="material-symbols-outlined" style="font-size:18px">logout</span>' +
            '</button>' +
          '</div>' +
        '</div>'
      ) : '')
    );
  }

  // ===== LOGOUT =====
  function logout() {
    localStorage.removeItem('nn-current-user');
    window.location.href = 'login.html';
  }

  // ===== REPLACE SIDEBAR =====
  function replaceSidebar() {
    var asides = document.querySelectorAll("aside");
    var sidebarHTML = buildSidebarHTML();

    asides.forEach(function (aside) {
      // Don't touch the AI chat sidebar on index.html
      if (aside.id === "ai-sidebar") return;

      aside.innerHTML = sidebarHTML;
      // Standardize sidebar styling
      aside.setAttribute(
        "class",
        "w-64 fixed left-0 top-0 h-screen bg-[#080b11] backdrop-blur-3xl flex flex-col z-[60] border-r border-white/5 shadow-2xl overflow-y-auto"
      );
    });
  }

  // ===== REMOVE SCAN BUTTONS =====
  function removeScanButtons() {
    document.querySelectorAll(".material-symbols-outlined").forEach(function (icon) {
      if (icon.textContent.trim() === "document_scanner") {
        var btn = icon.closest("button");
        if (btn) btn.remove();
      }
    });
  }

  // ===== VOICE COMMAND =====
  function setupVoice() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("button, a, .cursor-pointer");
      var clickedElement = e.target;
      
      var icon = null;
      if (clickedElement.classList.contains("material-symbols-outlined")) {
        icon = clickedElement;
      } else if (btn) {
        icon = btn.querySelector(".material-symbols-outlined");
      }
      
      if (icon && icon.textContent.trim() === "mic") {
        e.preventDefault();
        e.stopPropagation();
        
        var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { showToast("Voice recognition is not supported in this browser."); return; }

        var rec = new SR();
        rec.lang = "en-US";
        icon.style.color = "#ff60cc";
        if (btn) btn.style.animation = "pulse 1s ease-in-out infinite";

        rec.onresult = function (evt) {
          var text = evt.results[0][0].transcript;
          var input = document.getElementById("note-generator-input") || document.querySelector('input[type="text"]');
          if (input) { 
            input.value = text; 
            input.focus(); 
            // If on main page, submit query automatically!
            if (window.generateNote) {
              window.generateNote(text);
            }
          }
        };
        rec.onend = function () { 
          icon.style.color = ""; 
          if (btn) btn.style.animation = ""; 
        };
        rec.onerror = function () { 
          icon.style.color = ""; 
          if (btn) btn.style.animation = ""; 
        };
        rec.start();
      }
    });
  }

  // ===== CLIENT-SIDE PDF TEXT EXTRACTION ENGINE =====
  async function extractPdfText(dataUrl) {
    try {
        if (typeof pdfjsLib === 'undefined') {
            await new Promise(function(resolve, reject) {
                var script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
            await new Promise(function(resolve, reject) {
                var script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }
        
        // Convert Base64 data URL to TypedArray for 100% reliable local rendering
        var base64Data = dataUrl.substring(dataUrl.indexOf(',') + 1);
        var binaryString = atob(base64Data);
        var len = binaryString.length;
        var bytes = new Uint8Array(len);
        for (var idx = 0; idx < len; idx++) {
            bytes[idx] = binaryString.charCodeAt(idx);
        }
        
        var loadingTask = pdfjsLib.getDocument({ data: bytes });
        var pdf = await loadingTask.promise;
        var fullText = '';
        
        var pagesToParse = Math.min(pdf.numPages, 10); // Extract first 10 pages for LLM token limits
        for (var i = 1; i <= pagesToParse; i++) {
            var page = await pdf.getPage(i);
            var textContent = await page.getTextContent();
            var items = textContent.items;
            
            // Group items into rows by their y-coordinate with a small tolerance (e.g. 5px)
            var rows = {};
            for (var j = 0; j < items.length; j++) {
                var item = items[j];
                if (!item.str || item.str.trim() === '') continue;
                var y = Math.round(item.transform[5]); // Vertical coordinate
                var x = item.transform[4]; // Horizontal coordinate
                
                var foundRowY = null;
                for (var existingY in rows) {
                    if (Math.abs(Number(existingY) - y) < 5) {
                        foundRowY = existingY;
                        break;
                    }
                }
                
                if (foundRowY !== null) {
                    rows[foundRowY].push({ x: x, str: item.str });
                } else {
                    rows[y] = [{ x: x, str: item.str }];
                }
            }
            
            // Sort rows vertically (descending y, top to bottom)
            var sortedY = Object.keys(rows).sort(function(a, b) { return Number(b) - Number(a); });
            var pageText = '';
            for (var r = 0; r < sortedY.length; r++) {
                var rowY = sortedY[r];
                // Sort words horizontally within the same row (ascending x, left to right)
                var sortedRowItems = rows[rowY].sort(function(a, b) { return a.x - b.x; });
                var rowStr = sortedRowItems.map(function(item) { return item.str; }).join(' ');
                pageText += rowStr + '\n';
            }
            
            fullText += '--- Page ' + i + ' ---\n' + pageText + '\n';
        }
        return fullText;
    } catch (err) {
        console.error("PDF Extraction Error:", err);
        return "";
    }
  }

  // ===== PDF PAGE VISUALIZER =====
  async function renderPdfPageToDataUrl(dataUrl) {
    try {
        if (typeof pdfjsLib === 'undefined') {
            await new Promise(function(resolve, reject) {
                var script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
            await new Promise(function(resolve, reject) {
                var script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }
        
        // Convert Base64 data URL to TypedArray for 100% reliable local rendering
        var base64Data = dataUrl.substring(dataUrl.indexOf(',') + 1);
        var binaryString = atob(base64Data);
        var len = binaryString.length;
        var bytes = new Uint8Array(len);
        for (var idx = 0; idx < len; idx++) {
            bytes[idx] = binaryString.charCodeAt(idx);
        }
        
        var loadingTask = pdfjsLib.getDocument({ data: bytes });
        var pdf = await loadingTask.promise;
        var page = await pdf.getPage(1);
        
        var viewport = page.getViewport({ scale: 1.5 });
        var canvas = document.createElement('canvas');
        var context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        var renderContext = {
            canvasContext: context,
            viewport: viewport
        };
        await page.render(renderContext).promise;
        return canvas.toDataURL('image/png');
    } catch (err) {
        console.error("PDF Render Error:", err);
        return null;
    }
  }

  // ===== FILE UPLOAD =====
  function setupFileUpload() {
    var fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.multiple = false;
    fileInput.accept = ".txt,.pdf,.doc,.docx,.md,.csv,.json,.png,.jpg,.jpeg,.webp";
    fileInput.style.display = "none";
    document.body.appendChild(fileInput);

    fileInput.addEventListener("change", function () {
      if (fileInput.files.length > 0) {
        var file = fileInput.files[0];
        
        var fileMetadata = {
            name: file.name,
            size: Math.round(file.size / 1024),
            type: file.type
        };
        
        window.currentUploadedFile = fileMetadata;
        window.currentUploadedFileObject = file;
        window.currentUploadedFileUrl = URL.createObjectURL(file);
        
        try {
            sessionStorage.setItem('staged-file', JSON.stringify(fileMetadata));
        } catch (e) {
            console.warn("sessionStorage error:", e);
        }

        var isImage = file.type.startsWith('image/') || file.name.endsWith('.png') || file.name.endsWith('.jpg') || file.name.endsWith('.jpeg') || file.name.endsWith('.webp');
        var isPdf = file.name.endsWith('.pdf') || file.type === 'application/pdf';

        // 1. Ingest Text-based Files Directly
        if (file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.csv') || file.name.endsWith('.json') || file.type.startsWith('text/')) {
            var textReader = new FileReader();
            textReader.onload = function(event) {
                try {
                    sessionStorage.setItem('staged-file-text', event.target.result);
                    window.currentUploadedFileText = event.target.result;
                    showToast("Text context ingested successfully! 📝✨");
                } catch(e) {
                    console.warn("Could not save text file data:", e);
                }
            };
            textReader.readAsText(file);
        }

        // 2. Ingest Base64 and Compile PDF Text Content & Visual Layouts
        if (file.size < 4 * 1024 * 1024) {
            var reader = new FileReader();
            reader.onload = function(event) {
                try {
                    window.currentUploadedFileData = event.target.result;
                    try {
                        sessionStorage.setItem('staged-file-data', event.target.result);
                    } catch(se) {
                        console.warn("Raw file data storage exceeded quota.", se);
                    }
                    window.dispatchEvent(new CustomEvent('fileStaged', { detail: fileMetadata }));
                    
                    if (isImage) {
                        window.currentUploadedFileImage = event.target.result;
                        try {
                            sessionStorage.setItem('staged-file-image', event.target.result);
                        } catch(se) {
                            console.warn("Staged image storage exceeded quota.", se);
                        }
                        showToast("Routine Image staged successfully! 🖼️✨");
                    }
                    
                    // Trigger PDF parsing & visual canvas extraction if applicable
                    if (isPdf) {
                        showToast("Extracting PDF layout and texts... ⏳");
                        extractPdfText(event.target.result).then(function(extractedText) {
                            if (extractedText && extractedText.trim().length > 0) {
                                window.currentUploadedFileText = extractedText;
                                try {
                                    sessionStorage.setItem('staged-file-text', extractedText);
                                } catch(se) {
                                    console.warn("Text context storage exceeded quota.", se);
                                }
                            }
                            
                            // Render PDF page 1 to HTML5 canvas image for Multimodal Vision OCR!
                            renderPdfPageToDataUrl(event.target.result).then(function(imageUrl) {
                                if (imageUrl) {
                                    window.currentUploadedFileImage = imageUrl;
                                    try {
                                        sessionStorage.setItem('staged-file-image', imageUrl);
                                    } catch(se) {
                                        console.warn("Rendered image storage exceeded quota.", se);
                                    }
                                    showToast("PDF routines and layout analyzed successfully! 🧠✨");
                                } else {
                                    showToast("PDF Text analysis completed.", "info");
                                }
                            });
                        });
                    }
                } catch(err) {
                    console.warn("Could not save file base64 data:", err);
                    window.dispatchEvent(new CustomEvent('fileStaged', { detail: fileMetadata }));
                }
            };
            reader.readAsDataURL(file);
        } else {
            window.dispatchEvent(new CustomEvent('fileStaged', { detail: fileMetadata }));
        }

        showToast("File '" + file.name + "' staged successfully! 📂");
        
        // Redirect to All Notes (index.html) to query it!
        var page = location.pathname.split("/").pop();
        if (page && page !== "index.html" && page !== "") {
            window.location.href = "index.html";
        }
        
        fileInput.value = "";
      }
    });

    document.addEventListener("click", function (e) {
      var btn = e.target.closest("button, a, .cursor-pointer");
      var clickedElement = e.target;
      
      var icon = null;
      if (clickedElement.classList.contains("material-symbols-outlined")) {
        icon = clickedElement;
      } else if (btn) {
        icon = btn.querySelector(".material-symbols-outlined");
      }
      
      if (icon) {
        var t = icon.textContent.trim();
        if (t === "cloud_upload" || t === "upload_file" || t === "image") {
          e.preventDefault();
          e.stopPropagation();
          fileInput.click();
        }
      }
    });
  }

  // ===== GRID / LIST TOGGLE =====
  function setupGridList() {
    var gridBtn = null, listBtn = null;
    document.querySelectorAll("button").forEach(function (btn) {
      if (btn.textContent.indexOf("Grid") !== -1 && btn.querySelector(".material-symbols-outlined")) gridBtn = btn;
      if (btn.textContent.indexOf("List") !== -1 && btn.querySelector(".material-symbols-outlined")) listBtn = btn;
    });
    var grid = document.getElementById("notes-grid");
    if (!gridBtn || !listBtn || !grid) return;

    gridBtn.addEventListener("click", function () {
      grid.className = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-max";
      gridBtn.classList.add("bg-surface-container-highest", "text-primary");
      listBtn.classList.remove("bg-surface-container-highest", "text-primary");
    });
    listBtn.addEventListener("click", function () {
      grid.className = "flex flex-col gap-4 w-full";
      listBtn.classList.add("bg-surface-container-highest", "text-primary");
      gridBtn.classList.remove("bg-surface-container-highest", "text-primary");
    });
  }

  // ===== NEON FLOW BACKGROUND (Tubes) =====
  function initNeonFlow() {
    var canvas = document.createElement("canvas");
    canvas.id = "neon-flow-bg";
    canvas.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;z-index:-3;pointer-events:none;opacity:0.35;mix-blend-mode:screen;touch-action:none;";
    document.body.appendChild(canvas);
    // Re-enable pointer events only for cursor tracking
    canvas.style.pointerEvents = "auto";

    import("https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js")
      .then(function (module) {
        var TubesCursor = module.default;
        var app = TubesCursor(canvas, {
          tubes: {
            colors: ["#69daff", "#ac89ff", "#ff60cc"],
            lights: {
              intensity: 200,
              colors: ["#00cffc", "#7000ff", "#ff88d3", "#60aed5"],
            },
          },
        });

        // Randomize on click (only on open background areas)
        canvas.addEventListener("click", function () {
          if (!app || !app.tubes) return;
          var rc = function (n) {
            var a = [];
            for (var i = 0; i < n; i++) a.push("#" + Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0"));
            return a;
          };
          app.tubes.setColors(rc(3));
          app.tubes.setLightsColors(rc(4));
        });
      })
      .catch(function (err) {
        console.warn("Neon Flow background could not load:", err.message);
        // Fallback: keep the existing animated gradient background
      });
  }

  // ===== TOAST =====
  function showToast(msg) {
    var el = document.createElement("div");
    el.style.cssText = "position:fixed;bottom:24px;left:50%;transform:translateX(-50%) translateY(20px);z-index:9999;background:rgba(15,23,42,0.95);backdrop-filter:blur(12px);color:white;padding:12px 24px;border-radius:9999px;font-size:14px;font-weight:600;border:1px solid rgba(255,255,255,0.1);box-shadow:0 8px 32px rgba(0,0,0,0.4);opacity:0;transition:all 0.3s ease;pointer-events:none;";
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(function () {
      el.style.opacity = "1";
      el.style.transform = "translateX(-50%) translateY(0)";
    });
    setTimeout(function () {
      el.style.opacity = "0";
      el.style.transform = "translateX(-50%) translateY(20px)";
      setTimeout(function () { el.remove(); }, 300);
    }, 3000);
  }

  // ===== FIX LAYOUT =====
  function fixLayout() {
    // Enforce theme from local storage
    if (localStorage.theme === 'light') {
      document.documentElement.classList.remove("dark");
    } else {
      document.documentElement.classList.add("dark");
      localStorage.theme = 'dark';
    }
    
    // Adjust global scale/font size and implement robust Light Mode
    var style = document.createElement("style");
    style.innerHTML = `
      html { font-size: 14px; transition: background-color 0.3s; }
      
      /* Light Mode Overrides */
      html:not(.dark) body { background-color: #f8fafc !important; color: #0f172a !important; }
      html:not(.dark) aside { background-color: #ffffff !important; border-color: rgba(0,0,0,0.05) !important; box-shadow: 0 10px 30px rgba(0,0,0,0.03) !important; }
      html:not(.dark) main { background-color: #f1f5f9 !important; }
      
      /* Force deep dark text for maximum visibility in light mode */
      /* NUCLEAR CONTRAST FIX - Ensure nothing is white-on-white OR dark-on-dark */
      html:not(.dark) * {
        text-shadow: none !important;
        box-shadow: none !important;
      }
      
      html:not(.dark) body, 
      html:not(.dark) main, 
      html:not(.dark) section, 
      html:not(.dark) div:not([class*='bg-primary']):not([class*='bg-secondary']):not([class*='bg-tertiary']) {
        border-color: rgba(0, 0, 0, 0.1) !important;
      }

      html:not(.dark) [class*='text-white'], 
      html:not(.dark) [class*='text-slate-'],
      html:not(.dark) [class*='text-on-surface'],
      html:not(.dark) .text-white,
      html:not(.dark) .text-slate-100,
      html:not(.dark) .text-slate-400,
      html:not(.dark) h1, html:not(.dark) h2, html:not(.dark) h3, html:not(.dark) h4,
      html:not(.dark) p, html:not(.dark) span { 
        color: #020617 !important; 
      }
      
      /* Force Panels and Backgrounds to be LIGHT */
      html:not(.dark) [class*='bg-slate-'],
      html:not(.dark) [class*='bg-zinc-'],
      html:not(.dark) [class*='bg-surface'],
      html:not(.dark) [class*='bg-background'],
      html:not(.dark) .glass-panel,
      html:not(.dark) .glass-pane,
      html:not(.dark) .tactile-glass,
      html:not(.dark) article,
      html:not(.dark) aside,
      html:not(.dark) nav,
      html:not(.dark) header { 
        background-color: #ffffff !important; 
        background-image: none !important;
        backdrop-filter: none !important;
      }
      
      /* Specific Hero / Highlight Sections */
      html:not(.dark) .bg-surface-container-low,
      html:not(.dark) .bg-surface-container,
      html:not(.dark) .bg-surface-container-high,
      html:not(.dark) .bg-surface-container-highest {
        background-color: #f1f5f9 !important;
      }

      /* AI Chat Bubbles Force Bright */
      html:not(.dark) .chat-bubble-ai,
      html:not(.dark) [class*='chat-bubble-ai'] {
        background-color: #f8fafc !important;
        color: #020617 !important;
        border: 1px solid #cbd5e1 !important;
      }
      
      /* Force Icons to be visible (Global) */
      html:not(.dark) .material-symbols-outlined {
        color: #010413 !important;
        font-variation-settings: 'wght' 700, 'FILL' 1 !important; 
        opacity: 1 !important;
      }

      /* FULL LIGHT MODE SIDEBAR STRUCTURE Restoration */
      html:not(.dark) aside {
        background-color: #ffffff !important;
        border-color: rgba(0,0,0,0.1) !important;
        box-shadow: 10px 0 30px rgba(0,0,0,0.03) !important;
        visibility: visible !important;
        display: flex !important;
        opacity: 1 !important;
      }
      
      html:not(.dark) aside * {
        color: #020617 !important;
        visibility: visible !important;
      }
      
      html:not(.dark) aside .text-white,
      html:not(.dark) aside h1 {
        color: #020617 !important;
      }
      
      html:not(.dark) aside .text-slate-400,
      html:not(.dark) aside .text-slate-500,
      html:not(.dark) aside .text-slate-600 {
        color: #334155 !important;
      }
      
      html:not(.dark) aside .bg-cyan-500\\/15,
      html:not(.dark) aside .bg-cyan-500\\/10 {
        background-color: rgba(8, 145, 178, 0.1) !important;
        color: #0891b2 !important;
      }
      
      html:not(.dark) aside .border-cyan-400 {
        border-color: #0891b2 !important;
      }

      /* Interactive Elements Adaptation (Non-sidebar) */
      html:not(.dark) main button:not(.bg-primary):not(.bg-secondary):not(.text-white),
      html:not(.dark) header button {
        background-color: #ffffff !important;
        color: #020617 !important;
        border: 1px solid #cbd5e1 !important;
      }
      
      html:not(.dark) input, 
      html:not(.dark) textarea {
        background-color: #ffffff !important;
        color: #020617 !important;
        border: 1px solid #94a3b8 !important;
      }
      
      /* Accent colors - deepen for visibility on white */
      html:not(.dark) main .text-primary,
      html:not(.dark) main .text-cyan-400,
      html:not(.dark) main .text-tertiary { 
        color: #0369a1 !important; 
        font-weight: 800 !important;
      }
      
      /* GOOEY SEARCH BAR — ADVANCED PORT */
      .gooey-search-wrapper {
        transition: width 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275), transform 0.3s ease;
        width: 540px; /* Increased from 320px */
        margin: 0 auto;
        position: relative;
        z-index: 50;
      }
      .gooey-search-wrapper.focused {
        width: 760px; /* Increased from 620px */
      }
      /* THEME-AWARE SEARCH BAR */
      .gooey-input-container {
        display: flex;
        align-items: center;
        width: 100%;
        border-radius: 9999px;
        border: 1.5px solid #06b6d4 !important;
        position: relative;
        overflow: hidden;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
      }

      /* Dark Mode Style (Default) */
      .dark .gooey-input-container,
      html.dark .gooey-input-container {
        background: #000000 !important;
        box-shadow: 0 0 20px rgba(6, 182, 212, 0.1);
      }
      .dark #note-generator-input,
      html.dark #note-generator-input {
        color: white !important;
      }
      .dark #note-generator-input::placeholder {
        color: rgba(255, 255, 255, 0.4) !important;
      }

      /* Light Mode Style */
      html:not(.dark) .gooey-input-container {
        background: #ffffff !important;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05), 0 0 10px rgba(6, 182, 212, 0.05);
        border-color: #0891b2 !important;
      }
      html:not(.dark) #note-generator-input {
        color: #0f172a !important; /* Deep Navy/Black */
      }
      html:not(.dark) #note-generator-input::placeholder {
        color: #94a3b8 !important; /* Slate-400 */
      }
      html:not(.dark) #main-distill-btn {
        background: #0891b2 !important; /* Slightly darker cyan for light mode contrast */
      }
      html:not(.dark) #main-distill-btn span {
        color: #ffffff !important;
      }

      /* Light Mode Border for New Note button */
      html:not(.dark) #sidebar-new-note-link {
        border: 1px solid #e2e8f0 !important; /* slate-200 */
        background: rgba(0, 0, 0, 0.03) !important;
        color: #0f172a !important;
      }
      html:not(.dark) #sidebar-new-note-link span {
        color: #0891b2 !important;
      }
      
      /* Animated Background for Focused State */
      .gooey-input-bg {
        position: absolute;
        inset: 0;
        z-index: -2;
        opacity: 0;
        transition: opacity 0.5s ease;
        background: linear-gradient(90deg, rgba(34,211,238,0.05) 0%, rgba(59,130,246,0.05) 100%);
      }
      .gooey-search-wrapper.focused .gooey-input-bg {
        opacity: 1;
      }
      @keyframes subtle-pulse {
        0% { filter: hue-rotate(0deg); }
        100% { filter: hue-rotate(360deg); }
      }

      .gooey-filter-container {
        filter: url('#gooey-effect');
        position: absolute;
        inset: -40px;
        pointer-events: none;
        z-index: -1;
      }
      
      .search-particle {
        position: absolute;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: linear-gradient(to right, #22d3ee, #3b82f6);
        filter: blur(1px);
        opacity: 0;
      }
      @keyframes particle-motion {
        0% { transform: translate(0, 0) scale(0); opacity: 0; }
        20% { opacity: 1; }
        100% { transform: translate(var(--x), var(--y)) scale(1.2); opacity: 0; }
      }

      .click-burst-particle {
        position: absolute;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #22d3ee;
        box-shadow: 0 0 10px #22d3ee;
        pointer-events: none;
        z-index: 60;
      }

      /* Suggestions System */
      .nova-suggestions {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        margin-top: 12px;
        background: rgba(15, 23, 42, 0.9);
        backdrop-filter: blur(20px);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 20px 50px rgba(0,0,0,0.5);
        opacity: 0;
        transform: translateY(10px) scale(0.95);
        transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        pointer-events: none;
        padding: 8px;
      }
      .nova-suggestions.visible {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }
      .suggestion-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 16px;
        cursor: pointer;
        border-radius: 10px;
        transition: all 0.2s ease;
        color: rgba(255,255,255,0.7);
        font-size: 14px;
      }
      .suggestion-item:hover {
        background: rgba(34, 211, 238, 0.1);
        color: #22d3ee;
        transform: translateX(4px);
      }
      .suggestion-item span.icon {
        font-size: 16px;
        color: #22d3ee;
      }
    `;
    document.head.appendChild(style);

    // Inject Gooey SVG Filter
    if (!document.getElementById('gooey-filter-svg')) {
      const svgContainer = document.createElement('div');
      svgContainer.id = 'gooey-filter-svg';
      svgContainer.innerHTML = `
        <svg style="position: absolute; width: 0; height: 0;" aria-hidden="true">
          <defs>
            <filter id="gooey-effect">
              <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
              <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -8" result="goo" />
              <feComposite in="SourceGraphic" in2="goo" operator="atop" />
            </filter>
          </defs>
        </svg>
      `;
      document.body.appendChild(svgContainer);
    }


    // Fix main content offset for pages with fixed sidebar
    var mains = document.querySelectorAll("main");
    mains.forEach(function (main) {
      if (!main.classList.contains("ml-64") && !main.classList.contains("pl-64")) {
        main.classList.add("ml-64");
      }
    });

    // Fix headers that overlap the sidebar
    var headers = document.querySelectorAll("header");
    headers.forEach(function (header) {
      if (header.classList.contains("fixed") && header.classList.contains("top-0")) {
        // Remove w-full since it conflicts with left-64
        header.classList.remove("w-full");
        if (!header.classList.contains("left-64")) {
          header.classList.add("left-64");
        }
        header.style.right = "0";
      }
    });
  }

  // ===== THEME TOGGLE =====
  function setupThemeToggle() {
    var toggleBtn = document.getElementById("theme-toggle-btn");
    var settingsToggle = document.getElementById("settings-dark-mode-toggle");
    var buttons = toggleBtn ? [toggleBtn] : [];
    if (settingsToggle) buttons.push(settingsToggle);
    if (!toggleBtn && !settingsToggle) buttons = document.querySelectorAll("button");
    
    buttons.forEach(function(btn) {
      if (btn.id === "theme-toggle-btn" || btn.id === "settings-dark-mode-toggle" || btn.innerHTML.includes("dark_mode") || btn.innerHTML.includes("light_mode")) {
        // Init icon based on state
        function updateIcon() {
          var isDark = document.documentElement.classList.contains("dark");
          
          if (btn.id === "settings-dark-mode-toggle") {
             var circle = btn.querySelector(".circle");
             if (isDark) {
               btn.classList.add("bg-primary"); btn.classList.remove("bg-slate-700");
               if (circle) circle.classList.add("ml-auto");
             } else {
               btn.classList.remove("bg-primary"); btn.classList.add("bg-slate-700");
               if (circle) circle.classList.remove("ml-auto");
             }
             return;
          }

          if (isDark) {
            btn.innerHTML = '<span class="material-symbols-outlined text-cyan-400">light_mode</span>';
          } else {
            btn.innerHTML = '<span class="material-symbols-outlined text-slate-500">dark_mode</span>';
          }
        }
        
        updateIcon();

        btn.addEventListener("click", function() {
          var isDark = document.documentElement.classList.contains("dark");
          if (isDark) {
            document.documentElement.classList.remove("dark");
            localStorage.theme = 'light';
          } else {
            document.documentElement.classList.add("dark");
            localStorage.theme = 'dark';
          }
          // Update ALL theme toggles on the page
          document.querySelectorAll("#theme-toggle-btn, #settings-dark-mode-toggle").forEach(function(b) {
             // We need a way to trigger updateIcon for each. 
             // Simplest is just re-init or broad update call.
          });
          // Call a global update
          updateAllThemeIcons();
        });
      }
    });

    function updateAllThemeIcons() {
        var isDark = document.documentElement.classList.contains("dark");
        document.querySelectorAll("#theme-toggle-btn").forEach(function(b) {
            b.innerHTML = isDark ? '<span class="material-symbols-outlined text-cyan-400">light_mode</span>' : '<span class="material-symbols-outlined text-slate-500">dark_mode</span>';
        });
        document.querySelectorAll("#settings-dark-mode-toggle").forEach(function(b) {
            var circle = b.querySelector(".circle");
            if (isDark) {
               b.classList.add("bg-primary"); b.classList.remove("bg-slate-700");
               if (circle) circle.classList.add("ml-auto");
            } else {
               b.classList.remove("bg-primary"); b.classList.add("bg-slate-700");
               if (circle) circle.classList.remove("ml-auto");
            }
        });
    }
  }

  // ===== CONTROL CENTER EXTRA =====
  function setupControlCenter() {
      // Proactive Insights
      var insightToggle = document.getElementById("proactive-insights-toggle");
      if (insightToggle) {
          insightToggle.addEventListener("click", function() {
              var active = insightToggle.classList.contains("bg-primary");
              if (active) {
                  insightToggle.classList.remove("bg-primary");
                  insightToggle.classList.add("bg-slate-700");
                  insightToggle.querySelector(".circle").classList.remove("ml-auto");
                  showToast("Proactive Insights Disabled");
              } else {
                  insightToggle.classList.add("bg-primary");
                  insightToggle.classList.remove("bg-slate-700");
                  insightToggle.querySelector(".circle").classList.add("ml-auto");
                  showToast("Proactive Insights Enabled");
              }
          });
      }

      // Accent Colors
      document.querySelectorAll("[id^='accent-']").forEach(function(btn) {
          btn.addEventListener("click", function() {
              var colorType = btn.getAttribute("data-color");
              showToast("Applied " + colorType + " accent system");
              // UI feedback: ring
              document.querySelectorAll("[id^='accent-']").forEach(function(b) { b.classList.remove("ring-2", "ring-white/20"); });
              btn.classList.add("ring-2", "ring-white/20");
          });
      });
  }

  // ===== NEW NOTE BUTTON =====
  function setupNewNoteButton() {
    var btn = document.getElementById("sidebar-new-note-link");
    if (!btn) return;

    btn.addEventListener("click", function (e) {
      var isHome = currentPage() === "index.html";
      if (isHome) {
        var input = document.getElementById("note-generator-input");
        var searchSection = document.getElementById('search-section-container');
        var mainContent = document.getElementById('main-content');
        
        if (input) {
          e.preventDefault();
          
          // Reset UI state
          if (searchSection && mainContent) {
            document.querySelectorAll('.initial-card').forEach(function(card) { card.classList.remove('hidden'); });
            document.querySelectorAll('.ai-topic-session, .animate-in').forEach(function(el) { el.remove(); });
            mainContent.prepend(searchSection);
            searchSection.classList.add('py-10', 'mb-8');
            searchSection.classList.remove('py-2', 'mt-4');
          }
          
          input.value = '';
          input.focus();
          input.placeholder = "Ask AI to generate a note or summarize a topic...";
          window.scrollTo({ top: 0, behavior: 'smooth' });
          input.parentElement.classList.add('ring-4', 'ring-cyan-400/30');
          setTimeout(function() { input.parentElement.classList.remove('ring-4', 'ring-cyan-400/30'); }, 1000);
        }
      }
    });
  }

  // ===== GLOBAL NOVA ASSISTANT SYSTEM =====
  const NOVA_CONFIG = {
    API_KEY: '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',
    API_URL: 'https://openrouter.ai/api/v1/chat/completions',
    MODEL: 'meta-llama/llama-3.1-8b-instruct'
  };

  let globalChatHistory = [];

  function injectNovaSidebar() {
    if (!document.getElementById("ai-sidebar")) {
      var sidebar = document.createElement("aside");
      sidebar.id = "ai-sidebar";
      sidebar.className = "w-80 lg:w-96 fixed right-0 top-0 h-full bg-slate-900/95 backdrop-blur-3xl border-l border-white/10 flex flex-col shadow-[-20px_0_50px_rgba(0,0,0,0.5)] transform translate-x-full hidden transition-transform duration-300 z-[110]";
      
      sidebar.innerHTML = `
        <div class="p-4 border-b border-white/5 flex justify-between items-center bg-slate-950/40">
            <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center border border-white/5">
                    <span class="material-symbols-outlined text-tertiary text-lg">robot_2</span>
                </div>
                <span class="text-white font-bold tracking-tight">Nova Assistant</span>
            </div>
            <button id="close-ai-sidebar" class="text-slate-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 p-1.5 rounded-md">
                <span class="material-symbols-outlined text-sm">close</span>
            </button>
        </div>
        <div id="ai-chat-container" class="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
            <div class="chat-bubble-ai p-3 px-4 max-w-[85%] rounded-2xl rounded-tl-none bg-slate-800/50 border border-white/5 shadow-sm">
                <p class="text-sm text-slate-100 font-medium">Hello! I am Nova, your official guide to NoteNova AI. I'm available on all pages to help you navigate or explain anything you find. How can I assist you?</p>
                <span class="text-[10px] text-slate-400 mt-1 block">Just now</span>
            </div>
        </div>
        <div class="p-4 bg-slate-950/40 border-t border-white/5">
            <div class="relative">
                <textarea id="ai-chat-input" rows="1" class="w-full bg-surface-container-low border border-white/10 rounded-2xl pl-4 pr-12 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-tertiary/50 placeholder:text-slate-500 resize-none overflow-hidden" placeholder="Ask Nova something..."></textarea>
                <button id="ai-send-btn" class="absolute right-2 bottom-2 w-8 h-8 flex items-center justify-center text-tertiary hover:bg-tertiary/10 rounded-xl transition-colors">
                    <span class="material-symbols-outlined text-lg">send</span>
                </button>
            </div>
            <p class="text-[10px] text-slate-500 text-center mt-2">Powered by OpenRouter ✨</p>
        </div>
      `;
      document.body.appendChild(sidebar);
    }
    setupNovaListeners();
  }

  function setupNovaListeners() {
    const sidebar = document.getElementById('ai-sidebar');
    const closeBtn = document.getElementById('close-ai-sidebar');
    const chatInput = document.getElementById('ai-chat-input');
    const chatSendBtn = document.getElementById('ai-send-btn');
    const chatContainer = document.getElementById('ai-chat-container');

    function toggleSidebar() {
      const isHidden = sidebar.classList.contains('translate-x-full');
      if (isHidden) {
        sidebar.classList.remove('hidden');
        setTimeout(() => sidebar.classList.remove('translate-x-full'), 10);
      } else {
        sidebar.classList.add('translate-x-full');
        setTimeout(() => sidebar.classList.add('hidden'), 300);
      }
      setTimeout(updateFabVisibility, 350);
    }

    if (closeBtn) closeBtn.addEventListener('click', toggleSidebar);
    window.toggleNovaAssistant = toggleSidebar;

    if (chatInput) {
      chatInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight < 120 ? this.scrollHeight : 120) + 'px';
      });
      chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          handleNovaSend();
        }
      });
    }

    if (chatSendBtn) chatSendBtn.addEventListener('click', handleNovaSend);

    async function handleNovaSend() {
      const text = chatInput.value.trim();
      if (!text) return;
      chatInput.value = '';
      chatInput.style.height = 'auto';
      addNovaMessage(text, true);
      
      const loadingId = showNovaLoading();
      const messages = [
          { role: 'system', content: 'You are Nova, the official guide for NoteNova AI. Help the user with navigation, feature explanations, or generic questions.' },
          ...globalChatHistory,
          { role: 'user', content: text }
      ];

      const resp = await fetchNovaAPI(messages);
      removeNovaLoading(loadingId);
      
      if (!resp.startsWith('Error:')) {
        globalChatHistory.push({ role: 'user', content: text });
        globalChatHistory.push({ role: 'assistant', content: resp });
        if (globalChatHistory.length > 10) globalChatHistory.shift();
        addNovaMessage(resp, false);
      } else {
        addNovaMessage("Sorry, I encountered an issue connecting to my core. Please try again.", false);
      }
    }

    function addNovaMessage(content, isUser) {
      const bubble = document.createElement('div');
      const bg = isUser ? 'bg-cyan-600/20 border-cyan-500/30' : 'bg-slate-800/50 border-white/5';
      const align = isUser ? 'self-end rounded-tr-none' : 'self-start rounded-tl-none';
      bubble.className = `p-3 px-4 max-w-[85%] rounded-2xl ${bg} border shadow-sm ${align}`;
      bubble.innerHTML = `<p class="text-sm text-slate-100 font-medium">${content.replace(/\n/g, '<br>')}</p><span class="text-[10px] text-slate-400 mt-1 block">Just now</span>`;
      chatContainer.appendChild(bubble);
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    function showNovaLoading() {
      const id = 'l-' + Date.now();
      const div = document.createElement('div');
      div.id = id;
      div.className = 'p-3 px-4 bg-slate-800/50 border border-white/5 rounded-2xl rounded-tl-none max-w-[85%] self-start flex gap-1';
      div.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce"></span><span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style="animation-delay:0.2s"></span><span class="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style="animation-delay:0.4s"></span>';
      chatContainer.appendChild(div);
      chatContainer.scrollTop = chatContainer.scrollHeight;
      return id;
    }

    function removeNovaLoading(id) {
      const el = document.getElementById(id);
      if (el) el.remove();
    }

    async function fetchNovaAPI(msgs) {
      try {
        const r = await fetch(NOVA_CONFIG.API_URL, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${NOVA_CONFIG.API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: NOVA_CONFIG.MODEL, messages: msgs, temperature: 0.7 })
        });
        const d = await r.json();
        return d.choices[0].message.content;
      } catch (e) { return "Error: " + e.message; }
    }
  }

  function setupFloatingAssistant() {
    if (document.getElementById("floating-nova-btn")) return;

    var fab = document.createElement("div");
    fab.id = "floating-nova-btn";
    var isHighPriority = currentPage() === "high_priority.html";
    var isArchive = currentPage() === "archive.html";
    var bottomClass = (isHighPriority || isArchive) ? "bottom-28" : "bottom-8";
    
    fab.className = "fixed " + bottomClass + " right-8 z-[100] cursor-pointer group active:scale-95 transition-all duration-200";
    fab.innerHTML = `
      <div class="w-16 h-16 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-700 flex items-center justify-center shadow-[0_0_30px_rgba(34,211,238,0.4)] hover:shadow-[0_0_50px_rgba(34,211,238,0.6)] transform hover:rotate-12 transition-all duration-300 border border-white/20">
        <span class="material-symbols-outlined text-white text-3xl">robot_2</span>
        <span class="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full animate-pulse border-2 border-slate-900"></span>
      </div>
      <div class="absolute bottom-full right-0 mb-4 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 pointer-events-none whitespace-nowrap">
        <p class="text-[10px] font-bold text-cyan-400 uppercase tracking-widest">Ask Nova Assistant</p>
      </div>
    `;
    document.body.appendChild(fab);
    fab.addEventListener("click", function() { if (window.toggleNovaAssistant) window.toggleNovaAssistant(); });

    window.updateFabVisibility = function() {
        var sidebar = document.getElementById("ai-sidebar");
        if (sidebar && !sidebar.classList.contains("translate-x-full") && !sidebar.classList.contains("hidden")) {
            fab.style.opacity = "0"; fab.style.pointerEvents = "none";
        } else {
            fab.style.opacity = "1"; fab.style.pointerEvents = "auto";
        }
    };
  }

  // ===== INIT =====
  function init() {
    replaceSidebar();
    removeScanButtons();
    fixLayout();
    setupThemeToggle();
    setupControlCenter();
    setupVoice();
    setupFileUpload();
    setupGridList();
    setupNewNoteButton();
    setupGlobalSearch();
    injectNovaSidebar();
    setupFloatingAssistant();
    setupTopAssistantBtn();
    initNeonFlow();
  }

  function setupTopAssistantBtn() {
    const topBtn = document.getElementById('toggle-ai-sidebar-btn');
    if (topBtn) {
      topBtn.addEventListener('click', function() {
        if (window.toggleNovaAssistant) window.toggleNovaAssistant();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  function setupGlobalSearch() {
    // Find all potential search inputs across pages
    const searchInputs = document.querySelectorAll('input[placeholder*="Search"], input[placeholder*="Ask"]');
    searchInputs.forEach(input => {
      if (input.id === 'note-generator-input') return; // Handled by app.js
      
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const query = input.value.trim();
          if (query) {
            saveSearch(query);
            // Redirect to index.html with the query
            window.location.href = 'index.html?q=' + encodeURIComponent(query);
          }
        }
      });

      // Also hook up magnifying glass icons next to the input
      const parent = input.parentElement;
      if (parent) {
        const icon = parent.querySelector('.material-symbols-outlined');
        if (icon && (icon.textContent.includes('search') || icon.textContent.includes('bolt'))) {
          icon.style.cursor = 'pointer';
          icon.addEventListener('click', () => {
            const query = input.value.trim();
            if (query) {
              saveSearch(query);
              window.location.href = 'index.html?q=' + encodeURIComponent(query);
            }
          });
        }
      }
    });
  }

  // ===== DATA MANAGEMENT SYSTEM =====
  const STORAGE_KEY = "notenova-notes-data";

  function getNotes() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }

  function saveNotes(notes) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    // Trigger a custom event so other parts of the app can react
    window.dispatchEvent(new CustomEvent('notesUpdated'));
  }

  function addNote(note) {
    const notes = getNotes();
    const newNote = {
      id: 'note-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      isPriority: false,
      isArchived: false,
      ...note
    };
    notes.unshift(newNote);
    saveNotes(notes);
    return newNote;
  }

  function updateNote(id, updates) {
    const notes = getNotes();
    const idx = notes.findIndex(n => n.id === id);
    if (idx !== -1) {
      notes[idx] = { ...notes[idx], ...updates };
      saveNotes(notes);
      return true;
    }
    return false;
  }

  function deleteNote(id) {
    const notes = getNotes();
    const filtered = notes.filter(n => n.id !== id);
    saveNotes(filtered);
  }

  // ===== SHARED RENDERING ENGINE =====
  function createNoteCardHTML(note) {
    const dateStr = timeAgo(note.timestamp);
    const starIcon = note.isPriority ? 'star' : 'star';
    const starClass = note.isPriority ? 'text-yellow-400' : 'text-slate-400 hover:text-yellow-400';
    const starFill = note.isPriority ? "'FILL' 1" : "'FILL' 0";
    
    let contentHTML = '';
    
    // Executive Summary
    if (note.executive_summary) {
        contentHTML += `<div class="mb-4 p-3 rounded-lg bg-primary/5 border-l-2 border-primary italic text-slate-300 text-[11px] leading-relaxed">${note.executive_summary}</div>`;
    }

    // Interactive Explanation Paragraphs
    if (note.explanation && Array.isArray(note.explanation)) {
        contentHTML += '<div class="space-y-3 mb-4">';
        note.explanation.slice(0, 2).forEach(p => {
            contentHTML += `<p class="text-slate-400 text-[12px] leading-relaxed hover:text-white cursor-help transition-colors group/p relative" onclick="event.stopPropagation(); window.askNovaAbout('${p.replace(/'/g, "\\'").replace(/"/g, '&quot;')}', '${note.title.replace(/'/g, "\\'")}')">
                ${p.substring(0, 180)}${p.length > 180 ? '...' : ''}
                <span class="inline-flex ml-1 opacity-0 group-hover/p:opacity-100 text-[9px] text-primary items-center gap-0.5">
                    <span class="material-symbols-outlined text-[12px]">chat</span> Explain
                </span>
            </p>`;
        });
        if (note.explanation.length > 2) {
             contentHTML += `<p class="text-[10px] text-primary/60 font-bold uppercase tracking-widest">+ ${note.explanation.length - 2} more sections</p>`;
        }
        contentHTML += '</div>';
    }

    // Quick structural peek
    if (note.structural_breakdown && note.structural_breakdown.length > 0) {
        contentHTML += `<div class="flex flex-wrap gap-2 mb-4">
            ${note.structural_breakdown.slice(0, 3).map(s => `<span class="px-2 py-0.5 rounded bg-white/5 border border-white/5 text-[9px] text-slate-400 font-medium">${s.concept}</span>`).join('')}
        </div>`;
    }

    return `
      <article id="${note.id}" onclick="NoteNovaShared.openNote('${note.id}')" class="group relative glass-panel rounded-xl p-6 lume-shadow transition-all hover:backdrop-blur-3xl overflow-hidden flex flex-col border border-white/10 hover:border-primary/30 h-full cursor-pointer">
          <div class="absolute -right-10 -top-10 w-32 h-32 bg-primary/5 rounded-full blur-[40px] pointer-events-none"></div>
          
          <div class="flex justify-between items-start mb-4">
              <span class="text-[9px] font-bold text-cyan-400 px-2 py-0.5 bg-cyan-400/10 rounded-full border border-cyan-400/20 tracking-widest uppercase">${note.category || 'Synthesis'}</span>
              <div class="flex gap-1" onclick="event.stopPropagation()">
                  <button onclick="NoteNovaShared.togglePriority('${note.id}')" class="p-1.5 rounded-lg hover:bg-white/5 transition-colors group/star">
                      <span class="material-symbols-outlined text-lg ${starClass}" style="font-variation-settings: ${starFill}">${starIcon}</span>
                  </button>
                  <button onclick="NoteNovaShared.toggleArchive('${note.id}')" class="p-1.5 rounded-lg hover:bg-white/5 transition-colors text-slate-400 hover:text-cyan-400">
                      <span class="material-symbols-outlined text-lg">${note.isArchived ? 'unarchive' : 'archive'}</span>
                  </button>
              </div>
          </div>

          <h3 class="text-xl font-bold text-white mb-3 group-hover:text-cyan-300 transition-colors leading-tight">${note.title}</h3>
          
          <div class="flex-1 overflow-hidden">
              ${contentHTML}
          </div>

          <div class="mt-4 pt-4 border-t border-white/5 flex items-center justify-between" onclick="event.stopPropagation()">
              <span class="text-[10px] text-slate-500 font-medium">${dateStr}</span>
              <button onclick="NoteNovaShared.deleteNote('${note.id}')" class="p-1.5 rounded-lg hover:bg-red-500/10 text-slate-500 hover:text-red-400 transition-colors">
                  <span class="material-symbols-outlined text-lg">delete</span>
              </button>
          </div>
      </article>
    `;

  }

  function renderNotesToGrid() {
    const grid = document.getElementById('notes-grid');
    const hpGrid = document.getElementById('high-priority-grid');
    if (!grid && !hpGrid) return;

    const page = currentPage();
    let notes = getNotes();

    // Custom dual grid rendering for high_priority.html
    if (page === "high_priority.html" && hpGrid) {
      // 1. Render Starred Priority Notes (isPriority: true) to hpGrid
      const hpNotes = notes.filter(n => n.isPriority && !n.isArchived);
      hpGrid.innerHTML = '';
      if (hpNotes.length === 0) {
        hpGrid.innerHTML = '<div class="col-span-full py-16 text-center border border-dashed border-white/10 rounded-2xl bg-white/[0.01]"><span class="material-symbols-outlined text-4xl text-slate-600 mb-2">star</span><p class="text-slate-500 font-medium text-sm">No priority items yet. Star a note in your collections or feed to add it here.</p></div>';
      } else {
        hpNotes.forEach(note => {
          const tempDiv = document.createElement('div');
          tempDiv.className = "col-span-12 md:col-span-6 lg:col-span-4 animate-in fade-in duration-300";
          tempDiv.innerHTML = createNoteCardHTML(note);
          hpGrid.appendChild(tempDiv.firstElementChild);
        });
      }

      // 2. Render Distilled Feed (all distilled notes) to grid
      const distilledNotes = notes.filter(n => n.executive_summary && !n.isArchived);
      if (grid) {
        grid.innerHTML = '';
        if (distilledNotes.length === 0) {
          grid.innerHTML = '<div class="col-span-full py-16 text-center border border-dashed border-white/10 rounded-2xl bg-white/[0.01]"><span class="material-symbols-outlined text-4xl text-slate-600 mb-2">auto_awesome</span><p class="text-slate-500 font-medium text-sm">No distilled intelligence feed items yet.</p></div>';
        } else {
          distilledNotes.forEach(note => {
            const tempDiv = document.createElement('div');
            tempDiv.className = "col-span-12 md:col-span-6 lg:col-span-4 animate-in fade-in duration-300";
            tempDiv.innerHTML = createNoteCardHTML(note);
            grid.appendChild(tempDiv.firstElementChild);
          });
        }
      }
      return;
    }

    // Apply filters based on page for other views
    if (page === "index.html") {
      // Per user request, do not render dynamic notes on the dashboard
      return; 
    } else if (page === "study_hub.html") {
      // Study Hub shows all distilled intelligence that isn't archived
      notes = notes.filter(n => n.executive_summary && !n.isArchived);
    } else if (page === "archive.html") {
      notes = notes.filter(n => n.isArchived);
    }

    // Hide placeholders if there are real notes
    const placeholders = document.querySelectorAll('.initial-card, [class*="col-span-8"], [class*="col-span-4"]');
    if (notes.length > 0 && page === "index.html") {
        placeholders.forEach(p => {
          if (!p.id || !p.id.startsWith('note-')) p.classList.add('hidden');
        });
    }

    // On other pages, clear the grid first
    if (page !== "index.html") {
      grid.innerHTML = '';
      if (notes.length === 0) {
        grid.innerHTML = '<div class="col-span-full py-20 text-center"><span class="material-symbols-outlined text-6xl text-slate-700 mb-4">folder_open</span><p class="text-slate-500 font-medium">No notes found in this section.</p></div>';
      }
    }

    // Render notes
    notes.forEach(note => {
      const existing = document.getElementById(note.id);
      if (!existing) {
        const tempDiv = document.createElement('div');
        tempDiv.className = page === "index.html" ? "col-span-1 md:col-span-1 lg:col-span-1" : "col-span-12 md:col-span-6 lg:col-span-4";
        // Special case for index.html generated notes
        if (page === "index.html") tempDiv.className = "col-span-1 md:col-span-2 lg:col-span-3 order-first mb-6";
        
        tempDiv.innerHTML = createNoteCardHTML(note);
        
        if (page === "index.html") {
          grid.prepend(tempDiv.firstElementChild);
        } else {
          grid.appendChild(tempDiv.firstElementChild);
        }
      }
    });
  }

  // Action Handlers
  function togglePriority(id) {
    const notes = getNotes();
    const note = notes.find(n => n.id === id);
    if (note) {
      updateNote(id, { isPriority: !note.isPriority });
      showToast(note.isPriority ? "Removed from High Priority" : "Added to High Priority");
      // Re-render
      location.reload(); // Simplest way to refresh all views for now
    }
  }

  function toggleArchive(id) {
    const notes = getNotes();
    const note = notes.find(n => n.id === id);
    if (note) {
      updateNote(id, { isArchived: !note.isArchived });
      showToast(note.isArchived ? "Restored from Archive" : "Moved to Archive");
      location.reload();
    }
  }

  function handleDelete(id) {
    if (confirm("Are you sure you want to delete this note forever?")) {
      deleteNote(id);
      showToast("Note deleted");
      location.reload();
    }
  }

  function openNote(id) {
      const note = getNotes().find(n => n.id === id);
      if (!note) return;

      // Create modal overlay
      const overlay = document.createElement('div');
      overlay.className = "fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xl flex items-center justify-center p-4 md:p-8 animate-in fade-in duration-300";
      overlay.onclick = () => overlay.remove();

      let modalContent = '';
      
      // Explanation
      if (note.explanation) {
          modalContent += `<div class="space-y-6 mb-8">
            ${note.explanation.map(p => `<p class="text-slate-200 leading-relaxed text-lg hover:text-white cursor-help transition-colors group/p relative" onclick="event.stopPropagation(); window.askNovaAbout('${p.replace(/'/g, "\\'").replace(/"/g, '&quot;')}', '${note.title.replace(/'/g, "\\'")}')">
                ${p}
                <span class="absolute -right-4 top-0 opacity-0 group-hover/p:opacity-100 text-[10px] text-primary flex items-center gap-1 bg-primary/10 px-2 py-1 rounded">
                    <span class="material-symbols-outlined text-sm">chat</span> Deep Dive
                </span>
            </p>`).join('')}
          </div>`;
      }

      // Structural Breakdown
      if (note.structural_breakdown) {
          modalContent += `<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            ${note.structural_breakdown.map(s => `<div class="p-4 rounded-xl border border-white/10 bg-white/5"><h4 class="text-white font-bold mb-1">${s.concept}</h4><p class="text-slate-400 text-sm">${s.detail}</p></div>`).join('')}
          </div>`;
      }

      // Quick Notes
      if (note.quick_notes) {
          modalContent += `<div class="mb-8 p-6 rounded-2xl bg-cyan-500/5 border border-cyan-500/10">
            <h3 class="text-xs font-black uppercase tracking-widest text-cyan-400 mb-4 flex items-center gap-2"><span class="material-symbols-outlined text-sm">bolt</span> Rapid Insights</h3>
            <ul class="space-y-3">
                ${note.quick_notes.map(n => `<li class="flex items-start gap-3 text-slate-300 text-sm"><span class="text-cyan-500 mt-1">•</span><span>${n}</span></li>`).join('')}
            </ul>
          </div>`;
      }

      // Flashcards
      if (note.flashcards) {
          modalContent += `<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            ${note.flashcards.map(f => `<div class="p-5 rounded-xl border border-white/10 bg-white/5 hover:border-purple-500/30 transition-all"><div class="text-purple-400 font-bold text-xs uppercase mb-2">Flashcard</div><div class="text-white font-bold mb-2">${f.q}</div><div class="text-slate-400 text-sm italic">${f.a}</div></div>`).join('')}
          </div>`;
      }

      overlay.innerHTML = `
        <div class="glass-panel w-full max-w-5xl max-h-[90vh] overflow-y-auto rounded-3xl p-8 md:p-12 lume-shadow border border-white/10 animate-in zoom-in-95 duration-300" onclick="event.stopPropagation()">
            <div class="flex justify-between items-start mb-10">
                <div>
                    <span class="text-[10px] font-bold text-cyan-400 px-3 py-1 bg-cyan-400/10 rounded-full border border-cyan-400/20 tracking-widest uppercase mb-4 inline-block">${note.category || 'Synthesis'}</span>
                    <h2 class="text-4xl font-black text-white tracking-tight">${note.title}</h2>
                </div>
                <button onclick="this.closest('.fixed').remove()" class="w-12 h-12 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-all">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </div>

            <div class="prose prose-invert max-w-none">
                ${modalContent}
            </div>

            <div class="mt-12 pt-8 border-t border-white/10 flex justify-between items-center text-slate-500 text-sm">
                <span>Distilled intelligence via NoteNova AI</span>
                <span>${new Date(note.timestamp).toLocaleDateString()}</span>
            </div>
        </div>
      `;

      document.body.appendChild(overlay);
  }

  // ===== INIT =====
  function init() {
    replaceSidebar();
    removeScanButtons();
    fixLayout();
    setupThemeToggle();
    setupControlCenter();
    setupVoice();
    setupFileUpload();
    setupGridList();
    setupNewNoteButton();
    setupGlobalSearch();
    injectNovaSidebar();
    setupFloatingAssistant();
    setupTopAssistantBtn();
    initNeonFlow();
    
    // Fix existing duplicate IDs
    const currentNotes = getNotes();
    let hasDuplicates = false;
    const seenIds = new Set();
    currentNotes.forEach(n => {
        if (seenIds.has(n.id)) {
            n.id = 'note-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
            hasDuplicates = true;
        }
        seenIds.add(n.id);
    });
    if (hasDuplicates) {
        saveNotes(currentNotes);
    }
    
    // Initial Render
    renderNotesToGrid();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  window.NoteNovaShared = { 
    showToast: showToast, 
    saveSearch: saveSearch,
    addNote: addNote,
    updateNote: updateNote,
    getNotes: getNotes,
    togglePriority: togglePriority,
    toggleArchive: toggleArchive,
    deleteNote: handleDelete,
    openNote: openNote,
    logout: logout,
    showHistoryOptions: function(id, btn) {
        // Remove existing menus
        document.querySelectorAll('.history-options-menu').forEach(m => m.remove());
        
        const note = getNotes().find(n => n.id === id);
        if (!note) return;
        
        const menu = document.createElement('div');
        menu.className = 'history-options-menu fixed z-[1000] bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-xl py-1.5 shadow-2xl min-w-[160px] animate-in fade-in zoom-in-95 duration-200';
        
        const rect = btn.getBoundingClientRect();
        menu.style.top = rect.top + 'px';
        menu.style.left = (rect.right + 10) + 'px';
        
        const options = [
            { label: note.isPriority ? 'Remove Priority' : 'Move to High Priority', icon: 'star', action: () => togglePriority(id) },
            { label: note.isArchived ? 'Restore' : 'Move to Archive', icon: 'archive', action: () => toggleArchive(id) },
            { label: 'Delete Forever', icon: 'delete', action: () => handleDelete(id), color: 'text-red-400' }
        ];
        
        options.forEach(opt => {
            const item = document.createElement('button');
            item.className = `w-full flex items-center gap-3 px-4 py-2 text-xs font-semibold ${opt.color || 'text-slate-300'} hover:bg-white/5 hover:text-white transition-colors text-left`;
            item.innerHTML = `<span class="material-symbols-outlined text-[16px]">${opt.icon}</span> ${opt.label}`;
            item.onclick = (e) => {
                e.stopPropagation();
                menu.remove();
                opt.action();
            };
            menu.appendChild(item);
        });
        
        document.body.appendChild(menu);
        
        // Close menu on click outside
        const closer = (e) => {
            if (!menu.contains(e.target) && e.target !== btn) {
                menu.remove();
                document.removeEventListener('mousedown', closer);
            }
        };
        setTimeout(() => document.addEventListener('mousedown', closer), 10);
    }
  };
})();

