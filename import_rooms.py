# Builds data/rooms.json from the allotment PDF (needs poppler's pdftotext)
import re, json, subprocess, sys
text = subprocess.check_output(["pdftotext","-layout",sys.argv[1],"-"]).decode()
NAMES = {**dict.fromkeys("ABCD","Commerce Block"), "E":"Catering Science & Hotel Management",
 "F":"Computer Application","H":"Management","I":"Bio-Science","L":"ECS & CDF",
 "J":"Computer Science","N":"Cafeteria & Seminar Halls"}
block, rooms = None, []
for line in text.splitlines():
    h = re.match(r"^\s*([A-FHIJLN])\s+.*BLOCK", line)
    if h: block = h[1]; continue
    m = re.match(r"^\s*(?:\d{1,3}\s+)?((?:L ?)?\d{3})\s+([A-Z].*?)(?=\s+\d\d\s*['’]|\s{3,}|$)", line)
    if m and block:
        no = m[1].replace("L ","L")
        rooms.append({"id":f"{block}-{no}","block":block,"building":NAMES[block],"room":no,"name":m[2].strip()})
json.dump(rooms, open("data/rooms.json","w"), indent=1)
print(len(rooms), {b:sum(r["block"]==b for r in rooms) for b in NAMES})
