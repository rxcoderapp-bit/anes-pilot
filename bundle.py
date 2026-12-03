# -*- coding: utf-8 -*-
"""
AnesPilot - Single File Standalone HTML Generator
Bundles CSS and all JS modules into one self-contained HTML file.
"""
import re

def strip_module_syntax(src):
    src = re.sub(r'^\s*import\s+.*?;\s*$', '', src, flags=re.MULTILINE)
    src = re.sub(r'\bexport\s+(const|let|var|function|class)\b', r'\1', src)
    return src

def build_standalone():
    with open('css/app.css', 'r', encoding='utf-8') as f:
        css = f.read()

    module_files = [
        'js/services/cloudSync.js',
        'js/services/i18n.js',
        'js/data/drugData.js',
        'js/data/asraData.js',
        'js/data/mmaData.js',
        'js/engines/dosing.js',
        'js/engines/crisis.js',
        'js/engines/toxicity.js',
        'js/engines/infusion.js',
        'js/engines/scores.js',
        'js/engines/copilot.js',
        'js/app.js'
    ]

    chunks = []
    for path in module_files:
        with open(path, 'r', encoding='utf-8') as f:
            chunks.append(strip_module_syntax(f.read()))

    combined_js = '\n;\n'.join(chunks)

    with open('index.html', 'r', encoding='utf-8') as f:
        html = f.read()

    html = re.sub(r'<link\s+rel="stylesheet"\s+href="\./css/app\.css(?:\?[^"]*)?">', lambda m: f'<style>\n{css}\n</style>', html)
    html = re.sub(r'<script\s+type="module"\s+src="\./js/app\.js(?:\?[^"]*)?"></script>', lambda m: f'<script>\n{combined_js}\n</script>', html)

    with open('standalone.html', 'w', encoding='utf-8') as f:
        f.write(html)

    print(f"Successfully generated standalone.html ({len(html)} bytes)")

if __name__ == '__main__':
    build_standalone()
