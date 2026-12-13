"""Turn the Expo web export into an installable home-screen app for GitHub Pages.
Usage: python3 scripts/pwa.py <export-dir> <base-path, e.g. /RKPL>"""
import json, os, shutil, sys
from PIL import Image

out, base = sys.argv[1], sys.argv[2].rstrip("/")
icon = Image.open("assets/icon.png").convert("RGB")
for size, name in [(180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
    icon.resize((size, size), Image.LANCZOS).save(os.path.join(out, name))

manifest = {
    "name": "RKPL — Rice Krispie Performance Lab",
    "short_name": "RKPL",
    "start_url": f"{base}/",
    "scope": f"{base}/",
    "display": "standalone",
    "orientation": "portrait",
    "background_color": "#0A0A0B",
    "theme_color": "#0A0A0B",
    "icons": [
        {"src": f"{base}/icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": f"{base}/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"},
    ],
}
json.dump(manifest, open(os.path.join(out, "manifest.webmanifest"), "w"), indent=2)

p = os.path.join(out, "index.html")
html = open(p).read()
head = f"""
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="RKPL" />
    <meta name="theme-color" content="#0A0A0B" />
    <link rel="apple-touch-icon" href="{base}/apple-touch-icon.png" />
    <link rel="manifest" href="{base}/manifest.webmanifest" />
    <style>html,body{{background:#0A0A0B;height:100%}}#root{{box-sizing:border-box;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}}</style>
  </head>"""
html = html.replace("</head>", head, 1)
html = html.replace('content="width=device-width, initial-scale=1, shrink-to-fit=no"',
                    'content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1"')
html = html.replace("<title>RKPL</title>", "<title>RKPL</title>")
open(p, "w").write(html)
shutil.copy(p, os.path.join(out, "404.html"))        # deep links on GitHub Pages
open(os.path.join(out, ".nojekyll"), "w").close()      # keep the _expo folder
print("PWA ready:", out)
