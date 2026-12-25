"""
Fetches the bibliography of the paper from the registries themselves (DOI content negotiation, https://www.crossref.org/documentation/retrieve-metadata/content-negotiation/,
and the arXiv API, https://info.arxiv.org/help/api/), so that no author, title or year is typed from memory. Web pages and code are listed by hand below.
Usage: python make-bib.py        writes references.bib
"""
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

DOIS = {
    "lederle2017strafe": "10.26503/todigra.v2i2.35", "demaine2018portal": "10.4230/LIPIcs.FUN.2018.19", "summerville2017charda": "10.24963/ijcai.2017/390", "fasterholdt2016jump": "10.26503/dl.v2016i1.771",
    "wardrip2009logics": "10.26503/dl.v2009i1.490", "isaksen2018space": "10.1109/tciaig.2017.2750181", "cook2013miner": "10.1007/978-3-642-37192-9_29", "ebner2013vgdl": "10.4230/dfu.vol6.12191.85",
    "knight1986": "10.1109/tse.1986.6312924", "lewis2010bugs": "10.1145/1822348.1822363", "ecoffet2021goexplore": "10.1038/s41586-020-03157-9", "pugh2016qd": "10.3389/frobt.2016.00040", "lehman2011novelty": "10.1162/evco_a_00025",
    "muller2007pbd": "10.1016/j.jvcir.2007.01.005", "macklin2019steps": "10.1145/3309486.3340247", "krackhardt1988qap": "10.1016/0378-8733(88)90004-4", "clopper1934": "10.1093/biomet/26.4.404",
    "cohen1960": "10.1177/001316446002000104", "morris2019ademp": "10.1002/sim.8086", "sims1994": "10.1145/192161.192167", "hairer2003": "10.1017/s0962492902000144", "zeller2002dd": "10.1109/32.988498",
    "foucquier2015": "10.1002/prp2.149", "vanderweele2014": "10.1515/em-2013-0005", "berger1982": "10.1080/00401706.1982.10487790", "cameron2008": "10.1162/rest.90.3.414", "nosek2018": "10.1073/pnas.1708274114",
    "richardson2011": "10.1016/j.pocean.2010.08.001", "fermi1949": "10.1103/physrev.75.1169", "puschl2018": "10.1088/1361-6404/aab982", "kogelbauer2024": "10.1103/physrevresearch.6.033132", "loftus1978": "10.3758/bf03197461",
}
ARXIV = {
    "dernoncourt2014trackmania": "1411.5765", "bosboom2022zelda": "2203.17167", "pichlmair2020feel": "2011.09201", "forward2024mario": "2404.14870", "erdil2023": "2304.10004", "lehman2018creativity": "1803.03453", "baker2019hide": "1909.07528",
    "lu2022goexplore3d": "2209.00570", "gordillo2021": "2103.13798", "raid2026": "2607.07498", "mouret2015": "1504.04909", "xiao2023phyfu": "2307.10818", "physixfails2025": "2507.22099", "phipson2016": "1603.05766", "jenkins2013": "1109.6640", "kim2025correlated": "2506.07962",
}
SITES = {
    "chong": ("Jiangwei Chong", "Half-Life Physics Reference: Strafing", "https://www.jwchong.com/hl/strafing.html"), "quake": ("{id Software}", "Quake source code", "https://github.com/id-Software/Quake"),
    "quake3": ("{id Software}", "Quake III Arena source code", "https://github.com/id-Software/Quake-III-Arena"), "halflife": ("{Valve}", "Half-Life 1 SDK", "https://github.com/ValveSoftware/halflife"),
    "sdk2013": ("{Valve}", "Source SDK 2013", "https://github.com/ValveSoftware/source-sdk-2013"), "sm64": ("{n64decomp}", "Super Mario 64 decompilation", "https://github.com/n64decomp/sm64"),
    "celeste": ("{NoelFB}", "Celeste player class", "https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs"), "momentum": ("{Momentum Mod team}", "Momentum Mod", "https://momentum-mod.org/"),
    "toolkit": ("{Game Maker's Toolkit}", "Platformer Toolkit", "https://gmtk.itch.io/platformer-toolkit"), "mover": ("{Epic Games}", "Mover features and concepts in Unreal Engine", "https://dev.epicgames.com/documentation/unreal-engine/mover-features-and-concepts-in-unreal-engine"),
    "webstrafe": ("{yassinsolim}", "WebStrafe", "https://github.com/yassinsolim/WebStrafe"), "validator": ("{Skycrafter-dev}", "ForeverValidator", "https://github.com/Skycrafter-dev/ForeverValidator"), "kinoko": ("{vabold}", "Kinoko", "https://github.com/vabold/Kinoko"),
    "rocketsim": ("{ZealanL}", "RocketSim", "https://github.com/ZealanL/RocketSim"), "solver2d": ("E. Catto", "Solver2D", "https://box2d.org/posts/2024/02/solver2d/"), "fiedler": ("G. Fiedler", "Fix Your Timestep!", "https://gafferongames.com/post/fix_your_timestep/"),
    "mariowiki": ("{Super Mario Wiki}", "Category: Glitches", "https://www.mariowiki.com/Category:Glitches"), "zsr": ("{ZeldaSpeedRuns}", "ZeldaSpeedRuns", "https://www.zeldaspeedruns.com/"), "sourceruns": ("{SourceRuns}", "SourceRuns wiki", "https://wiki.sourceruns.org/"),
    "drand": ("{League of Entropy}", "drand: distributed randomness beacon", "https://drand.love/"), "threejs": ("{three.js authors}", "three.js", "https://threejs.org/"), "pyribs": ("{ICAROS lab}", "pyribs", "https://github.com/icaros-usc/pyribs"),
}
AGENT = {"User-Agent": "movementum-research-agent/0.1"}


def get(url, accept="*/*"):
    """One polite request per second; a busy registry is asked again, up to four times."""
    for wait in (1, 5, 15, 40):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT | {"Accept": accept}), timeout=60) as r:
                return r.read().decode("utf8")
        except OSError as e:
            error = e
    raise error


def main():
    out, failed = [], []
    for key, doi in DOIS.items():
        try:
            entry = get(f"https://doi.org/{doi}", "application/x-bibtex").strip().replace("&amp;", "\\&")
            out.append(re.sub(r"^@(\w+)\s*\{[^,]*,", lambda m: f"@{m[1]}{{{key},", entry))
        except OSError as e:
            failed.append((key, doi, str(e)))
    ns = {"a": "http://www.w3.org/2005/Atom"}
    feed = ET.fromstring(get("https://export.arxiv.org/api/query?max_results=60&id_list=" + ",".join(ARXIV.values())))
    found = {re.search(r"abs/([\d.]+)", e.find("a:id", ns).text)[1]: e for e in feed.findall("a:entry", ns) if "abs/" in e.find("a:id", ns).text}
    for key, number in ARXIV.items():
        e = found.get(number)
        if e is None:
            failed.append((key, number, "not in the arXiv answer"))
            continue
        authors = " and ".join(a.find("a:name", ns).text for a in e.findall("a:author", ns))
        title = " ".join(e.find("a:title", ns).text.split())
        out.append(f"@misc{{{key}, title={{{{{title}}}}}, author={{{authors}}}, year={{{e.find('a:published', ns).text[:4]}}}, howpublished={{arXiv:{number}}}, url={{https://arxiv.org/abs/{number}}} }}")
    out += [f"@misc{{{key}, title={{{{{title}}}}}, author={{{author}}}, howpublished={{Web page or source code, read in December 2026}}, url={{{url}}} }}" for key, (author, title, url) in SITES.items()]
    if failed:
        raise SystemExit(f"Nothing written, these are missing: {failed}")
    (Path(__file__).parent / "references.bib").write_text("\n\n".join(out) + "\n", encoding="utf8", newline="\n")
    print(len(out), "entries")


main()
