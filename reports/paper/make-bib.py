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
    "lederle2017strafe": "10.26503/todigra.v2i2.35", "demaine2018portal": "10.4230/LIPIcs.FUN.2018.19", "summerville2017charda": "10.24963/ijcai.2017/390", "summerville2017jumping": "10.1145/3102071.3102104", "fasterholdt2016jump": "10.26503/dl.v2016i1.771",
    "wardrip2009logics": "10.26503/dl.v2009i1.490", "isaksen2018space": "10.1109/tciaig.2017.2750181", "cook2013miner": "10.1007/978-3-642-37192-9_29", "ebner2013vgdl": "10.4230/dfu.vol6.12191.85", "schaul2013vgdl": "10.1109/CIG.2013.6633610", "bainbridge2007glitches": "10.1177/0894439306289510",
    "forward2024mario": "10.1145/3643658.3643917", "pichlmair2020feel": "10.1109/TG.2021.3072241", "lehman2018creativity": "10.1162/artl_a_00319", "gordillo2021": "10.1109/CoG52621.2021.9619048",
    "lu2022goexplore3d": "10.1109/TG.2022.3228401", "xiao2023phyfu": "10.1109/ASE56229.2023.00054", "phipson2010": "10.2202/1544-6115.1585",
    "knight1986": "10.1109/tse.1986.6312924", "lewis2010bugs": "10.1145/1822348.1822363", "ecoffet2021goexplore": "10.1038/s41586-020-03157-9", "pugh2016qd": "10.3389/frobt.2016.00040",
    "muller2007pbd": "10.1016/j.jvcir.2007.01.005", "krackhardt1988qap": "10.1016/0378-8733(88)90004-4", "clopper1934": "10.1093/biomet/26.4.404",
    "cohen1960": "10.1177/001316446002000104", "hairer2003": "10.1017/s0962492902000144", "zeller2002dd": "10.1109/32.988498",
    "foucquier2015": "10.1002/prp2.149", "vanderweele2014": "10.1515/em-2013-0005", "berger1982": "10.1080/00401706.1982.10487790", "nosek2018": "10.1073/pnas.1708274114",
    "fermi1949": "10.1103/physrev.75.1169", "loftus1978": "10.3758/bf03197461", "halpern2005": "10.1093/bjps/axi147",
}
ARXIV = {
    "dernoncourt2014trackmania": "1411.5765", "bosboom2022zelda": "2203.17167", "erdil2023": "2304.10004", "baker2019hide": "1909.07528",
    "raid2026": "2607.07498", "mouret2015": "1504.04909", "kim2025correlated": "2506.07962",
}
SITES = {
    "chong": ("Jiangwei Chong", "Half-Life Physics Reference: Strafing", "https://www.jwchong.com/hl/strafing.html"), "quake": ("{id Software}", "Quake source code", "https://github.com/id-Software/Quake"),
    "quake3": ("{id Software}", "Quake III Arena source code", "https://github.com/id-Software/Quake-III-Arena"), 
    "sdk2013": ("{Valve}", "Source SDK 2013", "https://github.com/ValveSoftware/source-sdk-2013"), "sm64": ("{n64decomp}", "Super Mario 64 decompilation", "https://github.com/n64decomp/sm64"),
    "momentum": ("{Momentum Mod team}", "Momentum Mod", "https://momentum-mod.org/"),
    "toolkit": ("{Game Maker's Toolkit}", "Platformer Toolkit", "https://gmtk.itch.io/platformer-toolkit"), "mover": ("{Epic Games}", "Mover features and concepts in Unreal Engine", "https://dev.epicgames.com/documentation/unreal-engine/mover-features-and-concepts-in-unreal-engine"),
    "webstrafe": ("{yassinsolim}", "WebStrafe", "https://github.com/yassinsolim/WebStrafe"), "validator": ("{Skycrafter-dev}", "ForeverValidator", "https://github.com/Skycrafter-dev/ForeverValidator"), "kinoko": ("{vabold}", "Kinoko", "https://github.com/vabold/Kinoko"),
    "rocketsim": ("{ZealanL}", "RocketSim", "https://github.com/ZealanL/RocketSim"), "solver2d": ("E. Catto", "Solver2D", "https://box2d.org/posts/2024/02/solver2d/"), "fiedler": ("G. Fiedler", "Fix Your Timestep!", "https://gafferongames.com/post/fix_your_timestep/"),
    "mariowiki": ("{Super Mario Wiki}", "Category: Glitches", "https://www.mariowiki.com/Category:Glitches"), "zsr": ("{ZeldaSpeedRuns}", "ZeldaSpeedRuns", "https://www.zeldaspeedruns.com/"), "sourceruns": ("{SourceRuns}", "SourceRuns wiki", "https://wiki.sourceruns.org/"), "ahop": ("{SourceRuns}", "Accelerated Hop", "https://wiki.sourceruns.org/en/Source/Accelerated_Hop"),
    "drand": ("{League of Entropy}", "drand: distributed randomness beacon", "https://drand.love/"), "threejs": ("{three.js authors}", "three.js", "https://threejs.org/"),
    "xonotic": ("{Team Xonotic}", "Xonotic: settings files physicsQ.cfg, physicsQ2.cfg, physicsQ3.cfg, physicsCPMA.cfg and physicsWarsow.cfg", "https://gitlab.com/xonotic/xonotic-data.pk3dir"),
    "nosebug": ("{Trackmania Wiki}", "Nosebug", "https://www.trackmania.wiki/wiki/Nosebug"), "fiedler2004": ("G. Fiedler", "Integration Basics", "https://gafferongames.com/post/integration_basics/"),
}
# Papers without an entry in a registry, copied from their title page.
PAPERS = [
    "@inproceedings{balla2020illuminating, title={{Illuminating Game Space Using MAP-Elites for Assisting Video Game Design}}, author={Balla, Martin and Barahona-R{\\'i}os, Adri{\\'a}n and Katona, Adam and Pe{\\~n}a P{\\'e}rez, Nuria and Spick, Ryan}, booktitle={11th AISB Symposium on AI and Games}, year={2020}, url={https://martinballa.github.io/files/AI-Games-20_paper_5.pdf} }",
]
# What the registries get wrong or leave out: key -> (what they say, what it should be).
REPAIR = {
    "demaine2018portal": [("journal = {LIPIcs, Volume 100, FUN 2018}", "booktitle = {9th International Conference on Fun with Algorithms (FUN 2018)},\n  series = {LIPIcs}"), ("Portal and Other 3D Video Games", "{Portal} and Other {3D} Video Games")],
    "ebner2013vgdl": [("@book{", "@incollection{"), ("@inbook{", "@incollection{"), ("journal = {Dagstuhl Follow-Ups}", "booktitle = {Artificial and Computational Intelligence in Games},\n  series = {Dagstuhl Follow-Ups},\n  volume = {6},\n  pages = {85--100}")],
    "summerville2017charda": [("CHARDA", "{CHARDA}")], "summerville2017jumping": [("FDG′", "FDG '")], "lehman2018creativity": [("Fŕenoy", "Frénoy"), ("Gagńe", "Gagné")], "wardrip2009logics": [("Digitial", "Digital")], "schaul2013vgdl": [("Inteligence", "Intelligence")],
    "fermi1949": [("ENRICO", "Enrico")], "clopper1934": [("THE USE OF CONFIDENCE OR FIDUCIAL LIMITS ILLUSTRATED IN THE CASE OF THE BINOMIAL", "The Use of Confidence or Fiducial Limits Illustrated in the Case of the Binomial"), ("CLOPPER", "Clopper"), ("PEARSON", "Pearson")], "lederle2017strafe": [("Digitial", "Digital"), ("idTech3", "{idTech3}")], "xiao2023phyfu": [("PhyFu", "{PhyFu}")], "fasterholdt2016jump": [("Digitial", "Digital"), ("Jump, I Say How High? Operationalising", "Jump, {I} Say How High? {Operationalising}")],
    "forward2024mario": [("title={Super Mario in", "title={{Super Mario} in")], "hairer2003": [("Störmer–Verlet", "{Störmer--Verlet}")], "halpern2005": [("Part I: Causes", "{Part I}: Causes")], "lu2022goexplore3d": [("Go-Explore Complex 3-D", "{Go-Explore} Complex {3-D}")],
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
            for wrong, right in REPAIR.get(key, []):
                entry = entry.replace(wrong, right)
            out.append(re.sub(r"^@(\w+)\s*\{[^,]*,", lambda m: f"@{m[1]}{{{key},", re.sub(r"month=(\w{3})\w*(/\w+)?", lambda m: f"month={m[1].lower()}", entry)))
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
    out += [f"@misc{{{key}, title={{{{{title}}}}}, author={{{author}}}, howpublished={{Web page or source code}}, year={{read in December 2026}}, url={{{url}}} }}" for key, (author, title, url) in SITES.items()]
    out += PAPERS
    if failed:
        raise SystemExit(f"Nothing written, these are missing: {failed}")
    (Path(__file__).parent / "references.bib").write_text("\n\n".join(out) + "\n", encoding="utf8", newline="\n")
    print(len(out), "entries")


main()
