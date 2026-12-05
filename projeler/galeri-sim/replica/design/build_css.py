"""tokens.json -> ../../design/tokens.css. Token değişince yeniden çalıştır."""
import json, os
here = os.path.dirname(os.path.abspath(__file__))
t = json.load(open(os.path.join(here, "tokens.json"), encoding="utf-8"))
var = lambda m: "".join(f"  --{k}: {v};\n" for k, v in m.items())
root = {**{f"c-{k}": v for k, v in t["color"].items()},
        "font-display": t["font"]["display"], "font-sans": t["font"]["sans"],
        **{f"r-{k}": f"{v}px" for k, v in t["radius"].items()},
        **{f"sh-{k}": v for k, v in t["shadow"].items()},
        **{f"s-{i}": f"{v}px" for i, v in enumerate(t["space"])},
        "m-fast": t["motion"]["fast"], "m-base": t["motion"]["base"], "m-ease": t["motion"]["ease"],
        "tap": f'{t["layout"]["tap"]}px', "max": f'{t["layout"]["maxWidth"]}px',
        "topbar": f'{t["layout"]["topBar"]}px', "bottomnav": f'{t["layout"]["bottomNav"]}px'}
for k, v in t["type"].items():
    fam = "var(--font-display)" if v.get("family") == "display" else "var(--font-sans)"
    root[f"t-{k}"] = f'{v["weight"]} {v["size"]}px/{v["line"]}px {fam}'
dark = {f"c-{k}": v for k, v in t["color_dark"].items()}
css = ("/* Üretildi: replica/design/build_css.py — elle düzenleme, tokens.json'u değiştir. */\n"
       f":root {{\n  color-scheme: light;\n{var(root)}}}\n"
       f"@media (prefers-color-scheme: dark) {{\n  :root:not([data-theme=light]) {{\n  color-scheme: dark;\n{var(dark)}  }}\n}}\n"
       f":root[data-theme=dark] {{\n  color-scheme: dark;\n{var(dark)}}}\n")
open(os.path.join(here, "..", "..", "design", "tokens.css"), "w", encoding="utf-8").write(css)
print("tokens.css", len(css.splitlines()), "satır")
