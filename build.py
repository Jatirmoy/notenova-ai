import os
import glob
import re
import shutil

source_dirs = {
    "notenova_ai_archive": "archive.html",
    "notenova_ai_dashboard_centered_search": "index.html",
    "notenova_ai_high_priority": "high_priority.html",
    "notenova_ai_settings_account_1": "settings.html",
    "notenova_ai_study_hub": "study_hub.html",
    "nova_ether_crystal_prism": "crystal_prism.html"
}

app_dir = os.path.join(os.getcwd(), 'app')
if not os.path.exists(app_dir):
    os.makedirs(app_dir)

injected_styles = """
<style>
/* Custom Overrides */
html.dark * {
    color: white !important;
}
.lab-bg {
    position: relative;
}
html.dark .lab-bg {
    background-color: #0b0e14 !important;
}
.lab-bg::before {
  content: '';
  position: absolute;
  inset: 0;
  overflow: hidden;
  max-width: 100vw;
  max-height: 100vh;
  box-sizing: border-box;
  z-index: -1;
  pointer-events: none;
}
.animated-bg-container {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    z-index: -2;
    pointer-events: none;
}
.animated-pulse-1 {
    position: absolute; top: 0; left: 25%; width: 24rem; height: 24rem;
    background-color: rgba(139, 92, 246, 0.1); border-radius: 9999px; mix-blend-mode: normal;
    filter: blur(128px); animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
.animated-pulse-2 {
    position: absolute; bottom: 0; right: 25%; width: 24rem; height: 24rem;
    background-color: rgba(99, 102, 241, 0.1); border-radius: 9999px; mix-blend-mode: normal;
    filter: blur(128px); animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; animation-delay: 0.7s;
}
.animated-pulse-3 {
    position: absolute; top: 25%; right: 33.33%; width: 16rem; height: 16rem;
    background-color: rgba(217, 70, 239, 0.1); border-radius: 9999px; mix-blend-mode: normal;
    filter: blur(96px); animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; animation-delay: 1s;
}
</style>
"""

injected_html = """
<div class="animated-bg-container">
    <div class="animated-pulse-1"></div>
    <div class="animated-pulse-2"></div>
    <div class="animated-pulse-3"></div>
</div>
"""

link_replacements = [
    ("All Notes", "index.html"),
    ("High Priority", "high_priority.html"),
    ("Study Hub", "study_hub.html"),
    ("Archive", "archive.html"),
    ("Settings", "settings.html"),
]

for d, target_file in source_dirs.items():
    code_path = os.path.join(os.getcwd(), d, 'code.html')
    if not os.path.exists(code_path):
        continue
    
    with open(code_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # Inject styles
    content = content.replace("</head>", injected_styles + "</head>")
    
    # Add body class lab-bg
    content = content.replace('<body class="', '<body class="lab-bg ')

    # Inject animated background right after body open
    body_match = re.search(r'<body[^>]*>', content)
    if body_match:
        idx = body_match.end()
        content = content[:idx] + injected_html + content[idx:]
        
    # Inject shared.js script right before closing body tag
    if "src=\"./shared.js?v=3\"" not in content:
        content = content.replace('</body>', '<script src="./shared.js?v=3"></script>\n</body>')

    # Standardize theme toggle button ID
    content = re.sub(r'(<button[^>]*?)(class="[^"]*?")([^>]*?>.*?dark_mode.*?/button>)', r'\1id="theme-toggle-btn" \2\3', content, flags=re.DOTALL)

    # Hacky replace navigation links
    for text, link in link_replacements:
        # replace any href="#" that is nearby this text
        # Simplest is just search href="#" and if text is inside the tag, change it
        pattern = r'(<a[^>]*href=")#[^"]*("[^>]*>.*?' + text + r'.*?</a>)'
        content = re.sub(pattern, r'\g<1>' + link + r'\g<2>', content, flags=re.IGNORECASE|re.DOTALL)

    target_path = os.path.join(app_dir, target_file)
    # Special: For index.html, we don't completely overwrite our custom app version because we added logic there.
    # WAIT! If I overwrite index.html, I lose the AI Chat box. I shouldn't overwrite index.html.
    if target_file == "index.html":
        # Do not override index.html as we already customized it in app/
        # But we do want to apply white text and background to our custom one!
        pass 
    else:
        with open(target_path, 'w', encoding='utf-8') as f:
            f.write(content)

# Now apply changes to our existing app/index.html
with open(os.path.join(app_dir, "index.html"), 'r', encoding='utf-8') as f:
    index_content = f.read()

if "lab-bg" not in index_content:
    index_content = index_content.replace("</head>", injected_styles + "</head>")
    index_content = index_content.replace('<body class="', '<body class="lab-bg ')
    body_match = re.search(r'<body[^>]*>', index_content)
    if body_match:
        idx = body_match.end()
        index_content = index_content[:idx] + injected_html + index_content[idx:]
    
    for text, link in link_replacements:
        pattern = r'(<a[^>]*href=")#[^"]*("[^>]*>.*?' + text + r'.*?</a>)'
        index_content = re.sub(pattern, r'\g<1>' + link + r'\g<2>', index_content, flags=re.IGNORECASE|re.DOTALL)

    with open(os.path.join(app_dir, "index.html"), 'w', encoding='utf-8') as f:
        f.write(index_content)

print("Build complete!")
