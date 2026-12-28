"""Bundle the core for file://. Exclude all camera and remote loader code."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "docs"


def build():
    def read(name):
        return (WEB / name).read_text(encoding="utf-8")

    parts = ["'use strict';", "const modules = Object.create(null);"]
    for name in ("idle-scenes", "terminal-eyes", "idle-life", "eye-acting", "pocket", "rover", "app"):
        src = read(name + ".js")
        if name == "app":
            start = src.index("let cameraOn=false")
            end = src.index("let rover=new Rover()", start)
            src = (src[:start] + "const cameraOn=false, cameraJob=null; function stopCamera(){}\n"
                   "$('see').onclick=()=>{ $('cam').disabled=true; "
                   "$('camNote').textContent='Для камеры запусти веб-версию через localhost или HTTPS.';"
                   "open('sight','Зрение в веб-версии'); };\n" + src[end:])
            src = src.replace("import {prepareVision} from './models.js';", "")
        exports = re.findall(r"^export (?:function|class|const) (\w+)", src, re.M)
        src = re.sub(r"^export ", "", src, flags=re.M)
        src = re.sub(r"^import (\{[^\n]+\}) from '\./([-\w]+)\.js';", r"const \1=modules['\2'];", src, flags=re.M)
        if re.search(r"^import |^export |</script", src, re.M | re.I):
            raise ValueError(f"Unhandled markup in {name}")
        parts.extend([f"modules['{name}']=(()=>{{", src, "return {" + ",".join(exports) + "};})();"])
    page = re.sub(r"^  <link .+\n", "", read("index.html"), flags=re.M)
    page = page.replace("</head>", "<style>" + read("style.css") + "</style></head>")
    return page.replace('<script type="module" src="app.js"></script>',
                        "<script>(()=>{\n" + "\n".join(parts) + "\n})();</script>")


if __name__ == "__main__":
    out = ROOT / "dist"
    if out.resolve() != out or out.is_symlink():
        raise ValueError("Unexpected output directory")
    out.mkdir(exist_ok=True)
    data = build()
    path = out / "LUMI-Pocket.html"
    with path.open("x", encoding="utf-8", newline="\n") as f:
        f.write(data)
    print(path)
